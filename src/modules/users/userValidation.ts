import { z } from "zod";

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
});

export const updateAvatarSchema = z.object({
  avatarId: z.number().int().min(1).max(30),
});

export const updateSettingsSchema = z.object({
  notificationPreferences: z
    .object({
      subscriptionReminders: z.boolean().optional(),
      debtReminders: z.boolean().optional(),
      goalReminders: z.boolean().optional(),
      emailAlerts: z.boolean().optional(),
    })
    .optional(),
  privacySettings: z
    .object({
      hideBalancesByDefault: z.boolean().optional(),
      allowSessionTracking: z.boolean().optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(128),
});
