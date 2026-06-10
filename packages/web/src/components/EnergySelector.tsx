import { EnergyLevel } from '@helpme-pace/core';
import './EnergySelector.css';

interface EnergySelectorProps {
  currentEnergy: EnergyLevel | null;
  onSelect: (level: EnergyLevel) => void;
  disabled?: boolean;
}

const ENERGY_LABELS: Record<EnergyLevel, string> = {
  [EnergyLevel.BLACK]: 'Black',
  [EnergyLevel.RED]: 'Red',
  [EnergyLevel.ORANGE]: 'Orange',
  [EnergyLevel.YELLOW]: 'Yellow',
  [EnergyLevel.GREEN]: 'Green',
  [EnergyLevel.BLUE]: 'Blue',
};

const ENERGY_DESCRIPTIONS: Record<EnergyLevel, string> = {
  [EnergyLevel.BLACK]: 'Severe - subsistence only',
  [EnergyLevel.RED]: 'Very severe symptoms',
  [EnergyLevel.ORANGE]: 'Severe symptoms',
  [EnergyLevel.YELLOW]: 'Moderate symptoms',
  [EnergyLevel.GREEN]: 'Mild symptoms',
  [EnergyLevel.BLUE]: 'Minimal symptoms',
};

export function EnergySelector({ currentEnergy, onSelect, disabled }: EnergySelectorProps) {
  const levels = [
    EnergyLevel.BLACK,
    EnergyLevel.RED,
    EnergyLevel.ORANGE,
    EnergyLevel.YELLOW,
    EnergyLevel.GREEN,
    EnergyLevel.BLUE,
  ];

  return (
    <div className="energy-selector">
      <h2 className="energy-selector-title">Energy Level</h2>
      <div className="energy-grid">
        {levels.map((level) => (
          <button
            key={level}
            className={`energy-button energy-${ENERGY_LABELS[level].toLowerCase()} ${
              currentEnergy === level ? 'active' : ''
            }`}
            onClick={() => onSelect(level)}
            disabled={disabled}
            aria-label={`${ENERGY_LABELS[level]} - ${ENERGY_DESCRIPTIONS[level]}`}
            title={ENERGY_DESCRIPTIONS[level]}
          >
            <span className="energy-label">{ENERGY_LABELS[level]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
