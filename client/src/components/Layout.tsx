import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.tsx";
import { useReminder } from "../hooks/useReminder.ts";

const links = [
  { to: "/", label: "Dashboard", emoji: "📊" },
  { to: "/timer", label: "Timer", emoji: "⏱️" },
  { to: "/challenges", label: "Challenge", emoji: "🎯" },
  { to: "/achievements", label: "Capaian", emoji: "📈" },
  { to: "/settings", label: "Pengaturan", emoji: "⚙️" },
  { to: "/profile", label: "Profil", emoji: "👤" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  useReminder();
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-900 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">Belajar Teratur</span>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:block">{user?.name}</span>
            <button
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>
      <nav className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-700 dark:bg-slate-800/90">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 py-2 scrollbar-hide">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                }`
              }
            >
              <span className="mr-1">{l.emoji}</span>
              {l.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
