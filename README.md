# YouTube Multi-Monitor

A two-window YouTube desktop demo showcasing [`electron-multi-monitor`](https://github.com/pvrobays/electron-multi-monitor) and [`electron-multi-monitor-react`](https://github.com/pvrobays/electron-multi-monitor-react) with **zero custom IPC** and **no YouTube API key required**.

## How It Works

- **Monitor 1 (Search & Browse)**: Search YouTube videos (or browse quick categories) and see what is currently playing on Monitor 2.
- **Monitor 2 (Video Player)**: Displays a clean waiting screen until a video is picked, then switches to a full-window YouTube player with title/channel bar and controls (`Prev`, `Next`, `Autoplay`, `Close`) that sync back to Monitor 1.
- **Shared React State via `electron-multi-monitor`**:
  - `electron/main.cjs` opens 2 linked windows using `MultiMonitor.instance.openUrl(url, 2)`.
  - `src/main.jsx` uses `isThisTheMainWindow()` from `electron-multi-monitor-react` so Monitor 1 drives the React tree.
  - `src/App.jsx` renders both monitors from one React component via `<Monitors monitorRenderer={...} />`, giving instant bidirectional state sync without writing Electron IPC channels.
  - On multi-monitor setups, each window is placed on its own display; on single-monitor setups, the two windows tile side-by-side automatically.
- **No API Key Needed**: `electron/youtube.cjs` fetches public YouTube search results directly from the Electron main process over a local HTTP bridge (`electron/server.cjs`), with an automatic curated fallback catalog when offline.

## Getting Started

```bash
npm install
npm start
```

### Development Mode (Vite HMR + Electron)

```bash
npm run dev
```

### Scripts

| Script | Description |
| --- | --- |
| `npm start` | Builds the Vite frontend and launches the dual-window Electron app |
| `npm run dev` | Starts Vite dev server with hot reload and opens the dual-window Electron app |
| `npm run build` | Builds the React frontend into `dist/` |
| `npm run dev:renderer` | Runs Vite standalone (opens a browser split-screen preview at `http://localhost:5173`) |

## Note on Electron Version

`electron-multi-monitor@1.0.0` uses Electron's `remote` module and `new-window` event internally, so this demo pins `electron@13.6.9` (the latest Electron release compatible with `electron-multi-monitor@1.0.0`) while modernizing the frontend stack to Vite 5 and React 18.
