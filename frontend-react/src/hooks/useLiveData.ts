import { useEffect, useState } from 'react';
import { LiveDataEngine, LiveReading, LiveAlert } from '../services/liveDataEngine';

export function useLiveAQI() {
  const [readings, setReadings] = useState<Record<string, LiveReading>>({});
  const [avgAQI, setAvgAQI] = useState<number>(107);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [updatedIds, setUpdatedIds] = useState<Set<string>>(new Set());
  const [newAlerts, setNewAlerts] = useState<LiveAlert[]>([]);

  useEffect(() => {
    LiveDataEngine.start();

    const unsubReadings = LiveDataEngine.onReadings((incoming) => {
      setReadings((prev) => {
        const next = { ...prev };
        incoming.forEach((r) => {
          next[r.station_id] = r;
        });
        return next;
      });
      setAvgAQI(LiveDataEngine.getAverageAQI());
      setLastUpdated(new Date());
      setUpdatedIds(new Set(incoming.map((r) => r.station_id)));
      setTimeout(() => setUpdatedIds(new Set()), 1500);
    });

    const unsubAlerts = LiveDataEngine.onAlert((alert) => {
      setNewAlerts((prev) => [alert, ...prev].slice(0, 20));
    });

    return () => {
      unsubReadings();
      unsubAlerts();
      LiveDataEngine.stop();
    };
  }, []);

  return { readings, avgAQI, lastUpdated, updatedIds, newAlerts };
}

export function useRefresh() {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = () => {
    setIsRefreshing(true);
    LiveDataEngine.forceRefresh();
    setTimeout(() => setIsRefreshing(false), 700);
  };

  return { isRefreshing, refresh };
}
