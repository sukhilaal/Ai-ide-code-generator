import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Code2 } from 'lucide-react';

const CREDIT_TEXT = 'Made by Om Aman Srivastava';

export default function LoadingSplash({ onFinish }) {
  const [typed, setTyped] = useState('');
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let char = 0;
    const typer = setInterval(() => {
      char += 1;
      setTyped(CREDIT_TEXT.slice(0, char));
      if (char >= CREDIT_TEXT.length) clearInterval(typer);
    }, 68);

    const prog = setInterval(() => {
      setProgress((p) => (p >= 100 ? 100 : p + 4));
    }, 95);

    const exitTimer = setTimeout(() => setExiting(true), 2900);
    const doneTimer = setTimeout(() => onFinish?.(), 3450);

    return () => {
      clearInterval(typer);
      clearInterval(prog);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    setExiting(true);
    setTimeout(() => onFinish?.(), 240);
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1, filter: exiting ? 'blur(8px)' : 'blur(0px)' }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 text-white overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 80% 50% at 50% 92%, rgba(255,255,255,0.9) 0%, rgba(154,214,255,0.7) 28%, rgba(22,138,224,0) 65%), radial-gradient(circle at 18% 76%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 42%), radial-gradient(circle at 82% 76%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 44%), linear-gradient(180deg, #065AA6 0%, #0C75CC 44%, #2B9EEB 78%, #B4E1FF 100%)',
      }}
    >
      {/* Brand mark */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="flex flex-col items-center text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-white text-[#065AA6] flex items-center justify-center shadow-xl shadow-sky-900/20 mb-5">
          <Code2 className="w-7 h-7 stroke-[2.5]" />
        </div>

        <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.035em] leading-none">
          Your Ai-IDE
        </h1>
        <p className="mt-2.5 text-xs sm:text-sm text-white/80 font-normal">
          Preparing your workspace...
        </p>

        {/* Minimal progress bar */}
        <div className="mt-7 w-56 h-1.5 rounded-full bg-white/25 overflow-hidden">
          <div
            className="h-full rounded-full bg-white transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Electric lime/yellow pill with typing credit */}
        <div className="mt-8 px-6 py-2.5 rounded-full bg-[#D7FF5A] text-zinc-950 shadow-xl shadow-sky-900/15 text-xs sm:text-sm font-bold tracking-[-0.01em] min-w-[250px] text-center">
          <span>{typed}</span>
          <span className="ml-0.5 inline-block w-[2px] h-3.5 bg-zinc-950 align-middle animate-pulse" />
        </div>
      </motion.div>

      <button
        onClick={handleSkip}
        className="mt-10 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-900/75 hover:text-zinc-950 bg-white/50 hover:bg-white/80 backdrop-blur-sm transition cursor-pointer"
        type="button"
      >
        Lets go in →
      </button>
    </motion.div>
  );
}
