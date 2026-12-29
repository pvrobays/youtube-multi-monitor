# YouTube Multi-Monitor

A two-window YouTube desktop app powered by [`electron-multi-monitor`](https://github.com/pvrobays/electron-multi-monitor) and [`electron-multi-monitor-react`](https://github.com/pvrobays/electron-multi-monitor-react).

- **Monitor 1 (Search & Browse):** Search YouTube (no API key required) or pick a category, and control what is playing on Monitor 2.
- **Monitor 2 (Video Player):** Plays the selected video full-window with synced playback controls (`Autoplay`, `Prev`, `Next`, `Close`).
- **Zero Custom IPC:** Both windows render from one React tree via `<Monitors />`, keeping state in sync automatically. Windows open on separate displays when multiple monitors are detected, or tile side-by-side on a single screen.

## Demo

### Search & Browse (Idle Player)

![Search and Browse on Monitor 1 with Ready for Playback screen on Monitor 2](demo-list-view.jpg)

### Playing a Video Across Two Monitors

![Playing a YouTube video on Monitor 2 synced with the Now Playing dock on Monitor 1](demo-video-view.jpg)

## How to Run

Install dependencies and launch the app:

```bash
npm install
npm start
```

Or run in development mode with Vite hot reload:

```bash
npm run dev
```

### Available Scripts

| Script | Description |
| --- | --- |
| `npm start` | Builds the React/Vite app and launches the two-window Electron app |
| `npm run dev` | Starts Vite with HMR alongside the two-window Electron app |
| `npm run build` | Builds the frontend into `dist/` |
| `npm run dev:renderer` | Runs the frontend standalone in a browser split-screen preview (`http://localhost:5173`) |
