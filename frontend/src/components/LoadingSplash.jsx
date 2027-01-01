import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

const CREDIT_TEXT = 'Made by Om Aman Srivastava';

function AnimatedCodeIcon() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#065AA6"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <motion.path
        d="M8 7l-5 5 5 5"
        animate={{ x: [0, -1.6, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M14.5 4l-5 16"
        animate={{ opacity: [1, 0.45, 1] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M16 7l5 5-5 5"
        animate={{ x: [0, 1.6, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>
  );
}

export default function LoadingSplash({ onFinish }) {
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 3600);
    const doneTimer = setTimeout(() => onFinishRef.current?.(), 4450);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  const handleEnter = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => onFinishRef.current?.(), 820);
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: 0.72, delay: exiting ? 0.14 : 0, ease: [0.76, 0, 0.24, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 text-white overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 80% 50% at 50% 92%, rgba(255,255,255,0.9) 0%, rgba(154,214,255,0.7) 28%, rgba(22,138,224,0) 65%), radial-gradient(circle at 18% 76%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 42%), radial-gradient(circle at 82% 76%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 44%), linear-gradient(180deg, #065AA6 0%, #0C75CC 44%, #2B9EEB 78%, #B4E1FF 100%)',
      }}
    >
      <div className="flex flex-col items-center text-center">
        {/* Zoom-in animated </> logo portal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={exiting ? { opacity: 0, scale: 18 } : { opacity: 1, scale: 1 }}
          transition={
            exiting
              ? { duration: 0.82, ease: [0.76, 0, 0.24, 1] }
              : { duration: 0.45, ease: 'easeOut' }
          }
          className="relative z-20 w-16 h-16 rounded-2xl bg-white text-[#065AA6] flex items-center justify-center shadow-xl shadow-sky-900/20 mb-5 will-change-transform"
        >
          <AnimatedCodeIcon />
        </motion.div>

        {/* Secondary content fades out cleanly while logo zooms in */}
        <motion.div
          animate={{ opacity: exiting ? 0 : 1, y: exiting ? 14 : 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="flex flex-col items-center"
        >
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.035em] leading-none">
            Your Ai-IDE
          </h1>
          <p className="mt-2.5 text-xs sm:text-sm text-white/80 font-normal">
            Preparing your workspace...
          </p>

          {/* Neon wave loading animation */}
          <div className="mt-7 w-64 h-10 flex items-center justify-center overflow-hidden">
            <svg
              viewBox="0 0 260 40"
              className="w-full h-full overflow-visible"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <filter id="neonGlow" x="-30%" y="-80%" width="160%" height="260%">
                  <feGaussianBlur stdDeviation="2.6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <motion.path
                d="M0 20 Q 16 6, 32 20 T 64 20 T 96 20 T 128 20 T 160 20 T 192 20 T 224 20 T 256 20 T 288 20 T 320 20"
                stroke="rgba(255,255,255,0.65)"
                strokeWidth="2"
                strokeLinecap="round"
                animate={{ x: [0, -64] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
              />
              <motion.path
                d="M0 20 Q 16 4, 32 20 T 64 20 T 96 20 T 128 20 T 160 20 T 192 20 T 224 20 T 256 20 T 288 20 T 320 20"
                stroke="#D7FF5A"
                strokeWidth="3"
                strokeLinecap="round"
                filter="url(#neonGlow)"
                animate={{ x: [-64, 0] }}
                transition={{ duration: 1.15, repeat: Infinity, ease: 'linear' }}
              />
            </svg>
          </div>

          {/* Silky 60fps clipPath reveal pill — zero jitter or text re-centering */}
          <div className="mt-8 px-6 py-2.5 rounded-full bg-[#D7FF5A] text-zinc-950 shadow-xl shadow-sky-900/15 text-xs sm:text-sm font-bold tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
            <motion.span
              initial={{ clipPath: 'inset(0 100% 0 0)' }}
              animate={{ clipPath: 'inset(0 0% 0 0)' }}
              transition={{ duration: 1.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {CREDIT_TEXT}
            </motion.span>
            <motion.span
              initial={{ scale: 0, opacity: 0, rotate: -20 }}
              animate={{ scale: 1, opacity: 1, rotate: [0, 18, -12, 16, 0] }}
              transition={{
                scale: { delay: 1.75, duration: 0.3, ease: 'backOut' },
                opacity: { delay: 1.75, duration: 0.2 },
                rotate: {
                  delay: 1.9,
                  duration: 1.2,
                  repeat: Infinity,
                  repeatDelay: 0.4,
                  ease: 'easeInOut',
                },
              }}
              className="inline-block origin-bottom"
            >
              ✌️
            </motion.span>
          </div>

          <button
            onClick={handleEnter}
            className="mt-10 px-5 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-900/80 hover:text-zinc-950 bg-white/60 hover:bg-white/90 backdrop-blur-sm transition cursor-pointer"
            type="button"
          >
            Lets go in →
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
