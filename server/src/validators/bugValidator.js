import { z } from "zod";
import {
    objectIdSchema
} from "./projectValidator.js";

const severitySchema = z.enum([
    "critical", "high", "medium", "low"
]);

const prioritySchema = z.enum([
    "P0", "P1", "P2", "P3"
]);

const statusSchema = z.enum([
    "open",
    "in-progress",
    "resolved",
    "closed",
    "reopened"
]);

const bugFields = z.object({
    title: z.string().trim().min(5).max(150),

    description: z.string().trim().min(1).max(5000),

    severity: severitySchema,

    priority: prioritySchema,

    stepsToReproduce: z.string().max(5000).optional(),

    expectedResult: z.string().max(2000).optional(),

    actualResult: z.string().max(2000).optional(),

    environment: z.string().max(1000).optional(),

    dueDate: z.iso.datetime().nullable().optional()
});

export const createBugSchema = bugFields.extend({
    project: objectIdSchema,
    severity: severitySchema.default("medium"),
    priority: prioritySchema.default("P2")
}).strict();

export const updateBugSchema = bugFields
    .partial()
    .strict()
    .refine(
        data => Object.keys(data).length > 0,
        "At least one field is required"
    );

export const assignBugSchema = z.object({
    assignedTo: objectIdSchema
}).strict();

export const updateStatusSchema = z.object({
    status: statusSchema
}).strict();

export const bugQuerySchema = z.object({
    project: objectIdSchema.optional(),

    status: statusSchema.optional(),

    severity: severitySchema.optional(),

    priority: prioritySchema.optional(),

    assignedTo: objectIdSchema.optional(),

    search: z.string().trim().max(100).optional(),

    page: z.coerce.number().int().min(1)
        .max(10000).default(1),

    limit: z.coerce.number().int().min(1)
        .max(100).default(10),

    sort: z.enum([
        "newest",
        "oldest",
        "updated"
    ]).default("newest")
}).strict();