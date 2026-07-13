import { useCallback, useEffect, useRef, useState } from "react";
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
  const startedAtRealRef = useRef<number>(0);
  const totalSecondsRef = useRef<number>(25 * 60);
  const completedRef = useRef(false);

  const phaseRef = useRef<Phase>("focus");
  const stateRef = useRef<State>("idle");
  const focusModeRef = useRef(false);
  const durationRef = useRef(25);

  useEffect(() => {
    api
      .get<{ settings: TimerSettings }>("/settings")
      .then(({ settings }) => {
        setSettings(settings);
        setDuration(settings.focus_duration);
        setRemaining(settings.focus_duration * 60);
        totalSecondsRef.current = settings.focus_duration * 60;
        durationRef.current = settings.focus_duration;
      })
      .catch(() => {});
  }, []);

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { focusModeRef.current = focusMode; }, [focusMode]);
  useEffect(() => { durationRef.current = duration; }, [duration]);

  const handleComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setState("done");
    playSound();
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    const currentPhase = phaseRef.current;
    const currentFocusMode = focusModeRef.current;
    const currentDuration = durationRef.current;

    if (currentPhase === "focus") {
      const minutes = currentFocusMode ? settings.focus_duration : currentDuration;
      const iso = startedAtRef.current || new Date().toISOString();
      api
        .post("/sessions", {
          topic: topic.trim() || (currentFocusMode ? "Fokus (Mode Fokus)" : "Sesi Timer"),
          duration_minutes: minutes,
          started_at: iso,
          source: "timer",
        })
        .catch(() => {});
      notify("Sesi selesai! Waktu belajar tercatat.", toast);
    }

    if (currentFocusMode) {
      if (currentPhase === "focus") {
        completedRef.current = false;
        setPhase("break");
        setRemaining(settings.break_duration * 60);
        setDuration(settings.break_duration);
        durationRef.current = settings.break_duration;
        totalSecondsRef.current = settings.break_duration * 60;
        startedAtRealRef.current = Date.now();
        setState("running");
      } else {
        completedRef.current = false;
        setPhase("focus");
        setRemaining(settings.focus_duration * 60);
        setDuration(settings.focus_duration);
        durationRef.current = settings.focus_duration;
        totalSecondsRef.current = settings.focus_duration * 60;
        setCycles((c) => c + 1);
        startedAtRef.current = new Date().toISOString();
        startedAtRealRef.current = Date.now();
        setState("running");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, topic, toast]);

  const handleCompleteRef = useRef(handleComplete);
  useEffect(() => { handleCompleteRef.current = handleComplete; });

  useEffect(() => {
    if (state !== "running") {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRealRef.current) / 1000);
      const left = Math.max(0, totalSecondsRef.current - elapsed);
      setRemaining(left);
      if (left <= 0) {
        handleCompleteRef.current();
      }
    }, 200);

    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [state]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && stateRef.current === "running") {
        const elapsed = Math.floor((Date.now() - startedAtRealRef.current) / 1000);
        const left = Math.max(0, totalSecondsRef.current - elapsed);
        setRemaining(left);
        if (left <= 0) {
          handleCompleteRef.current();
        }
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const start = () => {
    if (state === "idle" || state === "done") {
      const newRemaining = remaining > 0
        ? remaining
        : (focusMode ? settings.focus_duration : duration) * 60;
      if (remaining <= 0) setRemaining(newRemaining);
      totalSecondsRef.current = newRemaining;
      startedAtRef.current = new Date().toISOString();
      startedAtRealRef.current = Date.now();
      completedRef.current = false;
    } else if (state === "paused") {
      const alreadyElapsed = totalSecondsRef.current - remaining;
      startedAtRealRef.current = Date.now() - alreadyElapsed * 1000;
    }
    setState("running");
  };

  const pause = () => setState("paused");

  const stop = () => {
    setState("idle");
    const dur = focusMode ? settings.focus_duration : duration;
    setRemaining(dur * 60);
    totalSecondsRef.current = dur * 60;
    setPhase("focus");
    startedAtRef.current = null;
    startedAtRealRef.current = 0;
    completedRef.current = false;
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
              totalSecondsRef.current = v * 60;
              durationRef.current = v;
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
              durationRef.current = settings.focus_duration;
              setRemaining(settings.focus_duration * 60);
              totalSecondsRef.current = settings.focus_duration * 60;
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
