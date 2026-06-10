/**
 * Energy levels representing symptom severity and capacity
 * Per the envelope/symptoms model - lower levels = more severe
 */
export enum EnergyLevel {
  BLACK = 0,   // Severe - subsistence only
  RED = 1,     // Very severe symptoms
  ORANGE = 2,  // Severe symptoms
  YELLOW = 3,  // Moderate symptoms
  GREEN = 4,   // Mild symptoms
  BLUE = 5,    // Minimal symptoms
}

/**
 * Activity types with different cognitive/physical demands
 */
export enum ActivityType {
  IDLE = 0,          // Rest, passive activities
  NOURISHING = 1,    // Self-care, gentle activities
  LOW_DEMAND = 2,    // Light cognitive or physical tasks
  HIGH_DEMAND = 3,   // Intensive tasks
}

/**
 * Event types in the append-only log
 */
export type EventType =
  | 'CHECK_IN'        // Energy/symptoms self-assessment
  | 'READINESS_SET'   // Tone + impact (0-3)
  | 'LEG_START'       // Begin a pacing leg
  | 'SHIFT'           // Activity change within a leg
  | 'LEG_END'         // End current leg
  | 'OVERSHOOT'       // User-flagged or detected via check-in drop
  | 'DAY_PLAN';       // Daily cycles and leg duration set/adjusted

/**
 * Core event structure - append-only log
 * Per design: store only NEW state at each event
 * Durations and prior states are derived
 */
export interface PaceEvent {
  id: string;                      // UUID
  timestamp: string;               // ISO 8601
  type: EventType;
  energyLevel?: EnergyLevel;
  activity?: ActivityType;
  readinessTone?: EnergyLevel;     // Readiness assessment tone
  readinessImpact?: 0 | 1 | 2 | 3; // Impact level (0=none, 3=high)
  dailyCycles?: number;            // Total minutes available per day
  legDuration?: number;            // Fixed leg duration for the day (minutes)
  note?: string;                   // Free text
  tags?: string[];                 // User-defined labels
}

/**
 * User settings and preferences
 */
export interface UserSettings {
  defaultDailyCycles: number;      // Default total daily capacity (minutes)
  defaultLegDuration: number;      // Default leg length (minutes)
  ratioOverrides?: Partial<Record<EnergyLevel, { work: number; rest: number }>>;
  notificationsEnabled: boolean;
  schema_version: number;
}

/**
 * Work/rest interval calculation result
 */
export interface PacingIntervals {
  workMinutes: number;
  restMinutes: number;
  ratio: string;                   // e.g., "1:5" for display
}

/**
 * Readiness adjustment calculation result
 */
export interface ReadinessAdjustment {
  adjustmentPercent: number;       // e.g., -20 for 20% reduction
  adjustedWorkMinutes: number;
  adjustedRestMinutes: number;
}

/**
 * Overshoot detection result
 */
export interface OvershootDetection {
  isOvershoot: boolean;
  levelDrop?: number;              // How many levels dropped
  previousLevel?: EnergyLevel;
  currentLevel?: EnergyLevel;
}

/**
 * Day plan and remaining capacity
 */
export interface DayPlan {
  dailyCycles: number;             // Total minutes
  legDuration: number;             // Fixed per day
  consumedMinutes: number;         // Already used
  remainingMinutes: number;        // Available
  completedLegs: number;
  estimatedRemainingLegs: number;
}

/**
 * Date range for querying events
 */
export interface DateRange {
  start: Date;
  end: Date;
}

/**
 * Storage adapter interface - implemented differently per stage
 */
export interface PaceStore {
  appendEvent(event: PaceEvent): Promise<void>;
  getEvents(dayRange?: DateRange): Promise<PaceEvent[]>;
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;
  exportAll(): Promise<string>;    // JSON export
  importAll(json: string): Promise<void>;
}

/**
 * Export/import data format with schema versioning
 */
export interface ExportData {
  schemaVersion: number;
  exportedAt: string;              // ISO 8601
  settings: UserSettings;
  events: PaceEvent[];
}
