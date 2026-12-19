import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Plus,
  LayoutGrid,
  List,
  FolderKanban,
  Users,
  Pencil,
  Archive,
  Eye,
  Bug,
  RefreshCw,
  Crown,
} from "lucide-react";
import toast from "react-hot-toast";
import { projectService } from "../services/projectService";
import { userService } from "../services/userService";
import { getErrorMessage, isCanceledError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Button from "../components/common/Button";
import SearchBar from "../components/common/SearchBar";
import Select from "../components/common/Select";
import DataTable from "../components/common/DataTable";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorState from "../components/common/ErrorState";
import Avatar from "../components/common/Avatar";
import { StatusBadge, RoleBadge } from "../components/common/Badges";
import { Skeleton } from "../components/common/Skeleton";
import ProjectCard from "../components/projects/ProjectCard";
import ProjectFormModal from "../components/projects/ProjectFormModal";
import ProjectMembersModal from "../components/projects/ProjectMembersModal";
import { PROJECT_STATUS_OPTIONS } from "../utils/constants";
import { formatDate } from "../utils/formatters";

export default function Projects() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [viewMode, setViewMode] = useState("grid");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [detailsProject, setDetailsProject] = useState(null);
  const [membersProject, setMembersProject] = useState(null);
  const [membersBusy, setMembersBusy] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const fetchProjects = useCallback(async (isRefresh = false, signal) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await projectService.getProjects(signal);
      setProjects(res.projects || []);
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
    projectService
      .getProjects(controller.signal)
      .then((res) => {
        setProjects(res.projects || []);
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
    if (isAdmin) {
      userService
        .getUsers(controller.signal)
        .then((res) => setAllUsers(res.users || []))
        .catch(() => {});
    }
    return () => controller.abort();
  }, [isAdmin]);

  // Open project details modal if linked from notification
  const selectedId = searchParams.get("selected");
  useEffect(() => {
    if (selectedId && projects.length > 0) {
      const found = projects.find((p) => p._id === selectedId);
      if (found) {
        const timer = setTimeout(() => {
          setDetailsProject(found);
          setSearchParams({}, { replace: true });
        }, 0);
        return () => clearTimeout(timer);
      }
    }
    return undefined;
  }, [selectedId, projects, setSearchParams]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          p.name?.toLowerCase().includes(q) ||
          p.key?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [projects, search, statusFilter]);

  const refreshSingleProject = async (id) => {
    const res = await projectService.getProject(id);
    const updated = res.project;
    setProjects((prev) => prev.map((p) => (p._id === id ? updated : p)));
    if (membersProject?._id === id) setMembersProject(updated);
    if (detailsProject?._id === id) setDetailsProject(updated);
  };

  const handleSaveProject = async (values) => {
    setSubmitting(true);
    try {
      if (editingProject) {
        await projectService.updateProject(editingProject._id, values);
        toast.success("Project updated successfully");
        await refreshSingleProject(editingProject._id);
      } else {
        await projectService.createProject(values);
        toast.success("Project created successfully");
        await fetchProjects(true);
      }
      setFormOpen(false);
      setEditingProject(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMember = async (projectId, userId) => {
    setMembersBusy(true);
    try {
      await projectService.addMember(projectId, userId);
      toast.success("Member added to project");
      await refreshSingleProject(projectId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setMembersBusy(false);
    }
  };

  const handleRemoveMember = async (projectId, userId) => {
    setMembersBusy(true);
    try {
      await projectService.removeMember(projectId, userId);
      toast.success("Member removed from project");
      await refreshSingleProject(projectId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setMembersBusy(false);
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await projectService.archiveProject(archiveTarget._id);
      toast.success(`Project "${archiveTarget.name}" archived`);
      await refreshSingleProject(archiveTarget._id);
      setArchiveTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setArchiving(false);
    }
  };

  const tableColumns = [
    {
      key: "name",
      header: "Project",
      render: (project) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {project.name}
          </p>
          <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
            {project.key}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (project) => <StatusBadge status={project.status} />,
    },
    {
      key: "owner",
      header: "Owner",
      render: (project) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {project.owner?.name || "—"}
        </span>
      ),
    },
    {
      key: "members",
      header: "Members",
      render: (project) => (
        <span className="text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums">
          {project.members?.length || 0}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (project) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {formatDate(project.createdAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (project) => {
        const isArchived = project.status === "archived";
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setDetailsProject(project)}
              title="View details"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
            >
              <Eye className="w-4 h-4" />
            </button>
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setMembersProject(project)}
                  disabled={isArchived}
                  title="Manage members"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <Users className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(project);
                    setFormOpen(true);
                  }}
                  disabled={isArchived}
                  title="Edit project"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {!isArchived && (
                  <button
                    type="button"
                    onClick={() => setArchiveTarget(project)}
                    title="Archive project"
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                )}
              </>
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
            Projects
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAdmin
              ? "Create projects, manage team membership, and monitor active workspaces."
              : "Projects you own or belong to."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchProjects(true)}
            loading={refreshing}
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          {isAdmin && (
            <Button
              size="sm"
              onClick={() => {
                setEditingProject(null);
                setFormOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              New Project
            </Button>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 justify-between">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by name, key, or description..."
            className="sm:w-72"
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="All statuses"
            options={PROJECT_STATUS_OPTIONS}
            containerClassName="sm:w-44"
          />
        </div>

        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800/60 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Card view"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === "grid"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === "table"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchProjects(false)} />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={projects.length === 0 ? "No projects yet" : "No matching projects"}
          description={
            projects.length === 0
              ? isAdmin
                ? "Create your first project to organize bugs and invite team members."
                : "You haven't been added to any projects yet. Ask an administrator to assign you."
              : "Try adjusting your search query or status filter."
          }
          action={
            isAdmin && projects.length === 0 ? (
              <Button
                size="sm"
                onClick={() => {
                  setEditingProject(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Create Project
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project._id}
              project={project}
              isAdmin={isAdmin}
              onView={setDetailsProject}
              onEdit={(p) => {
                setEditingProject(p);
                setFormOpen(true);
              }}
              onManageMembers={setMembersProject}
              onArchive={setArchiveTarget}
            />
          ))}
        </div>
      ) : (
        <DataTable
          columns={tableColumns}
          data={filteredProjects}
          onRowClick={setDetailsProject}
        />
      )}

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(detailsProject)}
        onClose={() => setDetailsProject(null)}
        title={detailsProject?.name || "Project Details"}
        description={
          detailsProject ? `Key: ${detailsProject.key} · Created ${formatDate(detailsProject.createdAt)}` : ""
        }
        size="lg"
        footer={
          detailsProject && (
            <>
              <Button
                variant="secondary"
                onClick={() => setDetailsProject(null)}
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  const pid = detailsProject._id;
                  setDetailsProject(null);
                  navigate(`/bugs?project=${pid}`);
                }}
              >
                <Bug className="w-4 h-4" />
                View project bugs
              </Button>
            </>
          )
        }
      >
        {detailsProject && (
          <div className="space-y-5">
            <div className="flex items-center gap-2.5">
              <StatusBadge status={detailsProject.status} />
              <span className="px-2 py-0.5 text-xs font-mono font-semibold rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                {detailsProject.key}
              </span>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Description
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {detailsProject.description}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Team Members ({detailsProject.members?.length || 0})
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {(detailsProject.members || []).map((member) => {
                  const ownerId =
                    typeof detailsProject.owner === "object"
                      ? detailsProject.owner?._id
                      : detailsProject.owner;
                  const isOwner = (member._id || member) === ownerId;
                  return (
                    <div
                      key={member._id || member}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={member.name || "User"} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-1.5 truncate">
                            {member.name || "Unknown"}
                            {isOwner && (
                              <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            )}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {member.email || ""}
                          </p>
                        </div>
                      </div>
                      {member.role && <RoleBadge role={member.role} />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Modal */}
      {isAdmin && (
        <ProjectFormModal
          isOpen={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditingProject(null);
          }}
          onSubmit={handleSaveProject}
          project={editingProject}
          submitting={submitting}
        />
      )}

      {/* Manage Members Modal */}
      {isAdmin && (
        <ProjectMembersModal
          isOpen={Boolean(membersProject)}
          onClose={() => setMembersProject(null)}
          project={membersProject}
          allUsers={allUsers}
          onAddMember={handleAddMember}
          onRemoveMember={handleRemoveMember}
          busy={membersBusy}
        />
      )}

      {/* Archive Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
        title="Archive project?"
        message={`Archiving "${archiveTarget?.name || ""}" will make it read-only. Bugs, comments, and members inside archived projects cannot be modified.`}
        confirmLabel="Archive project"
        variant="danger"
        loading={archiving}
      />
    </div>
  );
}
