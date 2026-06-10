# @helpme-pace/web

Stage A: React Progressive Web App for HelpME Pace

## Overview

This is the browser prototype of HelpME Pace - a React PWA that demonstrates the `@helpme-pace/core` package in a real application. It provides a complete, installable web application for adaptive pacing.

## Features

- **React + TypeScript** - Type-safe UI development
- **Vite** - Fast development and optimized builds
- **PWA** - Installable to home screen, works offline
- **localStorage Persistence** - All data stored locally in browser
- **Mobile-First Design** - Optimized for phone and tablet use
- **Export/Import** - JSON-based data portability

## Architecture

### Components

- **MainScreen** - Energy selector, leg timer, activity controls, daily stats
- **SettingsScreen** - Configuration, data export/import, notifications
- **EnergySelector** - Six-level energy assessment grid

### State Management

- **usePaceStore** - React Context providing access to:
  - LocalStorageStore adapter
  - Current events and settings
  - Derived state (day plan, current energy/activity)
  - Event creation helpers

### Storage Adapter

`LocalStorageStore` implements the `PaceStore` interface:
- Stores events and settings in browser localStorage
- Schema versioning for safe upgrades
- Export/import via JSON files
- Clear/reset functionality

## Development

```bash
# Install dependencies (from repo root)
npm install

# Start dev server
npm run dev --workspace=packages/web

# Build for production
npm run build --workspace=packages/web

# Preview production build
npm run preview --workspace=packages/web
```

The dev server runs on `http://localhost:3000`

## Usage

### Getting Started

1. Open the app
2. Select your current energy level (6 color-coded options)
3. Review the suggested work/rest intervals
4. Start a leg when ready
5. Track activities during the leg
6. End the leg and monitor daily progress

### Energy Levels

- **Black** - Severe, subsistence only (1:5 ratio)
- **Red** - Very severe symptoms (1:3 ratio)
- **Orange** - Severe symptoms (1:2 ratio)
- **Yellow** - Moderate symptoms (1:1 ratio)
- **Green** - Mild symptoms (2:1 ratio)
- **Blue** - Minimal symptoms (5:1 ratio)

### Settings

- **Daily Capacity** - Total minutes available per day (default: 300 = 5 hours)
- **Leg Duration** - Fixed duration for each leg (default: 60 minutes)
- **Notifications** - Browser notifications for phase transitions
- **Data Management** - Export/import JSON, clear all data

## PWA Installation

### Desktop (Chrome/Edge)
1. Click the install icon in the address bar
2. Or: Menu → Install HelpME Pace

### Mobile (Chrome/Safari)
1. Open browser menu
2. Select "Add to Home Screen"
3. App will open in standalone mode

### Offline Support

Once installed, the app works offline. All data is stored locally and syncs when online (Stage B will add cloud sync).

## Data Privacy

- **All data stays on your device** - nothing is sent to servers
- **Export anytime** - download your complete data as JSON
- **Delete anytime** - clear all data from settings
- **No trackers** - no third-party analytics or cookies

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers with service worker support

## Limitations (Stage A)

These will be addressed in later stages:

- **Notifications** - Browser notifications can be unreliable, especially on iOS Safari
- **No cloud sync** - Data is only on this device (use export/import to transfer)
- **No multi-device** - Each browser is independent
- **Basic analytics** - Limited to daily totals (Stage B adds detailed analytics)

## Next Steps (Stage B)

The full-stack version will add:
- Cloud sync with account system
- Multi-device support
- Detailed analytics and insights
- Migration path via import

## Core Package Integration

This app demonstrates how to use `@helpme-pace/core`:

```typescript
import {
  calculateIntervals,
  calculateDayPlan,
  EnergyLevel,
  ActivityType,
  PaceStore,
} from '@helpme-pace/core';

// Implement storage adapter
class LocalStorageStore implements PaceStore {
  async appendEvent(event: PaceEvent): Promise<void> { /* ... */ }
  async getEvents(range?: DateRange): Promise<PaceEvent[]> { /* ... */ }
  // ... other methods
}

// Use algorithms
const intervals = calculateIntervals(
  EnergyLevel.YELLOW,
  ActivityType.LOW_DEMAND,
  60 // leg duration
);
// Returns: { workMinutes: 30, restMinutes: 30, ratio: "1:1" }
```

## License

Part of the HelpME toolkit. See main repository for license details.
