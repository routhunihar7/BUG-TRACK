import Notification from "../models/Notification.js";
import User from "../models/User.js";
import Project from "../models/Project.js";

export const createNotification = async ({
    recipient,
    sender = null,
    bug = null,
    project = null,
    type,
    title,
    message
}) => {
    try {
        if (!recipient) {
            return null;
        }

        if (
            sender &&
            recipient.toString() === sender.toString()
        ) {
            return null;
        }

        const user = await User.findOne({
            _id: recipient,
            isActive: true
        });

        if (!user) {
            return null;
        }

        if (project && user.role !== "admin") {
            const allowed = await Project.exists({
                _id: project,
                $or: [
                    { owner: recipient },
                    { members: recipient }
                ]
            });

            if (!allowed) {
                return null;
            }
        }

        return await Notification.create({
            recipient,
            sender,
            bug,
            project,
            type,
            title,
            message
        });

    } catch (error) {
        console.error(
            "Notification creation failed:",
            error.name
        );

        return null;
    }
};

export const notifyUsers = async (
    recipients,
    notification
) => {
    const uniqueRecipients = [
        ...new Set(
            recipients
                .filter(Boolean)
                .map(id => id.toString())
        )
    ];

    return Promise.all(
        uniqueRecipients.map(recipient =>
            createNotification({
                ...notification,
                recipient
            })
        )
    );
};