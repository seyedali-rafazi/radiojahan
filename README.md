<p align="center">
  <img src="./assets/icon.png" alt="Radio Jahan Logo" width="140" />
</p>

<h1 align="center">Radio Jahan (رادیو جهان)</h1>

<p align="center">
  <strong>Live radio from across the planet — explore thousands of live internet radio stations on an interactive 3D Earth globe.</strong>
</p>

<p align="center">
  <a href="https://myket.ir/app/ir.rafazi.radiojahan">
    <img src="https://img.shields.io/badge/Download%20on-Myket%20(%D9%85%D8%A7%DB%8C%DA%A9%D8%AA)-00A8E8?style=for-the-badge&logo=android&logoColor=white" alt="Download Radio Jahan on Myket" />
  </a>
</p>

Radio Jahan is a mobile-first, Persian-localized (`fa-IR`, RTL) cross-platform internet radio application built with **Expo** and **React Native**. Spin an offline-textured 3D globe powered by MapLibre GL, pick any of 250 localized countries, filter stations by genre or bitrate quality, and stream live audio seamlessly in the background with lock-screen and Bluetooth media controls.

---

## Download

- **Android (Myket / مایکت):** [https://myket.ir/app/ir.rafazi.radiojahan](https://myket.ir/app/ir.rafazi.radiojahan)

---

## Features

- **Interactive 3D Earth Globe & Full-Screen Map**
  - Explore countries directly on an interactive 3D globe rendered via bundled **MapLibre GL JS**, **Natural Earth** GeoJSON boundaries, and local day/night/cloud Earth textures (zero external map tile dependencies).
  - Tap any country to fly smoothly to its region, view active station counts, or open the dedicated full-screen map view with zoom and reset controls.
- **Global Radio Directory (Radio Browser API)**
  - Access thousands of live radio stations across **250 countries** with curated Persian and English names, flags, and search aliases.
  - Dynamic mirror discovery (`all.api.radio-browser.info`) with automatic failover across fallback servers.
  - Browse popular global stations, filter by **12 genre categories** (Music, Pop, Rock, Jazz, Classical, News, Talk, Sports, Electronic, Local, etc.), and sort by popularity, audio quality (bitrate), or name.
  - Global search across both countries (with Persian diacritic normalization and English/ISO alias support) and worldwide radio stations.
- **Resilient Background Audio Engine**
  - Native audio playlist playback via `expo-audio` (ExoPlayer on Android, AVQueuePlayer on iOS) with full **background playback**, **lock-screen**, **notification**, and **Bluetooth / car head-unit** Next/Previous controls.
  - Automatic stream URL refresh and configurable disconnect handling (**Auto-Reconnect** or **Stop & Notify**).
  - **Audio Quality Preferences**: Auto, High Quality, and Data Saver (prioritizing lower-bitrate streams).
  - **Sleep Timer** (`15`, `30`, `45`, `60` minutes) with live countdown enforced on native audio ticks even when backgrounded.
  - Station stream info sheet (codec, bitrate, country, language, station website) and native share sheet.
- **Offline-Ready Local Persistence & Privacy-First Design**
  - **Favorites** and **Recently Played** history (automatically capped at 100 entries) stored locally in **SQLite** (`expo-sqlite` in WAL mode).
  - Station metadata caching per country with offline network detection (`expo-network`) and one-tap cache clearing that preserves favorites and settings.
  - No account required; all user data remains strictly on-device.
- **Persian-First UX & Space-Inspired Visuals**
  - Complete RTL layout with bundled **Vazirmatn** typography (5 weights), Persian numeral formatting, and Jalali calendar helpers.
  - Glassmorphic dark UI with two selectable theme variants: **Deep Space** (`فضای عمیق`) and **Midnight Blue** (`آبی نیمه‌شب`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Expo SDK 58 (`expo`), React Native `0.88`, React `19`, TypeScript (strict) |
| **Navigation** | Expo Router (`src/app/`) |
| **State & Server Cache** | Zustand v5 (`useAppStore`, `usePlayerStore`), TanStack React Query v5 |
| **Audio Playback** | `expo-audio` (`AudioPlaylist`, background playback & media controls) |
| **3D Globe & Mapping** | MapLibre GL JS (bundled locally), `react-native-webview`, Natural Earth GeoJSON |
| **Storage & Network** | `expo-sqlite` (WAL), `@react-native-async-storage/async-storage`, `expo-network` |
| **UI & Animation** | `react-native-reanimated`, `react-native-gesture-handler`, `expo-blur`, `expo-linear-gradient`, `react-native-svg`, `expo-haptics` |
| **Typography** | Vazirmatn (`Regular`, `Medium`, `SemiBold`, `Bold`, `ExtraBold`) |
| **Radio Directory API** | [Radio Browser API](https://www.radio-browser.info/) |

---

## Project Structure

```text
.
├── assets/
│   ├── fonts/                 # Bundled Vazirmatn font weights
│   ├── geo/                   # Natural Earth countries.geojson
│   ├── images/                # UI artwork (earth-horizon.jpg)
│   ├── maplibre/              # Local MapLibre GL JS & CSS bundles
│   └── textures/              # Local Earth day, night, and cloud textures
├── src/
│   ├── app/                   # Expo Router screens & layouts
│   │   ├── _layout.tsx        # Root providers (QueryClient, ErrorBoundary, fonts, network)
│   │   ├── index.tsx          # Entry redirect
│   │   ├── (tabs)/            # Main tab screens: explore, favorites, recent, settings
│   │   ├── country/[code].tsx # Country station directory & genre filtering
│   │   ├── map.tsx            # Full-screen interactive 3D globe
│   │   ├── player.tsx         # Full-screen Now Playing view, queue & sleep timer
│   │   ├── search.tsx         # Country & global station search
│   │   └── about.tsx          # App info, open-data attributions & contact
│   ├── components/            # Reusable layout, navigation, and glassmorphic UI components
│   ├── constants/             # Theme palettes, typography, radii, and spacing tokens
│   ├── features/
│   │   ├── countries/         # 250 localized countries dataset & search utilities
│   │   ├── globe/             # WebView EarthGlobe component & HTML/asset builder
│   │   ├── player/            # LiveRadioAudioEngine, MiniPlayer, AudioWave & controls
│   │   └── radio/             # React Query hooks for stations and country stats
│   ├── localization/          # Persian (fa.ts) strings & genre category definitions
│   ├── services/
│   │   ├── api/               # Radio Browser API client with mirror discovery & failover
│   │   └── storage/           # SQLite database schema, cache, favorites & settings
│   ├── store/                 # Zustand stores (useAppStore, usePlayerStore)
│   ├── types/                 # Shared TypeScript interfaces and asset declarations
│   └── utils/                 # Persian text/number/Jalali formatters & RTL helpers
├── tests/
│   └── core.test.mjs          # Unit tests for Persian normalization, search & formatting
├── app.json                   # Expo config, permissions, plugins & bundle IDs
├── eas.json                   # EAS Build profiles (development, preview, apk-arm64, production)
├── metro.config.js            # Metro asset extensions (.geojson, .txt)
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (Node 22+ recommended for running `node --test --experimental-strip-types`)
- **npm** (comes with Node.js)
- **EAS CLI** (via `npx eas-cli@latest`) or local Android/iOS toolchains for development builds

> **Note:** Because this project uses native modules (`expo-audio` background playback, `expo-sqlite`, `react-native-webview`, etc.) and Continuous Native Generation (CNG), use a **development build** rather than Expo Go for full native functionality.

### Installation

```bash
git clone <repository-url>
cd radio
npm install
```

### Running the App

```bash
# Start Expo dev server
npm start

# Launch directly on a platform
npm run android
npm run ios
npm run web
```

---

## Scripts & Quality Checks

| Command | Description |
| --- | --- |
| `npm start` | Start the Expo development server |
| `npm run android` | Start Expo targeting Android |
| `npm run ios` | Start Expo targeting iOS |
| `npm run web` | Start Expo targeting Web |
| `npm run lint` | Run `expo lint` (ESLint) |
| `npm run typecheck` | Run TypeScript compiler checks (`tsc --noEmit`) |
| `npm test` | Run unit tests (`tests/core.test.mjs`) |
| `npm run build:apk:arm64` | Build an Android `arm64-v8a` APK via EAS Build |

---

## Building for Release (EAS Build)

This project uses **Expo Application Services (EAS)** with Continuous Native Generation (no checked-in `android/` or `ios/` folders). Available profiles in [`eas.json`](./eas.json):

- `development` — Internal development client build
- `preview` — Internal preview build
- `apk-arm64` — Standalone `arm64-v8a` Android APK for direct distribution or stores (e.g., Myket)
- `production` — Store-ready production build with auto-incrementing version codes

```bash
# Build arm64 Android APK
npm run build:apk:arm64

# Build production Android App Bundle / iOS archive
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
```

### App Identifiers & Permissions

- **Android Package / iOS Bundle ID:** `ir.rafazi.radiojahan`
- **URL Scheme:** `radiojahan://`
- **Android Permissions:** `INTERNET`, `ACCESS_NETWORK_STATE`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `POST_NOTIFICATIONS`, `WAKE_LOCK`, `MODIFY_AUDIO_SETTINGS`
- **Cleartext Traffic:** Enabled on Android (`usesCleartextTraffic: true`) and iOS (`NSAllowsArbitraryLoads: true`) to support legacy `http://` internet radio streams.

---

## Data Sources & Attributions

- **[Radio Browser API](https://www.radio-browser.info/)** — Community-driven open database of worldwide internet radio stations
- **[Natural Earth](https://www.naturalearthdata.com/)** — Public domain geographic country boundary data
- **[MapLibre GL JS](https://maplibre.org/)** — Open-source map & globe rendering library
- **[Vazirmatn](https://github.com/rastikerdar/vazirmatn)** — Open-source Persian/Arabic typeface

---

## Contact & License

- **Contact:** [seyedalirafazi80@gmail.com](mailto:seyedalirafazi80@gmail.com)
- **License:** [MIT](./LICENSE)
