import { z } from "zod";

export const updateProfileSchema = z.object({
    name: z.string()
        .trim()
        .min(2)
        .max(50)
}).strict();

export const updateRoleSchema = z.object({
    role: z.enum([
        "admin",
        "developer",
        "tester"
    ])
}).strict();

export const updateUserStatusSchema = z.object({
    isActive: z.boolean()
}).strict();