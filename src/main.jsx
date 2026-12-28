import React from 'react';
import { createRoot } from 'react-dom/client';
import { isThisTheMainWindow } from 'electron-multi-monitor-react';
import './styles.css';
import App from './App';

function bootstrap() {
  const isMainMonitor = isThisTheMainWindow();

  // Secondary windows opened by electron-multi-monitor are populated from
  // Monitor 1 via React Portals inside <Monitors />, so do not mount here.
  if (!isMainMonitor && window.opener) {
    return;
  }

  const rootEl = document.getElementById('root');
  if (!rootEl) return;

  const mode = isMainMonitor ? 'electron' : 'browser-preview';
  createRoot(rootEl).render(<App mode={mode} />);
}

bootstrap();
