import { z } from 'zod';

const password = z.string().min(12).max(128).regex(/[a-z]/, 'Must include a lowercase letter').regex(/[A-Z]/, 'Must include an uppercase letter').regex(/[0-9]/, 'Must include a number');

export const registerSchema = z.object({
  organizationName: z.string().trim().min(1).max(120),
  organizationSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  displayName: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  password,
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
  organizationId: z.string().uuid().optional(),
});

export const refreshSchema = z.object({});
export const passwordChangeSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password });
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
