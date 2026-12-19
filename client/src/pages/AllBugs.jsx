import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus,
  RefreshCw,
  Download,
  Eye,
  Pencil,
  Trash2,
  Bug,
  CalendarClock,
} from "lucide-react";
import toast from "react-hot-toast";
import { bugService } from "../services/bugService";
import { projectService } from "../services/projectService";
import { userService } from "../services/userService";
import { getErrorMessage, isCanceledError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import Button from "../components/common/Button";
import SearchBar from "../components/common/SearchBar";
import Select from "../components/common/Select";
import FilterBar from "../components/common/FilterBar";
import DataTable from "../components/common/DataTable";
import Pagination from "../components/common/Pagination";
import Avatar from "../components/common/Avatar";
import {
  StatusBadge,
  SeverityBadge,
  PriorityBadge,
} from "../components/common/Badges";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorState from "../components/common/ErrorState";
import { TableSkeleton } from "../components/common/Skeleton";
import BugEditModal from "../components/bugs/BugEditModal";
import {
  STATUS_OPTIONS,
  SEVERITY_OPTIONS,
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
} from "../utils/constants";
import { formatDate, isOverdue } from "../utils/formatters";
import { exportBugsToCsv } from "../utils/csvExport";

export default function AllBugs() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  // Filters synced from URL params
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const debouncedSearch = useDebounce(searchInput, 350);
  const [projectFilter, setProjectFilter] = useState(searchParams.get("project") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [severityFilter, setSeverityFilter] = useState(searchParams.get("severity") || "");
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get("priority") || "");
  const [assignedToFilter, setAssignedToFilter] = useState(searchParams.get("assignedTo") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);
  const limit = 10;

  const [editTarget, setEditTarget] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync URL search param changes (e.g., from global navbar search)
  const urlSearch = searchParams.get("search") || "";
  const urlStatus = searchParams.get("status") || "";
  const urlSeverity = searchParams.get("severity") || "";
  const urlProject = searchParams.get("project") || "";
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchInput(urlSearch);
      if (urlStatus) setStatusFilter(urlStatus);
      if (urlSeverity) setSeverityFilter(urlSeverity);
      if (urlProject) setProjectFilter(urlProject);
    }, 0);
    return () => clearTimeout(timer);
  }, [urlSearch, urlStatus, urlSeverity, urlProject]);

  // Load projects (and users for admins) for filter dropdowns
  useEffect(() => {
    const controller = new AbortController();
    projectService
      .getProjects(controller.signal)
      .then((res) => setProjects(res.projects || []))
      .catch(() => {});

    if (isAdmin) {
      userService
        .getUsers(controller.signal)
        .then((res) => setAdminUsers(res.users || []))
        .catch(() => {});
    }
    return () => controller.abort();
  }, [isAdmin]);

  // Derive developer list: all developers for admin, or project members with role developer for others
  const developers = useMemo(() => {
    if (isAdmin && adminUsers.length > 0) {
      return adminUsers.filter((u) => u.role === "developer");
    }
    const map = new Map();
    projects.forEach((p) => {
      (p.members || []).forEach((m) => {
        if (m && typeof m === "object" && m.role === "developer") {
          map.set(m._id, m);
        }
      });
    });
    return Array.from(map.values());
  }, [isAdmin, adminUsers, projects]);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch.trim(),
      project: projectFilter,
      status: statusFilter,
      severity: severityFilter,
      priority: priorityFilter,
      assignedTo: assignedToFilter,
      sort,
      page,
      limit,
    }),
    [
      debouncedSearch,
      projectFilter,
      statusFilter,
      severityFilter,
      priorityFilter,
      assignedToFilter,
      sort,
      page,
    ]
  );

  const fetchBugs = useCallback(
    async (isRefresh = false, signal) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const res = await bugService.getBugs(queryParams, signal);
        setBugs(res.bugs || []);
        setMeta({
          total: res.total ?? 0,
          page: res.page ?? 1,
          totalPages: res.totalPages ?? 1,
        });
      } catch (err) {
        if (!isCanceledError(err)) {
          setError(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [queryParams]
  );

  useEffect(() => {
    const controller = new AbortController();
    bugService
      .getBugs(queryParams, controller.signal)
      .then((res) => {
        setBugs(res.bugs || []);
        setMeta({
          total: res.total ?? 0,
          page: res.page ?? 1,
          totalPages: res.totalPages ?? 1,
        });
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
  }, [queryParams]);

  const resetFilters = () => {
    setSearchInput("");
    setProjectFilter("");
    setStatusFilter("");
    setSeverityFilter("");
    setPriorityFilter("");
    setAssignedToFilter("");
    setSort("newest");
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(
    searchInput ||
      projectFilter ||
      statusFilter ||
      severityFilter ||
      priorityFilter ||
      assignedToFilter ||
      sort !== "newest"
  );

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const { bugs: allMatching, total, isTruncated } =
        await bugService.getAllMatchingBugs({
          search: debouncedSearch.trim(),
          project: projectFilter,
          status: statusFilter,
          severity: severityFilter,
          priority: priorityFilter,
          assignedTo: assignedToFilter,
          sort,
        });

      if (allMatching.length === 0) {
        toast("No matching bugs to export.");
        return;
      }

      exportBugsToCsv(
        allMatching,
        hasActiveFilters ? "bugtrack-filtered-bugs" : "bugtrack-all-bugs"
      );

      if (isTruncated) {
        toast.success(
          `Exported first ${allMatching.length} of ${total} matching bugs (20-page client cap).`
        );
      } else {
        toast.success(
          `Exported ${allMatching.length} ${hasActiveFilters ? "filtered " : ""}bug${allMatching.length === 1 ? "" : "s"} to CSV.`
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const handleSaveEdit = async (payload) => {
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await bugService.updateBug(editTarget._id, payload);
      toast.success("Bug updated successfully");
      setEditTarget(null);
      await fetchBugs(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await bugService.deleteBug(deleteTarget._id);
      toast.success("Bug deleted successfully");
      setDeleteTarget(null);
      await fetchBugs(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: "title",
      header: "Bug Title",
      render: (bug) => (
        <div className="min-w-[220px] max-w-xs">
          <Link
            to={`/bugs/${bug._id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-1"
          >
            {bug.title}
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
            {bug.description}
          </p>
        </div>
      ),
    },
    {
      key: "project",
      header: "Project",
      render: (bug) => (
        <div className="whitespace-nowrap">
          <span className="inline-block px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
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
      key: "assignedTo",
      header: "Assigned To",
      render: (bug) =>
        bug.assignedTo ? (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Avatar name={bug.assignedTo.name} size="xs" />
            <span className="text-xs text-slate-700 dark:text-slate-300">
              {bug.assignedTo.name}
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-400 italic">Unassigned</span>
        ),
    },
    {
      key: "reportedBy",
      header: "Reporter",
      render: (bug) => (
        <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {bug.reportedBy?.name || "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (bug) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {formatDate(bug.createdAt)}
        </span>
      ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      render: (bug) => {
        const overdue = isOverdue(bug);
        if (!bug.dueDate) {
          return <span className="text-xs text-slate-400">—</span>;
        }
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
      key: "actions",
      header: "Actions",
      render: (bug) => {
        const reporterId =
          typeof bug.reportedBy === "object" ? bug.reportedBy?._id : bug.reportedBy;
        const canEdit =
          (isAdmin || reporterId === user?._id) &&
          bug.project?.status === "active";
        const canDelete =
          isAdmin &&
          bug.status === "open" &&
          bug.project?.status === "active" &&
          !(bug.attachments?.length > 0);

        return (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => navigate(`/bugs/${bug._id}`)}
              title="View details"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600"
            >
              <Eye className="w-4 h-4" />
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditTarget(bug)}
                title="Edit bug"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteTarget(bug)}
                title="Delete open bug"
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            All Bugs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {meta.total} {meta.total === 1 ? "issue" : "issues"} matching your
            current filters across permitted projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            loading={exporting}
            disabled={meta.total === 0}
            title="Exports all matching records across pages (CSV formula-safe)"
          >
            <Download className="w-4 h-4" />
            {hasActiveFilters ? "Export Filtered CSV" : "Export All CSV"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchBugs(true)}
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

      {/* Filters */}
      <FilterBar hasActiveFilters={hasActiveFilters} onClear={resetFilters}>
        <SearchBar
          value={searchInput}
          onChange={(val) => {
            setSearchInput(val);
            setPage(1);
          }}
          placeholder="Search title or description..."
          className="w-full sm:w-64"
        />
        <Select
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All projects"
          options={projects.map((p) => ({
            value: p._id,
            label: `${p.key} — ${p.name}`,
          }))}
          containerClassName="w-full sm:w-44"
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All statuses"
          options={STATUS_OPTIONS}
          containerClassName="w-full sm:w-36"
        />
        <Select
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All severities"
          options={SEVERITY_OPTIONS}
          containerClassName="w-full sm:w-36"
        />
        <Select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All priorities"
          options={PRIORITY_OPTIONS}
          containerClassName="w-full sm:w-36"
        />
        <Select
          value={assignedToFilter}
          onChange={(e) => {
            setAssignedToFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All developers"
          options={developers.map((d) => ({
            value: d._id,
            label: d.name,
          }))}
          containerClassName="w-full sm:w-40"
        />
        <Select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          options={SORT_OPTIONS}
          containerClassName="w-full sm:w-40"
        />
      </FilterBar>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={7} cols={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchBugs(false)} />
      ) : (
        <DataTable
          columns={columns}
          data={bugs}
          onRowClick={(bug) => navigate(`/bugs/${bug._id}`)}
          emptyState={
            <EmptyState
              icon={Bug}
              title={hasActiveFilters ? "No matching bugs" : "No bugs reported yet"}
              description={
                hasActiveFilters
                  ? "No issues matched your active search or filters."
                  : "Report your first bug to begin tracking and triage."
              }
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" size="sm" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => navigate("/bugs/report")}>
                    <Plus className="w-4 h-4" />
                    Report Bug
                  </Button>
                )
              }
            />
          }
          footer={
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              limit={limit}
              onPageChange={(newPage) => setPage(newPage)}
            />
          }
        />
      )}

      {/* Edit Modal */}
      <BugEditModal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        bug={editTarget}
        onSubmit={handleSaveEdit}
        submitting={savingEdit}
      />

      {/* Delete Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete bug?"
        message={`Permanently delete "${deleteTarget?.title || ""}" along with its comments, activity history, and notifications? Only open bugs without attachments can be deleted.`}
        confirmLabel="Delete bug"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
