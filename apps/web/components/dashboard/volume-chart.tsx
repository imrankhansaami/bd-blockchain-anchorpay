"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SeriesPoint } from "@/lib/types";
import { formatMoney, formatMoneyShort } from "@/lib/format";

function dayLabel(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" });
}

export function VolumeChart({ data }: { data: SeriesPoint[] }) {
  return (
    <div className="h-[248px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#edf1ef" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={dayLabel}
            tick={{ fontSize: 10, fill: "#8a9a94" }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={(value: number) => formatMoneyShort(value)}
            tick={{ fontSize: 10, fill: "#8a9a94" }}
            axisLine={false}
            tickLine={false}
            width={54}
          />
          <Tooltip
            cursor={{ stroke: "#0f766e", strokeDasharray: "4 4", strokeOpacity: 0.4 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0]?.payload as SeriesPoint | undefined;
              return (
                <div className="rounded-xl border border-base-300 bg-white px-3 py-2 shadow-xl">
                  <p className="text-[10px] font-medium text-base-content/40">
                    {dayLabel(String(label))}
                  </p>
                  <p className="mt-1 text-xs font-semibold">
                    {formatMoney(row?.volume_minor ?? 0)}
                  </p>
                  <p className="text-[10px] text-base-content/45">
                    {row?.payments ?? 0} payments · {formatMoney(row?.fees_minor ?? 0)} fees
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="volume_minor"
            stroke="#0f766e"
            strokeWidth={2.2}
            fill="url(#volumeFill)"
            dot={false}
            activeDot={{ r: 4, fill: "#0f766e", stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
