import { formatDate } from "./formatters";

// Guard against CSV formula injection (OWASP recommendation)
function sanitizeCsvCell(value) {
  const str = value === null || value === undefined ? "" : String(value);
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportBugsToCsv(bugs, filenamePrefix = "bugtrack-bugs") {
  const headers = [
    "ID",
    "Title",
    "Project",
    "Project Key",
    "Severity",
    "Priority",
    "Status",
    "Assigned To",
    "Reported By",
    "Environment",
    "Due Date",
    "Created Date",
    "Updated Date",
  ];

  const rows = bugs.map((bug) => [
    bug._id || "",
    bug.title || "",
    bug.project?.name || "",
    bug.project?.key || "",
    bug.severity || "",
    bug.priority || "",
    bug.status || "",
    bug.assignedTo?.name || "Unassigned",
    bug.reportedBy?.name || "",
    bug.environment || "",
    bug.dueDate ? formatDate(bug.dueDate) : "",
    bug.createdAt ? formatDate(bug.createdAt) : "",
    bug.updatedAt ? formatDate(bug.updatedAt) : "",
  ]);

  const csvContent = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(",")),
  ].join("\r\n");

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute("download", `${filenamePrefix}-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
