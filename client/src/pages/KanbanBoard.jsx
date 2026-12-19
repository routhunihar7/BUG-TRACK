import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { RefreshCw, Plus, Info } from "lucide-react";
import toast from "react-hot-toast";
import { bugService } from "../services/bugService";
import { projectService } from "../services/projectService";
import { getErrorMessage, isCanceledError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import Button from "../components/common/Button";
import SearchBar from "../components/common/SearchBar";
import Select from "../components/common/Select";
import FilterBar from "../components/common/FilterBar";
import ErrorState from "../components/common/ErrorState";
import { Skeleton } from "../components/common/Skeleton";
import KanbanColumn from "../components/kanban/KanbanColumn";
import KanbanCard from "../components/kanban/KanbanCard";
import {
  SEVERITY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_LABELS,
  getTransitionBlockReason,
} from "../utils/constants";

const COLUMNS = [
  { id: "open", title: "Open", accentClass: "bg-indigo-500" },
  { id: "in-progress", title: "In Progress", accentClass: "bg-amber-500" },
  { id: "resolved", title: "Resolved", accentClass: "bg-emerald-500" },
  { id: "closed", title: "Closed", accentClass: "bg-slate-400" },
  { id: "reopened", title: "Reopened", accentClass: "bg-red-500" },
];

export default function KanbanBoard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [totalBugs, setTotalBugs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 300);
  const [projectFilter, setProjectFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const [activeBug, setActiveBug] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  useEffect(() => {
    const controller = new AbortController();
    projectService
      .getProjects(controller.signal)
      .then((res) => setProjects(res.projects || []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const fetchBoardBugs = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const result = await bugService.getAllMatchingBugs(
          {
            search: debouncedSearch.trim(),
            project: projectFilter,
            severity: severityFilter,
            priority: priorityFilter,
            sort: "updated",
          },
          5
        );
        setBugs(result.bugs || []);
        setTotalBugs(result.total ?? result.bugs.length);
      } catch (err) {
        if (!isCanceledError(err)) {
          setError(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedSearch, projectFilter, severityFilter, priorityFilter]
  );

  useEffect(() => {
    let active = true;
    bugService
      .getAllMatchingBugs(
        {
          search: debouncedSearch.trim(),
          project: projectFilter,
          severity: severityFilter,
          priority: priorityFilter,
          sort: "updated",
        },
        5
      )
      .then((result) => {
        if (!active) return;
        setBugs(result.bugs || []);
        setTotalBugs(result.total ?? result.bugs.length);
        setError("");
      })
      .catch((err) => {
        if (active && !isCanceledError(err)) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, projectFilter, severityFilter, priorityFilter]);

  const grouped = useMemo(() => {
    const map = {
      open: [],
      "in-progress": [],
      resolved: [],
      closed: [],
      reopened: [],
    };
    bugs.forEach((b) => {
      if (map[b.status]) {
        map[b.status].push(b);
      }
    });
    return map;
  }, [bugs]);

  const handleDragStart = (event) => {
    const dragged = event.active.data.current?.bug;
    if (dragged) setActiveBug(dragged);
  };

  const handleDragCancel = () => {
    setActiveBug(null);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveBug(null);
    if (!over) return;

    const targetStatus = over.id;
    const bug = active.data.current?.bug;
    if (!bug || bug.status === targetStatus) return;

    // Validate lifecycle & role hint client-side before optimistic move
    const blockReason = getTransitionBlockReason(bug, targetStatus, user);
    if (blockReason) {
      toast.error(blockReason);
      return;
    }

    const previousBugs = bugs;
    const previousStatus = bug.status;

    // Optimistic update
    setBugs((prev) =>
      prev.map((item) =>
        item._id === bug._id ? { ...item, status: targetStatus } : item
      )
    );

    try {
      await bugService.updateStatus(bug._id, targetStatus);
      toast.success(
        `Moved to ${STATUS_LABELS[targetStatus] || targetStatus}`
      );
    } catch (err) {
      // Revert strictly to previous position on backend rejection
      setBugs(previousBugs);
      toast.error(
        getErrorMessage(err) ||
          `Reverted to ${STATUS_LABELS[previousStatus] || previousStatus}`
      );
    }
  };

  const hasFilters = Boolean(
    searchInput || projectFilter || severityFilter || priorityFilter
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kanban Board
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Drag cards across columns to transition issue status ({totalBugs}{" "}
            {totalBugs === 1 ? "bug" : "bugs"}).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchBoardBugs(true)}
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
      <FilterBar
        hasActiveFilters={hasFilters}
        onClear={() => {
          setSearchInput("");
          setProjectFilter("");
          setSeverityFilter("");
          setPriorityFilter("");
        }}
      >
        <SearchBar
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Search bugs..."
          className="w-full sm:w-56"
        />
        <Select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          placeholder="All projects"
          options={projects.map((p) => ({
            value: p._id,
            label: `${p.key} — ${p.name}`,
          }))}
          containerClassName="w-full sm:w-48"
        />
        <Select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          placeholder="All severities"
          options={SEVERITY_OPTIONS}
          containerClassName="w-full sm:w-36"
        />
        <Select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          placeholder="All priorities"
          options={PRIORITY_OPTIONS}
          containerClassName="w-full sm:w-36"
        />
      </FilterBar>

      {/* Lifecycle Legend */}
      <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/50 text-xs text-indigo-800 dark:text-indigo-300">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Workflow rules:</strong> Open → In Progress → Resolved
          (assigned Developer or Admin) · Resolved → Closed / Reopened &amp;
          Closed → Reopened (Tester or Admin) · Reopened → In Progress. All
          moves are enforced server-side.
        </span>
      </div>

      {/* Board */}
      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <Skeleton
              key={col.id}
              className="w-[290px] h-[440px] shrink-0 rounded-2xl"
            />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchBoardBugs(false)} />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragCancel={handleDragCancel}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 items-start">
            {COLUMNS.map((col) => {
              let dropHint = null;
              if (activeBug && activeBug.status !== col.id) {
                dropHint = getTransitionBlockReason(activeBug, col.id, user)
                  ? "invalid"
                  : "valid";
              }
              return (
                <KanbanColumn
                  key={col.id}
                  id={col.id}
                  title={col.title}
                  accentClass={col.accentClass}
                  bugs={grouped[col.id] || []}
                  dropHint={dropHint}
                />
              );
            })}
          </div>

          <DragOverlay>
            {activeBug ? <KanbanCard bug={activeBug} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}
