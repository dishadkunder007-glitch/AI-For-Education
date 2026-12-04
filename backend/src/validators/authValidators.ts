import { z } from 'zod';

const StageEnum = z.enum(['early', 'school', 'puc']);

export const RegisterSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(6).max(128),
  name: z.string().min(1).max(120),
  ageOrDob: z.string().max(64).optional(),
  isUnder18: z.boolean().optional().default(true),
  guardianAssisted: z.boolean().optional().default(true),
  guardianName: z.string().max(120).optional(),
  guardianRelation: z.string().max(60).optional(),
  guardianContact: z.string().max(180).optional(),
  guardianConsentAccepted: z.boolean().optional().default(false),
  category: StageEnum,
  classLevel: z.string().min(1).max(40),
  board: z.string().max(80).optional().default('CBSE'),
  stream: z.string().max(60).optional(),
  scienceCombo: z.string().max(20).optional(),
  language: z.string().max(40).optional().default('English'),
  onboarded: z.boolean().optional().default(true),
});

export const LoginSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(1).max(128),
  // Preserve stage/class context selected in the category login portal when logging in
  category: StageEnum.optional(),
  classLevel: z.string().max(40).optional(),
  board: z.string().max(80).optional(),
  stream: z.string().max(60).optional(),
  scienceCombo: z.string().max(20).optional(),
  language: z.string().max(40).optional(),
});

export const GoogleAuthSchema = z.object({
  credential: z.string().min(10).max(8192),
  ageOrDob: z.string().max(64).optional(),
  isUnder18: z.boolean().optional(),
  guardianAssisted: z.boolean().optional(),
  guardianName: z.string().max(120).optional(),
  guardianRelation: z.string().max(60).optional(),
  guardianContact: z.string().max(180).optional(),
  guardianConsentAccepted: z.boolean().optional(),
  category: StageEnum.optional(),
  classLevel: z.string().min(1).max(40).optional(),
  board: z.string().max(80).optional(),
  stream: z.string().max(60).optional(),
  scienceCombo: z.string().max(20).optional(),
  language: z.string().max(40).optional(),
});

export const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  ageOrDob: z.string().max(64).optional(),
  avatarColor: z.string().max(40).optional(),
});

export const UpdatePreferencesSchema = z.object({
  category: StageEnum.optional(),
  classLevel: z.string().min(1).max(40).optional(),
  board: z.string().min(1).max(80).optional(),
  stream: z.string().max(60).nullable().optional(),
  scienceCombo: z.string().max(20).nullable().optional(),
  language: z.string().min(1).max(40).optional(),
  onboarded: z.boolean().optional(),
});
