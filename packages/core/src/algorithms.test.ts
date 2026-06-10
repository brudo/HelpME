import { describe, it, expect } from 'vitest';
import {
  calculateIntervals,
  calculateReadinessAdjustment,
  detectOvershoot,
  contourRemainingDay,
  isShiftSafe,
  calculateDayPlan,
} from './algorithms';
import {
  EnergyLevel,
  ActivityType,
  PaceEvent,
  DayPlan,
} from './types';

describe('calculateIntervals', () => {
  it('should calculate correct ratios for each energy level with LOW_DEMAND', () => {
    const legDuration = 60;

    // BLACK: 1:5 ratio
    const black = calculateIntervals(EnergyLevel.BLACK, ActivityType.LOW_DEMAND, legDuration);
    expect(black.workMinutes).toBe(10);
    expect(black.restMinutes).toBe(50);
    expect(black.ratio).toBe('1:5');

    // RED: 1:3 ratio
    const red = calculateIntervals(EnergyLevel.RED, ActivityType.LOW_DEMAND, legDuration);
    expect(red.workMinutes).toBe(15);
    expect(red.restMinutes).toBe(45);
    expect(red.ratio).toBe('1:3');

    // ORANGE: 1:2 ratio
    const orange = calculateIntervals(EnergyLevel.ORANGE, ActivityType.LOW_DEMAND, legDuration);
    expect(orange.workMinutes).toBe(20);
    expect(orange.restMinutes).toBe(40);
    expect(orange.ratio).toBe('1:2');

    // YELLOW: 1:1 ratio
    const yellow = calculateIntervals(EnergyLevel.YELLOW, ActivityType.LOW_DEMAND, legDuration);
    expect(yellow.workMinutes).toBe(30);
    expect(yellow.restMinutes).toBe(30);
    expect(yellow.ratio).toBe('1:1');

    // GREEN: 2:1 ratio
    const green = calculateIntervals(EnergyLevel.GREEN, ActivityType.LOW_DEMAND, legDuration);
    expect(green.workMinutes).toBe(40);
    expect(green.restMinutes).toBe(20);
    expect(green.ratio).toBe('2:1');

    // BLUE: 5:1 ratio
    const blue = calculateIntervals(EnergyLevel.BLUE, ActivityType.LOW_DEMAND, legDuration);
    expect(blue.workMinutes).toBe(50);
    expect(blue.restMinutes).toBe(10);
    expect(blue.ratio).toBe('5:1');
  });

  it('should handle IDLE activity (all rest)', () => {
    const intervals = calculateIntervals(EnergyLevel.GREEN, ActivityType.IDLE, 60);
    expect(intervals.workMinutes).toBe(0);
    expect(intervals.restMinutes).toBe(60);
    expect(intervals.ratio).toBe('0:1');
  });

  it('should adjust for NOURISHING activity (slightly more rest)', () => {
    const normal = calculateIntervals(EnergyLevel.YELLOW, ActivityType.LOW_DEMAND, 60);
    const nourishing = calculateIntervals(EnergyLevel.YELLOW, ActivityType.NOURISHING, 60);

    // Nourishing should have slightly less work time
    expect(nourishing.workMinutes).toBeLessThan(normal.workMinutes);
    expect(nourishing.restMinutes).toBeGreaterThan(normal.restMinutes);
  });

  it('should adjust for HIGH_DEMAND activity (more rest)', () => {
    const normal = calculateIntervals(EnergyLevel.YELLOW, ActivityType.LOW_DEMAND, 60);
    const highDemand = calculateIntervals(EnergyLevel.YELLOW, ActivityType.HIGH_DEMAND, 60);

    // High demand should have less work time
    expect(highDemand.workMinutes).toBeLessThan(normal.workMinutes);
    expect(highDemand.restMinutes).toBeGreaterThan(normal.restMinutes);
  });

  it('should respect ratio overrides', () => {
    const overrides = {
      [EnergyLevel.YELLOW]: { work: 3, rest: 1 },
    };

    const intervals = calculateIntervals(
      EnergyLevel.YELLOW,
      ActivityType.LOW_DEMAND,
      60,
      overrides
    );

    expect(intervals.workMinutes).toBe(45);
    expect(intervals.restMinutes).toBe(15);
  });
});

describe('calculateReadinessAdjustment', () => {
  it('should return no adjustment when impact is 0', () => {
    const baseIntervals = { workMinutes: 30, restMinutes: 30, ratio: '1:1' };
    const adjustment = calculateReadinessAdjustment(
      EnergyLevel.RED,
      0,
      EnergyLevel.YELLOW,
      baseIntervals
    );

    expect(adjustment.adjustmentPercent).toBe(0);
    expect(adjustment.adjustedWorkMinutes).toBe(30);
    expect(adjustment.adjustedRestMinutes).toBe(30);
  });

  it('should reduce work when readiness tone is worse than current energy', () => {
    const baseIntervals = { workMinutes: 30, restMinutes: 30, ratio: '1:1' };

    // Impact 1 = 10% reduction
    const adjustment1 = calculateReadinessAdjustment(
      EnergyLevel.RED,
      1,
      EnergyLevel.YELLOW,
      baseIntervals
    );
    expect(adjustment1.adjustmentPercent).toBe(-10);
    expect(adjustment1.adjustedWorkMinutes).toBe(27); // 30 * 0.9

    // Impact 2 = 20% reduction
    const adjustment2 = calculateReadinessAdjustment(
      EnergyLevel.RED,
      2,
      EnergyLevel.YELLOW,
      baseIntervals
    );
    expect(adjustment2.adjustmentPercent).toBe(-20);
    expect(adjustment2.adjustedWorkMinutes).toBe(24); // 30 * 0.8

    // Impact 3 = 30% reduction
    const adjustment3 = calculateReadinessAdjustment(
      EnergyLevel.RED,
      3,
      EnergyLevel.YELLOW,
      baseIntervals
    );
    expect(adjustment3.adjustmentPercent).toBe(-30);
    expect(adjustment3.adjustedWorkMinutes).toBe(21); // 30 * 0.7
  });

  it('should increase work when readiness tone is better than current energy', () => {
    const baseIntervals = { workMinutes: 30, restMinutes: 30, ratio: '1:1' };

    // Impact 2 = 20% increase
    const adjustment = calculateReadinessAdjustment(
      EnergyLevel.GREEN,
      2,
      EnergyLevel.YELLOW,
      baseIntervals
    );
    expect(adjustment.adjustmentPercent).toBe(20);
    expect(adjustment.adjustedWorkMinutes).toBe(36); // 30 * 1.2
  });

  it('should maintain total duration', () => {
    const baseIntervals = { workMinutes: 30, restMinutes: 30, ratio: '1:1' };
    const adjustment = calculateReadinessAdjustment(
      EnergyLevel.RED,
      2,
      EnergyLevel.YELLOW,
      baseIntervals
    );

    expect(adjustment.adjustedWorkMinutes + adjustment.adjustedRestMinutes).toBe(60);
  });
});

describe('detectOvershoot', () => {
  it('should detect overshoot when energy drops by 2+ levels', () => {
    const prev: PaceEvent = {
      id: '1',
      timestamp: '2024-01-01T10:00:00Z',
      type: 'CHECK_IN',
      energyLevel: EnergyLevel.GREEN,
    };

    const curr: PaceEvent = {
      id: '2',
      timestamp: '2024-01-01T12:00:00Z',
      type: 'CHECK_IN',
      energyLevel: EnergyLevel.ORANGE,
    };

    const result = detectOvershoot(prev, curr);

    expect(result.isOvershoot).toBe(true);
    expect(result.levelDrop).toBe(2);
    expect(result.previousLevel).toBe(EnergyLevel.GREEN);
    expect(result.currentLevel).toBe(EnergyLevel.ORANGE);
  });

  it('should not detect overshoot when drop is less than 2 levels', () => {
    const prev: PaceEvent = {
      id: '1',
      timestamp: '2024-01-01T10:00:00Z',
      type: 'CHECK_IN',
      energyLevel: EnergyLevel.GREEN,
    };

    const curr: PaceEvent = {
      id: '2',
      timestamp: '2024-01-01T12:00:00Z',
      type: 'CHECK_IN',
      energyLevel: EnergyLevel.YELLOW,
    };

    const result = detectOvershoot(prev, curr);
    expect(result.isOvershoot).toBe(false);
  });

  it('should not detect overshoot when energy increases', () => {
    const prev: PaceEvent = {
      id: '1',
      timestamp: '2024-01-01T10:00:00Z',
      type: 'CHECK_IN',
      energyLevel: EnergyLevel.ORANGE,
    };

    const curr: PaceEvent = {
      id: '2',
      timestamp: '2024-01-01T12:00:00Z',
      type: 'CHECK_IN',
      energyLevel: EnergyLevel.GREEN,
    };

    const result = detectOvershoot(prev, curr);
    expect(result.isOvershoot).toBe(false);
  });

  it('should handle null previous check-in', () => {
    const curr: PaceEvent = {
      id: '2',
      timestamp: '2024-01-01T12:00:00Z',
      type: 'CHECK_IN',
      energyLevel: EnergyLevel.RED,
    };

    const result = detectOvershoot(null, curr);
    expect(result.isOvershoot).toBe(false);
  });
});

describe('contourRemainingDay', () => {
  it('should reduce remaining capacity by 25% per level dropped', () => {
    const plan: DayPlan = {
      dailyCycles: 300,
      legDuration: 60,
      consumedMinutes: 100,
      remainingMinutes: 200,
      completedLegs: 1,
      estimatedRemainingLegs: 3,
    };

    const overshoot = {
      isOvershoot: true,
      levelDrop: 2,
      previousLevel: EnergyLevel.GREEN,
      currentLevel: EnergyLevel.ORANGE,
    };

    const adjusted = contourRemainingDay(plan, overshoot, [], new Date());

    // 2 levels dropped = 50% reduction
    // 200 * 0.5 = 100 remaining
    expect(adjusted.remainingMinutes).toBe(100);
    expect(adjusted.dailyCycles).toBe(200); // 100 consumed + 100 remaining
    expect(adjusted.estimatedRemainingLegs).toBe(1); // 100 / 60
  });

  it('should have floor at 10% (subsistence)', () => {
    const plan: DayPlan = {
      dailyCycles: 300,
      legDuration: 60,
      consumedMinutes: 100,
      remainingMinutes: 200,
      completedLegs: 1,
      estimatedRemainingLegs: 3,
    };

    const overshoot = {
      isOvershoot: true,
      levelDrop: 4, // 100% reduction, but floor is 10%
      previousLevel: EnergyLevel.BLUE,
      currentLevel: EnergyLevel.BLACK,
    };

    const adjusted = contourRemainingDay(plan, overshoot, [], new Date());

    // Should be floored at 10%
    expect(adjusted.remainingMinutes).toBe(20); // 200 * 0.1
  });

  it('should not adjust if no overshoot', () => {
    const plan: DayPlan = {
      dailyCycles: 300,
      legDuration: 60,
      consumedMinutes: 100,
      remainingMinutes: 200,
      completedLegs: 1,
      estimatedRemainingLegs: 3,
    };

    const overshoot = { isOvershoot: false };

    const adjusted = contourRemainingDay(plan, overshoot, [], new Date());

    expect(adjusted).toEqual(plan);
  });
});

describe('isShiftSafe', () => {
  it('should allow downshift', () => {
    const safe = isShiftSafe(
      ActivityType.HIGH_DEMAND,
      ActivityType.LOW_DEMAND,
      false,
      EnergyLevel.GREEN,
      EnergyLevel.GREEN
    );

    expect(safe).toBe(true);
  });

  it('should allow shift to IDLE from any activity', () => {
    const safe = isShiftSafe(
      ActivityType.HIGH_DEMAND,
      ActivityType.IDLE,
      false,
      EnergyLevel.GREEN,
      EnergyLevel.GREEN
    );

    expect(safe).toBe(true);
  });

  it('should not allow upshift from non-IDLE', () => {
    const safe = isShiftSafe(
      ActivityType.LOW_DEMAND,
      ActivityType.HIGH_DEMAND,
      false,
      EnergyLevel.GREEN,
      EnergyLevel.GREEN
    );

    expect(safe).toBe(false);
  });

  it('should allow upshift from IDLE if energy permits', () => {
    const safe = isShiftSafe(
      ActivityType.IDLE,
      ActivityType.LOW_DEMAND,
      true,
      EnergyLevel.GREEN,
      EnergyLevel.GREEN
    );

    expect(safe).toBe(true);
  });

  it('should not allow upshift if current energy exceeds leg original', () => {
    const safe = isShiftSafe(
      ActivityType.IDLE,
      ActivityType.LOW_DEMAND,
      true,
      EnergyLevel.YELLOW,
      EnergyLevel.GREEN
    );

    expect(safe).toBe(false);
  });
});

describe('calculateDayPlan', () => {
  it('should use defaults when no DAY_PLAN events exist', () => {
    const plan = calculateDayPlan([], 300, 60, new Date());

    expect(plan.dailyCycles).toBe(300);
    expect(plan.legDuration).toBe(60);
    expect(plan.consumedMinutes).toBe(0);
    expect(plan.remainingMinutes).toBe(300);
    expect(plan.completedLegs).toBe(0);
  });

  it('should use most recent DAY_PLAN event', () => {
    const events: PaceEvent[] = [
      {
        id: '1',
        timestamp: '2024-01-01T08:00:00Z',
        type: 'DAY_PLAN',
        dailyCycles: 240,
        legDuration: 45,
      },
      {
        id: '2',
        timestamp: '2024-01-01T10:00:00Z',
        type: 'DAY_PLAN',
        dailyCycles: 180,
        legDuration: 45,
      },
    ];

    const plan = calculateDayPlan(events, 300, 60, new Date());

    expect(plan.dailyCycles).toBe(180);
    expect(plan.legDuration).toBe(45);
  });

  it('should calculate consumed minutes from completed legs', () => {
    const events: PaceEvent[] = [
      {
        id: '1',
        timestamp: '2024-01-01T09:00:00Z',
        type: 'LEG_START',
      },
      {
        id: '2',
        timestamp: '2024-01-01T10:00:00Z',
        type: 'LEG_END',
      },
      {
        id: '3',
        timestamp: '2024-01-01T10:15:00Z',
        type: 'LEG_START',
      },
      {
        id: '4',
        timestamp: '2024-01-01T11:00:00Z',
        type: 'LEG_END',
      },
    ];

    const plan = calculateDayPlan(events, 300, 60, new Date());

    expect(plan.consumedMinutes).toBe(105); // 60 + 45
    expect(plan.completedLegs).toBe(2);
    expect(plan.remainingMinutes).toBe(195);
  });

  it('should handle in-progress leg', () => {
    const now = new Date('2024-01-01T10:30:00Z');
    const events: PaceEvent[] = [
      {
        id: '1',
        timestamp: '2024-01-01T10:00:00Z',
        type: 'LEG_START',
      },
    ];

    const plan = calculateDayPlan(events, 300, 60, now);

    expect(plan.consumedMinutes).toBe(30);
    expect(plan.completedLegs).toBe(0);
    expect(plan.remainingMinutes).toBe(270);
  });
});
