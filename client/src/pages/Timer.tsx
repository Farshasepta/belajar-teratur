import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { Card, Button, useToast } from "../components/ui";

function playSound() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
    setTimeout(() => ctx.close(), 1000);
  } catch {
    // Audio not supported
  }
}

type Phase = "focus" | "break";
type State = "idle" | "running" | "paused" | "done";

interface TimerSettings {
  focus_duration: number;
  break_duration: number;
}

export default function Timer() {
  const toast = useToast();
  const [settings, setSettings] = useState<TimerSettings>({ focus_duration: 25, break_duration: 5 });
  const [duration, setDuration] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [state, setState] = useState<State>("idle");
  const [focusMode, setFocusMode] = useState(false);
  const [phase, setPhase] = useState<Phase>("focus");
  const [topic, setTopic] = useState("");
  const [cycles, setCycles] = useState(0);
  const intervalRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);

  useEffect(() => {
    api
      .get<{ settings: TimerSettings }>("/settings")
      .then(({ settings }) => {
        setSettings(settings);
        setDuration(settings.focus_duration);
        setRemaining(settings.focus_duration * 60);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (state !== "running") return;
    intervalRef.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          handleComplete();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const start = () => {
    if (state === "idle" || state === "done") {
      if (remaining <= 0) {
        setRemaining(duration * 60);
      }
      startedAtRef.current = new Date().toISOString();
    }
    setState("running");
  };
  const pause = () => setState("paused");
  const stop = () => {
    setState("idle");
    setRemaining(duration * 60);
    setPhase("focus");
    startedAtRef.current = null;
  };

  const handleComplete = () => {
    setState("done");
    playSound();
    if (intervalRef.current) window.clearInterval(intervalRef.current);

    if (phase === "focus") {
      const minutes = focusMode ? settings.focus_duration : duration;
      const iso = startedAtRef.current || new Date().toISOString();
      api
        .post("/sessions", {
          topic: topic.trim() || (focusMode ? "Fokus (Mode Fokus)" : "Sesi Timer"),
          duration_minutes: minutes,
          started_at: iso,
          source: "timer",
        })
        .catch(() => {});
      notify("Sesi selesai! Waktu belajar tercatat.", toast);
    }

    if (focusMode) {
      if (phase === "focus") {
        setPhase("break");
        setRemaining(settings.break_duration * 60);
        setDuration(settings.break_duration);
        setState("running");
      } else {
        setPhase("focus");
        setRemaining(settings.focus_duration * 60);
        setDuration(settings.focus_duration);
        setCycles((c) => c + 1);
        startedAtRef.current = new Date().toISOString();
        setState("running");
      }
    }
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Timer Belajar</h1>

      <Card className="mx-auto max-w-md text-center">
        <div className="mb-2 text-sm font-medium text-slate-500">
          {focusMode ? (phase === "focus" ? "🎯 Mode Fokus — Belajar" : "☕ Istirahat") : "⏱️ Timer"}
          {focusMode && <span className="ml-2 text-indigo-500">Siklus #{cycles + 1}</span>}
        </div>
        <div className="font-mono text-7xl font-bold tabular-nums tracking-tight">
          {mm}:{ss}
        </div>
        <div className="mt-6 flex justify-center gap-3">
          {state !== "running" && (
            <Button onClick={start}>{state === "paused" ? "Lanjut" : "Mulai"}</Button>
          )}
          {state === "running" && <Button variant="secondary" onClick={pause}>Jeda</Button>}
          <Button variant="danger" onClick={stop}>Hentikan</Button>
        </div>
      </Card>

      <Card className="mx-auto max-w-md">
        <label className="mb-4 block">
          <span className="mb-1 block text-sm text-slate-500">Topik sesi (opsional)</span>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={state === "running"}
            placeholder="mis. Membaca bab 3"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-800 disabled:opacity-50"
          />
        </label>

        <label className="mb-4 block">
          <span className="mb-1 block text-sm text-slate-500">
            Durasi sesi: <strong>{duration} menit</strong>
          </span>
          <input
            type="range"
            min={5}
            max={120}
            step={5}
            value={duration}
            disabled={state === "running" || focusMode}
            onChange={(e) => {
              const v = Number(e.target.value);
              setDuration(v);
              setRemaining(v * 60);
            }}
            className="w-full"
          />
        </label>

        <label className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-700/50">
          <span className="text-sm font-medium">Mode Fokus (fokus ↔ istirahat otomatis)</span>
          <input
            type="checkbox"
            checked={focusMode}
            disabled={state === "running"}
            onChange={(e) => {
              setFocusMode(e.target.checked);
              setPhase("focus");
              setDuration(settings.focus_duration);
              setRemaining(settings.focus_duration * 60);
            }}
            className="h-5 w-5"
          />
        </label>
        {focusMode && (
          <p className="mt-2 text-xs text-slate-500">
            Fokus {settings.focus_duration} mnt, lalu istirahat {settings.break_duration} mnt — berulang otomatis.
            Atur durasi di halaman Pengaturan.
          </p>
        )}
      </Card>
    </div>
  );
}

import type { ToastCtx } from "../components/ui";

function notify(msg: string, toast: ToastCtx) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Belajar Teratur", { body: msg });
  } else if ("Notification" in window && Notification.permission !== "denied") {
    Notification.requestPermission();
  }
  toast.show(msg, "success");
}
