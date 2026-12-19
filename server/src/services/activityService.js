import Activity from "../models/Activity.js";

export const logActivity = async ({
    bug,
    project,
    user,
    action,
    description,
    oldValue = null,
    newValue = null
}) => {
    try {
        return await Activity.create({
            bug,
            project,
            user,
            action,
            description,
            oldValue,
            newValue
        });
    } catch (error) {
        console.error(
            "Activity logging failed:",
            error.name
        );

        return null;
    }
};