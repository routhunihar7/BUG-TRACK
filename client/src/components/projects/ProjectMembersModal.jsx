import { useState } from "react";
import { UserPlus, Trash2, Crown } from "lucide-react";
import Modal from "../common/Modal";
import Select from "../common/Select";
import Button from "../common/Button";
import Avatar from "../common/Avatar";
import { RoleBadge } from "../common/Badges";

export default function ProjectMembersModal({
  isOpen,
  onClose,
  project,
  allUsers = [],
  onAddMember,
  onRemoveMember,
  busy = false,
}) {
  const [selectedUserId, setSelectedUserId] = useState("");

  if (!project) return null;

  const ownerId =
    typeof project.owner === "object" ? project.owner?._id : project.owner;
  const memberIds = new Set(
    (project.members || []).map((m) => (typeof m === "object" ? m._id : m))
  );

  const availableUsers = allUsers.filter(
    (u) => u.isActive && !memberIds.has(u._id)
  );

  const handleAdd = async () => {
    if (!selectedUserId) return;
    await onAddMember(project._id, selectedUserId);
    setSelectedUserId("");
  };

  const isArchived = project.status === "archived";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Manage Members · ${project.key}`}
      description={`Add or remove team members in "${project.name}".`}
      size="lg"
    >
      <div className="space-y-5">
        {!isArchived && (
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <div className="flex-1">
              <Select
                label="Add active user"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                placeholder={
                  availableUsers.length > 0
                    ? "Select a team member..."
                    : "All active users are already members"
                }
                options={availableUsers.map((u) => ({
                  value: u._id,
                  label: `${u.name} (${u.role}) — ${u.email}`,
                }))}
                disabled={availableUsers.length === 0 || busy}
              />
            </div>
            <Button
              onClick={handleAdd}
              disabled={!selectedUserId || busy}
              loading={busy}
            >
              <UserPlus className="w-4 h-4" />
              Add member
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Current Members ({project.members?.length || 0})
          </h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {(project.members || []).map((member) => {
              const memberId = member._id || member;
              const isOwner = memberId === ownerId;
              return (
                <div
                  key={memberId}
                  className="flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={member.name || "User"} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                        {member.name || memberId}
                        {isOwner && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                            <Crown className="w-2.5 h-2.5" />
                            Owner
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {member.email || ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {member.role && <RoleBadge role={member.role} />}
                    {!isOwner && !isArchived && (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(project._id, memberId)}
                        disabled={busy}
                        title="Remove member"
                        aria-label={`Remove ${member.name || "member"}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
