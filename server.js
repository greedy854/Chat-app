require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

// LemonSqueezy webhook — needs raw body for signature verification
app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (secret) {
    const crypto = require('crypto');
    const sig = req.headers['x-signature'];
    const digest = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
    if (sig !== digest) return res.status(401).send('Invalid signature');
  }

  let payload;
  try {
    payload = JSON.parse(req.body.toString());
  } catch {
    return res.status(400).send('Invalid JSON');
  }

  const event = payload?.meta?.event_name;
  const custom = payload?.meta?.custom_data || {};

  if (
    (event === 'subscription_created' || event === 'order_created') &&
    custom.user_id && custom.plan
  ) {
    db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(custom.plan, custom.user_id);
  }

  res.json({ received: true });
});

app.use(cors());
app.use(express.json());

// ── Auth middleware ──────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ── Auth routes ──────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(400).json({ error: 'Email already registered' });

  const hash = await bcrypt.hash(password, 10);
  const widgetKey = 'wk_' + Math.random().toString(36).substr(2, 16);
  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, widget_key, plan) VALUES (?, ?, ?, ?, ?)'
  ).run(name, email, hash, widgetKey, 'free');

  const token = jwt.sign({ id: result.lastInsertRowid, email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    token,
    user: { id: result.lastInsertRowid, name, email, widget_key: widgetKey, plan: 'free' },
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(400).json({ error: 'Invalid email or password' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(400).json({ error: 'Invalid email or password' });

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, widget_key: user.widget_key, plan: user.plan },
  });
});

// ── User routes ──────────────────────────────────────────────────────────────
app.get('/api/user', auth, (req, res) => {
  const user = db
    .prepare('SELECT id, name, email, widget_key, plan, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.get('/api/conversations', auth, (req, res) => {
  const user = db.prepare('SELECT widget_key FROM users WHERE id = ?').get(req.user.id);
  const conversations = db
    .prepare(
      'SELECT * FROM conversations WHERE widget_key = ? ORDER BY updated_at DESC LIMIT 100'
    )
    .all(user.widget_key);
  res.json(conversations);
});

app.get('/api/conversations/:id/messages', auth, (req, res) => {
  const messages = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(req.params.id);
  res.json(messages);
});

// ── LemonSqueezy checkout ────────────────────────────────────────────────────
app.post('/api/checkout', auth, async (req, res) => {
  if (!process.env.LEMONSQUEEZY_API_KEY) {
    return res.status(400).json({
      error: 'Payments not configured yet. Add LEMONSQUEEZY_API_KEY to your .env file.',
    });
  }

  const { plan } = req.body;
  const variantIds = {
    starter: process.env.LEMONSQUEEZY_STARTER_VARIANT_ID,
    pro: process.env.LEMONSQUEEZY_PRO_VARIANT_ID,
  };
  if (!variantIds[plan]) return res.status(400).json({ error: 'Invalid plan' });

  const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.user.id);

  const response = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
      'Content-Type': 'application/vnd.api+json',
      Accept: 'application/vnd.api+json',
    },
    body: JSON.stringify({
      data: {
        type: 'checkouts',
        attributes: {
          checkout_data: {
            email: user.email,
            custom: { user_id: String(req.user.id), plan },
          },
          product_options: {
            redirect_url: `${process.env.APP_URL || 'http://localhost:5173'}/dashboard?upgraded=true`,
          },
        },
        relationships: {
          store: { data: { type: 'stores', id: String(process.env.LEMONSQUEEZY_STORE_ID) } },
          variant: { data: { type: 'variants', id: String(variantIds[plan]) } },
        },
      },
    }),
  });

  const json = await response.json();
  if (!response.ok) {
    console.error('LemonSqueezy error', json);
    return res.status(500).json({ error: 'Failed to create checkout session' });
  }

  res.json({ url: json.data.attributes.url });
});

// ── Widget script (served to customer websites) ──────────────────────────────
app.get('/widget.js', (req, res) => {
  const serverUrl = `${req.protocol}://${req.get('host')}`;
  res.setHeader('Content-Type', 'application/javascript');
  res.send(`(function(){
  var script=document.currentScript;
  var widgetKey=script.getAttribute('data-key');
  var serverUrl='${serverUrl}';
  var button=document.createElement('div');
  button.style.cssText='position:fixed;bottom:24px;right:24px;width:56px;height:56px;background:#6366f1;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(99,102,241,.45);z-index:9999;transition:transform .2s;';
  button.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="white"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>';
  var win=document.createElement('div');
  win.style.cssText='position:fixed;bottom:92px;right:24px;width:360px;height:500px;background:#fff;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.15);z-index:9998;display:none;flex-direction:column;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,sans-serif;';
  win.innerHTML='<div style="background:#6366f1;padding:16px 20px;color:#fff;"><div style="font-weight:700;font-size:16px;">Chat with us</div><div style="font-size:12px;opacity:.8;margin-top:2px;">We typically reply in minutes</div></div><div id="cd-msgs" style="flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:8px;"></div><div style="padding:12px;border-top:1px solid #e5e7eb;display:flex;gap:8px;"><input id="cd-input" type="text" placeholder="Type a message..." style="flex:1;border:1px solid #e5e7eb;border-radius:8px;padding:8px 12px;font-size:14px;outline:none;"/><button id="cd-send" style="background:#6366f1;color:#fff;border:none;border-radius:8px;padding:8px 16px;cursor:pointer;font-size:14px;font-weight:600;">Send</button></div><div id="cd-form" style="position:absolute;inset:0;background:#fff;display:flex;flex-direction:column;padding:28px;"><p style="font-size:18px;font-weight:700;color:#111827;margin:0 0 8px;">Hello!</p><p style="font-size:14px;color:#6b7280;margin:0 0 20px;">We\'d love to help. What\'s your name?</p><input id="cd-name" type="text" placeholder="Your name" style="border:1px solid #e5e7eb;border-radius:8px;padding:10px 14px;font-size:14px;outline:none;margin-bottom:12px;"/><button id="cd-start" style="background:#6366f1;color:#fff;border:none;border-radius:8px;padding:12px;cursor:pointer;font-size:15px;font-weight:600;">Start Chat</button></div>';
  document.body.appendChild(button);
  document.body.appendChild(win);
  var open=false,convId=null,socket=null;
  var vid='v_'+Math.random().toString(36).substr(2,12);
  button.onclick=function(){open=!open;win.style.display=open?'flex':'none';button.style.transform=open?'scale(.9)':'';};
  document.getElementById('cd-start').onclick=function(){
    var name=document.getElementById('cd-name').value.trim()||'Visitor';
    document.getElementById('cd-form').style.display='none';
    var s=document.createElement('script');
    s.src=serverUrl+'/socket.io/socket.io.js';
    s.onload=function(){
      socket=io(serverUrl);
      socket.on('conversation:started',function(c){convId=c.id;});
      socket.on('message:received',function(m){if(m.sender_type==='agent')addMsg(m.content,'agent');});
      socket.emit('visitor:start',{widgetKey:widgetKey,visitorId:vid,visitorName:name});
    };
    document.head.appendChild(s);
  };
  function send(){
    var inp=document.getElementById('cd-input');
    var txt=inp.value.trim();
    if(!txt||!convId)return;
    addMsg(txt,'visitor');
    inp.value='';
    socket.emit('message:send',{conversationId:convId,content:txt,senderType:'visitor',widgetKey:widgetKey});
  }
  document.getElementById('cd-send').onclick=send;
  document.getElementById('cd-input').onkeydown=function(e){if(e.key==='Enter')send();};
  function addMsg(text,who){
    var wrap=document.createElement('div');
    wrap.style.cssText='display:flex;'+(who==='visitor'?'justify-content:flex-end;':'justify-content:flex-start;');
    var b=document.createElement('div');
    b.style.cssText='max-width:240px;padding:8px 12px;border-radius:12px;font-size:14px;line-height:1.4;word-break:break-word;'+(who==='visitor'?'background:#6366f1;color:#fff;':'background:#f3f4f6;color:#111827;');
    b.textContent=text;
    wrap.appendChild(b);
    var msgs=document.getElementById('cd-msgs');
    msgs.appendChild(wrap);
    msgs.scrollTop=msgs.scrollHeight;
  }
})();`);
});

// ── Socket.io real-time chat ─────────────────────────────────────────────────
const agentSockets = new Map();

io.on('connection', (socket) => {
  socket.on('agent:join', (widgetKey) => {
    socket.join(`agent:${widgetKey}`);
    agentSockets.set(widgetKey, socket.id);
  });

  socket.on('visitor:start', ({ widgetKey, visitorId, visitorName }) => {
    const existing = db
      .prepare("SELECT * FROM conversations WHERE widget_key = ? AND visitor_id = ? AND status = 'open'")
      .get(widgetKey, visitorId);

    let conversation;
    if (existing) {
      conversation = existing;
    } else {
      const result = db
        .prepare(
          'INSERT INTO conversations (widget_key, visitor_id, visitor_name, status) VALUES (?, ?, ?, ?)'
        )
        .run(widgetKey, visitorId, visitorName || 'Visitor', 'open');
      conversation = db.prepare('SELECT * FROM conversations WHERE id = ?').get(result.lastInsertRowid);
    }

    socket.join(`chat:${conversation.id}`);
    socket.emit('conversation:started', conversation);
    io.to(`agent:${widgetKey}`).emit('visitor:connected', conversation);
  });

  socket.on('message:send', ({ conversationId, content, senderType, widgetKey }) => {
    if (!content || !conversationId) return;
    const result = db
      .prepare('INSERT INTO messages (conversation_id, sender_type, content) VALUES (?, ?, ?)')
      .run(conversationId, senderType, content);
    db.prepare('UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(conversationId);

    const message = {
      id: result.lastInsertRowid,
      conversation_id: conversationId,
      sender_type: senderType,
      content,
      created_at: new Date().toISOString(),
    };

    io.to(`chat:${conversationId}`).emit('message:received', message);
    if (widgetKey) {
      io.to(`agent:${widgetKey}`).emit('message:received', message);
    }
  });

  socket.on('agent:join:conversation', (conversationId) => {
    socket.join(`chat:${conversationId}`);
  });

  socket.on('disconnect', () => {
    for (const [key, sid] of agentSockets.entries()) {
      if (sid === socket.id) agentSockets.delete(key);
    }
  });
});

// ── Serve built frontend in production ──────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/dist/index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`ChatDesk running on http://localhost:${PORT}`);
});
