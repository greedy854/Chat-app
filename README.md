# ChatDesk — Live Chat SaaS

Turn website visitors into paying customers with real-time live chat.

## Quick Start

```bash
# 1. Install all dependencies
npm run install:all

# 2. Copy environment config
cp .env.example .env
# Edit .env — at minimum set JWT_SECRET

# 3. Run in development
npm run dev
# Backend: http://localhost:3001
# Frontend: http://localhost:5173
```

## LemonSqueezy Payments (no KVK / business registration needed)

LemonSqueezy acts as the **merchant of record** — they handle all tax and legal compliance. You only need an email address to sign up.

1. Create an account at [app.lemonsqueezy.com](https://app.lemonsqueezy.com)
2. Create a **Store** → note the Store ID
3. Create two **Products** with recurring pricing:
   - Starter: $29/month
   - Pro: $79/month
4. From each product, grab the **Variant ID**
5. Generate an **API key** in Settings → API
6. Set up a **Webhook** pointing to `https://yourdomain.com/api/webhook`
   - Events to listen: `subscription_created`, `order_created`
7. Fill in your `.env`:
   ```
   LEMONSQUEEZY_API_KEY=...
   LEMONSQUEEZY_WEBHOOK_SECRET=...
   LEMONSQUEEZY_STORE_ID=...
   LEMONSQUEEZY_STARTER_VARIANT_ID=...
   LEMONSQUEEZY_PRO_VARIANT_ID=...
   ```

## How to Embed the Widget

After signing up, go to **Widget Setup** in your dashboard and copy the one-line embed code onto your website.

## Production Deployment

```bash
# Build frontend
npm run build

# Start server (serves built frontend + API)
NODE_ENV=production node server.js
```

Recommended hosts: **Railway**, **Render**, **Fly.io** — all have free tiers.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React + Vite + Tailwind CSS |
| Backend | Node.js + Express |
| Real-time | Socket.io |
| Database | SQLite (via better-sqlite3) |
| Auth | JWT + bcrypt |
| Payments | LemonSqueezy |
