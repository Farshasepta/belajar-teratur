import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Card, Button, ProgressBar, ConfirmDialog, useToast } from "../components/ui";
import { formatMinutes, type Session } from "../types";

interface DashData {
  date: string;
  sessions: Session[];
  total_minutes: number;
  session_count: number;
  target_minutes: number;
  target_sessions: number;
  progress_minutes: number;
  streak: number;
}

interface SessionForm {
  topic: string;
  duration: number;
}

export default function Dashboard() {
  const toast = useToast();
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<SessionForm>({ topic: "", duration: 30 });
  const [editing, setEditing] = useState<Session | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const load = () => {
    api
      .get<DashData>("/achievements/dashboard")
      .then(setData)
      .catch(() => toast.show("Gagal memuat dashboard.", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const saveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.topic.trim()) return;
    try {
      if (editing) {
        await api.put(`/sessions/${editing.id}`, {
          topic: form.topic,
          duration_minutes: form.duration,
          started_at: editing.started_at,
          source: editing.source,
        });
        toast.show("Sesi berhasil diperbarui.", "success");
      } else {
        await api.post("/sessions", {
          topic: form.topic,
          duration_minutes: form.duration,
          started_at: new Date().toISOString(),
          source: "manual",
        });
        toast.show("Sesi baru tercatat.", "success");
      }
      setForm({ topic: "", duration: 30 });
      setEditing(null);
      load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Gagal menyimpan sesi.", "error");
    }
  };

  const startEdit = (s: Session) => {
    setEditing(s);
    setForm({ topic: s.topic, duration: s.duration_minutes });
  };

  const remove = async (id: number) => {
    try {
      await api.del(`/sessions/${id}`);
      toast.show("Sesi dihapus.", "success");
      load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Gagal menghapus sesi.", "error");
    }
  };

  if (loading) return <p className="text-slate-500">Memuat…</p>;
  if (!data) return null;

  const sessionProgress =
    data.target_sessions > 0
      ? Math.min(100, Math.round((data.session_count / data.target_sessions) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard Harian</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total Waktu" value={formatMinutes(data.total_minutes)} />
        <Stat label="Jumlah Sesi" value={`${data.session_count}`} />
        <Stat label="🔥 Streak" value={`${data.streak} hari`} />
      </div>

      <Card>
        <h2 className="mb-3 font-semibold">Progres Target Harian</h2>
        <div className="mb-1 flex justify-between text-sm text-slate-500">
          <span>Waktu: {formatMinutes(data.total_minutes)} / {formatMinutes(data.target_minutes)}</span>
          <span>{data.progress_minutes}%</span>
        </div>
        <ProgressBar value={data.progress_minutes} />
        <div className="mb-1 mt-4 flex justify-between text-sm text-slate-500">
          <span>Sesi: {data.session_count} / {data.target_sessions}</span>
          <span>{sessionProgress}%</span>
        </div>
        <ProgressBar value={sessionProgress} />
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">{editing ? "Edit Sesi" : "Catat Sesi Manual"}</h2>
        <form onSubmit={saveSession} className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-48">
            <span className="mb-1 block text-sm text-slate-500">Mata pelajaran / Topik</span>
            <input
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-800"
              placeholder="mis. Matematika"
            />
          </label>
          <label className="w-32">
            <span className="mb-1 block text-sm text-slate-500">Durasi (mnt)</span>
            <input
              type="number"
              min={1}
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            />
          </label>
          <Button type="submit">{editing ? "Simpan" : "Tambah"}</Button>
          {editing && (
            <Button variant="ghost" onClick={() => { setEditing(null); setForm({ topic: "", duration: 30 }); }}>
              Batal
            </Button>
          )}
        </form>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Daftar Sesi Belajar</h2>
          <Link to="/timer" className="text-sm font-medium text-indigo-600">
            Buka Timer →
          </Link>
        </div>
        {data.sessions.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada sesi hari ini.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium">{s.topic}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(s.started_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} ·{" "}
                    {formatMinutes(s.duration_minutes)} · {s.source === "timer" ? "Timer" : "Manual"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => startEdit(s)}>
                    Edit
                  </Button>
                  <Button variant="danger" onClick={() => setConfirmId(s.id)}>
                    Hapus
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={confirmId !== null}
        title="Hapus Sesi"
        message="Sesi belajar ini akan dihapus permanen. Lanjutkan?"
        onConfirm={() => {
          if (confirmId !== null) remove(confirmId);
          setConfirmId(null);
        }}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="text-center">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </Card>
  );
}
