import { z } from 'zod';

import type { WebViewToExpoMessage } from '../types/messages';

const webViewToExpoMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('NATIVE_GOOGLE_LOGIN_PRESSED'),
  }),
]);

export function parseWebViewToExpoMessage(value: string): WebViewToExpoMessage | null {
  try {
    const parsed = JSON.parse(value) as unknown;
    const result = webViewToExpoMessageSchema.safeParse(parsed);

    if (!result.success) {
      return null;
    }

    return result.data;
  } catch {
    return null;
  }
}
