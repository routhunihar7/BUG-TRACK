const statusStyles = {
  open: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60",
  "in-progress":
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  resolved:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60",
  closed:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  reopened:
    "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60",
  active:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60",
  completed:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60",
  archived:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
};

const statusDots = {
  open: "bg-indigo-500",
  "in-progress": "bg-amber-500",
  resolved: "bg-emerald-500",
  closed: "bg-slate-400",
  reopened: "bg-red-500",
  active: "bg-emerald-500",
  completed: "bg-indigo-500",
  archived: "bg-slate-400",
};

const statusLabels = {
  open: "Open",
  "in-progress": "In Progress",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
  active: "Active",
  completed: "Completed",
  archived: "Archived",
};

export function StatusBadge({ status, className = "" }) {
  const key = status || "open";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full border whitespace-nowrap ${
        statusStyles[key] || statusStyles.open
      } ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          statusDots[key] || statusDots.open
        }`}
      />
      {statusLabels[key] || key}
    </span>
  );
}

const severityStyles = {
  critical:
    "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60",
  high: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/60",
  medium:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  low: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60",
};

export function SeverityBadge({ severity, className = "" }) {
  const key = severity || "medium";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border capitalize whitespace-nowrap ${
        severityStyles[key] || severityStyles.medium
      } ${className}`}
    >
      {key}
    </span>
  );
}

const priorityStyles = {
  P0: "bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300",
  P1: "bg-orange-100 text-orange-800 dark:bg-orange-950/80 dark:text-orange-300",
  P2: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300",
  P3: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export function PriorityBadge({ priority, className = "" }) {
  const key = priority || "P2";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded font-mono whitespace-nowrap ${
        priorityStyles[key] || priorityStyles.P2
      } ${className}`}
    >
      {key}
    </span>
  );
}

const roleStyles = {
  admin:
    "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60",
  developer:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60",
  tester:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60",
};

export function RoleBadge({ role, className = "" }) {
  const key = role || "tester";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border capitalize whitespace-nowrap ${
        roleStyles[key] || roleStyles.tester
      } ${className}`}
    >
      {key}
    </span>
  );
}
