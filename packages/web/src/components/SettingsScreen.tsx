import { useState } from 'react';
import { usePaceStore } from '../hooks/usePaceStore';
import './SettingsScreen.css';

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings, updateSettings, store } = usePaceStore();
  const [dailyCycles, setDailyCycles] = useState(settings.defaultDailyCycles);
  const [legDuration, setLegDuration] = useState(settings.defaultLegDuration);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    settings.notificationsEnabled
  );
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleSave = async () => {
    await updateSettings({
      ...settings,
      defaultDailyCycles: dailyCycles,
      defaultLegDuration: legDuration,
      notificationsEnabled,
    });
    setMessage({ type: 'success', text: 'Settings saved successfully!' });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleExport = async () => {
    try {
      const data = await store.exportAll();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `helpme-pace-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage({ type: 'success', text: 'Data exported successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Export failed. Please try again.' });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      await store.importAll(text);
      window.location.reload(); // Reload to reflect imported data
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Import failed',
      });
      setTimeout(() => setMessage(null), 5000);
    }
  };

  const handleClearData = async () => {
    if (
      confirm(
        'Are you sure you want to clear all data? This cannot be undone. Export your data first if you want to keep it.'
      )
    ) {
      await store.clear();
      window.location.reload();
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === 'granted');
      await updateSettings({
        ...settings,
        notificationsEnabled: permission === 'granted',
      });
    }
  };

  return (
    <div className="settings-screen">
      <header className="settings-header">
        <button className="button" onClick={onBack}>
          ← Back
        </button>
        <h1 className="settings-title">Settings</h1>
      </header>

      {message && (
        <div className={`message message-${message.type}`}>{message.text}</div>
      )}

      <div className="card">
        <h2 className="section-title">Daily Capacity</h2>

        <div className="form-group">
          <label htmlFor="dailyCycles">Total Daily Capacity (minutes)</label>
          <input
            id="dailyCycles"
            type="number"
            min="60"
            max="720"
            step="30"
            value={dailyCycles}
            onChange={(e) => setDailyCycles(parseInt(e.target.value))}
          />
          <p className="help-text">
            Total minutes of activity capacity per day (e.g., 300 = 5 hours)
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="legDuration">Leg Duration (minutes)</label>
          <input
            id="legDuration"
            type="number"
            min="15"
            max="120"
            step="5"
            value={legDuration}
            onChange={(e) => setLegDuration(parseInt(e.target.value))}
          />
          <p className="help-text">
            Fixed duration for each pacing leg. Set once per day for consistency.
          </p>
        </div>

        <button className="button button-primary" onClick={handleSave}>
          Save Settings
        </button>
      </div>

      <div className="card">
        <h2 className="section-title">Notifications</h2>

        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
            />
            <span>Enable browser notifications</span>
          </label>
        </div>

        {!notificationsEnabled && 'Notification' in window && (
          <button className="button" onClick={requestNotificationPermission}>
            Enable Notifications
          </button>
        )}
      </div>

      <div className="card">
        <h2 className="section-title">Data Management</h2>

        <div className="button-group">
          <button className="button" onClick={handleExport}>
            Export Data (JSON)
          </button>

          <label className="button button-file">
            Import Data (JSON)
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              style={{ display: 'none' }}
            />
          </label>
        </div>

        <div className="danger-zone">
          <h3 className="danger-title">Danger Zone</h3>
          <button className="button button-danger" onClick={handleClearData}>
            Clear All Data
          </button>
          <p className="help-text">
            This will permanently delete all events and settings. Export first if you want to keep your data.
          </p>
        </div>
      </div>

      <div className="card info-card">
        <h3 className="section-title">About</h3>
        <p className="info-text">
          HelpME Pace is an adaptive pacing timer designed for people with ME/CFS and similar conditions.
          All data is stored locally in your browser.
        </p>
        <p className="info-text">
          <strong>Privacy:</strong> No data is sent to any server. Everything stays on your device.
        </p>
      </div>
    </div>
  );
}
