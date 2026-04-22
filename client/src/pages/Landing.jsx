import { Link } from 'react-router-dom';

const FEATURES = [
  { icon: '⚡', title: 'Instant Setup', desc: 'Paste one line of code and go live in under 5 minutes. Works with any website platform.' },
  { icon: '💬', title: 'Real-time Chat', desc: 'Chat with visitors the moment they need help. Never lose a sale to an unanswered question.' },
  { icon: '📊', title: 'Chat Analytics', desc: 'Track conversations, response times, and satisfaction to continuously improve support.' },
  { icon: '🔔', title: 'Live Notifications', desc: 'Get notified the second a visitor starts chatting so you never miss an opportunity.' },
  { icon: '📱', title: 'Mobile Ready', desc: 'Manage chats from anywhere. The dashboard works perfectly on desktop and mobile.' },
  { icon: '🔒', title: 'Secure & Private', desc: 'All conversations are encrypted. Your customer data stays safe.' },
];

const STEPS = [
  { n: '1', title: 'Create your account', desc: 'Sign up free in seconds. No credit card required.' },
  { n: '2', title: 'Install the widget', desc: 'Copy one snippet and paste it into your website before </body>.' },
  { n: '3', title: 'Start chatting', desc: 'Visitors see your widget and can reach you instantly. Watch revenue grow.' },
];

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    desc: 'Perfect to get started',
    features: ['1 agent', '100 chats / month', 'Chat widget', '7-day history'],
    cta: 'Get Started Free',
    highlight: false,
  },
  {
    name: 'Starter',
    price: '$29',
    desc: 'For growing businesses',
    features: ['1 agent', 'Unlimited chats', 'Custom branding', '90-day history', 'Email support'],
    cta: 'Start Free Trial',
    highlight: true,
    badge: 'Most Popular',
  },
  {
    name: 'Pro',
    price: '$79',
    desc: 'For scaling teams',
    features: ['5 agents', 'Unlimited chats', 'Custom branding', 'Full history', 'Priority support', 'Analytics'],
    cta: 'Start Free Trial',
    highlight: false,
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo />
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#features" className="hover:text-gray-900 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-gray-900 transition-colors">How it works</a>
            <a href="#pricing" className="hover:text-gray-900 transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 hidden sm:block">
              Sign in
            </Link>
            <Link to="/register" className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="bg-gradient-to-b from-indigo-50 via-white to-white pt-20 pb-28 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-indigo-100 text-indigo-700 px-4 py-1.5 rounded-full text-sm font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            Live on 500+ websites today
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold leading-tight tracking-tight mb-6">
            Turn website visitors into<br />
            <span className="text-indigo-600">paying customers</span>
          </h1>
          <p className="text-xl text-gray-500 mb-10 max-w-xl mx-auto leading-relaxed">
            Add live chat to your website in 5 minutes. Answer questions instantly and watch your conversions climb.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-xl text-lg font-semibold shadow-lg shadow-indigo-200 transition-all hover:-translate-y-0.5"
            >
              Start Free — No card needed
            </Link>
            <a
              href="#pricing"
              className="bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-700 px-8 py-4 rounded-xl text-lg font-semibold transition-colors"
            >
              View Pricing →
            </a>
          </div>
          <p className="text-sm text-gray-400 mt-5">14-day free trial · Cancel anytime · No lock-in</p>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <SectionHeader
            title="Everything you need to support customers"
            sub="Simple, powerful, and built for growing businesses."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-14">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-gray-50 hover:bg-indigo-50 rounded-2xl p-6 transition-colors">
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="py-24 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <SectionHeader title="Up and running in 3 steps" sub="No developers needed." />
          <div className="grid md:grid-cols-3 gap-10 mt-14">
            {STEPS.map((s) => (
              <div key={s.n} className="text-center">
                <div className="w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-5">
                  {s.n}
                </div>
                <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <SectionHeader title="Simple, transparent pricing" sub="Start free. Upgrade when you're ready." />
          <div className="grid md:grid-cols-3 gap-8 mt-14 items-center">
            {PLANS.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl p-8 ${
                  p.highlight
                    ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-200 scale-105'
                    : 'bg-gray-50'
                }`}
              >
                {p.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-amber-900 text-xs font-bold px-3 py-1 rounded-full">
                    {p.badge}
                  </span>
                )}
                <p className={`font-semibold mb-1 ${p.highlight ? 'text-indigo-200' : 'text-gray-500'}`}>
                  {p.name}
                </p>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-4xl font-extrabold">{p.price}</span>
                  <span className={p.highlight ? 'text-indigo-300' : 'text-gray-400'}>/mo</span>
                </div>
                <p className={`text-sm mb-6 ${p.highlight ? 'text-indigo-200' : 'text-gray-500'}`}>{p.desc}</p>
                <ul className="space-y-2.5 mb-8">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <span className={p.highlight ? 'text-indigo-200' : 'text-indigo-500'}>✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`block text-center py-3 rounded-xl font-semibold transition-colors ${
                    p.highlight
                      ? 'bg-white text-indigo-600 hover:bg-indigo-50'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-24 px-4 bg-indigo-600 text-white text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-4xl font-extrabold mb-4">Ready to grow your business?</h2>
          <p className="text-indigo-100 text-lg mb-10">
            Join thousands of businesses using ChatDesk to convert visitors into customers.
          </p>
          <Link
            to="/register"
            className="bg-white text-indigo-600 font-bold px-8 py-4 rounded-xl text-lg hover:bg-indigo-50 transition-colors"
          >
            Start Your Free Trial →
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-12 px-4 border-t border-gray-100">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-gray-500">
          <Logo />
          <p>© {new Date().getFullYear()} ChatDesk. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-gray-900">Privacy</a>
            <a href="#" className="hover:text-gray-900">Terms</a>
            <a href="#" className="hover:text-gray-900">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
          <path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h2a2 2 0 002-2V9a2 2 0 00-2-2h-1z" />
        </svg>
      </div>
      <span className="text-lg font-bold text-gray-900">ChatDesk</span>
    </div>
  );
}

function SectionHeader({ title, sub }) {
  return (
    <div className="text-center">
      <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">{title}</h2>
      <p className="text-gray-500 text-lg max-w-xl mx-auto">{sub}</p>
    </div>
  );
}
