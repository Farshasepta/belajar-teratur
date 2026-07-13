import { useEffect, useRef } from "react";
import { api } from "../api";

interface ReminderSettings {
  reminder_enabled: boolean;
  reminder_time: string;
}

export function useReminder() {
  const notifiedDateRef = useRef<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!("Notification" in window)) return;

    const schedule = async () => {
      try {
        const { settings } = await api.get<{ settings: ReminderSettings }>("/settings");
        if (!settings.reminder_enabled) return;

        const [targetHour, targetMinute] = settings.reminder_time.split(":").map(Number);
        const now = new Date();
        const target = new Date(now);
        target.setHours(targetHour, targetMinute, 0, 0);

        if (target <= now) {
          target.setDate(target.getDate() + 1);
        }

        const delay = target.getTime() - now.getTime();

        timeoutRef.current = setTimeout(async () => {
          const today = new Date().toISOString().slice(0, 10);
          if (notifiedDateRef.current === today) {
            schedule();
            return;
          }

          if (Notification.permission !== "granted") {
            const perm = await Notification.requestPermission();
            if (perm !== "granted") {
              schedule();
              return;
            }
          }

          new Notification("⏰ Waktunya Belajar!", {
            body: "Sesi belajar Anda dijadwalkan sekarang. Buka Belajar Teratur dan mulai timer!",
          });
          notifiedDateRef.current = today;

          schedule();
        }, delay);
      } catch {
        timeoutRef.current = setTimeout(schedule, 60_000);
      }
    };

    schedule();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);
}
