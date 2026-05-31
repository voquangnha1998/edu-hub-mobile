import { useCallback, useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import type { NetInfoState } from '@react-native-community/netinfo';

type NetworkStatus = {
  isOffline: boolean;
  isReachabilityKnown: boolean;
  refreshNetworkStatus: () => Promise<boolean>;
};

type NetworkStatusState = Omit<NetworkStatus, 'refreshNetworkStatus'>;

export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatusState>({
    isOffline: false,
    isReachabilityKnown: false,
  });

  const updateStatus = useCallback((state: NetInfoState): boolean => {
    const isConnected = state.isConnected === true;
    const isInternetReachable = state.isInternetReachable !== false;
    const isReachabilityKnown =
      state.isConnected !== null && state.isInternetReachable !== null;
    const isOffline = isReachabilityKnown ? !isConnected || !isInternetReachable : false;

    setStatus({
      isOffline,
      isReachabilityKnown,
    });

    return !isOffline;
  }, []);

  const refreshNetworkStatus = useCallback(async (): Promise<boolean> => {
    const state = await NetInfo.fetch();

    return updateStatus(state);
  }, [updateStatus]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      updateStatus(state);
    });

    return unsubscribe;
  }, [updateStatus]);

  useEffect(() => {
    refreshNetworkStatus();
  }, [refreshNetworkStatus]);

  return {
    ...status,
    refreshNetworkStatus,
  };
}
