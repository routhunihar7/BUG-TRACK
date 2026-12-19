import {
  Bug,
  Pencil,
  UserCheck,
  ArrowRightLeft,
  MessageSquare,
  Paperclip,
  History,
} from "lucide-react";
import Avatar from "../common/Avatar";
import { formatDateTime } from "../../utils/formatters";

const actionMeta = {
  bug_created: {
    icon: Bug,
    tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400",
  },
  bug_updated: {
    icon: Pencil,
    tone: "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400",
  },
  bug_assigned: {
    icon: UserCheck,
    tone: "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400",
  },
  status_changed: {
    icon: ArrowRightLeft,
    tone: "bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400",
  },
  comment_added: {
    icon: MessageSquare,
    tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400",
  },
  comment_updated: {
    icon: Pencil,
    tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400",
  },
  comment_deleted: {
    icon: MessageSquare,
    tone: "bg-red-50 text-red-600 dark:bg-red-950/70 dark:text-red-400",
  },
  attachment_added: {
    icon: Paperclip,
    tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
  attachment_removed: {
    icon: Paperclip,
    tone: "bg-red-50 text-red-600 dark:bg-red-950/70 dark:text-red-400",
  },
};

export default function ActivityTimeline({ activities = [] }) {
  if (activities.length === 0) {
    return (
      <div className="py-10 text-center text-slate-500 dark:text-slate-400">
        <History className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
        <p className="text-sm font-medium">No activity recorded yet</p>
      </div>
    );
  }

  return (
    <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
      {activities.map((activity) => {
        const meta = actionMeta[activity.action] || {
          icon: History,
          tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
        };
        const Icon = meta.icon;
        // Backend Activity model uses `user` as the actor field
        const actor = activity.user;

        return (
          <div key={activity._id} className="relative flex items-start gap-3.5">
            <div
              className={`-ml-6 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ring-4 ring-white dark:ring-slate-900 z-10 ${meta.tone}`}
            >
              <Icon className="w-3.5 h-3.5" />
            </div>

            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                {actor?.name && (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Avatar name={actor.name} src={actor.avatar} size="xs" />
                    {actor.name}
                  </span>
                )}
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  {activity.description}
                </span>
              </div>

              {activity.action === "status_changed" &&
                activity.oldValue &&
                activity.newValue && (
                  <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                    {String(activity.oldValue)} → {String(activity.newValue)}
                  </p>
                )}

              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                {formatDateTime(activity.createdAt)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
