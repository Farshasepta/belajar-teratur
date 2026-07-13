import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { api } from "../api";
import { Card, useToast } from "../components/ui";
import { formatMinutes, type DayBucket } from "../types";

type Period = "week" | "month" | "year";

interface Summary {
  period: Period;
  current: { total_minutes: number; session_count: number };
  previous: { total_minutes: number; session_count: number };
  delta_minutes: number;
}

export default function Achievements() {
  const toast = useToast();
  const [period, setPeriod] = useState<Period>("week");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [trend, setTrend] = useState<DayBucket[]>([]);

  useEffect(() => {
    api.get<Summary>(`/achievements/summary?period=${period}`)
      .then(setSummary)
      .catch(() => toast.show("Gagal memuat ringkasan.", "error"));
    const days = period === "week" ? 7 : period === "month" ? 30 : 365;
    api.get<{ trend: DayBucket[] }>(`/achievements/trend?days=${days}`)
      .then((d) => setTrend(d.trend))
      .catch(() => toast.show("Gagal memuat grafik.", "error"));
  }, [period]);

  const periods: Period[] = ["week", "month", "year"];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Capaian & Ringkasan</h1>

      <div className="flex gap-2 text-sm">
        {periods.map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`rounded-full px-4 py-1.5 capitalize ${
              period === p
                ? "bg-indigo-600 text-white"
                : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
            }`}
          >
            {p === "week" ? "Mingguan" : p === "month" ? "Bulanan" : "Tahunan"}
          </button>
        ))}
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-sm text-slate-500">Total Waktu</p>
            <p className="text-xl font-bold">{formatMinutes(summary.current.total_minutes)}</p>
            <Delta delta={summary.delta_minutes} />
          </Card>
          <Card>
            <p className="text-sm text-slate-500">Jumlah Sesi</p>
            <p className="text-xl font-bold">{summary.current.session_count}</p>
          </Card>
          <Card>
            <p className="text-sm text-slate-500">Periode Sebelumnya</p>
            <p className="text-xl font-bold">{formatMinutes(summary.previous.total_minutes)}</p>
          </Card>
        </div>
      )}

      <Card>
        <h2 className="mb-3 font-semibold">Grafik Tren Belajar</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.3} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11 }}
              tickFormatter={(d: string) => d.slice(5)}
            />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v: any) => `${v} mnt`}
              labelFormatter={(l: any) => `Tanggal ${l}`}
            />
            <Line
              type="monotone"
              dataKey="total_minutes"
              stroke="#4f46e5"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Durasi per Hari</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.3} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d: string) => d.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v: any) => `${v} mnt`}
              labelFormatter={(l: any) => `Tanggal ${l}`}
            />
            <Bar dataKey="total_minutes" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

function Delta({ delta }: { delta: number }) {
  if (delta === 0) return <p className="mt-1 text-xs text-slate-400">sama dengan periode lalu</p>;
  const up = delta > 0;
  return (
    <p className={`mt-1 text-xs ${up ? "text-emerald-600" : "text-rose-600"}`}>
      {up ? "▲" : "▼"} {formatMinutes(Math.abs(delta))} vs periode lalu
    </p>
  );
}
