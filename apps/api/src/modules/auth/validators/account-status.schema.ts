import { z } from 'zod';
import type { MembershipRole, UserStatus } from '@prisma/client';

export const accountStatusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) });
export type AccountStatus = z.infer<typeof accountStatusSchema>['status'];
export type Role = MembershipRole;
export type Status = UserStatus;
