import { z } from "zod";

export const objectIdSchema = z.string()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid resource ID");

export const createProjectSchema = z.object({
    name: z.string()
        .trim()
        .min(3)
        .max(100),

    description: z.string()
        .trim()
        .min(1)
        .max(1000),

    key: z.string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9]{2,10}$/)
}).strict();

export const updateProjectSchema = z.object({
    name: z.string()
        .trim()
        .min(3)
        .max(100)
        .optional(),

    description: z.string()
        .trim()
        .min(1)
        .max(1000)
        .optional(),

    status: z.enum([
        "active",
        "completed"
    ]).optional()
}).strict().refine(
    data => Object.keys(data).length > 0,
    "At least one field is required"
);

export const addMemberSchema = z.object({
    userId: objectIdSchema
}).strict();