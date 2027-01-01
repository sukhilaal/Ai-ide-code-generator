import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Loader2,
  Globe,
  TerminalSquare,
  Layers,
  Code2,
  Zap,
  Lightbulb,
} from 'lucide-react';
import { loginWithGoogle } from '../store/authSlice.js';
import LoadingSplash from '../components/LoadingSplash.jsx';

const HERO_CARDS = [
  {
    id: 'calc',
    style: 'bg-white text-zinc-900',
    tag: 'HTML / CSS / JS',
    title: 'Modern Calculator',
    metric: '3 files',
    sub: 'Live Preview ready',
  },
  {
    id: 'dash',
    style: 'bg-zinc-950 text-white border border-white/10',
    tag: 'REACT + VITE',
    title: 'Analytics Dashboard',
    metric: '12 modules',
    sub: 'Charts & dark UI',
    accent: true,
  },
  {
    id: 'api',
    style: 'bg-[#1D7BD8]/90 text-white backdrop-blur-md border border-white/20',
    tag: 'NODE / EXPRESS',
    title: 'REST API Starter',
    metric: '8 routes',
    sub: 'Auth & MongoDB',
  },
  {
    id: 'ecom',
    style: 'bg-white text-zinc-900',
    tag: 'FULL-STACK',
    title: 'Storefront UI',
    metric: '18 files',
    sub: 'Cart & Checkout',
  },
  {
    id: 'notes',
    style: 'bg-[#D7FF5A] text-zinc-950',
    tag: 'PRODUCTIVITY',
    title: 'Markdown Studio',
    metric: '520k+',
    sub: 'Snippets generated',
  },
  {
    id: 'kanban',
    style: 'bg-zinc-950 text-white border border-white/10',
    tag: 'TAILWIND UI',
    title: 'Task Kanban Board',
    metric: '9 components',
    sub: 'Drag & drop ready',
    accent: true,
  },
];

const TRENDING_PROJECTS = [
  {
    name: 'Modern Calculator',
    stack: 'HTML · CSS · JS',
    desc: 'Responsive glassmorphic calculator with full keyboard support and instant preview.',
    badge: 'TRENDING #1',
    cardClass: 'bg-zinc-950 text-white border border-zinc-800',
    badgeClass: 'bg-[#D7FF5A] text-zinc-950',
  },
  {
    name: 'SaaS Analytics Suite',
    stack: 'React · Vite · Tailwind',
    desc: 'Executive KPI dashboard with clean charts, filters, and dark mode built in.',
    badge: 'POPULAR',
    cardClass: 'bg-[#0E74D1] text-white',
    badgeClass: 'bg-white/20 text-white',
  },
  {
    name: 'Task Kanban Workspace',
    stack: 'React · Redux · Motion',
    desc: 'Fluid project board with columns, tags, quick-add modals, and local persistence.',
    badge: 'NEW',
    cardClass: 'bg-[#D7FF5A] text-zinc-950',
    badgeClass: 'bg-zinc-950 text-white',
  },
  {
    name: 'Express Auth API',
    stack: 'Node.js · MongoDB · Redis',
    desc: 'Production-ready REST API with session caching, validation, and rate limits.',
    badge: 'BACKEND',
    cardClass: 'bg-[#F4F5F7] text-zinc-950 border border-zinc-200',
    badgeClass: 'bg-zinc-900 text-white',
  },
  {
    name: 'Markdown Notes Studio',
    stack: 'HTML · CSS · JS',
    desc: 'Split-pane live markdown editor with export, themes, and instant search.',
    badge: 'STATIC',
    cardClass: 'bg-white text-zinc-950 border border-zinc-200 shadow-sm',
    badgeClass: 'bg-[#0E74D1] text-white',
  },
  {
    name: 'Portfolio Landing Kit',
    stack: 'React · Tailwind v4',
    desc: 'Editorial developer portfolio with smooth scroll sections and project cards.',
    badge: 'DESIGN',
    cardClass: 'bg-zinc-900 text-white border border-zinc-800',
    badgeClass: 'bg-white/15 text-white',
  },
];

const TECH_MARQUEE = [
  'React 18',
  'Vite 6',
  'Tailwind CSS',
  'Monaco Editor',
  'Node.js',
  'Express',
  'MongoDB Atlas',
  'Upstash Redis',
  'Socket.IO',
  'OpenRouter',
  'Firebase Auth',
  'Razorpay',
];

const TYPING_PROMPTS = [
  'Build a modern calculator in HTML, CSS & JS',
  'Create a SaaS analytics dashboard',
  'Build a task kanban board with React',
  'Create an Express REST API with auth',
  'Build a markdown notes studio',
  'Create a developer portfolio landing page',
];

export default function LandingPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, signingIn, error } = useSelector((s) => s.auth);
  const [showSplash, setShowSplash] = useState(true);
  const [heroPrompt, setHeroPrompt] = useState('');
  const [promptIndex, setPromptIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    const current = TYPING_PROMPTS[promptIndex];
    let timeout;

    if (!deleting && charIndex < current.length) {
      timeout = setTimeout(() => setCharIndex((c) => c + 1), 48);
    } else if (!deleting && charIndex === current.length) {
      timeout = setTimeout(() => setDeleting(true), 1600);
    } else if (deleting && charIndex > 0) {
      timeout = setTimeout(() => setCharIndex((c) => c - 1), 24);
    } else {
      setDeleting(false);
      setPromptIndex((i) => (i + 1) % TYPING_PROMPTS.length);
    }

    return () => clearTimeout(timeout);
  }, [charIndex, deleting, promptIndex]);

  const typedPlaceholder = TYPING_PROMPTS[promptIndex].slice(0, charIndex);

  const handleLogin = async () => {
    const res = await dispatch(loginWithGoogle());
    if (loginWithGoogle.fulfilled.match(res)) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-white text-zinc-950 overflow-x-hidden">
      {showSplash && <LoadingSplash onFinish={() => setShowSplash(false)} />}
      {/* Outer white frame matching the reference */}
      <div className="p-2 sm:p-4 max-w-[1440px] mx-auto">
        {/* Atmospheric Sky-Blue Hero Card */}
        <section
          className="relative rounded-[28px] overflow-hidden text-white min-h-[650px] sm:min-h-[720px] flex flex-col justify-between shadow-sm"
          style={{
            background:
              'radial-gradient(ellipse 80% 50% at 50% 92%, rgba(255,255,255,0.92) 0%, rgba(154,214,255,0.72) 28%, rgba(22,138,224,0.0) 65%), radial-gradient(circle at 18% 78%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 42%), radial-gradient(circle at 82% 76%, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 44%), linear-gradient(180deg, #065AA6 0%, #0C75CC 42%, #2B9EEB 76%, #B4E1FF 100%)',
          }}
        >
          {/* Minimal Navigation Bar */}
          <header className="relative z-10 h-20 px-6 sm:px-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white text-[#065AA6] flex items-center justify-center font-extrabold text-sm tracking-tighter">
                <Code2 className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="font-semibold text-[15px] tracking-tight">Your Ai-IDE</span>
            </div>

            <nav className="hidden md:flex items-center gap-8 text-[11px] font-medium tracking-[0.12em] uppercase text-white/90">
              <a href="#top" className="hover:text-white transition">Home</a>
              <a href="#trending" className="hover:text-white transition">Trending</a>
              <a href="#platform" className="hover:text-white transition">Platform</a>
              <a href="#metrics" className="hover:text-white transition">Metrics</a>
            </nav>

            <button
              onClick={handleLogin}
              disabled={signingIn}
              className="px-5 py-2.5 rounded-full bg-[#D7FF5A] hover:bg-[#c8f542] text-zinc-950 text-[11px] font-bold tracking-[0.06em] uppercase transition flex items-center gap-2 disabled:opacity-70 cursor-pointer"
              type="button"
            >
              {signingIn && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Launch IDE
            </button>
          </header>

          {/* Hero Copy */}
          <div id="top" className="relative z-10 px-6 text-center max-w-3xl mx-auto pt-4 sm:pt-6">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="text-[40px] sm:text-[62px] font-semibold tracking-[-0.035em] leading-[1.06]"
            >
              Building the future with
              <br />
              <span className="font-normal">AI and code</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="mt-5 text-[14px] sm:text-[15px] text-white/85 max-w-md mx-auto leading-relaxed font-normal"
            >
              Write, generate, preview, and ship full-stack projects from a fast browser workspace built for modern engineers.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14 }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <a
                href="#trending"
                className="px-6 py-3 rounded-full bg-zinc-950/35 hover:bg-zinc-950/50 border border-white/25 backdrop-blur-sm text-white text-[11px] font-bold tracking-[0.08em] uppercase transition"
              >
                Explore Projects
              </a>
              <button
                onClick={handleLogin}
                disabled={signingIn}
                className="pl-6 pr-2 py-1.5 rounded-full bg-[#D7FF5A] hover:bg-[#c8f542] text-zinc-950 text-[11px] font-bold tracking-[0.08em] uppercase transition flex items-center gap-3 cursor-pointer disabled:opacity-70"
                type="button"
              >
                <span>Get Started</span>
                <span className="w-8 h-8 rounded-full bg-zinc-950 text-[#D7FF5A] flex items-center justify-center">
                  {signingIn ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                </span>
              </button>
            </motion.div>

            {error && (
              <p className="mt-4 text-xs text-white bg-red-600/80 rounded-full px-4 py-1.5 inline-block">
                {error}
              </p>
            )}
          </div>

          {/* Horizontally Scrolling Floating Showcase Cards */}
          <div className="relative z-10 mt-12 pb-6 overflow-hidden">
            <div className="animate-marquee gap-4 px-4">
              {[...HERO_CARDS, ...HERO_CARDS].map((card, i) => (
                <div
                  key={`${card.id}-${i}`}
                  onClick={handleLogin}
                  className={`w-[210px] sm:w-[235px] h-[165px] sm:h-[180px] rounded-2xl p-5 flex flex-col justify-between shadow-xl shadow-sky-900/15 cursor-pointer hover:-translate-y-1.5 transition-transform duration-300 shrink-0 ${card.style}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-[0.1em] uppercase opacity-70">
                      {card.tag}
                    </span>
                    <ArrowUpRight className="w-4 h-4 opacity-50" />
                  </div>
                  <div>
                    <div className="text-[13px] font-medium opacity-80">{card.title}</div>
                    <div className="mt-1 text-[28px] font-bold tracking-[-0.03em] leading-none">
                      {card.metric}
                    </div>
                    <div className="mt-1.5 text-[11px] opacity-65">{card.sub}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive typing prompt box replacing fake rating */}
            <div className="mt-7 px-4 flex justify-center">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleLogin();
                }}
                className="w-full max-w-xl flex items-center gap-2 rounded-full bg-white/95 text-zinc-900 p-1.5 pl-5 shadow-xl shadow-sky-900/15 border border-white"
              >
                <div className="relative flex-1 min-w-0">
                  <input
                    value={heroPrompt}
                    onChange={(e) => setHeroPrompt(e.target.value)}
                    className="w-full bg-transparent py-2 text-xs sm:text-sm font-medium text-zinc-900 outline-none relative z-10"
                    aria-label="Describe a project to build"
                  />
                  {!heroPrompt && (
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-xs sm:text-sm font-mono text-zinc-500 truncate max-w-full">
                      {typedPlaceholder}
                      <span className="ml-0.5 inline-block w-[2px] h-4 bg-zinc-900 animate-pulse" />
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={signingIn}
                  className="pl-4 pr-1.5 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] font-bold tracking-[0.06em] uppercase transition flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-70"
                >
                  <span>Build</span>
                  <span className="w-6 h-6 rounded-full bg-[#D7FF5A] text-zinc-950 flex items-center justify-center">
                    {signingIn ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>

      {/* Monochrome Tech Stack Marquee */}
      <div className="py-7 border-b border-zinc-100 overflow-hidden bg-white">
        <div className="animate-marquee-slow items-center gap-12 px-6">
          {[...TECH_MARQUEE, ...TECH_MARQUEE].map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex items-center gap-2.5 text-zinc-400 hover:text-zinc-700 transition shrink-0 select-none"
            >
              <span className="w-5 h-5 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center">
                <Globe className="w-3 h-3 text-zinc-500" />
              </span>
              <span className="text-[15px] font-semibold tracking-[-0.02em]">{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Editorial Statement Section (matching reference typography) */}
      <section id="platform" className="max-w-5xl mx-auto px-6 pt-20 pb-14 text-center">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-5">
          • Platform
        </div>
        <h2 className="text-[32px] sm:text-[50px] font-semibold tracking-[-0.035em] leading-[1.12] text-zinc-950">
          A modern cloud editor
          <br />
          dedicated to building{' '}
          <span className="inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#3BB2F9] text-white align-middle mx-1">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>{' '}
          smarter
          <br />
          <span className="text-zinc-400 font-medium">
            and{' '}
            <span className="inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#D7FF5A] text-zinc-950 align-middle mx-1">
              <Lightbulb className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>{' '}
            more adaptive
          </span>
        </h2>
      </section>

      {/* Meaningful Core Workflow Bento Grid */}
      <section id="metrics" className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Sky-Blue Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#0B6BC4] to-[#3CA9F4] text-white p-6 flex flex-col justify-between min-h-[290px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.08em] uppercase opacity-90">
                01 · File Structure
              </span>
              <span className="w-9 h-9 rounded-full bg-white text-zinc-950 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </span>
            </div>
            <div className="bg-white text-zinc-950 rounded-2xl p-5 mt-10">
              <h3 className="text-lg font-bold tracking-[-0.02em] leading-snug">
                Real folders, not chat dumps
              </h3>
              <p className="mt-2 text-xs text-zinc-600 leading-relaxed">
                Every prompt creates organized frontend and backend files directly inside your project Explorer with clean VS Code-style icons.
              </p>
            </div>
          </div>

          {/* Light Gray Card */}
          <div className="rounded-3xl bg-[#F4F5F7] text-zinc-950 p-6 flex flex-col justify-between min-h-[290px]">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-500">
                02 · Editor &amp; Preview
              </div>
              <h3 className="mt-3 text-2xl font-semibold tracking-[-0.03em] leading-tight">
                Edit, save, and run in one click
              </h3>
            </div>
            <div className="mt-8">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-8 h-8 rounded-full bg-zinc-900 text-white text-[10px] font-bold flex items-center justify-center">
                  H5
                </span>
                <span className="w-8 h-8 rounded-full bg-[#1572B6] text-white text-[10px] font-bold flex items-center justify-center -ml-3 border-2 border-[#F4F5F7]">
                  C3
                </span>
                <span className="w-8 h-8 rounded-full bg-[#F7DF1E] text-zinc-950 text-[10px] font-bold flex items-center justify-center -ml-3 border-2 border-[#F4F5F7]">
                  JS
                </span>
                <span className="w-8 h-8 rounded-full bg-[#065AA6] text-white text-[10px] font-bold flex items-center justify-center -ml-3 border-2 border-[#F4F5F7]">
                  TS
                </span>
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Multi-tab Monaco editor with unsaved indicators, Ctrl/Cmd+S save, and instant sandboxed HTML/CSS/JS live preview.
              </p>
            </div>
          </div>

          {/* Electric Lime + Black Stacked Card */}
          <div className="flex flex-col gap-4 min-h-[290px]">
            <div className="flex-1 rounded-3xl bg-[#D7FF5A] text-zinc-950 p-6 flex flex-col justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-800">
                03 · Cloud Terminal
              </div>
              <div>
                <h3 className="text-2xl font-bold tracking-[-0.03em] leading-tight">
                  Built-in interactive shell
                </h3>
                <p className="mt-2 text-xs text-zinc-800 leading-relaxed">
                  Sync your workspace from MongoDB and run Node, React, or Vite projects right inside your browser.
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-zinc-950 text-white px-6 py-4 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">Zero local setup required</span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#D7FF5A]">
                Ready
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Horizontally Scrolling Trending Projects Band */}
      <section id="trending" className="py-16 bg-[#FAFAFB] border-y border-zinc-100 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-2">
              • Trending Projects
            </div>
            <h2 className="text-[28px] sm:text-[38px] font-semibold tracking-[-0.035em] leading-tight text-zinc-950">
              Start fast with trending builds
            </h2>
          </div>
          <button
            onClick={handleLogin}
            disabled={signingIn}
            className="pl-5 pr-1.5 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] font-bold tracking-[0.06em] uppercase transition flex items-center gap-2.5 cursor-pointer"
            type="button"
          >
            <span>Open Workspace</span>
            <span className="w-7 h-7 rounded-full bg-[#D7FF5A] text-zinc-950 flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        <div className="animate-marquee gap-5 px-6">
          {[...TRENDING_PROJECTS, ...TRENDING_PROJECTS].map((proj, idx) => (
            <div
              key={`${proj.name}-${idx}`}
              onClick={handleLogin}
              className={`w-[300px] sm:w-[340px] rounded-3xl p-6 flex flex-col justify-between min-h-[200px] cursor-pointer hover:-translate-y-1 transition-transform duration-300 shrink-0 ${proj.cardClass}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-[0.08em] uppercase ${proj.badgeClass}`}
                  >
                    {proj.badge}
                  </span>
                  <ArrowUpRight className="w-4 h-4 opacity-60" />
                </div>
                <h3 className="mt-5 text-[20px] font-semibold tracking-[-0.025em]">
                  {proj.name}
                </h3>
                <p className="mt-2 text-xs opacity-75 leading-relaxed">{proj.desc}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-current/10 flex items-center justify-between text-[11px] font-medium opacity-75">
                <span className="flex items-center gap-1.5">
                  <TerminalSquare className="w-3.5 h-3.5" /> {proj.stack}
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3" /> Launch
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
        <div className="flex items-center gap-2 font-semibold text-zinc-900">
          <Code2 className="w-4 h-4 text-[#0B6BC4]" />
          <span>Your Ai-IDE</span>
        </div>
        <div>Secured with Firebase Auth, Redis Sessions &amp; MongoDB Atlas.</div>
      </footer>
    </div>
  );
}
