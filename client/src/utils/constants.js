export const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "reopened", label: "Reopened" },
];

export const SEVERITY_OPTIONS = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export const PRIORITY_OPTIONS = [
  { value: "P0", label: "P0 — Immediate" },
  { value: "P1", label: "P1 — High" },
  { value: "P2", label: "P2 — Medium" },
  { value: "P3", label: "P3 — Low" },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "updated", label: "Recently updated" },
];

export const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "developer", label: "Developer" },
  { value: "tester", label: "Tester" },
];

export const PROJECT_STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

export const BUG_TRANSITIONS = {
  open: ["in-progress"],
  "in-progress": ["resolved"],
  resolved: ["closed", "reopened"],
  closed: ["reopened"],
  reopened: ["in-progress"],
};

export const STATUS_LABELS = {
  open: "Open",
  "in-progress": "In Progress",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

export const STATUS_COLORS = {
  open: "#6366f1",
  "in-progress": "#f59e0b",
  resolved: "#16a34a",
  closed: "#64748b",
  reopened: "#dc2626",
};

export const SEVERITY_COLORS = {
  critical: "#dc2626",
  high: "#ea580c",
  medium: "#f59e0b",
  low: "#0ea5e9",
};

export const PRIORITY_COLORS = {
  P0: "#dc2626",
  P1: "#ea580c",
  P2: "#6366f1",
  P3: "#64748b",
};

export function getAllowedNextStatuses(bug, user) {
  if (!bug || !user) return [];
  const allowed = BUG_TRANSITIONS[bug.status] || [];
  const isAdmin = user.role === "admin";
  const assignedId =
    typeof bug.assignedTo === "object" ? bug.assignedTo?._id : bug.assignedTo;
  const isAssignedDev =
    user.role === "developer" && assignedId && assignedId === user._id;

  return allowed.filter((nextStatus) => {
    if (["in-progress", "resolved"].includes(nextStatus)) {
      if (!assignedId) return false;
      return isAdmin || isAssignedDev;
    }
    if (["closed", "reopened"].includes(nextStatus)) {
      return isAdmin || user.role === "tester";
    }
    return false;
  });
}

export function getTransitionBlockReason(bug, targetStatus, user) {
  if (!bug || !user) return "You must be signed in.";
  if (bug.status === targetStatus) return null;
  if (bug.project && typeof bug.project === "object" && bug.project.status !== "active") {
    return "Only active projects can be modified.";
  }

  const allowed = BUG_TRANSITIONS[bug.status] || [];
  if (!allowed.includes(targetStatus)) {
    return `Cannot move directly from ${STATUS_LABELS[bug.status] || bug.status} to ${STATUS_LABELS[targetStatus] || targetStatus}.`;
  }

  const isAdmin = user.role === "admin";
  const assignedId =
    typeof bug.assignedTo === "object" ? bug.assignedTo?._id : bug.assignedTo;
  const isAssignedDev =
    user.role === "developer" && assignedId && assignedId === user._id;

  if (["in-progress", "resolved"].includes(targetStatus)) {
    if (!assignedId) {
      return "Assign a developer before starting or resolving this bug.";
    }
    if (!isAdmin && !isAssignedDev) {
      return "Only the assigned developer or an admin can move bugs to In Progress or Resolved.";
    }
  }

  if (["closed", "reopened"].includes(targetStatus)) {
    if (!isAdmin && user.role !== "tester") {
      return "Only testers or admins can close or reopen bugs.";
    }
  }

  return null;
}

export function getPasswordStrength(password = "") {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;
  let label = "Weak";
  let color = "bg-red-500";
  if (score >= 5) {
    label = "Strong";
    color = "bg-emerald-500";
  } else if (score >= 3) {
    label = "Fair";
    color = "bg-amber-500";
  }

  return { checks, score, label, color };
}
