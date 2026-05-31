import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { WebAppView } from '../../features/web-app/components/WebAppView';
import { loadEnv } from '../../lib/env';

const APP_NAME = 'AI Study Room Mobile';

export function AppShell() {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const env = loadEnv();

  return (
    <SafeAreaProvider>
      {env.isValid ? (
        <SafeAreaView style={styles.fullScreen} edges={['top', 'bottom']}>
          <WebAppView url={env.data.EXPO_PUBLIC_WEB_APP_URL} />
        </SafeAreaView>
      ) : (
        <SafeAreaView
          style={[styles.configurationScreen, isDarkMode ? styles.containerDark : styles.containerLight]}
          edges={['top', 'bottom']}
        >
          <View style={styles.content}>
            <Text style={[styles.title, isDarkMode ? styles.textDark : styles.textLight]}>
              {APP_NAME}
            </Text>
            <Text style={[styles.subtitle, styles.errorText]}>{env.error}</Text>
          </View>
        </SafeAreaView>
      )}
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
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
