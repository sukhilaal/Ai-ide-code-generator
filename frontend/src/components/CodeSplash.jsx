import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

export function CodeSplash({ onFinish }) {
  const [typed, setTyped] = useState('');
  const [exiting, setExiting] = useState(false);
  const credit = 'Made By Om Aman Srivastava';

  useEffect(() => {
    let i = 0;
    const typer = setInterval(() => {
      i += 1;
      setTyped(credit.slice(0, i));
      if (i >= credit.length) clearInterval(typer);
    }, 85);

    const exitTimer = setTimeout(() => setExiting(true), 3200);
    const doneTimer = setTimeout(() => onFinish?.(), 3850);

    return () => {
      clearInterval(typer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    setExiting(true);
    setTimeout(() => onFinish?.(), 260);
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1, filter: exiting ? 'blur(8px)' : 'blur(0px)' }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
      className="fixed inset-0 z-[100] bg-[#071b1e] flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Top-down code track / terminal runway */}
      <div className="relative w-full max-w-md h-[65vh] bg-[#0E262B] border-x-[6px] border-[#F3EBC8]/90 flex items-center justify-center overflow-hidden">
        {/* Golden dashed center track */}
        <div
          className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 opacity-80"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, #F4B83A 0px, #F4B83A 26px, transparent 26px, transparent 52px)',
          }}
        />

        {/* Painted CLOUD IDE reveal */}
        <motion.div
          initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          transition={{ duration: 2.3, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 text-center px-4"
        >
          <div className="font-display text-6xl sm:text-7xl tracking-wider text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.6)]">
            CLOUD IDE
          </div>
          <div className="mt-2 text-xs uppercase tracking-[0.28em] text-[#FDE68A] font-medium">
            Multi-Agent Workspace
          </div>
        </motion.div>

        {/* Smooth upward gliding cursor/chevron beam */}
        <motion.div
          initial={{ y: '42vh' }}
          animate={{ y: '-42vh' }}
          transition={{ duration: 2.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute z-20 flex flex-col items-center pointer-events-none"
        >
          <svg width="46" height="46" viewBox="0 0 46 46" fill="none">
            <path
              d="M23 4L38 38L23 30L8 38L23 4Z"
              fill="#FFFFFF"
              stroke="#0E4D52"
              strokeWidth="2.5"
            />
            <path d="M23 12L29 29L23 25L17 29L23 12Z" fill="#F5A623" />
          </svg>
          <div className="w-8 h-16 bg-gradient-to-b from-[#F5A623]/60 via-[#78C81E]/35 to-transparent blur-sm -mt-1" />
        </motion.div>
      </div>

      {/* Layered wave credit capsule */}
      <div className="relative mt-8 w-[300px] h-11 rounded-full overflow-hidden border border-white/20 bg-[#083438] flex items-center justify-center shadow-lg">
        {/* Back wave (z-0) */}
        <div className="absolute inset-0 z-0 opacity-60 overflow-hidden">
          <svg
            viewBox="0 0 600 60"
            className="w-[200%] h-full animate-wave-slow"
            preserveAspectRatio="none"
          >
            <path
              d="M0,32 C75,16 150,48 225,32 C300,16 375,48 450,32 C525,16 600,48 600,32 L600,60 L0,60 Z"
              fill="#15686F"
            />
          </svg>
        </div>

        {/* Typed credit (z-10) */}
        <span className="relative z-10 text-xs font-medium tracking-wide text-white font-hand">
          {typed}
          <span className="animate-pulse ml-0.5 text-[#F5A623]">|</span>
        </span>

        {/* Front translucent overlapping wave (z-20) */}
        <div className="absolute inset-0 z-20 opacity-25 pointer-events-none overflow-hidden">
          <svg
            viewBox="0 0 600 60"
            className="w-[200%] h-full animate-wave-fast"
            preserveAspectRatio="none"
          >
            <path
              d="M0,38 C90,22 180,52 270,36 C360,20 450,50 600,34 L600,60 L0,60 Z"
              fill="#78C81E"
            />
          </svg>
        </div>
      </div>

      {/* Skip button */}
      <button
        onClick={handleSkip}
        className="mt-5 px-4 py-1.5 rounded-full text-xs font-medium text-white/75 hover:text-white border border-white/15 hover:border-white/40 transition cursor-pointer"
        type="button"
      >
        Skip →
      </button>
    </motion.div>
  );
}
