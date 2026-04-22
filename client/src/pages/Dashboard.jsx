import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';

const api = (path, token) => ({
  get: () => axios.get(path, { headers: { Authorization: `Bearer ${token}` } }),
  post: (data) => axios.post(path, data, { headers: { Authorization: `Bearer ${token}` } }),
});

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [tab, setTab] = useState('chats');
  const [copied, setCopied] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) { navigate('/login'); return; }

    if (searchParams.get('upgraded') === 'true') {
      window.history.replaceState({}, '', '/dashboard');
    }

    let socket;
    (async () => {
      try {
        const [{ data: u }, { data: convs }] = await Promise.all([
          api('/api/user', token).get(),
          api('/api/conversations', token).get(),
        ]);
        setUser(u);
        setConversations(convs);

        socket = io(window.location.origin);
        socketRef.current = socket;
        socket.emit('agent:join', u.widget_key);

        socket.on('visitor:connected', (conv) => {
          setConversations((prev) => (prev.find((c) => c.id === conv.id) ? prev : [conv, ...prev]));
        });

        socket.on('message:received', (msg) => {
          setMessages((prev) => (prev.find((m) => m.id === msg.id) ? prev : [...prev, msg]));
          setConversations((prev) =>
            prev.map((c) => (c.id === msg.conversation_id ? { ...c, updated_at: msg.created_at } : c))
          );
        });
      } catch (err) {
        if (err.response?.status === 401) navigate('/login');
      }
    })();

    return () => socket?.disconnect();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const openConversation = async (conv) => {
    setActiveConv(conv);
    socketRef.current?.emit('agent:join:conversation', conv.id);
    const { data } = await api(`/api/conversations/${conv.id}/messages`, token).get();
    setMessages(data);
  };

  const sendMessage = () => {
    if (!newMsg.trim() || !activeConv) return;
    socketRef.current?.emit('message:send', {
      conversationId: activeConv.id,
      content: newMsg.trim(),
      senderType: 'agent',
    });
    setNewMsg('');
  };

  const handleUpgrade = async (plan) => {
    setUpgrading(true);
    try {
      const { data } = await api('/api/checkout', token).post({ plan });
      window.location.href = data.url;
    } catch (err) {
      alert(err.response?.data?.error || 'Payments not configured. Add your LEMONSQUEEZY_API_KEY to .env');
      setUpgrading(false);
    }
  };

  const copyEmbed = () => {
    if (!user) return;
    const code = `<script src="${window.location.origin}/widget.js" data-key="${user.widget_key}"><\/script>`;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const logout = () => { localStorage.removeItem('token'); navigate('/login'); };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex items-center gap-3 text-gray-500">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          Loading your dashboard…
        </div>
      </div>
    );
  }

  const embedCode = `<script src="${window.location.origin}/widget.js" data-key="${user.widget_key}"><\/script>`;

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-hidden h-screen">
      {/* ── Sidebar ── */}
      <aside className="w-60 bg-white border-r border-gray-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
              </svg>
            </div>
            <span className="font-bold text-gray-900">ChatDesk</span>
          </div>
        </div>

        <nav className="flex-1 p-3">
          {[
            { id: 'chats', label: 'Conversations', icon: '💬' },
            { id: 'embed', label: 'Widget Setup', icon: '🔧' },
            { id: 'billing', label: 'Billing', icon: '💳' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm font-medium mb-1 transition-colors ${
                tab === item.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-700 font-bold text-sm shrink-0">
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
              <p className="text-xs text-gray-400 capitalize">{user.plan} plan</p>
            </div>
          </div>
          <button onClick={logout} className="text-xs text-gray-400 hover:text-gray-700 transition-colors">
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex overflow-hidden">
        {tab === 'chats' && (
          <>
            {/* Conversations list */}
            <div className="w-72 bg-white border-r border-gray-200 flex flex-col shrink-0">
              <div className="p-4 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">Conversations</h2>
                <p className="text-xs text-gray-400 mt-0.5">{conversations.length} total</p>
              </div>
              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-3xl mb-3">💬</p>
                    <p className="text-sm font-medium text-gray-700">No conversations yet</p>
                    <p className="text-xs text-gray-400 mt-1">Set up your widget to start receiving chats</p>
                    <button
                      onClick={() => setTab('embed')}
                      className="mt-4 text-xs text-indigo-600 hover:underline"
                    >
                      Set up widget →
                    </button>
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => openConversation(conv)}
                      className={`w-full p-4 text-left border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                        activeConv?.id === conv.id ? 'bg-indigo-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-gray-900 text-sm truncate">{conv.visitor_name}</p>
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded-full ml-2 shrink-0 ${
                            conv.status === 'open'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {conv.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        {new Date(conv.updated_at).toLocaleString()}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Chat window */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {activeConv ? (
                <>
                  <div className="p-4 bg-white border-b border-gray-200 shrink-0">
                    <h3 className="font-semibold text-gray-900">{activeConv.visitor_name}</h3>
                    <p className="text-xs text-gray-400">
                      Started {new Date(activeConv.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender_type === 'agent' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            msg.sender_type === 'agent'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white border border-gray-200 text-gray-900'
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    <div ref={bottomRef} />
                  </div>
                  <div className="p-4 bg-white border-t border-gray-200 shrink-0">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newMsg}
                        onChange={(e) => setNewMsg(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                        placeholder="Type a message…"
                        className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        onClick={sendMessage}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-center p-8">
                  <div>
                    <p className="text-5xl mb-4">👈</p>
                    <p className="text-lg font-semibold text-gray-700">Select a conversation</p>
                    <p className="text-sm text-gray-400 mt-2">Choose one from the list to start chatting</p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'embed' && (
          <div className="flex-1 overflow-y-auto p-8">
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Widget Setup</h2>
              <p className="text-gray-500 mb-8 text-sm">Add the code below to your website to start receiving chats.</p>

              <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
                <h3 className="font-semibold text-gray-900 mb-3">Your Widget Key</h3>
                <code className="block bg-gray-100 text-indigo-700 font-mono text-sm px-4 py-3 rounded-lg break-all">
                  {user.widget_key}
                </code>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
                <h3 className="font-semibold text-gray-900 mb-2">Installation Code</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Paste this before the closing{' '}
                  <code className="bg-gray-100 px-1 rounded text-xs">&lt;/body&gt;</code> tag on every page.
                </p>
                <div className="relative bg-gray-900 rounded-xl p-4">
                  <pre className="text-green-400 font-mono text-sm overflow-x-auto whitespace-pre-wrap break-all">
                    {embedCode}
                  </pre>
                  <button
                    onClick={copyEmbed}
                    className="absolute top-3 right-3 bg-gray-700 hover:bg-gray-600 text-white text-xs px-3 py-1.5 rounded-lg transition-colors"
                  >
                    {copied ? '✓ Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="bg-indigo-50 rounded-xl p-6">
                <h3 className="font-semibold text-indigo-900 mb-2">How it works</h3>
                <p className="text-sm text-indigo-700 leading-relaxed">
                  The widget appears as a chat button in the bottom-right corner of your website. When a visitor
                  clicks it, they can start a conversation with you in real-time. You'll see it appear here in the
                  Conversations tab instantly.
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'billing' && (
          <div className="flex-1 overflow-y-auto p-8">
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Billing & Plan</h2>
              <p className="text-gray-500 mb-8 text-sm">Manage your subscription and upgrade your plan.</p>

              <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 capitalize">{user.plan} Plan</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {user.plan === 'free'
                        ? 'Free forever with 100 chats/month'
                        : user.plan === 'starter'
                        ? '$29/month — unlimited chats, 1 agent'
                        : '$79/month — unlimited chats, 5 agents'}
                    </p>
                  </div>
                  {user.plan === 'free' && (
                    <span className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1.5 rounded-full">
                      Free
                    </span>
                  )}
                </div>
              </div>

              {user.plan === 'free' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    {
                      plan: 'starter',
                      name: 'Starter',
                      price: '$29/mo',
                      features: ['1 agent', 'Unlimited chats', 'Custom branding', '90-day history'],
                    },
                    {
                      plan: 'pro',
                      name: 'Pro',
                      price: '$79/mo',
                      features: ['5 agents', 'Unlimited chats', 'Priority support', 'Full analytics'],
                    },
                  ].map((p) => (
                    <div key={p.plan} className="bg-white rounded-xl border border-gray-200 p-6">
                      <p className="font-bold text-gray-900 text-lg">{p.name}</p>
                      <p className="text-2xl font-extrabold text-indigo-600 mb-4">{p.price}</p>
                      <ul className="space-y-1.5 mb-6">
                        {p.features.map((f) => (
                          <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                            <span className="text-indigo-500">✓</span> {f}
                          </li>
                        ))}
                      </ul>
                      <button
                        onClick={() => handleUpgrade(p.plan)}
                        disabled={upgrading}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl transition-colors"
                      >
                        {upgrading ? 'Redirecting…' : `Upgrade to ${p.name}`}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {user.plan !== 'free' && (
                <div className="bg-green-50 rounded-xl p-6 border border-green-100">
                  <p className="text-green-800 font-semibold">You're on a paid plan</p>
                  <p className="text-green-700 text-sm mt-1">
                    To manage or cancel your subscription, contact support.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
