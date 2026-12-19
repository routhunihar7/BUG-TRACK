import { Users, Calendar, Pencil, Archive, Eye } from "lucide-react";
import { StatusBadge } from "../common/Badges";
import Avatar from "../common/Avatar";
import { formatDate } from "../../utils/formatters";

export default function ProjectCard({
  project,
  isAdmin,
  onView,
  onEdit,
  onManageMembers,
  onArchive,
}) {
  const isArchived = project.status === "archived";

  return (
    <div className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700/70 transition-all shadow-xs flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-block px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 mb-2">
            {project.key}
          </span>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
            {project.name}
          </h3>
        </div>
        <StatusBadge status={project.status} />
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 flex-1">
        {project.description}
      </p>

      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center -space-x-2">
          {(project.members || []).slice(0, 4).map((member) => (
            <Avatar
              key={member._id || member}
              name={member.name || "Member"}
              size="xs"
              className="ring-2 ring-white dark:ring-slate-900"
            />
          ))}
          {(project.members?.length || 0) > 4 && (
            <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
              +{project.members.length - 4}
            </span>
          )}
          <span className="pl-3.5 text-xs">
            {project.members?.length || 0}{" "}
            {project.members?.length === 1 ? "member" : "members"}
          </span>
        </div>

        <span className="flex items-center gap-1 whitespace-nowrap">
          <Calendar className="w-3.5 h-3.5" />
          {formatDate(project.createdAt)}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onView(project)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          Details
        </button>

        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => onManageMembers(project)}
              disabled={isArchived}
              title={isArchived ? "Archived projects cannot be modified" : "Manage members"}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(project)}
              disabled={isArchived}
              title={isArchived ? "Archived projects cannot be updated" : "Edit project"}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            {!isArchived && (
              <button
                type="button"
                onClick={() => onArchive(project)}
                title="Archive project"
                className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
