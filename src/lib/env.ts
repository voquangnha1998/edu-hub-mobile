import { z } from 'zod';

const envSchema = z.object({
  EXPO_PUBLIC_WEB_APP_URL: z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() : ''),
    z
      .string()
      .min(1, 'EXPO_PUBLIC_WEB_APP_URL is required. Create .env from .env.example.')
      .url('EXPO_PUBLIC_WEB_APP_URL must be a valid URL.'),
  ),
});

export type AppEnv = z.infer<typeof envSchema>;

export type EnvResult =
  | {
      data: AppEnv;
      isValid: true;
    }
  | {
      error: string;
      isValid: false;
    };

export function loadEnv(): EnvResult {
  const result = envSchema.safeParse({
    EXPO_PUBLIC_WEB_APP_URL: process.env.EXPO_PUBLIC_WEB_APP_URL,
  });

  if (result.success) {
    return {
      data: result.data,
      isValid: true,
    };
  }

  const message = result.error.issues.map((issue) => issue.message).join(' ');

  return {
    error: message || 'Environment configuration is invalid.',
    isValid: false,
  };
}
