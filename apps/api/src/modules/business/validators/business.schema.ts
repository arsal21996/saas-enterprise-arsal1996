import { z } from 'zod';

const uuid = z.string().uuid();
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  search: z.string().trim().max(120).optional(),
  status: z.string().optional(),
  category: z.string().optional(),
});

export const organizationCreate = z.object({ name: z.string().trim().min(1).max(120), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80) });
export const organizationUpdate = organizationCreate.partial().extend({ status: z.enum(['ACTIVE', 'SUSPENDED']).optional() }).refine((value) => Object.keys(value).length > 0);
export const employeeCreate = z.object({ email: z.string().email().max(320).transform((value) => value.toLowerCase()), displayName: z.string().trim().min(1).max(160), role: z.enum(['ORGANIZATION_ADMIN', 'MANAGER', 'EMPLOYEE']).default('EMPLOYEE') });
export const employeeUpdate = z.object({ displayName: z.string().trim().min(1).max(160).optional(), role: z.enum(['ORGANIZATION_ADMIN', 'MANAGER', 'EMPLOYEE']).optional(), status: z.enum(['ACTIVE', 'SUSPENDED']).optional() }).refine((value) => Object.keys(value).length > 0);
export const vendorCreate = z.object({ name: z.string().trim().min(1).max(160), website: z.string().url().max(500).nullable().optional(), contactName: optionalText(160), contactEmail: z.string().email().max(320).nullable().optional(), contactPhone: optionalText(40), notes: optionalText(2000) });
export const vendorUpdate = vendorCreate.partial().refine((value) => Object.keys(value).length > 0);
export const applicationCreate = z.object({ name: z.string().trim().min(1).max(160), category: z.string().trim().min(1).max(80), description: optionalText(2000), website: z.string().url().max(500).nullable().optional(), vendorId: uuid.nullable().optional(), status: z.enum(['ACTIVE', 'INACTIVE', 'RETIRED']).default('ACTIVE') });
export const applicationUpdate = applicationCreate.partial().refine((value) => Object.keys(value).length > 0);
export const subscriptionCreate = z.object({ applicationId: uuid, planName: z.string().trim().min(1).max(120), billingCycle: z.enum(['MONTHLY', 'QUARTERLY', 'ANNUAL', 'CUSTOM']), costMinor: z.number().int().min(0).max(2_000_000_000), currency: z.string().regex(/^[A-Z]{3}$/), startDate: z.coerce.date(), renewalDate: z.coerce.date().nullable().optional(), status: z.enum(['ACTIVE', 'EXPIRED', 'CANCELLED']).default('ACTIVE') }).refine((value) => !value.renewalDate || value.renewalDate >= value.startDate, { message: 'renewalDate must be on or after startDate', path: ['renewalDate'] });
export const subscriptionUpdate = subscriptionCreate.partial().refine((value) => Object.keys(value).length > 0);
export const licenseCreate = z.object({ applicationId: uuid, name: z.string().trim().min(1).max(160), totalSeats: z.number().int().min(1).max(1_000_000) });
export const licenseUpdate = z.object({ name: z.string().trim().min(1).max(160).optional(), totalSeats: z.number().int().min(1).max(1_000_000).optional() }).refine((value) => Object.keys(value).length > 0);
export const assignmentCreate = z.object({ membershipId: uuid });
export const listQuery = pagination;
export type ListQuery = z.infer<typeof listQuery>;
export type OrganizationCreate = z.infer<typeof organizationCreate>;
export type EmployeeCreate = z.infer<typeof employeeCreate>;
export type VendorCreate = z.infer<typeof vendorCreate>;
export type ApplicationCreate = z.infer<typeof applicationCreate>;
export type SubscriptionCreate = z.infer<typeof subscriptionCreate>;
export type LicenseCreate = z.infer<typeof licenseCreate>;
