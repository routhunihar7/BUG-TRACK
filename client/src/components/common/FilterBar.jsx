import { RotateCcw, SlidersHorizontal } from "lucide-react";

export default function FilterBar({
  children,
  onClear,
  hasActiveFilters = false,
  className = "",
}) {
  return (
    <div
      className={`p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filters
        </div>
        {children}
        {hasActiveFilters && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
