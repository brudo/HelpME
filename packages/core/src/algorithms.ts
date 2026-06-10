import {
  EnergyLevel,
  ActivityType,
  PacingIntervals,
  ReadinessAdjustment,
  OvershootDetection,
  PaceEvent,
  DayPlan,
} from './types';

/**
 * Base work:rest ratios by energy level
 * From 1:5 (BLACK - very limited capacity) to 5:1 (BLUE - good capacity)
 */
const BASE_RATIOS: Record<EnergyLevel, { work: number; rest: number }> = {
  [EnergyLevel.BLACK]: { work: 1, rest: 5 },   // Most severe
  [EnergyLevel.RED]: { work: 1, rest: 3 },
  [EnergyLevel.ORANGE]: { work: 1, rest: 2 },
  [EnergyLevel.YELLOW]: { work: 1, rest: 1 },  // Equal
  [EnergyLevel.GREEN]: { work: 2, rest: 1 },
  [EnergyLevel.BLUE]: { work: 5, rest: 1 },    // Best capacity
};

/**
 * Calculate work/rest intervals based on energy level and activity type
 *
 * @param energyLevel - Current energy/symptom level
 * @param activityType - Type of activity being performed
 * @param legDurationMinutes - Fixed leg duration for the day
 * @param ratioOverrides - Optional user-defined ratio overrides
 * @returns Calculated work and rest intervals
 */
export function calculateIntervals(
  energyLevel: EnergyLevel,
  activityType: ActivityType,
  legDurationMinutes: number,
  ratioOverrides?: Partial<Record<EnergyLevel, { work: number; rest: number }>>
): PacingIntervals {
  // Get base ratio (with override if present)
  const ratio = ratioOverrides?.[energyLevel] ?? BASE_RATIOS[energyLevel];

  // Activity type modifiers
  let workMultiplier = 1;
  let restMultiplier = 1;

  switch (activityType) {
    case ActivityType.IDLE:
      // All rest
      workMultiplier = 0;
      break;
    case ActivityType.NOURISHING:
      // Slightly easier than default
      restMultiplier = 1.2;
      break;
    case ActivityType.HIGH_DEMAND:
      // More rest needed
      restMultiplier = 1.5;
      break;
    // LOW_DEMAND uses base ratio
  }

  const totalParts = (ratio.work * workMultiplier) + (ratio.rest * restMultiplier);

  if (totalParts === 0 || activityType === ActivityType.IDLE) {
    return {
      workMinutes: 0,
      restMinutes: legDurationMinutes,
      ratio: '0:1',
    };
  }

  const workMinutes = Math.round((legDurationMinutes * ratio.work * workMultiplier) / totalParts);
  const restMinutes = legDurationMinutes - workMinutes;

  return {
    workMinutes,
    restMinutes,
    ratio: `${ratio.work}:${ratio.rest}`,
  };
}

/**
 * Calculate readiness adjustment based on tone and impact
 * Adjusts base intervals by ±10/20/30% based on readiness assessment
 *
 * @param readinessTone - Energy level representing readiness state
 * @param readinessImpact - Impact level (0-3)
 * @param currentEnergy - Current energy level for comparison
 * @param baseIntervals - Base intervals to adjust
 * @returns Adjusted intervals and percentage
 */
export function calculateReadinessAdjustment(
  readinessTone: EnergyLevel,
  readinessImpact: 0 | 1 | 2 | 3,
  currentEnergy: EnergyLevel,
  baseIntervals: PacingIntervals
): ReadinessAdjustment {
  if (readinessImpact === 0) {
    return {
      adjustmentPercent: 0,
      adjustedWorkMinutes: baseIntervals.workMinutes,
      adjustedRestMinutes: baseIntervals.restMinutes,
    };
  }

  // Determine adjustment direction and magnitude
  const toneDifference = readinessTone - currentEnergy;

  // Impact determines magnitude: 10%, 20%, or 30%
  const magnitudePercent = readinessImpact * 10;

  let adjustmentPercent = 0;

  if (toneDifference < 0) {
    // Readiness worse than current energy - reduce work
    adjustmentPercent = -magnitudePercent;
  } else if (toneDifference > 0) {
    // Readiness better than current energy - can do more
    adjustmentPercent = magnitudePercent;
  }

  const adjustmentFactor = 1 + (adjustmentPercent / 100);
  const adjustedWorkMinutes = Math.max(0, Math.round(baseIntervals.workMinutes * adjustmentFactor));
  const totalDuration = baseIntervals.workMinutes + baseIntervals.restMinutes;
  const adjustedRestMinutes = Math.max(0, totalDuration - adjustedWorkMinutes);

  return {
    adjustmentPercent,
    adjustedWorkMinutes,
    adjustedRestMinutes,
  };
}

/**
 * Detect overshoot based on energy drop between check-ins
 * Threshold: ≥2 levels drop indicates overshoot
 *
 * @param previousCheckIn - Previous check-in event
 * @param currentCheckIn - Current check-in event
 * @returns Overshoot detection result
 */
export function detectOvershoot(
  previousCheckIn: PaceEvent | null,
  currentCheckIn: PaceEvent
): OvershootDetection {
  if (!previousCheckIn ||
      previousCheckIn.energyLevel === undefined ||
      currentCheckIn.energyLevel === undefined) {
    return { isOvershoot: false };
  }

  const levelDrop = previousCheckIn.energyLevel - currentCheckIn.energyLevel;

  if (levelDrop >= 2) {
    return {
      isOvershoot: true,
      levelDrop,
      previousLevel: previousCheckIn.energyLevel,
      currentLevel: currentCheckIn.energyLevel,
    };
  }

  return { isOvershoot: false };
}

/**
 * Contour remaining day after overshoot
 * Reduces remaining capacity by ~25% per level dropped, with floor at subsistence
 *
 * @param currentPlan - Current day plan
 * @param overshoot - Overshoot detection result
 * @param events - All events for the day so far
 * @param now - Current time
 * @returns Adjusted day plan
 */
export function contourRemainingDay(
  currentPlan: DayPlan,
  overshoot: OvershootDetection,
  _events: PaceEvent[],
  _now: Date
): DayPlan {
  if (!overshoot.isOvershoot || !overshoot.levelDrop) {
    return currentPlan;
  }

  // Calculate reduction: 25% per level dropped
  const reductionPercent = overshoot.levelDrop * 25;
  const reductionFactor = Math.max(0.1, 1 - (reductionPercent / 100)); // Floor at 10% (subsistence)

  // Apply reduction to remaining capacity only
  const adjustedRemaining = Math.round(currentPlan.remainingMinutes * reductionFactor);

  // Recalculate total capacity for the day
  const adjustedDailyCycles = currentPlan.consumedMinutes + adjustedRemaining;

  // Estimate remaining legs with the reduced capacity
  const estimatedRemainingLegs = Math.floor(adjustedRemaining / currentPlan.legDuration);

  return {
    ...currentPlan,
    dailyCycles: adjustedDailyCycles,
    remainingMinutes: adjustedRemaining,
    estimatedRemainingLegs,
  };
}

/**
 * Check if a shift from current activity to target activity is safe
 * Rules:
 * - Downshift always allowed
 * - Upshift only from IDLE
 * - Never shift above the leg's original energy level
 *
 * @param currentActivity - Current activity type
 * @param targetActivity - Desired activity type
 * @param isFromIdle - Whether currently in IDLE
 * @param legOriginalEnergy - Original energy level when leg started
 * @param currentEnergy - Current energy level
 * @returns Whether the shift is safe
 */
export function isShiftSafe(
  currentActivity: ActivityType,
  targetActivity: ActivityType,
  isFromIdle: boolean,
  legOriginalEnergy: EnergyLevel,
  currentEnergy: EnergyLevel
): boolean {
  // Downshift always allowed
  if (targetActivity <= currentActivity) {
    return true;
  }

  // Upshift only from IDLE
  if (!isFromIdle) {
    return false;
  }

  // Never shift above leg's original energy level
  if (currentEnergy > legOriginalEnergy) {
    return false;
  }

  return true;
}

/**
 * Calculate current day plan from events
 * Derives consumed/remaining capacity from event log
 *
 * @param events - All events for the day
 * @param settings - User settings for defaults
 * @param now - Current time
 * @returns Current day plan
 */
export function calculateDayPlan(
  events: PaceEvent[],
  defaultDailyCycles: number,
  defaultLegDuration: number,
  now: Date
): DayPlan {
  // Find most recent DAY_PLAN event or use defaults
  const planEvents = events.filter(e => e.type === 'DAY_PLAN');
  const latestPlan = planEvents.length > 0 ? planEvents[planEvents.length - 1] : null;

  const dailyCycles = latestPlan?.dailyCycles ?? defaultDailyCycles;
  const legDuration = latestPlan?.legDuration ?? defaultLegDuration;

  // Calculate consumed time from LEG_START/LEG_END pairs
  let consumedMinutes = 0;
  let completedLegs = 0;

  const legEvents = events.filter(e => e.type === 'LEG_START' || e.type === 'LEG_END');

  for (let i = 0; i < legEvents.length; i++) {
    const event = legEvents[i];
    if (event.type === 'LEG_START') {
      const nextEvent = legEvents[i + 1];
      if (nextEvent && nextEvent.type === 'LEG_END') {
        const start = new Date(event.timestamp);
        const end = new Date(nextEvent.timestamp);
        const durationMs = end.getTime() - start.getTime();
        consumedMinutes += Math.round(durationMs / 60000);
        completedLegs++;
      } else if (!nextEvent) {
        // Leg still in progress
        const start = new Date(event.timestamp);
        const durationMs = now.getTime() - start.getTime();
        consumedMinutes += Math.round(durationMs / 60000);
      }
    }
  }

  const remainingMinutes = Math.max(0, dailyCycles - consumedMinutes);
  const estimatedRemainingLegs = Math.floor(remainingMinutes / legDuration);

  return {
    dailyCycles,
    legDuration,
    consumedMinutes,
    remainingMinutes,
    completedLegs,
    estimatedRemainingLegs,
  };
}
