export interface Session {
  id: number;
  topic: string;
  started_at: string;
  duration_minutes: number;
  source: "manual" | "timer";
}

export interface Settings {
  daily_target_minutes: number;
  daily_target_sessions: number;
  reminder_enabled: boolean;
  reminder_time: string;
  theme: "light" | "dark";
  focus_duration: number;
  break_duration: number;
}

export interface ChallengeCatalog {
  id: number;
  title: string;
  description: string | null;
  goal_type: string;
  goal_value: number;
  period_days: number;
  joined: boolean;
}

export interface UserChallenge {
  id: number;
  challenge_id: number;
  status: "active" | "completed" | "abandoned" | "failed";
  started_at: string;
  title: string;
  description: string | null;
  goal_type: string;
  goal_value: number;
  period_days: number;
  current: number;
  goal: number;
  done: boolean;
}

export interface DayBucket {
  date: string;
  total_minutes: number;
  session_count: number;
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} mnt`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} mnt`;
}

export function goalLabel(type: string): string {
  switch (type) {
    case "daily_minutes":
      return "hari";
    case "weekly_minutes":
      return "Menit/minggu";
    case "session_count":
      return "Jumlah sesi";
    case "streak_days":
      return "Hari berturut-turut";
    default:
      return type;
  }
}
