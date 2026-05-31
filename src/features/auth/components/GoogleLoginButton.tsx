import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { WebView } from 'react-native-webview';

import { getSupabaseClient } from '../../../lib/supabase/client';
import { createGoogleLoginButtonStateScript } from '../../web-app/utils/injectedGoogleLoginBridge';
import { signInWithGoogle } from '../services/googleOAuth';

export type GoogleLoginButtonHandle = {
  press: () => Promise<void>;
};

type GoogleLoginButtonProps = {
  webViewRef: RefObject<WebView | null>;
};

export const GoogleLoginButton = forwardRef<GoogleLoginButtonHandle, GoogleLoginButtonProps>(
  function GoogleLoginButton({ webViewRef }, ref) {
    const loginRequestRef = useRef<Promise<void> | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useImperativeHandle(ref, () => ({
      press: handlePress,
    }));

    useEffect(() => {
      webViewRef.current?.injectJavaScript(
        createGoogleLoginButtonStateScript({
          disabled: isLoading || isAuthenticated,
          hidden: isAuthenticated,
          label: isLoading ? 'Signing in...' : 'Continue with Google',
        }),
      );
    }, [isAuthenticated, isLoading, webViewRef]);

    useEffect(() => {
      let isMounted = true;
      let supabase: ReturnType<typeof getSupabaseClient>;

      try {
        supabase = getSupabaseClient();
      } catch (authError) {
        if (isMounted) {
          setError(
            authError instanceof Error ? authError.message : 'Google sign in is not configured.',
          );
          setIsLoading(false);
        }

        return () => {
          isMounted = false;
        };
      }

      supabase.auth.getSession().then(({ data }) => {
        if (isMounted) {
          setIsAuthenticated(Boolean(data.session));
          setIsLoading(false);
        }
      });

      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setIsAuthenticated(Boolean(session));
      });

      return () => {
        isMounted = false;
        data.subscription.unsubscribe();
      };
    }, []);

    async function handlePress() {
      if (loginRequestRef.current) {
        return loginRequestRef.current;
      }

      setError(null);
      setIsLoading(true);

      const loginRequest = (async () => {
        const result = await signInWithGoogle();

        if (result.status === 'error') {
          setError(result.error);
        }
      })();

      loginRequestRef.current = loginRequest;

      try {
        await loginRequest;
      } catch (authError) {
        setError(authError instanceof Error ? authError.message : 'Google sign in failed.');
      } finally {
        loginRequestRef.current = null;
        setIsLoading(false);
      }
    }

    if (isAuthenticated) {
      return null;
    }

    return error ? <Text style={styles.errorText}>{error}</Text> : null;
  },
);

const styles = StyleSheet.create({
  errorText: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderRadius: 8,
    borderWidth: 1,
    color: '#DC2626',
    fontSize: 12,
    lineHeight: 16,
    padding: 8,
    textAlign: 'center',
  },
});
