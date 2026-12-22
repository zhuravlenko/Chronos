import { useEffect } from 'react';

export default function useBrowserReminders(gridEvents) {
  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') Notification.requestPermission();
    const timeouts = [];
    const now = new Date().getTime();
    gridEvents.forEach((ev) => {
      if (ev.tag === 'reminder' && !ev.raw.isReminded) {
        const startTime = new Date(ev.raw.start).getTime();
        const timeUntil = startTime - now;
        if (timeUntil > 0 && timeUntil <= 86400000) {
          const t = setTimeout(() => {
            if (Notification.permission === 'granted') {
              new Notification(`Chronos Reminder: ${ev.title}`, {
                body: ev.raw.description || 'It is time for your event!',
                icon: '/favicon.ico',
              });
            }
          }, timeUntil);
          timeouts.push(t);
        }
      }
    });
    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [gridEvents]);
}
