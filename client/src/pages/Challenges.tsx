import { useEffect, useState } from "react";
import { api } from "../api";
import { Card, Button, ProgressBar, ConfirmDialog, useToast } from "../components/ui";
import { goalLabel, type ChallengeCatalog, type UserChallenge } from "../types";

type Filter = "all" | "active" | "completed" | "abandoned" | "failed";

const FILTERS: Filter[] = ["all", "active", "completed", "abandoned", "failed"];

const FILTER_LABELS: Record<Filter, string> = {
  all: "Semua",
  active: "Aktif",
  completed: "Selesai",
  abandoned: "Ditinggal",
  failed: "Gagal",
};

export default function Challenges() {
  const toast = useToast();
  const [catalog, setCatalog] = useState<ChallengeCatalog[]>([]);
  const [mine, setMine] = useState<UserChallenge[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [confirmLeaveId, setConfirmLeaveId] = useState<number | null>(null);

  const load = () => {
    Promise.all([
      api.get<{ challenges: ChallengeCatalog[] }>("/challenges/catalog"),
      api.get<{ challenges: UserChallenge[] }>("/challenges?status=all"),
    ])
      .then(([c, m]) => {
        setCatalog(c.challenges);
        setMine(m.challenges);
      })
      .catch(() => toast.show("Gagal memuat challenge.", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const join = async (id: number) => {
    try {
      await api.post(`/challenges/${id}/join`);
      toast.show("Challenge diikuti!", "success");
      load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Gagal mengikuti challenge.", "error");
    }
  };

  const leave = async (id: number) => {
    try {
      await api.post(`/challenges/${id}/leave`);
      toast.show("Challenge ditinggalkan.", "info");
      load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Gagal meninggalkan challenge.", "error");
    }
  };

  const filteredMine = mine.filter(
    (c) => filter === "all" || c.status === filter || (filter === "abandoned" && c.status === "abandoned")
  );

  if (loading) return <p className="text-slate-500">Memuat…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Challenge Me</h1>

      <section>
        <h2 className="mb-3 font-semibold">Challenge Saya</h2>
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 capitalize ${
                filter === f
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
              }`}
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>
        {filteredMine.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada challenge. Pilih di bawah ini.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredMine.map((c) => {
              const pct = c.goal > 0 ? Math.min(100, Math.round((c.current / c.goal) * 100)) : 0;
              const statusStyle: Record<string, string> = {
                active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40",
                completed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40",
                abandoned: "bg-slate-200 text-slate-500",
                failed: "bg-rose-100 text-rose-700 dark:bg-rose-900/40",
              };
              return (
                <Card key={c.id}>
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold">{c.title}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${statusStyle[c.status] || "bg-slate-200 text-slate-500"}`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{c.description}</p>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs text-slate-500">
                      <span>
                        {c.current} / {c.goal} {goalLabel(c.goal_type)}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                  {c.status === "active" && (
                    <Button variant="ghost" className="mt-3" onClick={() => setConfirmLeaveId(c.challenge_id)}>
                      Tinggalkan
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">Pilih Challenge</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {catalog.map((c) => (
            <Card key={c.id}>
              <h3 className="font-semibold">{c.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{c.description}</p>
              <p className="mt-2 text-xs text-slate-400">
                Target: {c.goal_type === "daily_minutes" ? `${c.goal_value} menit/hari` : `${c.goal_value} ${goalLabel(c.goal_type)}`} · {c.period_days} hari
              </p>
              <Button className="mt-3" disabled={c.joined} onClick={() => join(c.id)}>
                {c.joined ? "Sedang diikuti" : "Ikuti"}
              </Button>
            </Card>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmLeaveId !== null}
        title="Tinggalkan Challenge"
        message="Progress challenge ini akan hilang. Yakin ingin meninggalkan?"
        onConfirm={() => {
          if (confirmLeaveId !== null) leave(confirmLeaveId);
          setConfirmLeaveId(null);
        }}
        onCancel={() => setConfirmLeaveId(null)}
      />
    </div>
  );
}
