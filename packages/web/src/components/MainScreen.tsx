import { useState, useEffect } from 'react';
import { EnergyLevel, ActivityType, calculateIntervals, formatDuration } from '@helpme-pace/core';
import { usePaceStore } from '../hooks/usePaceStore';
import { EnergySelector } from './EnergySelector';
import './MainScreen.css';

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  [ActivityType.IDLE]: 'Idle',
  [ActivityType.NOURISHING]: 'Nourishing',
  [ActivityType.LOW_DEMAND]: 'Low Demand',
  [ActivityType.HIGH_DEMAND]: 'High Demand',
};

export function MainScreen() {
  const {
    currentEnergy,
    currentActivity,
    isLegActive,
    dayPlan,
    settings,
    addEvent,
  } = usePaceStore();

  const [legStartTime, setLegStartTime] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!isLegActive) {
      setLegStartTime(null);
      setElapsedSeconds(0);
      return;
    }

    // Find actual leg start time from events
    // For now, start from current time if we don't have it
    if (!legStartTime) {
      setLegStartTime(new Date());
    }

    const interval = setInterval(() => {
      if (legStartTime) {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - legStartTime.getTime()) / 1000);
        setElapsedSeconds(elapsed);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isLegActive, legStartTime]);

  const handleCheckIn = async (level: EnergyLevel) => {
    await addEvent({
      type: 'CHECK_IN',
      energyLevel: level,
    });
  };

  const handleStartLeg = async () => {
    const startTime = new Date();
    setLegStartTime(startTime);
    await addEvent({
      type: 'LEG_START',
      energyLevel: currentEnergy ?? EnergyLevel.YELLOW,
    });
  };

  const handleEndLeg = async () => {
    await addEvent({
      type: 'LEG_END',
    });
    setLegStartTime(null);
    setElapsedSeconds(0);
  };

  const handleShift = async (activity: ActivityType) => {
    await addEvent({
      type: 'SHIFT',
      activity,
    });
  };

  // Calculate current intervals
  const intervals = currentEnergy !== null && currentActivity !== null
    ? calculateIntervals(
        currentEnergy,
        currentActivity,
        settings.defaultLegDuration
      )
    : null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const legDurationSeconds = settings.defaultLegDuration * 60;
  const progress = legDurationSeconds > 0 ? (elapsedSeconds / legDurationSeconds) * 100 : 0;

  return (
    <div className="main-screen">
      <header className="main-header">
        <h1 className="app-title">HelpME Pace</h1>
        <p className="app-subtitle">Adaptive Pacing Timer</p>
      </header>

      <div className="card">
        <EnergySelector
          currentEnergy={currentEnergy}
          onSelect={handleCheckIn}
          disabled={isLegActive}
        />

        {currentEnergy !== null && (
          <div className="intervals-display">
            <p className="intervals-text">
              Leg Duration: <strong>{settings.defaultLegDuration} min</strong>
            </p>
            {intervals && (
              <p className="intervals-text">
                Suggested: <strong>{intervals.workMinutes}m work / {intervals.restMinutes}m rest</strong>
                {' '}({intervals.ratio})
              </p>
            )}
          </div>
        )}
      </div>

      {currentEnergy !== null && (
        <div className="card">
          <div className="timer-section">
            {isLegActive ? (
              <>
                <div className="phase-indicator">LEG IN PROGRESS</div>
                <div className="timer-display">{formatTime(elapsedSeconds)}</div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
                <p className="timer-info">
                  Target: {settings.defaultLegDuration} min ({formatTime(legDurationSeconds)})
                </p>
              </>
            ) : (
              <>
                <div className="phase-indicator">READY</div>
                <div className="timer-display">
                  {formatTime(settings.defaultLegDuration * 60)}
                </div>
                <p className="timer-info">Leg duration: {settings.defaultLegDuration} minutes</p>
              </>
            )}
          </div>

          <div className="controls">
            {!isLegActive ? (
              <button className="button button-primary" onClick={handleStartLeg}>
                Start Leg
              </button>
            ) : (
              <button className="button" onClick={handleEndLeg}>
                End Leg
              </button>
            )}
          </div>

          {isLegActive && (
            <div className="activity-section">
              <h3 className="section-title">Current Activity</h3>
              <div className="activity-buttons">
                {Object.entries(ACTIVITY_LABELS).map(([value, label]) => (
                  <button
                    key={value}
                    className={`button ${
                      currentActivity === parseInt(value) ? 'button-primary' : ''
                    }`}
                    onClick={() => handleShift(parseInt(value) as ActivityType)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <h3 className="section-title">Today's Progress</h3>
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-value">{dayPlan.completedLegs}</div>
            <div className="stat-label">Completed Legs</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{formatDuration(dayPlan.consumedMinutes)}</div>
            <div className="stat-label">Time Used</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{formatDuration(dayPlan.remainingMinutes)}</div>
            <div className="stat-label">Remaining</div>
          </div>
        </div>
      </div>
    </div>
  );
}
