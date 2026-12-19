import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bug,
  FolderOpen,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertOctagon,
  FolderKanban,
  Activity,
  UserCheck,
  CalendarX,
  TrendingUp,
  Users,
  Code2,
  FlaskConical,
  Plus,
  RefreshCw,
} from "lucide-react";
import { dashboardService } from "../services/dashboardService";
import { getErrorMessage, isCanceledError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/common/StatCard";
import Button from "../components/common/Button";
import DataTable from "../components/common/DataTable";
import { StatusBadge, SeverityBadge, PriorityBadge } from "../components/common/Badges";
import { CardSkeleton, Skeleton } from "../components/common/Skeleton";
import ErrorState from "../components/common/ErrorState";
import EmptyState from "../components/common/EmptyState";
import DashboardCharts from "../components/dashboard/DashboardCharts";
import { formatDate } from "../utils/formatters";

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (isRefresh = false, signal) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [statsRes, analyticsRes] = await Promise.all([
        dashboardService.getStats(signal),
        dashboardService.getAnalytics(signal),
      ]);
      setStats(statsRes.stats || {});
      setAnalytics(analyticsRes.analytics || {});
    } catch (err) {
      if (!isCanceledError(err)) {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      dashboardService.getStats(controller.signal),
      dashboardService.getAnalytics(controller.signal),
    ])
      .then(([statsRes, analyticsRes]) => {
        setStats(statsRes.stats || {});
        setAnalytics(analyticsRes.analytics || {});
        setError("");
      })
      .catch((err) => {
        if (!isCanceledError(err)) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const recentColumns = [
    {
      key: "title",
      header: "Bug",
      render: (bug) => (
        <div className="min-w-[200px]">
          <Link
            to={`/bugs/${bug._id}`}
            className="font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-1"
            onClick={(e) => e.stopPropagation()}
          >
            {bug.title}
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
            {bug.project?.key || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (bug) => <SeverityBadge severity={bug.severity} />,
    },
    {
      key: "priority",
      header: "Priority",
      render: (bug) => <PriorityBadge priority={bug.priority} />,
    },
    {
      key: "status",
      header: "Status",
      render: (bug) => <StatusBadge status={bug.status} />,
    },
    {
      key: "assignedTo",
      header: "Assigned To",
      render: (bug) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {bug.assignedTo?.name || "Unassigned"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Reported",
      render: (bug) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {formatDate(bug.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Live overview of your projects, bug triage health, and team activity.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchDashboard(true)}
            loading={refreshing}
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => navigate("/bugs/report")}>
            <Plus className="w-4 h-4" />
            Report Bug
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <CardSkeleton count={4} />
          <CardSkeleton count={4} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchDashboard(false)} />
      ) : (
        <>
          {/* Primary Bug Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Bugs"
              value={stats?.totalBugs ?? 0}
              subtitle="Across permitted projects"
              icon={Bug}
              tone="indigo"
              onClick={() => navigate("/bugs")}
            />
            <StatCard
              label="Open Bugs"
              value={stats?.openBugs ?? 0}
              subtitle="Waiting to start work"
              icon={FolderOpen}
              tone="sky"
              onClick={() => navigate("/bugs?status=open")}
            />
            <StatCard
              label="In Progress"
              value={stats?.inProgressBugs ?? 0}
              subtitle="Actively being resolved"
              icon={Clock}
              tone="amber"
              onClick={() => navigate("/bugs?status=in-progress")}
            />
            <StatCard
              label="Critical Unresolved"
              value={stats?.criticalBugs ?? 0}
              subtitle="Requires immediate attention"
              icon={AlertOctagon}
              tone="red"
              onClick={() => navigate("/bugs?severity=critical")}
            />
          </div>

          {/* Secondary Lifecycle & Project Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Resolved Bugs"
              value={stats?.resolvedBugs ?? 0}
              subtitle="Pending QA verification"
              icon={CheckCircle2}
              tone="emerald"
              onClick={() => navigate("/bugs?status=resolved")}
            />
            <StatCard
              label="Closed Bugs"
              value={stats?.closedBugs ?? 0}
              subtitle="Verified & closed"
              icon={XCircle}
              tone="slate"
              onClick={() => navigate("/bugs?status=closed")}
            />
            <StatCard
              label="Reopened Bugs"
              value={stats?.reopenedBugs ?? 0}
              subtitle="Needs further fixing"
              icon={RotateCcw}
              tone="red"
              onClick={() => navigate("/bugs?status=reopened")}
            />
            <StatCard
              label="Resolution Rate"
              value={`${stats?.resolutionRate ?? 0}%`}
              subtitle="Resolved + closed ratio"
              icon={TrendingUp}
              tone="emerald"
            />
          </div>

          {/* Projects, Assignments, Overdue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Projects"
              value={stats?.totalProjects ?? 0}
              subtitle="Projects you can access"
              icon={FolderKanban}
              tone="violet"
              onClick={() => navigate("/projects")}
            />
            <StatCard
              label="Active Projects"
              value={stats?.activeProjects ?? 0}
              subtitle="Open for bug triage"
              icon={Activity}
              tone="emerald"
              onClick={() => navigate("/projects")}
            />
            <StatCard
              label="My Assigned Bugs"
              value={stats?.myAssignedBugs ?? 0}
              subtitle="Assigned to your account"
              icon={UserCheck}
              tone="indigo"
              onClick={() => navigate("/my-bugs")}
            />
            <StatCard
              label="Overdue Bugs"
              value={stats?.overdueBugs ?? 0}
              subtitle="Past due & unresolved"
              icon={CalendarX}
              tone="amber"
            />
          </div>

          {/* Admin Team Metrics */}
          {isAdmin && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                label="Total Users"
                value={stats?.totalUsers ?? 0}
                subtitle="Registered accounts"
                icon={Users}
                tone="violet"
                onClick={() => navigate("/team")}
              />
              <StatCard
                label="Active Developers"
                value={stats?.totalDevelopers ?? 0}
                subtitle="Available for assignment"
                icon={Code2}
                tone="indigo"
                onClick={() => navigate("/team")}
              />
              <StatCard
                label="Active Testers"
                value={stats?.totalTesters ?? 0}
                subtitle="QA & verification team"
                icon={FlaskConical}
                tone="emerald"
                onClick={() => navigate("/team")}
              />
            </div>
          )}

          {/* Charts */}
          <DashboardCharts analytics={analytics} stats={stats} />

          {/* Recently Reported Bugs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Recently Reported Bugs
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  The 5 most recently filed issues across your projects
                </p>
              </div>
              <Link
                to="/bugs"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View all bugs →
              </Link>
            </div>

            <DataTable
              columns={recentColumns}
              data={analytics?.recentBugs || []}
              onRowClick={(bug) => navigate(`/bugs/${bug._id}`)}
              emptyState={
                <EmptyState
                  icon={Bug}
                  title="No bugs reported yet"
                  description="Once issues are submitted in your projects, the latest reports will appear here."
                  action={
                    <Button size="sm" onClick={() => navigate("/bugs/report")}>
                      <Plus className="w-4 h-4" />
                      Report first bug
                    </Button>
                  }
                />
              }
            />
          </div>
        </>
      )}
    </div>
  );
}
