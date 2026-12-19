import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  UserPlus,
  CalendarClock,
  CheckCircle2,
  MessageSquare,
  History,
  Paperclip,
  FileText,
  ImageOff,
  Monitor,
  ListOrdered,
  Target,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import { bugService } from "../services/bugService";
import { projectService } from "../services/projectService";
import { getErrorMessage, isCanceledError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Button from "../components/common/Button";
import Avatar from "../components/common/Avatar";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import ErrorState from "../components/common/ErrorState";
import { Skeleton } from "../components/common/Skeleton";
import {
  StatusBadge,
  SeverityBadge,
  PriorityBadge,
  RoleBadge,
} from "../components/common/Badges";
import BugEditModal from "../components/bugs/BugEditModal";
import CommentSection from "../components/bugs/CommentSection";
import ActivityTimeline from "../components/bugs/ActivityTimeline";
import {
  STATUS_LABELS,
  getAllowedNextStatuses,
} from "../utils/constants";
import { formatDate, formatDateTime, isOverdue } from "../utils/formatters";

export default function BugDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [bug, setBug] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [projectDevelopers, setProjectDevelopers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const [selectedDevId, setSelectedDevId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [previewImage, setPreviewImage] = useState(null);

  const loadAll = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const [bugRes, commentsRes, activitiesRes] = await Promise.all([
          bugService.getBug(id, signal),
          bugService.getComments(id, signal),
          bugService.getActivities(id, signal),
        ]);

        const loadedBug = bugRes.bug;
        setBug(loadedBug);
        setComments(commentsRes.comments || []);
        setActivities(activitiesRes.activities || []);
        setSelectedDevId(loadedBug.assignedTo?._id || "");

        // Fetch full project members for admin developer assignment dropdown
        if (isAdmin && loadedBug.project?._id) {
          try {
            const projRes = await projectService.getProject(
              loadedBug.project._id,
              signal
            );
            const devs = (projRes.project?.members || []).filter(
              (m) => m && typeof m === "object" && m.role === "developer"
            );
            setProjectDevelopers(devs);
          } catch {
            setProjectDevelopers([]);
          }
        }
      } catch (err) {
        if (!isCanceledError(err)) {
          setError(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
      }
    },
    [id, isAdmin]
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.all([
      bugService.getBug(id, controller.signal),
      bugService.getComments(id, controller.signal),
      bugService.getActivities(id, controller.signal),
    ])
      .then(async ([bugRes, commentsRes, activitiesRes]) => {
        if (!active) return;
        const loadedBug = bugRes.bug;
        setBug(loadedBug);
        setComments(commentsRes.comments || []);
        setActivities(activitiesRes.activities || []);
        setSelectedDevId(loadedBug.assignedTo?._id || "");
        setError("");

        if (isAdmin && loadedBug.project?._id) {
          try {
            const projRes = await projectService.getProject(
              loadedBug.project._id,
              controller.signal
            );
            if (!active) return;
            const devs = (projRes.project?.members || []).filter(
              (m) => m && typeof m === "object" && m.role === "developer"
            );
            setProjectDevelopers(devs);
          } catch {
            if (active) setProjectDevelopers([]);
          }
        }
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
      controller.abort();
    };
  }, [id, isAdmin]);

  const refreshBugAndActivities = async () => {
    const [bugRes, activitiesRes] = await Promise.all([
      bugService.getBug(id),
      bugService.getActivities(id),
    ]);
    setBug(bugRes.bug);
    setActivities(activitiesRes.activities || []);
    setSelectedDevId(bugRes.bug.assignedTo?._id || "");
  };

  const refreshActivitiesOnly = async () => {
    try {
      const res = await bugService.getActivities(id);
      setActivities(res.activities || []);
    } catch {
      // ignore background refresh error
    }
  };

  const handleAssign = async () => {
    if (!selectedDevId) return;
    setAssigning(true);
    try {
      await bugService.assignBug(id, selectedDevId);
      toast.success("Developer assigned successfully");
      await refreshBugAndActivities();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await bugService.updateStatus(id, newStatus);
      toast.success(`Status updated to ${STATUS_LABELS[newStatus] || newStatus}`);
      await refreshBugAndActivities();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleEditSubmit = async (payload) => {
    setSavingEdit(true);
    try {
      await bugService.updateBug(id, payload);
      toast.success("Bug updated successfully");
      setEditOpen(false);
      await refreshBugAndActivities();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await bugService.deleteBug(id);
      toast.success("Bug deleted successfully");
      navigate("/bugs");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-28 rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-8 h-96 rounded-2xl" />
          <Skeleton className="lg:col-span-4 h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !bug) {
    return (
      <div className="space-y-4">
        <Link
          to="/bugs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Bugs
        </Link>
        <ErrorState
          title="Unable to load bug"
          message={error || "Bug not found."}
          onRetry={() => loadAll()}
        />
      </div>
    );
  }

  const projectActive = bug.project?.status === "active";
  const reporterId =
    typeof bug.reportedBy === "object" ? bug.reportedBy?._id : bug.reportedBy;
  const canEdit = (isAdmin || reporterId === user?._id) && projectActive;
  const canAssign =
    isAdmin &&
    projectActive &&
    ["open", "reopened", "in-progress"].includes(bug.status);
  const canDelete =
    isAdmin &&
    projectActive &&
    bug.status === "open" &&
    !(bug.attachments?.length > 0);
  const allowedStatuses = projectActive ? getAllowedNextStatuses(bug, user) : [];
  const overdue = isOverdue(bug);

  const tabs = [
    { id: "overview", label: "Overview", icon: FileText },
    { id: "comments", label: "Comments", icon: MessageSquare, count: comments.length },
    { id: "activity", label: "Activity History", icon: History, count: activities.length },
    { id: "attachments", label: "Attachments", icon: Paperclip, count: bug.attachments?.length || 0 },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back link & Top Header */}
      <div>
        <Link
          to="/bugs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Bugs
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-mono font-semibold rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                {bug.project?.key || "BUG"}
              </span>
              <StatusBadge status={bug.status} />
              <SeverityBadge severity={bug.severity} />
              <PriorityBadge priority={bug.priority} />
              {overdue && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60">
                  <CalendarClock className="w-3 h-3" />
                  Overdue
                </span>
              )}
              {!projectActive && (
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Project {bug.project?.status} (Read-only)
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white break-words">
              {bug.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canEdit && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="w-4 h-4" />
                Edit
              </Button>
            )}
            {canDelete && (
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Tabs & Content */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {tab.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                        isActive
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Description
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                    {bug.description}
                  </p>
                </div>

                {bug.stepsToReproduce && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      <ListOrdered className="w-3.5 h-3.5" />
                      Steps to Reproduce
                    </h2>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words bg-slate-50 dark:bg-slate-800/40 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                      {bug.stepsToReproduce}
                    </p>
                  </div>
                )}

                {(bug.expectedResult || bug.actualResult) && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/50">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1.5">
                        <Target className="w-3.5 h-3.5" />
                        Expected Result
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                        {bug.expectedResult || "Not specified"}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/60 dark:border-red-900/50">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-700 dark:text-red-400 mb-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Actual Result
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                        {bug.actualResult || "Not specified"}
                      </p>
                    </div>
                  </div>
                )}

                {bug.environment && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      <Monitor className="w-3.5 h-3.5" />
                      Environment
                    </h2>
                    <p className="text-sm font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-800 inline-block">
                      {bug.environment}
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "comments" && (
              <CommentSection
                bugId={id}
                comments={comments}
                projectActive={projectActive}
                onCommentsChange={(next) => {
                  setComments(next);
                  refreshActivitiesOnly();
                }}
              />
            )}

            {activeTab === "activity" && (
              <ActivityTimeline activities={activities} />
            )}

            {activeTab === "attachments" && (
              <div className="space-y-4">
                {bug.attachments?.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {bug.attachments.map((att, idx) => (
                      <button
                        key={att.publicId || idx}
                        type="button"
                        onClick={() => setPreviewImage(att)}
                        className="group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 text-left hover:border-indigo-400 transition-colors"
                      >
                        <img
                          src={att.url}
                          alt={att.filename}
                          className="w-full h-44 object-cover bg-slate-100 dark:bg-slate-800"
                        />
                        <div className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                          {att.filename}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-500 dark:text-slate-400">
                    <ImageOff className="w-9 h-9 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      No attachments
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                      Screenshot upload and removal endpoints are not yet
                      implemented on the backend server. Existing attachments
                      will preview here once uploaded.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Metadata & Actions */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Status Workflow Actions */}
          {projectActive && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Lifecycle Actions
              </h2>

              {allowedStatuses.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {allowedStatuses.map((next) => (
                    <Button
                      key={next}
                      variant={
                        next === "resolved" || next === "closed"
                          ? "success"
                          : next === "reopened"
                          ? "danger-outline"
                          : "primary"
                      }
                      size="sm"
                      loading={updatingStatus}
                      onClick={() => handleStatusChange(next)}
                      className="w-full"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark as {STATUS_LABELS[next] || next}
                    </Button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {bug.status === "open" && !bug.assignedTo
                    ? "Assign a developer before moving this bug to In Progress."
                    : "No status transitions are available for your role in the current state."}
                </p>
              )}
            </div>
          )}

          {/* Assign Developer (Admin only) */}
          {canAssign && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Assign Developer
              </h2>
              {projectDevelopers.length > 0 ? (
                <div className="space-y-2.5">
                  <select
                    value={selectedDevId}
                    onChange={(e) => setSelectedDevId(e.target.value)}
                    aria-label="Select developer"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    <option value="">Select a project developer...</option>
                    {projectDevelopers.map((dev) => (
                      <option key={dev._id} value={dev._id}>
                        {dev.name} ({dev.email})
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    onClick={handleAssign}
                    disabled={!selectedDevId || selectedDevId === bug.assignedTo?._id}
                    loading={assigning}
                    className="w-full"
                  >
                    <UserPlus className="w-4 h-4" />
                    {bug.assignedTo ? "Reassign developer" : "Assign developer"}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No developers are members of this project yet. Add a developer
                  in{" "}
                  <Link
                    to={`/projects?selected=${bug.project?._id}`}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                  >
                    Projects
                  </Link>{" "}
                  first.
                </p>
              )}
            </div>
          )}

          {/* Issue Details Card */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Issue Details
            </h2>

            <dl className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Project
                </dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                  <Link
                    to={`/projects?selected=${bug.project?._id}`}
                    className="hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {bug.project?.name || "—"}
                  </Link>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Assigned To
                </dt>
                <dd>
                  {bug.assignedTo ? (
                    <div className="flex items-center gap-2">
                      <Avatar name={bug.assignedTo.name} size="xs" />
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {bug.assignedTo.name}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 italic">
                      Unassigned
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Reported By
                </dt>
                <dd className="flex items-center gap-2">
                  <Avatar name={bug.reportedBy?.name || "User"} size="xs" />
                  <div className="text-right">
                    <span className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                      {bug.reportedBy?.name || "—"}
                    </span>
                    {bug.reportedBy?.role && (
                      <RoleBadge role={bug.reportedBy.role} className="mt-0.5 text-[10px] py-0" />
                    )}
                  </div>
                </dd>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Created</dt>
                  <dd className="text-slate-700 dark:text-slate-300">
                    {formatDateTime(bug.createdAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Updated</dt>
                  <dd className="text-slate-700 dark:text-slate-300">
                    {formatDateTime(bug.updatedAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Due Date</dt>
                  <dd
                    className={
                      overdue
                        ? "text-red-600 dark:text-red-400 font-semibold"
                        : "text-slate-700 dark:text-slate-300"
                    }
                  >
                    {bug.dueDate ? formatDate(bug.dueDate) : "None"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Resolved</dt>
                  <dd className="text-emerald-600 dark:text-emerald-400 font-medium">
                    {bug.resolvedAt ? formatDateTime(bug.resolvedAt) : "—"}
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      {/* Edit Modal */}
      <BugEditModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        bug={bug}
        onSubmit={handleEditSubmit}
        submitting={savingEdit}
      />

      {/* Delete Confirmation */}
      <ConfirmationDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete bug?"
        message="This will permanently delete this bug along with all comments, activities, and related notifications."
        confirmLabel="Delete bug"
        variant="danger"
        loading={deleting}
      />

      {/* Image Preview Modal */}
      <Modal
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.filename || "Attachment Preview"}
        size="3xl"
      >
        {previewImage && (
          <img
            src={previewImage.url}
            alt={previewImage.filename}
            className="w-full h-auto max-h-[70vh] object-contain rounded-lg mx-auto"
          />
        )}
      </Modal>
    </div>
  );
}
