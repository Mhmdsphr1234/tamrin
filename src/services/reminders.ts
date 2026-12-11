// Weekly workout reminders as Android local notifications (Capacitor Local Notifications).
// One repeating notification per (reminder, weekday). Ids: reminder.id * 10 + weekday.
import { isNative } from './native';
import type { Reminder } from '../lib/types';

/** App weekday (0 = Saturday … 6 = Friday) → Capacitor weekday (1 = Sunday … 7 = Saturday). */
export function capWeekday(irDay: number): number {
  const js = (irDay + 6) % 7; // 0 = Sunday
  return js + 1;
}

export function notificationIds(reminders: Reminder[]): number[] {
  return reminders.flatMap((r) => r.days.map((d) => r.id * 10 + d));
}

export type ReminderResult = 'ok' | 'denied' | 'unsupported';

export async function applyReminders(reminders: Reminder[], title: string, body: string): Promise<ReminderResult> {
  if (!isNative()) return 'unsupported';
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const active = reminders.filter((r) => r.enabled && r.days.length);
  if (active.length) {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return 'denied';
  }
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  if (!active.length) return 'ok';
  await LocalNotifications.createChannel({ id: 'reminders', name: 'Workout reminders', importance: 4, vibration: true }).catch(() => undefined);
  await LocalNotifications.schedule({
    notifications: active.flatMap((r) =>
      r.days.map((d) => ({
        id: r.id * 10 + d,
        title,
        body,
        channelId: 'reminders',
        schedule: { on: { weekday: capWeekday(d), hour: r.hour, minute: r.minute }, allowWhileIdle: true }
      }))
    )
  });
  return 'ok';
}
