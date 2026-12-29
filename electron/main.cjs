const { app, BrowserWindow, screen, shell } = require('electron');
const path = require('path');
const { MultiMonitor } = require('electron-multi-monitor');
const { startAppServer } = require('./server.cjs');

let appServer = null;
let isShuttingDown = false;
let forceDestroyTimer = null;

function clearForceDestroyTimer() {
  if (forceDestroyTimer) {
    clearTimeout(forceDestroyTimer);
    forceDestroyTimer = null;
  }
}

function closeAppServer() {
  if (appServer && appServer.server) {
    const { server } = appServer;
    appServer = null;
    server.close();
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
  }
}

function closeAllMonitorsGracefully(multiMonitor, shouldQuit = false) {
  const remaining = new Set([
    ...multiMonitor.monitors,
    ...BrowserWindow.getAllWindows(),
  ]);

  let openCount = 0;
  for (const win of remaining) {
    if (win && !win.isDestroyed()) {
      openCount += 1;
      win.close();
    }
  }

  if (openCount === 0) {
    clearForceDestroyTimer();
    if (shouldQuit) {
      app.quit();
    }
    return;
  }

  clearForceDestroyTimer();
  forceDestroyTimer = setTimeout(() => {
    forceDestroyTimer = null;
    multiMonitor.destroyAllMonitors();
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.destroy();
      }
    }
    if (shouldQuit) {
      app.quit();
    }
  }, 1500);
  if (typeof forceDestroyTimer.unref === 'function') {
    forceDestroyTimer.unref();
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
  win.on('page-title-updated', (event) => event.preventDefault());
  win.setMenuBarVisibility(false);

  // Only intercept popups on secondary windows — Monitor 1 relies on
  // electron-multi-monitor's setWindowOpenHandler to spawn Monitor 2.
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
    closeAppServer();
    closeAllMonitorsGracefully(multiMonitor, process.platform !== 'darwin');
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

  if (isShuttingDown) return;

  const monitors = multiMonitor.monitors;
  monitors.forEach((win, index) => {
    wireMonitorWindow(win, index + 1, multiMonitor);
  });
  positionMonitorWindows(monitors);
  console.log('[main] Both YouTube multi-monitor windows are ready!');
}

app.whenReady().then(createWindows).catch((err) => {
  console.error('[main] Failed to launch YouTube Multi-Monitor:', err);
  app.quit();
});

app.on('before-quit', () => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  closeAppServer();
  closeAllMonitorsGracefully(MultiMonitor.instance, false);
});

app.on('window-all-closed', () => {
  clearForceDestroyTimer();
  closeAppServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  clearForceDestroyTimer();
  closeAppServer();
  MultiMonitor.instance.destroyAllMonitors();
});

app.on('activate', () => {
  if (
    MultiMonitor.instance.monitors.length === 0 &&
    BrowserWindow.getAllWindows().length === 0
  ) {
    createWindows();
  }
});
