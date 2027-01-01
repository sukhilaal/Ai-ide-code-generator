import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LogOut, Moon, Sun } from 'lucide-react';
import { logoutUser } from '../store/authSlice.js';
import { toggleTheme } from '../store/uiSlice.js';
import { AnimatedCodeLogo } from './AnimatedCodeLogo.jsx';
import { CoinIcon } from './CoinIcon.jsx';

export default function Navbar({ rightSlot = null }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const theme = useSelector((s) => s.ui.theme);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/');
  };

  return (
    <header className="h-14 border-b border-white/10 bg-[#0E4D52]/90 dark:bg-[#083438]/95 backdrop-blur-xl px-4 flex items-center justify-between gap-4 shrink-0 text-white">
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/dashboard" className="flex items-center gap-2 shrink-0">
          <AnimatedCodeLogo size="sm" />
        </Link>
        {rightSlot}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {user && (
          <Link
            to="/pricing"
            className="btn-red-beam flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white bg-[#0E4D52] border border-white/20 transition"
            style={{ '--beam-bg': '#0E4D52' }}
            title="Buy credits"
          >
            <CoinIcon className="w-4 h-4" />
            <span>{user.credits}</span>
          </Link>
        )}

        <button
          onClick={() => dispatch(toggleTheme())}
          className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title="Toggle theme"
          type="button"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-white/15">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover border border-white/30"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#F5A623] text-[#0E4D52] text-xs font-bold flex items-center justify-center">
                {user.name?.[0]?.toUpperCase() || 'U'}
              </div>
            )}
            <span className="hidden md:inline text-xs text-white/90 max-w-[140px] truncate">
              {user.name}
            </span>
            <button
              onClick={handleLogout}
              className="p-2 rounded-full text-white/80 hover:text-[#FDE68A] hover:bg-white/10 transition cursor-pointer"
              title="Sign out"
              type="button"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
