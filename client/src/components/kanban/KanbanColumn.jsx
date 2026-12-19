import { useDroppable } from "@dnd-kit/core";
import KanbanCard from "./KanbanCard";

export default function KanbanColumn({
  id,
  title,
  accentClass,
  bugs = [],
  dropHint = null,
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  let ringClass = "";
  if (isOver) {
    ringClass =
      dropHint === "valid"
        ? "ring-2 ring-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20"
        : dropHint === "invalid"
        ? "ring-2 ring-red-400 bg-red-50/40 dark:bg-red-950/20"
        : "ring-2 ring-indigo-500";
  } else if (dropHint === "valid") {
    ringClass = "ring-1 ring-dashed ring-emerald-400/70";
  }

  return (
    <div
      ref={setNodeRef}
      className={`w-[280px] sm:w-[295px] shrink-0 rounded-2xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex flex-col max-h-[calc(100vh-270px)] min-h-[380px] transition-all ${ringClass}`}
    >
      <div className="px-4 py-3 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${accentClass}`} />
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {title}
          </h2>
        </div>
        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 tabular-nums">
          {bugs.length}
        </span>
      </div>

      <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
        {bugs.length === 0 ? (
          <div className="h-28 rounded-xl border border-dashed border-slate-300/80 dark:border-slate-700 flex items-center justify-center text-xs text-slate-400 dark:text-slate-500 px-3 text-center">
            No {title.toLowerCase()} bugs
          </div>
        ) : (
          bugs.map((bug) => <KanbanCard key={bug._id} bug={bug} />)
        )}
      </div>
    </div>
  );
}
