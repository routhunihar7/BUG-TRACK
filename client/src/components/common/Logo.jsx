import { Bug } from "lucide-react";

export default function Logo({ collapsed = false, className = "" }) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/25 shrink-0">
        <Bug className="w-5 h-5" />
      </div>
      {!collapsed && (
        <div className="leading-tight min-w-0">
          <span className="block font-bold text-slate-900 dark:text-white tracking-tight text-base">
            BugTrack
          </span>
          <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 tracking-wide uppercase">
            Report · Track · Resolve
          </span>
        </div>
      )}
    </div>
  );
}
