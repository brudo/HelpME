import { describe, it, expect } from 'vitest';
import {
  generateId,
  now,
  filterEventsByDateRange,
  getEventsForDay,
  getEventsForToday,
  getStartOfDay,
  getEndOfDay,
  sortEventsByTimestamp,
  getMostRecentEvent,
  getEventsByType,
  calculateDuration,
  isValidEvent,
  isSameDay,
  formatDuration,
} from './utils';
import { PaceEvent } from './types';

describe('generateId', () => {
  it('should generate a valid UUID v4', () => {
    const id = generateId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('should generate unique IDs', () => {
    const ids = new Set([generateId(), generateId(), generateId()]);
    expect(ids.size).toBe(3);
  });
});

describe('now', () => {
  it('should return valid ISO 8601 timestamp', () => {
    const timestamp = now();
    expect(() => new Date(timestamp)).not.toThrow();
    expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });
});

describe('filterEventsByDateRange', () => {
  const events: PaceEvent[] = [
    { id: '1', timestamp: '2024-01-01T10:00:00Z', type: 'CHECK_IN' },
    { id: '2', timestamp: '2024-01-02T10:00:00Z', type: 'CHECK_IN' },
    { id: '3', timestamp: '2024-01-03T10:00:00Z', type: 'CHECK_IN' },
    { id: '4', timestamp: '2024-01-04T10:00:00Z', type: 'CHECK_IN' },
  ];

  it('should filter events within range', () => {
    const range = {
      start: new Date('2024-01-02T00:00:00Z'),
      end: new Date('2024-01-03T23:59:59Z'),
    };

    const filtered = filterEventsByDateRange(events, range);
    expect(filtered).toHaveLength(2);
    expect(filtered[0].id).toBe('2');
    expect(filtered[1].id).toBe('3');
  });

  it('should return empty array when no events in range', () => {
    const range = {
      start: new Date('2024-01-10T00:00:00Z'),
      end: new Date('2024-01-11T23:59:59Z'),
    };

    const filtered = filterEventsByDateRange(events, range);
    expect(filtered).toHaveLength(0);
  });
});

describe('getEventsForDay', () => {
  const events: PaceEvent[] = [
    { id: '1', timestamp: '2024-01-01T08:00:00Z', type: 'CHECK_IN' },
    { id: '2', timestamp: '2024-01-01T14:00:00Z', type: 'LEG_START' },
    { id: '3', timestamp: '2024-01-01T23:30:00Z', type: 'LEG_END' },
    { id: '4', timestamp: '2024-01-02T10:00:00Z', type: 'CHECK_IN' },
  ];

  it('should return all events for a specific day', () => {
    const filtered = getEventsForDay(events, new Date('2024-01-01'));
    expect(filtered).toHaveLength(3);
    expect(filtered.map(e => e.id)).toEqual(['1', '2', '3']);
  });

  it('should return empty array for day with no events', () => {
    const filtered = getEventsForDay(events, new Date('2024-01-10'));
    expect(filtered).toHaveLength(0);
  });
});

describe('getEventsForToday', () => {
  it('should return events for today', () => {
    const today = new Date();
    const todayISO = today.toISOString().split('T')[0];

    const events: PaceEvent[] = [
      { id: '1', timestamp: `${todayISO}T08:00:00Z`, type: 'CHECK_IN' },
      { id: '2', timestamp: `${todayISO}T14:00:00Z`, type: 'LEG_START' },
      { id: '3', timestamp: '2024-01-01T10:00:00Z', type: 'CHECK_IN' },
    ];

    const filtered = getEventsForToday(events);
    expect(filtered.length).toBeGreaterThanOrEqual(2);
    expect(filtered.some(e => e.id === '1')).toBe(true);
    expect(filtered.some(e => e.id === '2')).toBe(true);
  });
});

describe('getStartOfDay', () => {
  it('should return start of day', () => {
    const date = new Date('2024-01-15T14:30:45.123Z');
    const start = getStartOfDay(date);

    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(start.getSeconds()).toBe(0);
    expect(start.getMilliseconds()).toBe(0);
  });

  it('should preserve the date', () => {
    const date = new Date('2024-01-15T23:59:59Z');
    const start = getStartOfDay(date);

    expect(start.getDate()).toBe(date.getDate());
    expect(start.getMonth()).toBe(date.getMonth());
    expect(start.getFullYear()).toBe(date.getFullYear());
  });
});

describe('getEndOfDay', () => {
  it('should return end of day', () => {
    const date = new Date('2024-01-15T10:30:45.123Z');
    const end = getEndOfDay(date);

    expect(end.getHours()).toBe(23);
    expect(end.getMinutes()).toBe(59);
    expect(end.getSeconds()).toBe(59);
    expect(end.getMilliseconds()).toBe(999);
  });

  it('should preserve the date', () => {
    const date = new Date('2024-01-15T00:00:00Z');
    const end = getEndOfDay(date);

    expect(end.getDate()).toBe(date.getDate());
    expect(end.getMonth()).toBe(date.getMonth());
    expect(end.getFullYear()).toBe(date.getFullYear());
  });
});

describe('sortEventsByTimestamp', () => {
  it('should sort events in ascending order', () => {
    const events: PaceEvent[] = [
      { id: '3', timestamp: '2024-01-01T15:00:00Z', type: 'CHECK_IN' },
      { id: '1', timestamp: '2024-01-01T10:00:00Z', type: 'CHECK_IN' },
      { id: '2', timestamp: '2024-01-01T12:00:00Z', type: 'CHECK_IN' },
    ];

    const sorted = sortEventsByTimestamp(events);
    expect(sorted.map(e => e.id)).toEqual(['1', '2', '3']);
  });

  it('should not mutate original array', () => {
    const events: PaceEvent[] = [
      { id: '2', timestamp: '2024-01-01T12:00:00Z', type: 'CHECK_IN' },
      { id: '1', timestamp: '2024-01-01T10:00:00Z', type: 'CHECK_IN' },
    ];

    const sorted = sortEventsByTimestamp(events);
    expect(events[0].id).toBe('2'); // Original unchanged
    expect(sorted[0].id).toBe('1'); // Sorted
  });
});

describe('getMostRecentEvent', () => {
  const events: PaceEvent[] = [
    { id: '1', timestamp: '2024-01-01T10:00:00Z', type: 'CHECK_IN' },
    { id: '2', timestamp: '2024-01-01T12:00:00Z', type: 'LEG_START' },
    { id: '3', timestamp: '2024-01-01T14:00:00Z', type: 'CHECK_IN' },
    { id: '4', timestamp: '2024-01-01T16:00:00Z', type: 'LEG_END' },
  ];

  it('should return most recent event of type', () => {
    const recent = getMostRecentEvent(events, 'CHECK_IN');
    expect(recent?.id).toBe('3');
  });

  it('should return null when no events of type', () => {
    const recent = getMostRecentEvent(events, 'OVERSHOOT');
    expect(recent).toBeNull();
  });
});

describe('getEventsByType', () => {
  const events: PaceEvent[] = [
    { id: '1', timestamp: '2024-01-01T10:00:00Z', type: 'CHECK_IN' },
    { id: '2', timestamp: '2024-01-01T12:00:00Z', type: 'LEG_START' },
    { id: '3', timestamp: '2024-01-01T14:00:00Z', type: 'CHECK_IN' },
    { id: '4', timestamp: '2024-01-01T16:00:00Z', type: 'LEG_END' },
  ];

  it('should return all events of type', () => {
    const checkIns = getEventsByType(events, 'CHECK_IN');
    expect(checkIns).toHaveLength(2);
    expect(checkIns.map(e => e.id)).toEqual(['1', '3']);
  });

  it('should return empty array when no events of type', () => {
    const overshoots = getEventsByType(events, 'OVERSHOOT');
    expect(overshoots).toHaveLength(0);
  });
});

describe('calculateDuration', () => {
  it('should calculate duration in minutes', () => {
    const start: PaceEvent = {
      id: '1',
      timestamp: '2024-01-01T10:00:00Z',
      type: 'LEG_START',
    };

    const end: PaceEvent = {
      id: '2',
      timestamp: '2024-01-01T11:30:00Z',
      type: 'LEG_END',
    };

    const duration = calculateDuration(start, end);
    expect(duration).toBe(90);
  });

  it('should round to nearest minute', () => {
    const start: PaceEvent = {
      id: '1',
      timestamp: '2024-01-01T10:00:00Z',
      type: 'LEG_START',
    };

    const end: PaceEvent = {
      id: '2',
      timestamp: '2024-01-01T10:00:45Z',
      type: 'LEG_END',
    };

    const duration = calculateDuration(start, end);
    expect(duration).toBe(1);
  });
});

describe('isValidEvent', () => {
  it('should validate correct event', () => {
    const event = {
      id: '123',
      timestamp: '2024-01-01T10:00:00Z',
      type: 'CHECK_IN',
    };

    expect(isValidEvent(event)).toBe(true);
  });

  it('should reject non-object', () => {
    expect(isValidEvent(null)).toBe(false);
    expect(isValidEvent('string')).toBe(false);
    expect(isValidEvent(123)).toBe(false);
  });

  it('should reject missing required fields', () => {
    expect(isValidEvent({ id: '123', timestamp: '2024-01-01T10:00:00Z' })).toBe(false);
    expect(isValidEvent({ id: '123', type: 'CHECK_IN' })).toBe(false);
    expect(isValidEvent({ timestamp: '2024-01-01T10:00:00Z', type: 'CHECK_IN' })).toBe(false);
  });

  it('should reject invalid timestamp', () => {
    const event = {
      id: '123',
      timestamp: 'invalid',
      type: 'CHECK_IN',
    };

    expect(isValidEvent(event)).toBe(false);
  });
});

describe('isSameDay', () => {
  it('should return true for same day', () => {
    const date1 = new Date('2024-01-01T10:00:00Z');
    const date2 = new Date('2024-01-01T20:00:00Z');

    expect(isSameDay(date1, date2)).toBe(true);
  });

  it('should return false for different days', () => {
    const date1 = new Date('2024-01-01T23:59:59Z');
    const date2 = new Date('2024-01-02T00:00:01Z');

    expect(isSameDay(date1, date2)).toBe(false);
  });
});

describe('formatDuration', () => {
  it('should format minutes only', () => {
    expect(formatDuration(30)).toBe('30m');
    expect(formatDuration(45)).toBe('45m');
  });

  it('should format hours only', () => {
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(120)).toBe('2h');
  });

  it('should format hours and minutes', () => {
    expect(formatDuration(90)).toBe('1h 30m');
    expect(formatDuration(135)).toBe('2h 15m');
  });

  it('should handle zero', () => {
    expect(formatDuration(0)).toBe('0m');
  });
});
