import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Loader2,
  Moon,
  Sun,
  TerminalSquare,
  FolderTree,
  Play,
  Code2,
} from 'lucide-react';
import { loginWithGoogle } from '../store/authSlice.js';
import { toggleTheme } from '../store/uiSlice.js';
import { AnimatedCodeLogo } from '../components/AnimatedCodeLogo.jsx';
import { CodeSplash } from '../components/CodeSplash.jsx';

const TRENDING_PROJECTS = [
  {
    name: 'Modern Calculator',
    stack: 'HTML · CSS · JS',
    desc: 'Responsive interface with keyboard input and live instant preview.',
    label: 'Trending',
  },
  {
    name: 'Analytics Dashboard',
    stack: 'React · Vite · Tailwind',
    desc: 'Clean KPI panels, dark workspace styling, and modular components.',
    label: 'Popular',
  },
  {
    name: 'Task Kanban Board',
    stack: 'React · Redux · Motion',
    desc: 'Organize columns, cards, and priorities with smooth drag transitions.',
    label: 'Featured',
  },
  {
    name: 'Express REST API',
    stack: 'Node.js · MongoDB · Redis',
    desc: 'Structured backend routes, session caching, and clean error handling.',
    label: 'Backend',
  },
  {
    name: 'Markdown Notes Studio',
    stack: 'HTML · CSS · JS',
    desc: 'Fast split-pane editor with instant preview and clean typography.',
    label: 'Static',
  },
  {
    name: 'Portfolio Landing Kit',
    stack: 'React · Tailwind',
    desc: 'Editorial developer showcase with smooth scrolling project cards.',
    label: 'Design',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Describe your app',
    desc: 'Type a plain-English idea inside your workspace Agent panel.',
    icon: TerminalSquare,
  },
  {
    step: '02',
    title: 'Real folders generated',
    desc: 'Separate frontend and backend files appear live inside the explorer.',
    icon: FolderTree,
  },
  {
    step: '03',
    title: 'Hit Run & preview',
    desc: 'Edit in Monaco, save, and launch your project in one click.',
    icon: Play,
  },
];

export default function LandingPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, signingIn, error } = useSelector((s) => s.auth);
  const theme = useSelector((s) => s.ui.theme);
  const [showSplash, setShowSplash] = useState(true);
  const [promptIdea, setPromptIdea] = useState('');

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  const handleLogin = async () => {
    const res = await dispatch(loginWithGoogle());
    if (loginWithGoogle.fulfilled.match(res)) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] dark:bg-[#071b1e] text-[#0E4D52] dark:text-white transition-colors">
      {showSplash && <CodeSplash onFinish={() => setShowSplash(false)} />}

      {/* Floating Curvy Transparent Glass Navbar */}
      <div className="sticky top-4 z-40 px-4 max-w-6xl mx-auto">
        <header className="h-14 px-4 sm:px-6 rounded-full bg-gradient-to-r from-[#0E4D52]/85 via-[#15686F]/80 to-[#083438]/85 backdrop-blur-xl border border-white/15 shadow-lg flex items-center justify-between gap-3 text-white">
          <AnimatedCodeLogo size="sm" />

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-white/85">
            <a href="#top" className="hover:text-white transition">Home</a>
            <a href="#trending" className="hover:text-white transition">Trending Projects</a>
            <a href="#workflow" className="hover:text-white transition">How It Works</a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => dispatch(toggleTheme())}
              className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title="Toggle Dark / Light Mode"
              type="button"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={handleLogin}
              disabled={signingIn}
              className="btn-red-beam px-4 py-1.5 rounded-full text-xs font-semibold text-white border border-white/25 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
              style={{ '--beam-bg': '#78C81E' }}
              type="button"
            >
              {signingIn && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Sign In
            </button>
          </div>
        </header>
      </div>

      {/* Floating Rounded Glass Hero Container */}
      <section id="top" className="max-w-6xl mx-auto px-4 pt-8 pb-16">
        <div className="rounded-[2.75rem] overflow-hidden border border-white/15 shadow-2xl grid grid-cols-1 lg:grid-cols-12 bg-[#0E4D52]">
          {/* Left Deep Ocean Teal Hero Panel */}
          <div className="lg:col-span-7 p-8 sm:p-14 flex flex-col justify-between relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-30"
              style={{ background: '#15686F' }}
            />

            <div className="relative z-10">
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="font-display glass-ray-text text-6xl sm:text-7xl leading-[1.02] tracking-wide text-white"
              >
                Build
                <br />
                Your
                <br />
                Code
              </motion.h1>

              <p className="mt-6 text-sm sm:text-base text-white/85 max-w-md leading-relaxed">
                A calm, fast browser workspace where your ideas turn into organized frontend and backend files ready to edit, preview, and run.
              </p>
            </div>

            {/* Horizontal Interactive Quick-Start Bar */}
            <div className="relative z-10 mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-[#083438]/85 p-2 rounded-2xl sm:rounded-full border border-white/15 backdrop-blur-md">
              <input
                value={promptIdea}
                onChange={(e) => setPromptIdea(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                placeholder="Describe what you want to build..."
                className="flex-1 bg-transparent px-4 py-2 text-xs sm:text-sm text-white placeholder:text-white/50 outline-none"
              />
              <button
                onClick={handleLogin}
                disabled={signingIn}
                className="btn-red-beam px-5 py-2.5 rounded-full text-xs font-semibold text-white transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-70"
                style={{ '--beam-bg': '#78C81E' }}
                type="button"
              >
                {signingIn ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <>
                    Start Now <ArrowUpRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>

            {error && (
              <p className="mt-3 text-xs text-white bg-red-600/80 rounded-full px-4 py-1.5 inline-block self-start">
                {error}
              </p>
            )}
          </div>

          {/* Right Golden Amber Curved Accent Panel */}
          <div className="lg:col-span-5 bg-[#F5A623] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between text-[#0E4D52]">
              <span className="font-hand text-sm font-bold tracking-wide">Live Workspace</span>
              <span className="w-9 h-9 rounded-full bg-[#0E4D52] text-white flex items-center justify-center">
                <Code2 className="w-4 h-4" />
              </span>
            </div>

            {/* Clean minimal code preview card */}
            <div className="my-8 rounded-2xl bg-[#083438] text-white p-5 border border-[#0E4D52]/30 shadow-xl font-mono text-xs leading-relaxed">
              <div className="flex items-center gap-1.5 mb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F5A623]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#78C81E]" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/30" />
                <span className="ml-2 text-[10px] text-white/60">frontend/index.html</span>
              </div>
              <div className="text-white/90">&lt;div class=&quot;app&quot;&gt;</div>
              <div className="pl-4 text-[#FDE68A]">&lt;h1&gt;Hello, CloudIDE&lt;/h1&gt;</div>
              <div className="pl-4 text-white/75">&lt;button&gt;Run Now&lt;/button&gt;</div>
              <div className="text-white/90">&lt;/div&gt;</div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#0E4D52] leading-snug">
                Edit, save &amp; preview static or full-stack builds effortlessly.
              </p>
              <button
                onClick={handleLogin}
                disabled={signingIn}
                className="px-4 py-2 rounded-full bg-[#0E4D52] hover:bg-[#083438] text-white text-xs font-semibold transition shrink-0 cursor-pointer"
                type="button"
              >
                Open IDE
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Projects — Deep Ocean Teal with Horizontal Scroll + White Beam Hover */}
      <section id="trending" className="bg-[#0E4D52] py-20 overflow-hidden text-white">
        <div className="max-w-6xl mx-auto px-6 mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl tracking-wide text-white">
              Trending Projects
            </h2>
            <p className="mt-2 text-sm text-white/80">
              Explore clean starter builds crafted directly inside the workspace.
            </p>
          </div>
          <button
            onClick={handleLogin}
            className="btn-red-beam px-5 py-2 rounded-full text-xs font-semibold text-white border border-white/25 transition flex items-center gap-1.5 cursor-pointer"
            style={{ '--beam-bg': '#083438' }}
            type="button"
          >
            Open Dashboard <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="animate-marquee gap-5 px-6">
          {[...TRENDING_PROJECTS, ...TRENDING_PROJECTS].map((proj, idx) => (
            <div
              key={`${proj.name}-${idx}`}
              onClick={handleLogin}
              className="card-white-beam w-[290px] sm:w-[330px] rounded-3xl p-6 flex flex-col justify-between min-h-[205px] cursor-pointer shrink-0 transition-transform duration-300 hover:-translate-y-1 border border-white/10"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FDE68A]">
                    {proj.label}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-white/60" />
                </div>
                <h3 className="font-display text-3xl tracking-wide text-white mt-4">
                  {proj.name}
                </h3>
                <p className="mt-2 text-xs text-white/75 leading-relaxed">{proj.desc}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-white/10 text-[11px] font-medium text-white/70">
                {proj.stack}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Simple Workflow Steps — Cream Light / Deep Dark Canvas */}
      <section
        id="workflow"
        className="max-w-6xl mx-auto px-6 py-20"
      >
        <div className="text-center mb-12">
          <h2 className="font-display text-4xl sm:text-5xl tracking-wide text-[#0E4D52] dark:text-white">
            Easy Steps To Ship
          </h2>
          <p className="mt-2 text-sm text-[#0E4D52]/75 dark:text-white/70">
            Three calm steps from idea to working application.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {WORKFLOW_STEPS.map(({ step, title, desc, icon: Icon }) => (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.45 }}
              className="rounded-3xl p-7 bg-white dark:bg-[#083438] border border-[#0E4D52]/10 dark:border-white/10 shadow-sm"
            >
              <div className="flex items-center justify-between mb-5">
                <span className="font-display text-3xl text-[#F5A623]">{step}</span>
                <span className="w-10 h-10 rounded-full bg-[#0E4D52] dark:bg-[#15686F] text-white flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <h3 className="font-display text-2xl text-[#0E4D52] dark:text-white">{title}</h3>
              <p className="mt-2 text-xs text-[#0E4D52]/75 dark:text-white/75 leading-relaxed">
                {desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Deep Ocean Teal Footer */}
      <footer className="bg-[#0E4D52] text-white py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <AnimatedCodeLogo size="sm" />
          <p className="text-xs text-white/75 font-hand">
            Made By Om Aman Srivastava
          </p>
        </div>
      </footer>
    </div>
  );
}
