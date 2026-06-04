import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Edge } from 'react-native-safe-area-context';
import type { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview/lib/WebViewTypes';

import {
  GoogleLoginButton,
  type GoogleLoginButtonHandle,
} from '../../features/auth/components/GoogleLoginButton';
import { useSupabaseAutoRefresh } from '../../features/auth/hooks/useSupabaseAutoRefresh';
import { useSupabaseSessionBridge } from '../../features/auth/hooks/useSupabaseSessionBridge';
import { WebAppView } from '../../features/web-app/components/WebAppView';
import { parseWebViewToExpoMessage } from '../../features/web-app/utils/webViewIncomingMessages';
import { loadEnv } from '../../lib/env';

const APP_NAME = 'AI Study Room Mobile';
const SAFE_AREA_EDGES: Edge[] = ['top', 'right', 'left'];

export function AppShell() {
  const webViewRef = useRef<WebView>(null);
  const googleLoginButtonRef = useRef<GoogleLoginButtonHandle>(null);
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const env = loadEnv();
  const sessionBridge = useSupabaseSessionBridge(webViewRef);
  useSupabaseAutoRefresh();

  function handleWebViewMessage(event: WebViewMessageEvent) {
    const message = parseWebViewToExpoMessage(event.nativeEvent.data);

    if (message?.type === 'NATIVE_GOOGLE_LOGIN_PRESSED') {
      googleLoginButtonRef.current?.press();
    }
  }

  return (
    <SafeAreaProvider>
      {env.isValid ? (
        <SafeAreaView style={styles.fullScreen} edges={SAFE_AREA_EDGES}>
          <WebAppView
            onMessage={handleWebViewMessage}
            onReady={sessionBridge.syncCurrentSession}
            url={env.data.EXPO_PUBLIC_WEB_APP_URL}
            webViewRef={webViewRef}
          />
          <View style={styles.authOverlay}>
            <GoogleLoginButton ref={googleLoginButtonRef} webViewRef={webViewRef} />
            {sessionBridge.error ? (
              <View style={styles.bridgeError}>
                <Text style={styles.bridgeErrorText}>{sessionBridge.error}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={sessionBridge.retry}
                  style={({ pressed }) => [
                    styles.bridgeRetryButton,
                    pressed ? styles.bridgeRetryButtonPressed : null,
                  ]}
                >
                  <Text style={styles.bridgeRetryButtonText}>Retry sync</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </SafeAreaView>
      ) : (
        <SafeAreaView
          style={[styles.configurationScreen, isDarkMode ? styles.containerDark : styles.containerLight]}
          edges={SAFE_AREA_EDGES}
        >
          <View style={styles.content}>
            <Text style={[styles.title, isDarkMode ? styles.textDark : styles.textLight]}>
              {APP_NAME}
            </Text>
            <Text style={[styles.subtitle, styles.errorText]}>{env.error}</Text>
          </View>
        </SafeAreaView>
      )}
      <StatusBar backgroundColor="#FFFFFF" style="dark" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  configurationScreen: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  containerDark: {
    backgroundColor: '#111827',
  },
  containerLight: {
    backgroundColor: '#F8FAFC',
  },
  content: {
    gap: 10,
    maxWidth: 320,
  },
  errorText: {
    color: '#DC2626',
  },
  fullScreen: {
    backgroundColor: '#FFFFFF',
    flex: 1,
    overflow: 'hidden',
  },
  authOverlay: {
    left: 16,
    position: 'absolute',
    right: 16,
    top: 12,
  },
  bridgeError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 8,
    padding: 8,
  },
  bridgeErrorText: {
    color: '#B91C1C',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  bridgeRetryButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#B91C1C',
    borderRadius: 6,
    marginTop: 8,
    minHeight: 32,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  bridgeRetryButtonPressed: {
    backgroundColor: '#991B1B',
  },
  bridgeRetryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  textDark: {
    color: '#F8FAFC',
  },
  textLight: {
    color: '#0F172A',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
});
