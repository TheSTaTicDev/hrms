import { useEffect, useRef } from 'react';
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { useAuthStore } from '../store/authStore';

export function useHrmsRealtime(onUpdate) {
  const { token } = useAuthStore();
  const connRef = useRef(null);

  useEffect(() => {
    if (!token) return;

    const conn = new HubConnectionBuilder()
      .withUrl('http://localhost:5000/hubs/hrms', {
        accessTokenFactory: () => sessionStorage.getItem('token')
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    conn.on('HrmsUpdated', (actionType) => {
      console.log(`[HRMS Realtime] Received update: ${actionType}`);
      if (onUpdate) {
        onUpdate(actionType);
      }
    });

    conn.start()
      .then(() => console.log('[HRMS Realtime] Connected'))
      .catch(err => console.error('[HRMS Realtime] Error:', err));

    connRef.current = conn;

    return () => {
      conn.stop();
    };
  }, [token, onUpdate]);
}