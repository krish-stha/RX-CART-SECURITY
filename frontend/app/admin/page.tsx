"use client";

import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { api } from "@/lib/api";
import StatCard from "@/components/admin/StatCard";
import {
  RevenueIcon,
  OrdersIcon,
  UsersIcon,
  PillIcon,
  ClockIcon,
} from "@/components/admin/icons";

interface Overview {
  totals: {
    revenue: number;
    orders: number;
    users: number;
    activeMedicines: number;
    pendingPrescriptions: number;
  };
  daily: { date: string; orders: number; revenue: number }[];
  statusBreakdown: Record<string, number>;
  roleBreakdown: Record<string, number>;
  topProducts: { name: string; units: number; revenue: number }[];
}

const STATUS_COLORS: Record<string, string> = {
  PENDING_PAYMENT: "#f59e0b",
  PAID: "#6366f1",
  SHIPPED: "#0ea5e9",
  DELIVERED: "#10b981",
  CANCELLED: "#f43f5e",
};

const ROLE_COLORS: Record<string, string> = {
  customer: "#6366f1",
  pharmacist: "#10b981",
  admin: "#0a0a0a",
};

export default function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);

  useEffect(() => {
    api<Overview>("/admin/overview")
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-neutral-100" />
        ))}
      </div>
    );
  }

  const statusData = Object.entries(data.statusBreakdown).map(
    ([status, count]) => ({ status, count })
  );
  const roleData = Object.entries(data.roleBreakdown).map(([role, count]) => ({
    role,
    count,
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Revenue"
          value={`Rs ${data.totals.revenue.toLocaleString()}`}
          hint="Paid, shipped & delivered"
          accent="emerald"
          icon={<RevenueIcon />}
        />
        <StatCard
          label="Orders"
          value={data.totals.orders}
          accent="indigo"
          icon={<OrdersIcon />}
        />
        <StatCard
          label="Users"
          value={data.totals.users}
          accent="sky"
          icon={<UsersIcon />}
        />
        <StatCard
          label="Active medicines"
          value={data.totals.activeMedicines}
          accent="amber"
          icon={<PillIcon />}
        />
        <StatCard
          label="Pending Rx"
          value={data.totals.pendingPrescriptions}
          hint="Awaiting pharmacist"
          accent="rose"
          icon={<ClockIcon />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-2">
          <h2 className="font-medium">Revenue - last 30 days</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={4} stroke="#a3a3a3" />
                <YAxis tick={{ fontSize: 11 }} stroke="#a3a3a3" />
                <Tooltip
                  formatter={(v) => [`Rs ${Number(v).toLocaleString()}`, "Revenue"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e5e5", fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#rev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="font-medium">Order status</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {statusData.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] ?? "#a3a3a3"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e5e5", fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {statusData.map((s) => (
              <div key={s.status} className="flex items-center gap-2 text-xs">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: STATUS_COLORS[s.status] ?? "#a3a3a3" }}
                />
                <span className="text-neutral-600">
                  {s.status.replace("_", " ").toLowerCase()}
                </span>
                <span className="ml-auto font-medium">{s.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-2">
          <h2 className="font-medium">Orders - last 30 days</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={4} stroke="#a3a3a3" />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} stroke="#a3a3a3" />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e5e5", fontSize: 12 }}
                />
                <Bar dataKey="orders" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="font-medium">Users by role</h2>
          <div className="mt-4 space-y-3">
            {roleData.map((r) => {
              const pct = Math.round((r.count / data.totals.users) * 100);
              return (
                <div key={r.role}>
                  <div className="flex justify-between text-sm">
                    <span className="capitalize text-neutral-600">{r.role}</span>
                    <span className="font-medium">{r.count}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: ROLE_COLORS[r.role] ?? "#a3a3a3",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="font-medium">Top selling products</h2>
        {data.topProducts.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">No sales yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {data.topProducts.map((p, i) => {
              const max = data.topProducts[0].units || 1;
              return (
                <li key={p.name} className="flex items-center gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-sm">
                      <span className="truncate font-medium">{p.name}</span>
                      <span className="ml-2 shrink-0 text-neutral-500">
                        {p.units} units · Rs {p.revenue.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${(p.units / max) * 100}%` }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}