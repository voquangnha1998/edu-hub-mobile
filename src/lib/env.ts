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

const supabaseEnvSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() : ''),
    z
      .string()
      .min(1, 'EXPO_PUBLIC_SUPABASE_URL is required.')
      .url('EXPO_PUBLIC_SUPABASE_URL must be a valid URL.')
      .refine((value) => {
        try {
          return new URL(value).pathname === '/';
        } catch {
          return false;
        }
      }, 'EXPO_PUBLIC_SUPABASE_URL must be the project URL, for example https://project-ref.supabase.co. Do not include /auth/v1/callback.'),
  ),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() : ''),
    z
      .string()
      .min(1, 'EXPO_PUBLIC_SUPABASE_ANON_KEY is required.')
      .refine((value) => !isServiceRoleKey(value), {
        message: 'EXPO_PUBLIC_SUPABASE_ANON_KEY must not be a service role key.',
      }),
  ),
});

export type AppEnv = z.infer<typeof envSchema>;
export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;

export type EnvResult<TData> =
  | {
      data: TData;
      isValid: true;
    }
  | {
      error: string;
      isValid: false;
    };

export function loadEnv(): EnvResult<AppEnv> {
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

export function loadSupabaseEnv(): EnvResult<SupabaseEnv> {
  const result = supabaseEnvSchema.safeParse({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (result.success) {
    return {
      data: result.data,
      isValid: true,
    };
  }

  const message = result.error.issues.map((issue) => issue.message).join(' ');

  return {
    error: message || 'Supabase environment configuration is invalid.',
    isValid: false,
  };
}

function isServiceRoleKey(value: string): boolean {
  if (value.toLowerCase().includes('service_role')) {
    return true;
  }

  const [, encodedPayload] = value.split('.');

  if (!encodedPayload) {
    return false;
  }

  try {
    const normalizedPayload = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedPayload = normalizedPayload.padEnd(
      normalizedPayload.length + ((4 - (normalizedPayload.length % 4)) % 4),
      '=',
    );
    const decodedPayload = globalThis.atob(paddedPayload);
    const payload = JSON.parse(decodedPayload) as { role?: unknown };

    return payload.role === 'service_role';
  } catch {
    return false;
  }
}
