import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import {
  STATUS_COLORS,
  STATUS_LABELS,
  SEVERITY_COLORS,
  PRIORITY_COLORS,
} from "../../utils/constants";
import { useTheme } from "../../context/ThemeContext";

function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <div
      className={`p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs ${className}`}
    >
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

function EmptyChart({ text = "No data available yet" }) {
  return (
    <div className="h-60 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
      {text}
    </div>
  );
}

export default function DashboardCharts({ analytics, stats }) {
  const { isDark } = useTheme();
  const gridColor = isDark ? "#1e293b" : "#e2e8f0";
  const tickColor = isDark ? "#94a3b8" : "#64748b";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    borderColor: isDark ? "#334155" : "#e2e8f0",
    borderRadius: "10px",
    fontSize: "12px",
    color: isDark ? "#f1f5f9" : "#0f172a",
    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.15)",
  };

  const statusData = (analytics?.statusDistribution || []).map((item) => ({
    ...item,
    label: STATUS_LABELS[item.name] || item.name,
    color: STATUS_COLORS[item.name] || "#6366f1",
  }));
  const hasStatusData = statusData.some((d) => d.count > 0);

  const severityData = (analytics?.severityDistribution || []).map((item) => ({
    ...item,
    label: item.name.charAt(0).toUpperCase() + item.name.slice(1),
    color: SEVERITY_COLORS[item.name] || "#6366f1",
  }));

  const priorityData = (analytics?.priorityDistribution || []).map((item) => ({
    ...item,
    color: PRIORITY_COLORS[item.name] || "#6366f1",
  }));

  const trendData = (analytics?.bugTrend || []).map((item) => ({
    ...item,
    shortDate: new Date(`${item.date}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
  }));

  const workloadData = analytics?.developerWorkload || [];
  const resolutionRate = stats?.resolutionRate ?? 0;

  return (
    <div className="space-y-6">
      {/* Row 1: Status Donut + 7-day Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <ChartCard
          title="Status Distribution"
          subtitle="Current breakdown across all permitted bugs"
          className="lg:col-span-5"
        >
          {hasStatusData ? (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-full sm:w-52 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full space-y-2">
                {statusData.map((entry) => (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: entry.color }}
                      />
                      {entry.label}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {entry.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyChart text="No bugs reported yet" />
          )}
        </ChartCard>

        <ChartCard
          title="7-Day Bug Reporting Trend"
          subtitle="New bugs created per day (UTC)"
          className="lg:col-span-7"
        >
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="shortDate"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Bugs reported"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#6366f1", strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: "#8b5cf6" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Severity + Priority */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Severity Distribution"
          subtitle="Impact level across all bugs"
        >
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.12)" }} />
                <Bar dataKey="count" name="Bugs" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {severityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Priority Distribution"
          subtitle="Urgency buckets from P0 to P3"
        >
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.12)" }} />
                <Bar dataKey="count" name="Bugs" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Developer Workload + Resolution Rate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <ChartCard
          title="Active Developer Workload"
          subtitle="Open, in-progress, and reopened bugs per developer"
          className="lg:col-span-8"
        >
          {workloadData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={workloadData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: tickColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fill: tickColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="assignedBugs"
                    name="Active bugs"
                    fill="#8b5cf6"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart text="No active bugs are currently assigned to developers" />
          )}
        </ChartCard>

        <ChartCard
          title="Resolution Rate"
          subtitle="Resolved & closed share of total bugs"
          className="lg:col-span-4 flex flex-col justify-between"
        >
          <div className="flex flex-col items-center justify-center flex-1 py-4">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={isDark ? "#1e293b" : "#e2e8f0"}
                  strokeWidth="12"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.min(100, Math.max(0, resolutionRate)) * 3.14159} 314.159`}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {resolutionRate}%
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Resolved
                </span>
              </div>
            </div>

            <div className="w-full mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-center">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Resolved + Closed
                </p>
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {(stats?.resolvedBugs ?? 0) + (stats?.closedBugs ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Remaining
                </p>
                <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {(stats?.openBugs ?? 0) +
                    (stats?.inProgressBugs ?? 0) +
                    (stats?.reopenedBugs ?? 0)}
                </p>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
