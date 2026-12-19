import { Loader2 } from "lucide-react";

export default function Loader({ label = "Loading...", fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 gap-3">
        <div className="w-11 h-11 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/15 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-spin" />
        </div>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {label}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2.5 py-12 text-slate-500 dark:text-slate-400">
      <Loader2 className="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
