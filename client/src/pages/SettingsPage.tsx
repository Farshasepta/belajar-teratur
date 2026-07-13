import { useEffect, useState } from "react";
import { api } from "../api";
import { Card, Button, useToast } from "../components/ui";
import type { Settings } from "../types";

const DEFAULTS: Settings = {
  daily_target_minutes: 60,
  daily_target_sessions: 1,
  reminder_enabled: false,
  reminder_time: "19:00",
  theme: "light",
  focus_duration: 25,
  break_duration: 5,
};

export default function SettingsPage() {
  const toast = useToast();
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<{ settings: Settings }>("/settings")
      .then(({ settings }) => setS(settings))
      .catch(() => toast.show("Gagal memuat pengaturan.", "error"));
  }, []);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setS({ ...s, [key]: value });
  };

  const save = async () => {
    setBusy(true);
    try {
      await api.put("/settings", s);
      toast.show("Pengaturan tersimpan.", "success");
      document.documentElement.classList.toggle("dark", s.theme === "dark");
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Gagal menyimpan.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Pengaturan</h1>

      <Card>
        <h2 className="mb-3 font-semibold">Target Harian</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Target waktu (menit)"
            value={s.daily_target_minutes}
            min={5}
            onChange={(v) => update("daily_target_minutes", v)}
          />
          <NumberField
            label="Target jumlah sesi"
            value={s.daily_target_sessions}
            min={1}
            onChange={(v) => update("daily_target_sessions", v)}
          />
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Pengingat</h2>
        <label className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-700/50">
          <span className="text-sm font-medium">Aktifkan pengingat belajar</span>
          <input
            type="checkbox"
            checked={s.reminder_enabled}
            onChange={(e) => update("reminder_enabled", e.target.checked)}
            className="h-5 w-5"
          />
        </label>
        <label className="mt-3 block">
          <span className="mb-1 block text-sm text-slate-500">Waktu pengingat</span>
          <input
            type="time"
            value={s.reminder_time}
            onChange={(e) => update("reminder_time", e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
          />
        </label>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Mode Fokus (Timer)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Durasi fokus (menit)"
            value={s.focus_duration}
            min={1}
            max={180}
            onChange={(v) => update("focus_duration", v)}
          />
          <NumberField
            label="Durasi istirahat (menit)"
            value={s.break_duration}
            min={1}
            max={60}
            onChange={(v) => update("break_duration", v)}
          />
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Tema & Tampilan</h2>
        <div className="flex gap-2">
          {(["light", "dark"] as const).map((t) => (
            <button
              key={t}
              onClick={() => update("theme", t)}
              className={`rounded-xl px-4 py-2 text-sm font-medium capitalize ${
                s.theme === t
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
              }`}
            >
              {t === "light" ? "Terang" : "Gelap"}
            </button>
          ))}
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan Pengaturan"}
        </Button>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-500">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-800"
      />
    </label>
  );
}
