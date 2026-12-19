import AppError from "./AppError.js";

const transitions = {
    open: ["in-progress"],
    "in-progress": ["resolved"],
    resolved: ["closed", "reopened"],
    closed: ["reopened"],
    reopened: ["in-progress"]
};

export const validateTransition = (
    bug,
    newStatus,
    user
) => {
    const allowed = transitions[bug.status] || [];

    if (!allowed.includes(newStatus)) {
        throw new AppError(
            `Cannot change ${bug.status} to ${newStatus}`,
            400
        );
    }

    const isAdmin = user.role === "admin";

    const isAssignedDeveloper =
        user.role === "developer" &&
        bug.assignedTo?.toString() ===
        user._id.toString();

    if (
        ["in-progress", "resolved"].includes(newStatus)
    ) {
        if (!bug.assignedTo) {
            throw new AppError(
                "Assign a developer before starting work",
                400
            );
        }

        if (!isAdmin && !isAssignedDeveloper) {
            throw new AppError(
                "Only the assigned developer or admin can perform this action",
                403
            );
        }
    }

    if (
        ["closed", "reopened"].includes(newStatus)
    ) {
        if (!isAdmin && user.role !== "tester") {
            throw new AppError(
                "Only testers or admins can verify bugs",
                403
            );
        }
    }
};