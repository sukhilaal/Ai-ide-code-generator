import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Code2, Coins, LogOut, Moon, Sun } from 'lucide-react';
import { logoutUser } from '../store/authSlice.js';
import { toggleTheme } from '../store/uiSlice.js';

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
    <header className="h-14 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur px-4 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/dashboard" className="flex items-center gap-2 font-semibold text-sm tracking-tight">
          <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Code2 className="w-4 h-4" />
          </span>
          <span className="hidden sm:inline text-zinc-900 dark:text-zinc-100">AI Cloud IDE</span>
        </Link>
        {rightSlot}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {user && (
          <Link
            to="/pricing"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 hover:bg-indigo-500/20 transition"
            title="Buy credits"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{user.credits} credits</span>
          </Link>
        )}

        <button
          onClick={() => dispatch(toggleTheme())}
          className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          title="Toggle theme"
          type="button"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-zinc-200 dark:border-zinc-800">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover border border-zinc-300 dark:border-zinc-700"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
                {user.name?.[0]?.toUpperCase() || 'U'}
              </div>
            )}
            <span className="hidden md:inline text-xs text-zinc-700 dark:text-zinc-300 max-w-[140px] truncate">
              {user.name}
            </span>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition"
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
