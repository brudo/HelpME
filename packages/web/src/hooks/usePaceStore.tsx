import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  PaceEvent,
  UserSettings,
  EnergyLevel,
  ActivityType,
  DayPlan,
  calculateDayPlan,
  getEventsForToday,
  getMostRecentEvent,
  now,
  generateId,
} from '@helpme-pace/core';
import { LocalStorageStore } from '../adapters/LocalStorageStore';

interface PaceContextValue {
  store: LocalStorageStore;
  events: PaceEvent[];
  todayEvents: PaceEvent[];
  settings: UserSettings;
  dayPlan: DayPlan;
  currentEnergy: EnergyLevel | null;
  currentActivity: ActivityType | null;
  isLegActive: boolean;
  refreshEvents: () => Promise<void>;
  updateSettings: (settings: UserSettings) => Promise<void>;
  addEvent: (event: Omit<PaceEvent, 'id' | 'timestamp'>) => Promise<void>;
}

const PaceContext = createContext<PaceContextValue | null>(null);

export function PaceProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => new LocalStorageStore());
  const [events, setEvents] = useState<PaceEvent[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  const refreshEvents = async () => {
    const allEvents = await store.getEvents();
    setEvents(allEvents);
  };

  const loadSettings = async () => {
    const userSettings = await store.getSettings();
    setSettings(userSettings);
  };

  useEffect(() => {
    refreshEvents();
    loadSettings();
  }, []);

  const updateSettings = async (newSettings: UserSettings) => {
    await store.saveSettings(newSettings);
    setSettings(newSettings);
  };

  const addEvent = async (eventData: Omit<PaceEvent, 'id' | 'timestamp'>) => {
    const event: PaceEvent = {
      ...eventData,
      id: generateId(),
      timestamp: now(),
    };
    await store.appendEvent(event);
    await refreshEvents();
  };

  // Derived state
  const todayEvents = getEventsForToday(events);
  const dayPlan = settings
    ? calculateDayPlan(
        todayEvents,
        settings.defaultDailyCycles,
        settings.defaultLegDuration,
        new Date()
      )
    : {
        dailyCycles: 0,
        legDuration: 0,
        consumedMinutes: 0,
        remainingMinutes: 0,
        completedLegs: 0,
        estimatedRemainingLegs: 0,
      };

  const mostRecentCheckIn = getMostRecentEvent(todayEvents, 'CHECK_IN');
  const currentEnergy = mostRecentCheckIn?.energyLevel ?? null;

  const mostRecentShift = getMostRecentEvent(todayEvents, 'SHIFT');
  const mostRecentLegStart = getMostRecentEvent(todayEvents, 'LEG_START');
  const mostRecentLegEnd = getMostRecentEvent(todayEvents, 'LEG_END');

  // Determine current activity
  let currentActivity: ActivityType | null = null;
  if (mostRecentShift) {
    currentActivity = mostRecentShift.activity ?? null;
  } else if (mostRecentLegStart && (!mostRecentLegEnd ||
             new Date(mostRecentLegStart.timestamp) > new Date(mostRecentLegEnd.timestamp))) {
    currentActivity = ActivityType.IDLE;
  }

  // Check if leg is currently active
  const isLegActive = !!(
    mostRecentLegStart &&
    (!mostRecentLegEnd ||
      new Date(mostRecentLegStart.timestamp) > new Date(mostRecentLegEnd.timestamp))
  );

  if (!settings) {
    return <div>Loading...</div>;
  }

  const value: PaceContextValue = {
    store,
    events,
    todayEvents,
    settings,
    dayPlan,
    currentEnergy,
    currentActivity,
    isLegActive,
    refreshEvents,
    updateSettings,
    addEvent,
  };

  return <PaceContext.Provider value={value}>{children}</PaceContext.Provider>;
}

export function usePaceStore() {
  const context = useContext(PaceContext);
  if (!context) {
    throw new Error('usePaceStore must be used within PaceProvider');
  }
  return context;
}
