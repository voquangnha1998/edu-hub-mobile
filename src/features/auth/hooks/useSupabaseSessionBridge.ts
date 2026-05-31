import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { WebView } from 'react-native-webview';

import { getSupabaseClient } from '../../../lib/supabase/client';
import {
  createSupabaseSessionMessage,
  createSupabaseSignedOutMessage,
  postWebViewMessage,
} from '../../web-app/utils/webViewMessages';

type SessionBridgeState = {
  error: string | null;
  isReady: boolean;
  retry: () => Promise<void>;
  syncCurrentSession: () => Promise<void>;
};

export function useSupabaseSessionBridge(
  webViewRef: RefObject<WebView | null>,
): SessionBridgeState {
  const lastPostedSessionRef = useRef<string | null>(null);
  const pendingSessionRef = useRef<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  function getConfiguredSupabase(): ReturnType<typeof getSupabaseClient> | null {
    try {
      return getSupabaseClient();
    } catch (clientError) {
      setError(
        clientError instanceof Error ? clientError.message : 'Supabase client is not configured.',
      );
      setIsReady(false);

      return null;
    }
  }

  function postSession(session: Session | null) {
    if (!session) {
      return;
    }

    const sessionSignature = `${session.access_token}:${session.refresh_token}`;

    if (sessionSignature === lastPostedSessionRef.current) {
      return;
    }

    const result = postWebViewMessage(
      webViewRef,
      createSupabaseSessionMessage({
        accessToken: session.access_token,
        refreshToken: session.refresh_token,
      }),
    );

    if (result.status === 'error') {
      pendingSessionRef.current = session;
      setError(result.error);
      return;
    }

    pendingSessionRef.current = null;
    lastPostedSessionRef.current = sessionSignature;
    setError(null);
  }

  async function syncCurrentSession() {
    const supabase = getConfiguredSupabase();

    if (!supabase) {
      return;
    }

    const { data, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      setError(sessionError.message);
      return;
    }

    postSession(data.session ?? pendingSessionRef.current);
    setIsReady(true);
  }

  async function retry() {
    if (pendingSessionRef.current) {
      postSession(pendingSessionRef.current);
      return;
    }

    await syncCurrentSession();
  }

  useEffect(() => {
    const supabase = getConfiguredSupabase();

    if (!supabase) {
      return undefined;
    }

    function postSignedOut() {
      lastPostedSessionRef.current = null;
      pendingSessionRef.current = null;

      const result = postWebViewMessage(webViewRef, createSupabaseSignedOutMessage());

      if (result.status === 'error') {
        setError(result.error);
        return;
      }

      setError(null);
    }

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) {
        setError(sessionError.message);
        return;
      }

      postSession(data.session);
      setIsReady(true);
    });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        postSignedOut();
        setIsReady(true);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
        postSession(session);
        setIsReady(true);
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, [webViewRef]);

  return {
    error,
    isReady,
    retry,
    syncCurrentSession,
  };
}
