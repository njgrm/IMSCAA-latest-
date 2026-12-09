import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const reachable = state.isConnected !== false && state.isInternetReachable !== false;
      setOnline(reachable);
    });
    NetInfo.fetch()
      .then((state) => setOnline(state.isConnected !== false && state.isInternetReachable !== false))
      .catch(() => undefined);
    return unsubscribe;
  }, []);
  return online;
}
