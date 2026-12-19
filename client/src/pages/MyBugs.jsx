import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserCheck,
  FolderOpen,
  Clock,
  CheckCircle2,
  CalendarX,
  RefreshCw,
  LayoutGrid,
  List,
  CalendarClock,
} from "lucide-react";
import toast from "react-hot-toast";
import { bugService } from "../services/bugService";
import { getErrorMessage, isCanceledError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import StatCard from "../components/common/StatCard";
import Button from "../components/common/Button";
import SearchBar from "../components/common/SearchBar";
import Select from "../components/common/Select";
import FilterBar from "../components/common/FilterBar";
import DataTable from "../components/common/DataTable";
import EmptyState from "../components/common/EmptyState";
import ErrorState from "../components/common/ErrorState";
import { CardSkeleton, TableSkeleton } from "../components/common/Skeleton";
import {
  StatusBadge,
  SeverityBadge,
  PriorityBadge,
} from "../components/common/Badges";
import {
  STATUS_OPTIONS,
  SEVERITY_OPTIONS,
  STATUS_LABELS,
  getAllowedNextStatuses,
} from "../utils/constants";
import { formatDate, isOverdue } from "../utils/formatters";

export default function MyBugs() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [allAssigned, setAllAssigned] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [viewMode, setViewMode] = useState("table");
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 250);
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");

  const fetchMyBugs = useCallback(
    async (isRefresh = false, signal) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const res = await bugService.getMyBugs(
          { limit: 100, sort: "updated" },
          signal
        );
        setAllAssigned(res.bugs || []);
      } catch (err) {
        if (!isCanceledError(err)) {
          setError(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    bugService
      .getMyBugs({ limit: 100, sort: "updated" }, controller.signal)
      .then((res) => {
        setAllAssigned(res.bugs || []);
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

  const counts = useMemo(() => {
    return {
      total: allAssigned.length,
      open: allAssigned.filter((b) => b.status === "open" || b.status === "reopened").length,
      inProgress: allAssigned.filter((b) => b.status === "in-progress").length,
      resolved: allAssigned.filter((b) => b.status === "resolved").length,
      overdue: allAssigned.filter((b) => isOverdue(b)).length,
    };
  }, [allAssigned]);

  const filtered = useMemo(() => {
    return allAssigned.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (severityFilter && b.severity !== severityFilter) return false;
      if (debouncedSearch.trim()) {
        const q = debouncedSearch.trim().toLowerCase();
        const match =
          b.title?.toLowerCase().includes(q) ||
          b.description?.toLowerCase().includes(q) ||
          b.project?.key?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [allAssigned, debouncedSearch, statusFilter, severityFilter]);

  const handleQuickStatus = async (bug, nextStatus) => {
    setBusyId(bug._id);
    try {
      await bugService.updateStatus(bug._id, nextStatus);
      toast.success(`Updated to ${STATUS_LABELS[nextStatus] || nextStatus}`);
      setAllAssigned((prev) =>
        prev.map((item) =>
          item._id === bug._id ? { ...item, status: nextStatus } : item
        )
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = Boolean(searchInput || statusFilter || severityFilter);

  const columns = [
    {
      key: "title",
      header: "Bug",
      render: (bug) => (
        <div className="min-w-[210px] max-w-sm">
          <Link
            to={`/bugs/${bug._id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-1"
          >
            {bug.title}
          </Link>
          <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
            {bug.project?.key || "—"}
          </span>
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
      key: "dueDate",
      header: "Due Date",
      render: (bug) => {
        const overdue = isOverdue(bug);
        if (!bug.dueDate) return <span className="text-xs text-slate-400">—</span>;
        return (
          <span
            className={`inline-flex items-center gap-1 text-xs whitespace-nowrap ${
              overdue
                ? "text-red-600 dark:text-red-400 font-semibold"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            {overdue && <CalendarClock className="w-3.5 h-3.5" />}
            {formatDate(bug.dueDate)}
          </span>
        );
      },
    },
    {
      key: "quick",
      header: "Quick Action",
      render: (bug) => {
        const projectActive = bug.project?.status === "active";
        const allowed = projectActive ? getAllowedNextStatuses(bug, user) : [];
        if (allowed.length === 0) {
          return <span className="text-xs text-slate-400">—</span>;
        }
        return (
          <div
            className="flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {allowed.map((next) => (
              <Button
                key={next}
                size="xs"
                variant={next === "resolved" ? "success" : "secondary"}
                loading={busyId === bug._id}
                onClick={() => handleQuickStatus(bug, next)}
              >
                {STATUS_LABELS[next] || next}
              </Button>
            ))}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Bugs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Issues currently assigned directly to your account.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === "table"
                  ? "bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-label="Card view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === "cards"
                  ? "bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchMyBugs(true)}
            loading={refreshing}
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <CardSkeleton count={5} />
          <TableSkeleton rows={5} cols={5} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchMyBugs(false)} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label="Total Assigned"
              value={counts.total}
              icon={UserCheck}
              tone="indigo"
            />
            <StatCard
              label="Open / Reopened"
              value={counts.open}
              icon={FolderOpen}
              tone="sky"
            />
            <StatCard
              label="In Progress"
              value={counts.inProgress}
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label="Resolved"
              value={counts.resolved}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label="Overdue"
              value={counts.overdue}
              icon={CalendarX}
              tone="red"
            />
          </div>

          <FilterBar
            hasActiveFilters={hasFilters}
            onClear={() => {
              setSearchInput("");
              setStatusFilter("");
              setSeverityFilter("");
            }}
          >
            <SearchBar
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search assigned bugs..."
              className="w-full sm:w-64"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder="All statuses"
              options={STATUS_OPTIONS}
              containerClassName="w-full sm:w-40"
            />
            <Select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              placeholder="All severities"
              options={SEVERITY_OPTIONS}
              containerClassName="w-full sm:w-40"
            />
          </FilterBar>

          {filtered.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title={
                allAssigned.length === 0
                  ? "No bugs assigned to you"
                  : "No matching assigned bugs"
              }
              description={
                allAssigned.length === 0
                  ? "When an administrator assigns issues to you, they will appear in your personal queue."
                  : "Adjust your search or filters to view other assignments."
              }
            />
          ) : viewMode === "table" ? (
            <DataTable
              columns={columns}
              data={filtered}
              onRowClick={(bug) => navigate(`/bugs/${bug._id}`)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((bug) => {
                const projectActive = bug.project?.status === "active";
                const allowed = projectActive
                  ? getAllowedNextStatuses(bug, user)
                  : [];
                const overdue = isOverdue(bug);
                return (
                  <div
                    key={bug._id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors flex flex-col gap-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {bug.project?.key || "—"}
                      </span>
                      <StatusBadge status={bug.status} />
                    </div>
                    <Link
                      to={`/bugs/${bug._id}`}
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-2"
                    >
                      {bug.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SeverityBadge severity={bug.severity} />
                      <PriorityBadge priority={bug.priority} />
                      {overdue && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400 ml-auto">
                          <CalendarClock className="w-3.5 h-3.5" />
                          Overdue
                        </span>
                      )}
                    </div>
                    <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        Due {bug.dueDate ? formatDate(bug.dueDate) : "—"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {allowed.map((next) => (
                          <Button
                            key={next}
                            size="xs"
                            variant={next === "resolved" ? "success" : "secondary"}
                            loading={busyId === bug._id}
                            onClick={() => handleQuickStatus(bug, next)}
                          >
                            {STATUS_LABELS[next] || next}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
