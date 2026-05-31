import type { RefObject } from 'react';
import type { WebView } from 'react-native-webview';
import { z } from 'zod';

import type { WebAppMessage } from '../types/messages';

const supabaseSessionMessageSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  type: z.literal('SUPABASE_SESSION'),
});

const webAppMessageSchema = z.discriminatedUnion('type', [
  supabaseSessionMessageSchema,
  z.object({
    type: z.literal('SUPABASE_SIGNED_OUT'),
  }),
]);

export type WebViewMessageResult =
  | {
      status: 'success';
    }
  | {
      error: string;
      status: 'error';
    };

export function createSupabaseSessionMessage(params: {
  accessToken: string;
  refreshToken: string;
}): WebAppMessage {
  return supabaseSessionMessageSchema.parse({
    access_token: params.accessToken,
    refresh_token: params.refreshToken,
    type: 'SUPABASE_SESSION',
  });
}

export function createSupabaseSignedOutMessage(): WebAppMessage {
  return {
    type: 'SUPABASE_SIGNED_OUT',
  };
}

export function postWebViewMessage(
  webViewRef: RefObject<WebView | null>,
  message: WebAppMessage,
): WebViewMessageResult {
  const validation = webAppMessageSchema.safeParse(message);

  if (!validation.success) {
    return {
      error: 'Invalid WebView message payload.',
      status: 'error',
    };
  }

  if (!webViewRef.current) {
    return {
      error: 'WebView is not ready.',
      status: 'error',
    };
  }

  try {
    webViewRef.current.postMessage(JSON.stringify(validation.data));

    return {
      status: 'success',
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to send message to WebView.',
      status: 'error',
    };
  }
}
