# YouTube Multi-Monitor

[![Latest Release](https://img.shields.io/github/v/release/pvrobays/youtube-multi-monitor?label=Download)](https://github.com/pvrobays/youtube-multi-monitor/releases/latest)
[![CI](https://github.com/pvrobays/youtube-multi-monitor/actions/workflows/ci.yml/badge.svg)](https://github.com/pvrobays/youtube-multi-monitor/actions/workflows/ci.yml)

A two-window YouTube desktop app powered by [`electron-multi-monitor`](https://github.com/pvrobays/electron-multi-monitor) and [`electron-multi-monitor-react`](https://github.com/pvrobays/electron-multi-monitor-react).

- **Monitor 1 (Search & Browse):** Search YouTube (no API key required) or pick a category, and control what is playing on Monitor 2.
- **Monitor 2 (Video Player):** Plays the selected video full-window with synced playback controls (`Autoplay`, `Prev`, `Next`, `Close`).
- **Zero Custom IPC:** Both windows render from one React tree via `<Monitors />`, keeping state in sync automatically. Windows open on separate displays when multiple monitors are detected, or tile side-by-side on a single screen.

## Download

Pre-built desktop binaries for Windows, macOS, and Linux are available on the **[GitHub Releases](https://github.com/pvrobays/youtube-multi-monitor/releases/latest)** page:

| Platform | Package | Notes |
| --- | --- | --- |
| **Windows (x64)** | `*-win-x64-portable.exe` / `*-win-x64-setup.exe` | Portable runs with no installation; Setup creates Start Menu / Desktop shortcuts |
| **macOS (Apple Silicon)** | `*-mac-arm64.dmg` | Drag **YouTube Multi-Monitor** into Applications |
| **macOS (Intel)** | `*-mac-x64.dmg` | Drag **YouTube Multi-Monitor** into Applications |
| **Linux (x64)** | `*-linux-x64.AppImage` / `*-linux-x64.deb` | For AppImage, run `chmod +x *.AppImage` before launching |

> **Note on unsigned builds:** Release binaries are currently unsigned.
> - **Windows:** If SmartScreen appears, click **More info → Run anyway**.
> - **macOS:** If Gatekeeper blocks the app, run `xattr -cr "/Applications/YouTube Multi-Monitor.app"` in Terminal (or allow it in **System Settings → Privacy & Security**).

## Demo

### Search & Browse (Idle Player)

![Search and Browse on Monitor 1 with Ready for Playback screen on Monitor 2](demo-list-view.jpg)

### Playing a Video Across Two Monitors

![Playing a YouTube video on Monitor 2 synced with the Now Playing dock on Monitor 1](demo-video-view.jpg)

## How to Run from Source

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
| `npm run pack` | Builds an unpacked Electron app directory in `release/` for quick packaging verification |
| `npm run dist` | Builds distributable packages for the current OS into `release/` |
| `npm run dist:win` | Builds Windows portable and NSIS setup executables into `release/` |
| `npm run dist:mac` | Builds macOS `.dmg` installers (`arm64` and `x64`) into `release/` |
| `npm run dist:linux` | Builds Linux `.AppImage` and `.deb` packages into `release/` |

## Releasing

GitHub Actions (`.github/workflows/release.yml`) automatically builds Windows, macOS, and Linux binaries, generates `SHA256SUMS.txt`, and publishes a GitHub Release whenever a `v*.*.*` tag matching `package.json`'s `version` is pushed:

```bash
npm version patch   # or minor / major (updates package.json and creates the v*.*.* tag)
git push --follow-tags
```

You can also trigger a manual (draft by default) build via **Actions → Release → Run workflow**.

If you later add code-signing certificates, configure these optional repository secrets and the release workflow will pick them up automatically:

- **Windows:** `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`
- **macOS:** `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`
