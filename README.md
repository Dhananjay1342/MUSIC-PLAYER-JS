# Cadence — Music Player using JavaScript

A modern, responsive music player built with **HTML5**, **CSS3**, and **vanilla JavaScript** featuring real HTML5 `<audio>` playback, dynamic album art theming, an interactive playlist, autoplay, and local audio file support.

## Features

### Core Requirements
- **Music player interface** built with semantic HTML and styled with modern CSS (glassmorphism surfaces, dynamic ambient lighting per track, spinning vinyl record animation, responsive mobile/desktop layout).
- **JavaScript audio controls**: Play, Pause, Next, and Previous buttons powered by the HTML5 `<audio>` element.
- **Track metadata display**: Live song title, artist name, genre badge, cover art, elapsed time, and total duration (`MM:SS`).
- **Progress bar & volume control**:
  - Interactive seekable progress bar with live fill, drag scrubbing, and hover timestamp preview tooltip.
  - Volume slider with live percentage readout, dynamic speaker icon (high / low / muted), and click-to-mute toggle.

### Bonus Features
- **Interactive Playlist**: Click any song to play, animated equalizer on the active track, total playlist duration, and live search filter by title, artist, or genre.
- **Autoplay Toggle**: Switch to automatically advance to the next track when a song finishes.
- **Shuffle & Repeat**: Shuffle mode and Repeat cycling (`Off` → `All` → `One`).
- **Member Song Upload Interface**: Signed-in members can upload real `MP3`, `WAV`, `OGG`, `M4A`, `FLAC`, `AAC`, or `WebM` songs (up to 50 MB) via the **Upload Song** modal or drag-and-drop onto the playlist, with audio preview, title, artist, genre, optional musical key, and optional cover artwork. Songs persist across page refreshes using browser **IndexedDB**.
- **Keyboard Shortcuts**:
  - `Space` — Play / Pause
  - `←` / `→` — Seek backward / forward 5 seconds
  - `↑` / `↓` — Volume up / down
  - `N` / `P` — Next / Previous track
  - `M` — Mute / Unmute
  - `S` — Toggle Shuffle
  - `R` — Cycle Repeat mode
- **Login / Account Section**: Sign In and Create Account modal (local demo auth stored in `localStorage` with salted password hashing, Remember Me option, show/hide password toggle, user avatar dropdown, and Sign Out).
- **Add / Edit Song Key**: Assign a musical key (all 24 Major & Minor keys or custom text) and an optional quick-play hotkey to any track via the **Song Key** button, the active track key pill, or the account menu. Song keys appear on both the Now Playing card and playlist rows, are searchable in the filter bar, and persist per signed-in account.
- **Saved Preferences**: Remembers volume, mute state, autoplay, shuffle, repeat mode, and last track using `localStorage`.

## Project Structure

```text
MUSIC-PLEYER-USING-JS/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── audio/      # 4 built-in offline-ready WAV tracks
    └── covers/     # Custom SVG album covers + fallback upload cover
```

## How to Run

Simply open `index.html` in any modern web browser — no server, build step, or internet connection required.

For the best development experience, you can also run a quick local server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.
