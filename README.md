# HelpME
A toolkit of helper applications for optimizing energy management, primarily designed for those with ME or comparable conditions. This is the incubator / collector, where initial conceptual prototyping is done. Or maybe everything will stay here; we'll see. We'll use a directory structure such that areas can be separated out via git subtree to be maintained independently, and still be synchroniczed back here as a collector.

Although I am setting this up, to be clear I am currently sidelined by an injury that has rendered me incapable to code, manage projects, or engage in complex problem solving. So my primary role in this is to help shape it as your Subject Matter Expert and Voice of the Customer. As my condition continues to improve in some areas more than others, I hope to be in a position to contribute to the end user documentation and related training materials by the time that is needed. However, I'm trusting that the right people will show up to code it, and that they will self-organize efficiently and don't need me sticking my fingers in that!

## Repository Structure

This is a monorepo using npm workspaces:

```
helpme-pace/
├── packages/
│   ├── core/          # Pure TypeScript domain logic (no UI, no I/O)
│   ├── web/           # Stage A: React PWA (browser prototype)
│   ├── server/        # Stage B: Node.js API + PostgreSQL
│   └── mobile/        # Stage C: React Native app (Android + iOS)
├── HelpME-Pace/       # Legacy: Original HTML/CSS/JS prototype
└── package.json       # npm workspaces configuration
```

## HelpME Pace — Three-Stage Development

### Architecture

The project follows a **shared core** architecture:
- `@helpme-pace/core` - Event-sourced data model and deterministic pacing algorithms
- Platform-specific packages consume the core, implementing only UI and persistence adapters
- Core logic is written once and runs unchanged across all platforms

### Development Stages

#### Stage A: Browser Prototype (In Progress)
- **Tech**: Vite + React + TypeScript PWA
- **Storage**: localStorage with JSON export/import
- **Features**: Full pacing functionality, offline-capable, installable to home screen
- **Status**: Core package complete with >90% test coverage ✅

#### Stage B: Full Stack (Planned)
- **Backend**: Node.js + TypeScript + Fastify + PostgreSQL
- **Auth**: Magic link (email-based, no passwords)
- **Sync**: Local-first with background sync queue
- **Privacy**: Encryption at rest, no third-party analytics, full export/delete

#### Stage C: React Native (Planned)
- **Platforms**: Android + iOS
- **Key Features**: Reliable notifications, health platform integration (Health Connect/HealthKit)
- **Tablet**: Responsive layout with analytics dashboard
- **Accessibility**: Full screen reader support, haptic feedback, respects system preferences

### Package Status

#### `@helpme-pace/core` ✅
- Event-sourced data model
- Pure TypeScript algorithms (interval calculation, readiness adjustment, overshoot detection)
- Comprehensive test suite (55 tests, 100% statement coverage)
- Zero dependencies on UI frameworks or runtime environments

#### `@helpme-pace/web` 🚧
- Coming next: React PWA implementing the core package

#### `@helpme-pace/server` 📋
- Planned for Stage B

#### `@helpme-pace/mobile` 📋
- Planned for Stage C

### Design Principles

1. **No AI/ML** - All recommendations are deterministic and transparent
2. **Fixed leg duration** - Set once per day for muscle memory and predictability
3. **Downshift-friendly** - Easy to reduce activity when needed
4. **Upshift-guarded** - Strict safety rules prevent overexertion
5. **Overshoot response** - Automatically reduces remaining day capacity after energy crashes
6. **User agency** - All assessments are self-reported, never auto-applied
7. **No social features** - No comparisons, streaks, or gamification
8. **Brain-fog-first UX** - Large touch targets, fixed layouts, low cognitive load

## Getting Started

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Run core package tests with coverage
npm test --workspace=packages/core
```

## Other Components

### HelpME Log
(Planned) Activity and symptom logging tool.

### HelpME Sleep
(Planned) Sleep tracking and optimization tool.

### Future Components
Additional tools to be developed based on community needs.
