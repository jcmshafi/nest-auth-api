import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email(),

  password: z.string().min(6),
});

export type LoginInput =
  z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
    refreshToken: z.string(),
});

export type RefreshTokenInput =
    z.infer<typeof refreshTokenSchema>; 