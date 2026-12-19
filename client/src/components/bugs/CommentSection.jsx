import { useState } from "react";
import { MessageSquare, Send, Pencil, Trash2, Check, X } from "lucide-react";
import toast from "react-hot-toast";
import Avatar from "../common/Avatar";
import { RoleBadge } from "../common/Badges";
import Button from "../common/Button";
import ConfirmationDialog from "../common/ConfirmationDialog";
import { bugService } from "../../services/bugService";
import { getErrorMessage } from "../../services/api";
import { formatRelativeTime } from "../../utils/formatters";
import { useAuth } from "../../context/AuthContext";

export default function CommentSection({
  bugId,
  comments = [],
  projectActive = true,
  onCommentsChange,
}) {
  const { user, isAdmin } = useAuth();
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editingContent, setEditingContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      const res = await bugService.addComment(bugId, trimmed);
      setContent("");
      onCommentsChange([...comments, res.comment]);
      toast.success("Comment added");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (commentId) => {
    const trimmed = editingContent.trim();
    if (!trimmed) return;
    setSavingEdit(true);
    try {
      const res = await bugService.updateComment(bugId, commentId, trimmed);
      onCommentsChange(
        comments.map((c) => (c._id === commentId ? res.comment : c))
      );
      setEditingId(null);
      setEditingContent("");
      toast.success("Comment updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await bugService.deleteComment(bugId, deleteTarget._id);
      onCommentsChange(comments.filter((c) => c._id !== deleteTarget._id));
      setDeleteTarget(null);
      toast.success("Comment deleted");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {projectActive ? (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3"
        >
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Write a comment or technical update..."
            aria-label="Add a comment"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-y"
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              {content.length}/2000 characters
            </span>
            <Button
              type="submit"
              size="sm"
              loading={submitting}
              disabled={!content.trim()}
            >
              <Send className="w-3.5 h-3.5" />
              Post comment
            </Button>
          </div>
        </form>
      ) : (
        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300">
          This project is not active. Comments are read-only.
        </div>
      )}

      {comments.length === 0 ? (
        <div className="py-10 text-center text-slate-500 dark:text-slate-400">
          <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
          <p className="text-sm font-medium">No comments yet</p>
          <p className="text-xs text-slate-400 mt-0.5">
            Start the discussion with reproduction findings or fix updates.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const authorId = comment.author?._id || comment.author;
            const isAuthor = authorId === user?._id;
            const canDelete = (isAuthor || isAdmin) && projectActive;
            const canEdit = isAuthor && projectActive;
            const isEditing = editingId === comment._id;

            return (
              <div
                key={comment._id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={comment.author?.name || "User"}
                      src={comment.author?.avatar}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {comment.author?.name || "Unknown user"}
                        </span>
                        {comment.author?.role && (
                          <RoleBadge role={comment.author.role} />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {formatRelativeTime(comment.createdAt)}
                        {comment.isEdited && " · Edited"}
                      </p>
                    </div>
                  </div>

                  {(canEdit || canDelete) && !isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment._id);
                            setEditingContent(comment.content);
                          }}
                          title="Edit comment"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(comment)}
                          title={
                            isAdmin && !isAuthor
                              ? "Delete comment (Admin moderation)"
                              : "Delete comment"
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      rows={3}
                      maxLength={2000}
                      className="w-full rounded-lg border border-indigo-400 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => {
                          setEditingId(null);
                          setEditingContent("");
                        }}
                        disabled={savingEdit}
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </Button>
                      <Button
                        size="xs"
                        onClick={() => handleSaveEdit(comment._id)}
                        loading={savingEdit}
                        disabled={!editingContent.trim()}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete comment?"
        message="This comment will be permanently removed and logged in the bug activity history."
        confirmLabel="Delete comment"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
