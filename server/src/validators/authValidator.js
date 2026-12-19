import { z } from "zod";

export const registerSchema = z.object({
    name: z.string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(50),

    email: z.string()
        .trim()
        .email("Invalid email address")
        .toLowerCase(),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .regex(/[A-Z]/, "Include an uppercase letter")
        .regex(/[a-z]/, "Include a lowercase letter")
        .regex(/[0-9]/, "Include a number")
        .regex(/[^A-Za-z0-9]/, "Include a special character")
        .refine(
            value => Buffer.byteLength(value, "utf8") <= 72,
            "Password must not exceed 72 bytes"
        )
}).strict();

export const loginSchema = z.object({
    email: z.string()
        .trim()
        .email("Invalid email address")
        .toLowerCase(),

    password: z.string()
        .min(1, "Password is required")
        .max(72)
}).strict();