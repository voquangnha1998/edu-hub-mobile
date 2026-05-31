import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { getSupabaseClient } from '../../../lib/supabase/client';

const AUTH_CALLBACK_URL = 'aistudyroom://auth/callback';

WebBrowser.maybeCompleteAuthSession();

export type GoogleOAuthResult =
  | {
      accessToken: string;
      refreshToken: string;
      status: 'success';
    }
  | {
      error: string;
      status: 'error';
    }
  | {
      status: 'cancelled';
    };

export async function signInWithGoogle(): Promise<GoogleOAuthResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: AUTH_CALLBACK_URL,
      skipBrowserRedirect: true,
    },
  });

  if (error) {
    return { error: error.message, status: 'error' };
  }

  if (!data.url) {
    return { error: 'Google OAuth URL was not returned.', status: 'error' };
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, AUTH_CALLBACK_URL);

  if (result.type !== 'success') {
    return { status: 'cancelled' };
  }

  const tokens = getSessionTokensFromCallbackUrl(result.url);

  if (!tokens) {
    return { error: 'Google OAuth callback did not include session tokens.', status: 'error' };
  }

  const sessionResult = await supabase.auth.setSession(tokens);

  if (sessionResult.error) {
    return { error: sessionResult.error.message, status: 'error' };
  }

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    status: 'success',
  };
}

function getSessionTokensFromCallbackUrl(
  callbackUrl: string,
): { access_token: string; refresh_token: string } | null {
  const parsedUrl = Linking.parse(callbackUrl);
  const queryParams = parsedUrl.queryParams ?? {};
  const hashParams = getHashParams(callbackUrl);
  const accessToken = getStringParam(hashParams.access_token ?? queryParams.access_token);
  const refreshToken = getStringParam(hashParams.refresh_token ?? queryParams.refresh_token);

  if (!accessToken || !refreshToken) {
    return null;
  }

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
  };
}

function getHashParams(callbackUrl: string): Record<string, string> {
  const hash = callbackUrl.split('#')[1];

  if (!hash) {
    return {};
  }

  return Object.fromEntries(new URLSearchParams(hash));
}

function getStringParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }

  return null;
}
