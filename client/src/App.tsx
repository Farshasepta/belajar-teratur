import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./auth/AuthContext.tsx";
import { api } from "./api";
import Layout from "./components/Layout.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import Timer from "./pages/Timer.tsx";
import Challenges from "./pages/Challenges.tsx";
import Achievements from "./pages/Achievements.tsx";
import Profile from "./pages/Profile.tsx";
import SettingsPage from "./pages/SettingsPage.tsx";
import Login from "./pages/Login.tsx";
import Register from "./pages/Register.tsx";

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-10 text-center text-slate-500">Memuat…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function ThemeSync() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    api
      .get<{ settings: { theme: string } }>("/settings")
      .then(({ settings }) =>
        document.documentElement.classList.toggle("dark", settings.theme === "dark")
      )
      .catch(() => {});
  }, [user]);
  return null;
}

export default function App() {
  const { user } = useAuth();
  return (
    <>
      <ThemeSync />
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/timer" element={<Timer />} />
          <Route path="/challenges" element={<Challenges />} />
          <Route path="/achievements" element={<Achievements />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
