import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RefObject } from 'react';
import type {
  WebViewErrorEvent,
  WebViewHttpErrorEvent,
  WebViewMessageEvent,
} from 'react-native-webview/lib/WebViewTypes';
import { WebView } from 'react-native-webview';

import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { injectedGoogleLoginBridge } from '../utils/injectedGoogleLoginBridge';

type WebAppViewProps = {
  onMessage: (event: WebViewMessageEvent) => void;
  onReady: () => void;
  url: string;
  webViewRef: RefObject<WebView | null>;
};

export function WebAppView({ onMessage, onReady, url, webViewRef }: WebAppViewProps) {
  const wasOfflineRef = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { isOffline, isReachabilityKnown, refreshNetworkStatus } = useNetworkStatus();

  useEffect(() => {
    const showEventName = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEventName = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEventName, (event) => {
      webViewRef.current?.injectJavaScript(
        createNativeKeyboardStateScript({
          height: event.endCoordinates.height,
          isOpen: true,
        })
      );
    });
    const hideSubscription = Keyboard.addListener(hideEventName, () => {
      webViewRef.current?.injectJavaScript(
        createNativeKeyboardStateScript({
          height: 0,
          isOpen: false,
        })
      );
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [webViewRef]);

  useEffect(() => {
    if (isOffline) {
      wasOfflineRef.current = true;
      setIsLoading(false);
      return;
    }

    if (wasOfflineRef.current && isReachabilityKnown) {
      wasOfflineRef.current = false;
      reloadWebView();
    }
  }, [isOffline, isReachabilityKnown]);

  function handleLoadStart() {
    setIsLoading(true);
    setLoadError(null);
  }

  function handleLoadEnd() {
    setIsLoading(false);
    onReady();
  }

  function handleLoadError(event: WebViewErrorEvent) {
    setIsLoading(false);
    setLoadError(event.nativeEvent.description || 'The web application could not be reached.');
  }

  function handleHttpError(event: WebViewHttpErrorEvent) {
    setIsLoading(false);
    setLoadError(`The web application responded with status ${event.nativeEvent.statusCode}.`);
  }

  function handleRetry() {
    setLoadError(null);
    setIsLoading(true);
    reloadWebView();
  }

  async function handleOfflineRetry() {
    const isOnline = await refreshNetworkStatus();

    if (isOnline) {
      setLoadError(null);
      setIsLoading(true);
      reloadWebView();
    }
  }

  function reloadWebView() {
    webViewRef.current?.reload();
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: url }}
        style={styles.webView}
        allowsInlineMediaPlayback
        mediaCapturePermissionGrantType="prompt"
        mediaPlaybackRequiresUserAction={false}
        onError={handleLoadError}
        onHttpError={handleHttpError}
        onLoadEnd={handleLoadEnd}
        onLoadStart={handleLoadStart}
        onMessage={onMessage}
        injectedJavaScript={injectedGoogleLoginBridge}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        keyboardDisplayRequiresUserAction={false}
        nestedScrollEnabled
        overScrollMode="never"
        pullToRefreshEnabled
        refreshControlLightMode={false}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
      />
      {loadError && !isOffline ? (
        <ErrorScreen message={loadError} onRetry={handleRetry} url={url} />
      ) : null}
      {isLoading && !isOffline ? <LoadingOverlay /> : null}
      {isOffline ? <OfflineScreen onRetry={handleOfflineRetry} /> : null}
    </View>
  );
}

function createNativeKeyboardStateScript(params: { height: number; isOpen: boolean }) {
  return `
(function () {
  var root = document.documentElement;
  var height = ${JSON.stringify(Math.max(0, Math.round(params.height)))};
  var isOpen = ${JSON.stringify(params.isOpen)};
  var viewport = window.visualViewport;
  var offsetTop = viewport && typeof viewport.offsetTop === 'number'
    ? viewport.offsetTop
    : 0;

  root.classList.toggle('app-native-keyboard-open', isOpen);
  root.classList.toggle('app-keyboard-open', isOpen);

  if (isOpen) {
    root.style.setProperty('--app-keyboard-inset', height + 'px');
    root.style.setProperty('--app-viewport-offset-top', offsetTop + 'px');
    window.setTimeout(function () {
      var nextOffsetTop = viewport && typeof viewport.offsetTop === 'number'
        ? viewport.offsetTop
        : 0;
      var activeElement = document.activeElement;
      root.style.setProperty('--app-viewport-offset-top', nextOffsetTop + 'px');
      if (
        activeElement &&
        (
          activeElement.tagName === 'INPUT' ||
          activeElement.tagName === 'TEXTAREA' ||
          activeElement.tagName === 'SELECT' ||
          activeElement.getAttribute('contenteditable') === 'true'
        )
      ) {
        activeElement.scrollIntoView({
          block: 'center',
          inline: 'nearest',
          behavior: 'smooth'
        });
      }
    }, 80);
  } else {
    root.classList.remove('app-native-keyboard-open');
    root.style.removeProperty('--app-keyboard-inset');
    root.style.removeProperty('--app-viewport-offset-top');
  }
})();
true;
`;
}

function LoadingOverlay() {
  return (
    <View style={styles.loadingOverlay}>
      <ActivityIndicator color="#2563EB" size="large" />
    </View>
  );
}

type ErrorScreenProps = {
  message: string;
  onRetry: () => void;
  url: string;
};

function ErrorScreen({ message, onRetry, url }: ErrorScreenProps) {
  return (
    <View style={styles.errorScreen}>
      <View style={styles.errorContent}>
        <Text style={styles.errorTitle}>Cannot load web app</Text>
        <Text style={styles.errorMessage}>{message}</Text>
        <Text style={styles.errorUrl}>{url}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressed ? styles.retryButtonPressed : null]}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    </View>
  );
}

type OfflineScreenProps = {
  onRetry: () => void;
};

function OfflineScreen({ onRetry }: OfflineScreenProps) {
  return (
    <View style={styles.offlineScreen}>
      <View style={styles.errorContent}>
        <Text style={styles.errorTitle}>You are offline</Text>
        <Text style={styles.errorMessage}>
          Check your internet connection and try again.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressed ? styles.retryButtonPressed : null]}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  errorContent: {
    gap: 12,
    maxWidth: 320,
  },
  errorMessage: {
    color: '#475569',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  errorScreen: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    padding: 24,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1,
  },
  errorTitle: {
    color: '#0F172A',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorUrl: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  loadingOverlay: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1,
  },
  offlineScreen: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    padding: 24,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 2,
  },
  retryButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 8,
    minHeight: 44,
    minWidth: 112,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  retryButtonPressed: {
    backgroundColor: '#1D4ED8',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  webView: {
    flex: 1,
  },
});
