const { app, BrowserWindow, screen, shell } = require('electron');
const path = require('path');
const { MultiMonitor } = require('electron-multi-monitor');
const { startAppServer } = require('./server.cjs');

let appServer = null;
let isShuttingDown = false;
let layoutInterval = null;
let layoutTimeout = null;

function clearLayoutTimers() {
  if (layoutInterval) {
    clearInterval(layoutInterval);
    layoutInterval = null;
  }
  if (layoutTimeout) {
    clearTimeout(layoutTimeout);
    layoutTimeout = null;
  }
}

function closeAppServer() {
  if (appServer && appServer.server) {
    appServer.server.close();
    appServer = null;
  }
}

function positionMonitorWindows(monitors) {
  if (!monitors || monitors.length === 0) return;

  const displays = screen.getAllDisplays();

  if (displays.length >= 2) {
    // Place each window cleanly on its own physical monitor
    monitors.forEach((win, index) => {
      if (!win || win.isDestroyed()) return;
      const display = displays[index % displays.length];
      const { x, y, width, height } = display.workArea;
      win.setBounds({ x, y, width, height });
    });
  } else {
    // Single physical display: tile the two windows side-by-side without overflowing
    const primary = screen.getPrimaryDisplay().workArea;
    const gap = 8;
    const minWinWidth = 600;
    const halfWidth = Math.floor((primary.width - gap) / 2);
    const win1Width = Math.min(primary.width, Math.max(minWinWidth, halfWidth));
    const win2Width = Math.min(
      primary.width,
      Math.max(minWinWidth, primary.width - win1Width - gap)
    );
    const win2X = Math.max(primary.x, primary.x + primary.width - win2Width);

    if (monitors[0] && !monitors[0].isDestroyed()) {
      monitors[0].setBounds({
        x: primary.x,
        y: primary.y,
        width: win1Width,
        height: primary.height,
      });
    }
    if (monitors[1] && !monitors[1].isDestroyed()) {
      monitors[1].setBounds({
        x: win2X,
        y: primary.y,
        width: win2Width,
        height: primary.height,
      });
    }
  }
}

function wireMonitorWindow(win, rank, multiMonitor) {
  if (!win || win.isDestroyed()) return;

  const title =
    rank === 1
      ? 'YouTube Multi-Monitor — Search & Browse (Monitor 1)'
      : `YouTube Multi-Monitor — Video Player (Monitor ${rank})`;

  win.setTitle(title);
  win.setMenuBarVisibility(false);

  // Only intercept popups on secondary windows — Monitor 1 relies on
  // electron-multi-monitor's 'new-window' listener to spawn Monitor 2.
  if (rank > 1) {
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url && /^https?:\/\//i.test(url)) {
        shell.openExternal(url);
      }
      return { action: 'deny' };
    });
  }

  // Closing either monitor cleanly closes the entire multi-monitor session
  win.on('closed', () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    clearLayoutTimers();
    multiMonitor.destroyAllMonitors();
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

async function createWindows() {
  isShuttingDown = false;
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  const distDir = path.join(__dirname, '..', 'dist');

  if (!appServer) {
    const requestedPort = devUrl ? Number(process.env.API_PORT || 43123) : 0;
    appServer = await startAppServer({
      distDir,
      port: requestedPort,
      apiOnly: Boolean(devUrl),
    });
  }

  const targetUrl = devUrl || appServer.url;
  const multiMonitor = MultiMonitor.instance;

  console.log(`[main] Opening 2 monitors at ${targetUrl}`);
  await multiMonitor.openUrl(targetUrl, 2);

  // Position Monitor 1 right away
  const mainMonitor = multiMonitor.monitors[0];
  if (mainMonitor) {
    wireMonitorWindow(mainMonitor, 1, multiMonitor);
    positionMonitorWindows(multiMonitor.monitors);
  }

  // Wait for electron-multi-monitor to register Monitor 2, then apply clean layout
  clearLayoutTimers();
  let attempts = 0;
  layoutInterval = setInterval(() => {
    if (isShuttingDown) {
      clearLayoutTimers();
      return;
    }
    attempts += 1;
    const monitors = multiMonitor.monitors;
    if (monitors.length >= 2) {
      clearLayoutTimers();
      // Defer slightly so our layout runs after MultiMonitor's dom-ready default setSize/setPosition
      layoutTimeout = setTimeout(() => {
        layoutTimeout = null;
        if (isShuttingDown) return;
        monitors.forEach((win, i) => {
          if (i > 0) wireMonitorWindow(win, i + 1, multiMonitor);
        });
        positionMonitorWindows(monitors);
        console.log('[main] Both YouTube multi-monitor windows are ready!');
      }, 150);
    } else if (attempts > 100) {
      clearLayoutTimers();
    }
  }, 100);
}

app.whenReady().then(createWindows).catch((err) => {
  console.error('[main] Failed to launch YouTube Multi-Monitor:', err);
  app.quit();
});

app.on('before-quit', () => {
  isShuttingDown = true;
  clearLayoutTimers();
  closeAppServer();
});

app.on('window-all-closed', () => {
  clearLayoutTimers();
  closeAppServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (
    MultiMonitor.instance.monitors.length === 0 &&
    BrowserWindow.getAllWindows().length === 0
  ) {
    createWindows();
  }
});
