import { useState } from 'react';
import { PaceProvider } from './hooks/usePaceStore';
import { MainScreen } from './components/MainScreen';
import { SettingsScreen } from './components/SettingsScreen';
import './styles/globals.css';
import './App.css';

type Screen = 'main' | 'settings';

function AppContent() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('main');

  return (
    <div className="app">
      {currentScreen === 'main' && (
        <>
          <MainScreen />
          <nav className="bottom-nav">
            <button
              className="nav-button"
              onClick={() => setCurrentScreen('settings')}
            >
              ⚙️ Settings
            </button>
          </nav>
        </>
      )}

      {currentScreen === 'settings' && (
        <SettingsScreen onBack={() => setCurrentScreen('main')} />
      )}
    </div>
  );
}

export function App() {
  return (
    <PaceProvider>
      <AppContent />
    </PaceProvider>
  );
}
