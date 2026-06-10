import { PaceEvent, DateRange } from './types';

/**
 * Generate a UUID v4
 */
export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Get current timestamp as ISO 8601 string
 */
export function now(): string {
  return new Date().toISOString();
}

/**
 * Filter events by date range
 */
export function filterEventsByDateRange(
  events: PaceEvent[],
  range: DateRange
): PaceEvent[] {
  return events.filter((event) => {
    const eventDate = new Date(event.timestamp);
    return eventDate >= range.start && eventDate <= range.end;
  });
}

/**
 * Get events for a specific day
 */
export function getEventsForDay(events: PaceEvent[], date: Date): PaceEvent[] {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  return filterEventsByDateRange(events, { start: startOfDay, end: endOfDay });
}

/**
 * Get events for today
 */
export function getEventsForToday(events: PaceEvent[]): PaceEvent[] {
  return getEventsForDay(events, new Date());
}

/**
 * Sort events by timestamp (ascending)
 */
export function sortEventsByTimestamp(events: PaceEvent[]): PaceEvent[] {
  return [...events].sort((a, b) => {
    return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
  });
}

/**
 * Get the most recent event of a specific type
 */
export function getMostRecentEvent(
  events: PaceEvent[],
  type: PaceEvent['type']
): PaceEvent | null {
  const filtered = events.filter((e) => e.type === type);
  if (filtered.length === 0) return null;

  return filtered.reduce((latest, current) => {
    return new Date(current.timestamp) > new Date(latest.timestamp) ? current : latest;
  });
}

/**
 * Get all events of a specific type
 */
export function getEventsByType(
  events: PaceEvent[],
  type: PaceEvent['type']
): PaceEvent[] {
  return events.filter((e) => e.type === type);
}

/**
 * Calculate duration between two events in minutes
 */
export function calculateDuration(start: PaceEvent, end: PaceEvent): number {
  const startTime = new Date(start.timestamp).getTime();
  const endTime = new Date(end.timestamp).getTime();
  return Math.round((endTime - startTime) / 60000);
}

/**
 * Validate event structure
 */
export function isValidEvent(event: unknown): event is PaceEvent {
  if (typeof event !== 'object' || event === null) return false;

  const e = event as Record<string, unknown>;

  if (typeof e.id !== 'string' || typeof e.timestamp !== 'string') return false;
  if (typeof e.type !== 'string') return false;

  // Validate timestamp is valid ISO 8601
  const date = new Date(e.timestamp);
  if (isNaN(date.getTime())) return false;

  return true;
}

/**
 * Get start of day for a given date
 */
export function getStartOfDay(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * Get end of day for a given date
 */
export function getEndOfDay(date: Date): Date {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}

/**
 * Check if two dates are the same day
 */
export function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/**
 * Format duration in minutes to readable string
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (mins === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${mins}m`;
}
