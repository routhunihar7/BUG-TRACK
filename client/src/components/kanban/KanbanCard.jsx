import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "react-router-dom";
import { CalendarClock, Paperclip, GripVertical } from "lucide-react";
import Avatar from "../common/Avatar";
import { SeverityBadge, PriorityBadge } from "../common/Badges";
import { formatDate, isOverdue } from "../../utils/formatters";

export default function KanbanCard({ bug, isOverlay = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: bug._id,
      data: { bug },
      disabled: isOverlay,
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  const overdue = isOverdue(bug);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 p-3.5 shadow-2xs transition-all select-none ${
        isDragging ? "opacity-35 scale-[0.98]" : "hover:border-indigo-300 dark:hover:border-indigo-600/70"
      } ${isOverlay ? "shadow-xl rotate-[1.5deg] border-indigo-400 cursor-grabbing" : ""}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
          {bug.project?.key || "BUG"}
        </span>

        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label={`Drag ${bug.title}`}
          className="p-1 -mr-1 -mt-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      </div>

      <Link
        to={`/bugs/${bug._id}`}
        className="block text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-2 leading-snug"
      >
        {bug.title}
      </Link>

      <div className="flex flex-wrap items-center gap-1.5 mt-3">
        <SeverityBadge severity={bug.severity} className="text-[11px] py-0" />
        <PriorityBadge priority={bug.priority} className="text-[10px]" />
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {bug.assignedTo ? (
            <>
              <Avatar name={bug.assignedTo.name} size="xs" />
              <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate max-w-[100px]">
                {bug.assignedTo.name}
              </span>
            </>
          ) : (
            <span className="text-[11px] text-slate-400 italic">Unassigned</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11px] text-slate-400">
          {bug.attachments?.length > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <Paperclip className="w-3 h-3" />
              {bug.attachments.length}
            </span>
          )}
          {bug.dueDate && (
            <span
              className={`inline-flex items-center gap-0.5 ${
                overdue ? "text-red-600 dark:text-red-400 font-semibold" : ""
              }`}
            >
              {overdue && <CalendarClock className="w-3 h-3" />}
              {formatDate(bug.dueDate, { year: undefined })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
