import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'motion/react';
import { Code2, Sparkles, Terminal, Eye, ShieldCheck, Loader2, ArrowRight } from 'lucide-react';
import { loginWithGoogle } from '../store/authSlice.js';

export default function LandingPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, signingIn, error } = useSelector((s) => s.auth);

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
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col">
      <header className="h-16 px-6 max-w-6xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <Code2 className="w-4 h-4" />
          </span>
          <span>AI Cloud IDE</span>
        </div>
        <button
          onClick={handleLogin}
          disabled={signingIn}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-60 transition flex items-center gap-2"
          type="button"
        >
          {signingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Sign in with Google
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-500 dark:text-indigo-300 border border-indigo-500/20 mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Multi-Agent Cloud Code Editor
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-tight">
            Build, edit, and run full apps with an{' '}
            <span className="text-indigo-500">AI coding agent</span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
            A VS Code style Monaco editor paired with a LangGraph AI agent, live static preview,
            and integrated xterm.js terminal — right in your browser.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={handleLogin}
              disabled={signingIn}
              className="px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition flex items-center gap-2 disabled:opacity-60"
              type="button"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Continue with Google <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="mt-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 inline-block">
              {error}
            </p>
          )}
        </motion.div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl w-full text-left">
          {[
            {
              icon: Sparkles,
              title: 'Autonomous AI Agent',
              desc: 'Inspects your project tree, creates folders and complete runnable files, and streams changes live via SSE.',
            },
            {
              icon: Eye,
              title: 'Monaco + Live Preview',
              desc: 'Multi-tab editing with unsaved indicators, Ctrl/Cmd+S save, and instant sandboxed HTML/CSS/JS preview.',
            },
            {
              icon: Terminal,
              title: 'Integrated Terminal',
              desc: 'Syncs your workspace from MongoDB and runs npm install / npm run dev right inside xterm.js.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60"
            >
              <Icon className="w-5 h-5 text-indigo-500 mb-3" />
              <h3 className="font-semibold text-sm">{title}</h3>
              <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
        <ShieldCheck className="w-3.5 h-3.5" /> Secured with Firebase Auth, Redis Sessions & API Gateway
      </footer>
    </div>
  );
}
