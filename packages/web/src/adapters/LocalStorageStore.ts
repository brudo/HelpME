import {
  PaceStore,
  PaceEvent,
  UserSettings,
  DateRange,
  ExportData,
  SCHEMA_VERSION,
  filterEventsByDateRange,
  isValidEvent,
} from '@helpme-pace/core';

const STORAGE_KEYS = {
  EVENTS: 'helpme-pace-events',
  SETTINGS: 'helpme-pace-settings',
} as const;

const DEFAULT_SETTINGS: UserSettings = {
  defaultDailyCycles: 300, // 5 hours
  defaultLegDuration: 60,  // 60 minutes
  notificationsEnabled: true,
  schema_version: SCHEMA_VERSION,
};

/**
 * localStorage implementation of PaceStore
 * Stage A persistence adapter
 */
export class LocalStorageStore implements PaceStore {
  async appendEvent(event: PaceEvent): Promise<void> {
    const events = await this.getEvents();
    events.push(event);
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
  }

  async getEvents(dayRange?: DateRange): Promise<PaceEvent[]> {
    const stored = localStorage.getItem(STORAGE_KEYS.EVENTS);
    let events: PaceEvent[] = [];

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          events = parsed.filter(isValidEvent);
        }
      } catch (error) {
        console.error('Failed to parse events from localStorage:', error);
        events = [];
      }
    }

    if (dayRange) {
      return filterEventsByDateRange(events, dayRange);
    }

    return events;
  }

  async getSettings(): Promise<UserSettings> {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return { ...DEFAULT_SETTINGS, ...parsed };
      } catch (error) {
        console.error('Failed to parse settings from localStorage:', error);
        return DEFAULT_SETTINGS;
      }
    }

    return DEFAULT_SETTINGS;
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  async exportAll(): Promise<string> {
    const events = await this.getEvents();
    const settings = await this.getSettings();

    const exportData: ExportData = {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      settings,
      events,
    };

    return JSON.stringify(exportData, null, 2);
  }

  async importAll(json: string): Promise<void> {
    try {
      const data: ExportData = JSON.parse(json);

      // Validate schema version
      if (data.schemaVersion !== SCHEMA_VERSION) {
        throw new Error(
          `Incompatible schema version: ${data.schemaVersion} (expected ${SCHEMA_VERSION})`
        );
      }

      // Validate events
      if (!Array.isArray(data.events)) {
        throw new Error('Invalid export: events must be an array');
      }

      const validEvents = data.events.filter(isValidEvent);
      if (validEvents.length !== data.events.length) {
        console.warn(
          `Skipped ${data.events.length - validEvents.length} invalid events during import`
        );
      }

      // Import settings and events
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(validEvents));
    } catch (error) {
      throw new Error(`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Clear all data (for testing or reset)
   */
  async clear(): Promise<void> {
    localStorage.removeItem(STORAGE_KEYS.EVENTS);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  }
}
