import { useState, useEffect } from 'react';
import * as Network from 'expo-network';

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean;
  type: string;
}

export const useNetworkStatus = () => {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>({
    isConnected: false,
    isInternetReachable: false,
    type: 'unknown',
  });

  useEffect(() => {
    const checkNetworkStatus = async () => {
      try {
        const networkState = await Network.getNetworkStateAsync();
        setNetworkStatus({
          isConnected: networkState.isConnected ?? false,
          isInternetReachable: networkState.isInternetReachable ?? false,
          type: networkState.type || 'unknown',
        });
      } catch (error) {
        console.error('Error checking network status:', error);
        setNetworkStatus({
          isConnected: false,
          isInternetReachable: false,
          type: 'unknown',
        });
      }
    };

    checkNetworkStatus();
    const interval = setInterval(checkNetworkStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  return networkStatus;
};
