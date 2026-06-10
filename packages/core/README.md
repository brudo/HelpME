# @helpme-pace/core

Pure TypeScript domain logic for HelpME Pace - the adaptive pacing timer for energy management.

## Overview

This package contains the core algorithms and data model for HelpME Pace. It has **no dependencies on UI frameworks, browsers, or Node.js** - it runs unchanged in:

- Web browsers (Stage A)
- Node.js servers (Stage B)
- React Native (Stage C)

## Architecture

The package is organized around three key concepts:

1. **Event-Sourced Data Model** - Append-only log of pacing events
2. **Pure Algorithms** - Deterministic calculations for intervals, adjustments, and safety
3. **Storage Adapter Interface** - Abstraction for different persistence layers

## Event Model

All state changes are stored as events in an append-only log. Durations and derived state are computed from the event sequence.

```typescript
interface PaceEvent {
  id: string;
  timestamp: string;
  type: EventType;
  energyLevel?: EnergyLevel;
  activity?: ActivityType;
  // ... additional fields
}
```

Event types:
- `CHECK_IN` - Energy/symptoms self-assessment
- `READINESS_SET` - Readiness tone + impact
- `LEG_START` - Begin a pacing leg
- `SHIFT` - Activity change within a leg
- `LEG_END` - End current leg
- `OVERSHOOT` - Detected energy crash
- `DAY_PLAN` - Daily capacity settings

## Energy Levels

Six levels representing symptom severity and capacity:

- `BLACK` (0) - Severe, subsistence only
- `RED` (1) - Very severe symptoms
- `ORANGE` (2) - Severe symptoms
- `YELLOW` (3) - Moderate symptoms
- `GREEN` (4) - Mild symptoms
- `BLUE` (5) - Minimal symptoms

## Core Algorithms

### calculateIntervals

Determines work/rest intervals based on energy level and activity type.

Base ratios range from 1:5 (BLACK) to 5:1 (BLUE).

```typescript
const intervals = calculateIntervals(
  EnergyLevel.YELLOW,
  ActivityType.LOW_DEMAND,
  60 // leg duration in minutes
);
// Returns: { workMinutes: 30, restMinutes: 30, ratio: "1:1" }
```

### calculateReadinessAdjustment

Adjusts intervals based on readiness assessment (±10/20/30%).

```typescript
const adjustment = calculateReadinessAdjustment(
  EnergyLevel.RED,    // readiness tone
  2,                  // impact (0-3)
  EnergyLevel.YELLOW, // current energy
  baseIntervals
);
// Returns adjustment percentage and modified intervals
```

### detectOvershoot

Identifies energy crashes (≥2 level drop between check-ins).

```typescript
const overshoot = detectOvershoot(previousCheckIn, currentCheckIn);
// Returns: { isOvershoot: true, levelDrop: 2, ... }
```

### contourRemainingDay

Reduces remaining daily capacity after overshoot (~25% per level dropped, floor at 10%).

```typescript
const adjusted = contourRemainingDay(currentPlan, overshoot, events, now);
// Returns modified day plan with reduced capacity
```

### isShiftSafe

Validates activity shifts based on safety rules:
- Downshift always allowed
- Upshift only from IDLE
- Never shift above leg's original energy level

```typescript
const safe = isShiftSafe(
  currentActivity,
  targetActivity,
  isFromIdle,
  legOriginalEnergy,
  currentEnergy
);
```

## Storage Adapter

The `PaceStore` interface abstracts persistence:

```typescript
interface PaceStore {
  appendEvent(event: PaceEvent): Promise<void>;
  getEvents(dayRange?: DateRange): Promise<PaceEvent[]>;
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;
  exportAll(): Promise<string>;
  importAll(json: string): Promise<void>;
}
```

Implementations:
- Stage A: `LocalStorageStore` (browser localStorage)
- Stage B: `RemoteStore` (API + sync queue)
- Stage C: `SQLiteStore` (on-device database)

## Testing

The package has ≥90% test coverage:

```bash
npm test              # Run tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

## Design Principles

1. **No AI/ML** - All recommendations are deterministic
2. **Fixed leg duration** - Set once per day, sustained efforts use stacked legs
3. **Downshift-friendly** - Easy to reduce activity
4. **Upshift-guarded** - Strict safety rules for increasing activity
5. **Overshoot response** - Contour remaining day, never squeeze in original plan
6. **User agency** - All assessments are self-reported, never auto-applied

## Schema Versioning

All exports include schema version for safe migrations:

```typescript
interface ExportData {
  schemaVersion: number;
  exportedAt: string;
  settings: UserSettings;
  events: PaceEvent[];
}
```

Current schema version: **1**

## License

Part of the HelpME toolkit. See main repository for license details.
