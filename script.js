/* ==========================================================================
   Cadence — JavaScript Music Player
   Features:
   - Play / Pause, Next / Previous audio controls
   - Displays song title, artist, genre, cover art, current time & duration
   - Interactive seekable progress bar with hover timestamp preview
   - Volume slider with dynamic icon & mute toggle
   - Bonus: Interactive playlist with search filter, animated equalizer,
     local MP3/WAV upload + drag-and-drop, Shuffle, Repeat (Off/All/One),
     Autoplay toggle, Keyboard shortcuts & localStorage preferences
   ========================================================================== */

(() => {
  "use strict";

  // Built-in offline-ready tracks (real synthesized WAV audio in assets/audio/)
  const DEFAULT_TRACKS = [
    {
      id: "midnight-lofi",
      title: "Midnight Lo-Fi",
      artist: "Maya Vance",
      genre: "Lo-Fi Beats",
      songKey: "F Major",
      shortcutKey: "",
      src: "assets/audio/midnight-lofi.wav",
      cover: "assets/covers/midnight-lofi.svg",
      duration: 22.33,
      accent: "#f59e6d",
      accentRgb: "245, 158, 109",
      accent2: "#b9627e",
      accent2Rgb: "185, 98, 126",
      isLocal: false,
    },
    {
      id: "solar-drift",
      title: "Solar Drift",
      artist: "Kaito Ren",
      genre: "Ambient Synth",
      songKey: "D Major",
      shortcutKey: "",
      src: "assets/audio/solar-drift.wav",
      cover: "assets/covers/solar-drift.svg",
      duration: 20.0,
      accent: "#ffbd69",
      accentRgb: "255, 189, 105",
      accent2: "#168aad",
      accent2Rgb: "22, 138, 173",
      isLocal: false,
    },
    {
      id: "velvet-horizon",
      title: "Velvet Horizon",
      artist: "Nora Vale",
      genre: "Acoustic Pulse",
      songKey: "A Minor",
      shortcutKey: "",
      src: "assets/audio/velvet-horizon.wav",
      cover: "assets/covers/velvet-horizon.svg",
      duration: 18.46,
      accent: "#95d5b2",
      accentRgb: "149, 213, 178",
      accent2: "#40916c",
      accent2Rgb: "64, 145, 108",
      isLocal: false,
    },
    {
      id: "neon-echoes",
      title: "Neon Echoes",
      artist: "Dev Arora",
      genre: "Retrowave",
      songKey: "C Minor",
      shortcutKey: "",
      src: "assets/audio/neon-echoes.wav",
      cover: "assets/covers/neon-echoes.svg",
      duration: 19.2,
      accent: "#ff6f91",
      accentRgb: "255, 111, 145",
      accent2: "#845ec2",
      accent2Rgb: "132, 94, 194",
      isLocal: false,
    },
  ];

  const LOCAL_PALETTES = [
    { accent: "#7cc6fe", accentRgb: "124, 198, 254", accent2: "#5a67d8", accent2Rgb: "90, 103, 216" },
    { accent: "#a3e635", accentRgb: "163, 230, 53", accent2: "#14b8a6", accent2Rgb: "20, 184, 166" },
    { accent: "#f472b6", accentRgb: "244, 114, 182", accent2: "#a855f7", accent2Rgb: "168, 85, 247" },
    { accent: "#fbbf24", accentRgb: "251, 191, 36", accent2: "#f97316", accent2Rgb: "249, 115, 22" },
  ];

  const STORAGE_KEY = "cadence_player_prefs_v1";
  const USERS_KEY = "cadence_users_v1";
  const SESSION_KEY = "cadence_session_v1";
  const SONG_KEYS_KEY = "cadence_song_keys_v1";
  const HIDDEN_DEFAULTS_KEY = "cadence_hidden_defaults_v1";
  const DB_NAME = "cadence_library_db";
  const DB_VERSION = 1;
  const SONGS_STORE = "songs";
  const MAX_AUDIO_BYTES = 50 * 1024 * 1024; // 50 MB safety cap
  const RESERVED_HOTKEYS = new Set(["n", "p", "m", "s", "r", " "]);

  // DOM References
  const audio = document.getElementById("audio");
  const coverArt = document.getElementById("coverArt");
  const trackGenre = document.getElementById("trackGenre");
  const trackKeyBtn = document.getElementById("trackKeyBtn");
  const trackKeyLabel = document.getElementById("trackKeyLabel");
  const trackHotkeyPill = document.getElementById("trackHotkeyPill");
  const deleteCurrentBtn = document.getElementById("deleteCurrentBtn");
  const trackTitle = document.getElementById("trackTitle");
  const trackArtist = document.getElementById("trackArtist");
  const trackUploader = document.getElementById("trackUploader");
  const statusText = document.getElementById("statusText");

  const progressWrapper = document.getElementById("progressWrapper");
  const progressBar = document.getElementById("progressBar");
  const seekTooltip = document.getElementById("seekTooltip");
  const currentTimeEl = document.getElementById("currentTime");
  const totalDurationEl = document.getElementById("totalDuration");

  const playPauseBtn = document.getElementById("playPauseBtn");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const repeatBtn = document.getElementById("repeatBtn");

  const muteBtn = document.getElementById("muteBtn");
  const volumeSlider = document.getElementById("volumeSlider");
  const volumeValue = document.getElementById("volumeValue");
  const autoplayBtn = document.getElementById("autoplayBtn");
  const autoplayIndicator = document.getElementById("autoplayIndicator");

  const playlistPanel = document.getElementById("playlistPanel");
  const playlistList = document.getElementById("playlistList");
  const trackCountEl = document.getElementById("trackCount");
  const playlistTotalTimeEl = document.getElementById("playlistTotalTime");
  const searchInput = document.getElementById("searchInput");
  const emptyState = document.getElementById("emptyState");
  const resetSearchBtn = document.getElementById("resetSearchBtn");
  const uploadTrigger = document.getElementById("uploadTrigger");
  const fileInput = document.getElementById("fileInput");
  const openSongKeyBtn = document.getElementById("openSongKeyBtn");
  const restoreDefaultsBtn = document.getElementById("restoreDefaultsBtn");
  const toastEl = document.getElementById("toast");

  // Delete Confirmation Modal DOM References
  const deleteConfirmModal = document.getElementById("deleteConfirmModal");
  const deleteModalSub = document.getElementById("deleteModalSub");
  const deleteSongTitle = document.getElementById("deleteSongTitle");
  const deleteSongMeta = document.getElementById("deleteSongMeta");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

  // Auth & Account DOM References
  const openAuthBtn = document.getElementById("openAuthBtn");
  const userMenuWrap = document.getElementById("userMenuWrap");
  const userMenuBtn = document.getElementById("userMenuBtn");
  const userAvatar = document.getElementById("userAvatar");
  const userNameLabel = document.getElementById("userNameLabel");
  const userDropdown = document.getElementById("userDropdown");
  const dropdownUserName = document.getElementById("dropdownUserName");
  const dropdownUserEmail = document.getElementById("dropdownUserEmail");
  const dropdownUploadBtn = document.getElementById("dropdownUploadBtn");
  const dropdownSongKeyBtn = document.getElementById("dropdownSongKeyBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  const authModal = document.getElementById("authModal");
  const authModalTitle = document.getElementById("authModalTitle");
  const authModalSub = document.getElementById("authModalSub");
  const loginTab = document.getElementById("loginTab");
  const registerTab = document.getElementById("registerTab");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const authError = document.getElementById("authError");
  const loginEmail = document.getElementById("loginEmail");
  const loginPassword = document.getElementById("loginPassword");
  const rememberMe = document.getElementById("rememberMe");
  const registerName = document.getElementById("registerName");
  const registerEmail = document.getElementById("registerEmail");
  const registerPassword = document.getElementById("registerPassword");

  // Song Key Modal DOM References
  const songKeyModal = document.getElementById("songKeyModal");
  const songKeyAuthBanner = document.getElementById("songKeyAuthBanner");
  const songKeySignInBtn = document.getElementById("songKeySignInBtn");
  const songKeyError = document.getElementById("songKeyError");
  const songKeyForm = document.getElementById("songKeyForm");
  const keyTrackSelect = document.getElementById("keyTrackSelect");
  const musicalKeySelect = document.getElementById("musicalKeySelect");
  const customKeyField = document.getElementById("customKeyField");
  const customKeyInput = document.getElementById("customKeyInput");
  const shortcutKeyInput = document.getElementById("shortcutKeyInput");
  const clearSongKeyBtn = document.getElementById("clearSongKeyBtn");

  // Upload Song Modal DOM References
  const uploadSongModal = document.getElementById("uploadSongModal");
  const uploadAuthBanner = document.getElementById("uploadAuthBanner");
  const uploadSignInBtn = document.getElementById("uploadSignInBtn");
  const uploadError = document.getElementById("uploadError");
  const uploadSongForm = document.getElementById("uploadSongForm");
  const uploadDropzone = document.getElementById("uploadDropzone");
  const uploadAudioInput = document.getElementById("uploadAudioInput");
  const dropzonePrompt = document.getElementById("dropzonePrompt");
  const selectedAudioCard = document.getElementById("selectedAudioCard");
  const selectedAudioName = document.getElementById("selectedAudioName");
  const selectedAudioMeta = document.getElementById("selectedAudioMeta");
  const changeAudioBtn = document.getElementById("changeAudioBtn");
  const audioPreviewWrap = document.getElementById("audioPreviewWrap");
  const uploadAudioPreview = document.getElementById("uploadAudioPreview");
  const uploadTitleInput = document.getElementById("uploadTitleInput");
  const uploadArtistInput = document.getElementById("uploadArtistInput");
  const uploadGenreInput = document.getElementById("uploadGenreInput");
  const uploadSongKeySelect = document.getElementById("uploadSongKeySelect");
  const uploadCoverPreview = document.getElementById("uploadCoverPreview");
  const pickCoverBtn = document.getElementById("pickCoverBtn");
  const clearCoverBtn = document.getElementById("clearCoverBtn");
  const uploadCoverInput = document.getElementById("uploadCoverInput");
  const uploadAutoPlayCheck = document.getElementById("uploadAutoPlayCheck");
  const uploadSubmitBtn = document.getElementById("uploadSubmitBtn");

  // App State
  let tracks = DEFAULT_TRACKS.map((t) => ({ ...t }));
  let currentIndex = 0;
  let isPlaying = false;
  let isSeeking = false;
  let isShuffle = false;
  let repeatMode = "off"; // "off" | "all" | "one"
  let autoplay = true;
  let lastVolume = 0.8;
  let searchQuery = "";
  let toastTimer = null;
  let currentUser = null;
  let reopenSongKeyAfterAuth = false;
  let reopenUploadAfterAuth = false;
  let pendingSongKeyTrackId = null;
  let pendingDeleteTrackId = null;
  let savedLastTrackId = null;

  // Draft upload state
  let draftAudioFile = null;
  let draftAudioDuration = 0;
  let draftAudioPreviewUrl = null;
  let draftCoverFile = null;
  let draftCoverPreviewUrl = null;

  // ---------- Utility Helpers ----------

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2200);
  }

  function setSliderFill(slider, percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    slider.style.setProperty("--fill", `${clamped}%`);
  }

  function loadPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 1) {
        audio.volume = saved.volume;
        lastVolume = saved.volume > 0 ? saved.volume : 0.8;
        volumeSlider.value = String(saved.volume);
      } else {
        audio.volume = 0.8;
        volumeSlider.value = "0.8";
      }
      if (typeof saved.muted === "boolean") audio.muted = saved.muted;
      if (typeof saved.autoplay === "boolean") autoplay = saved.autoplay;
      if (typeof saved.isShuffle === "boolean") isShuffle = saved.isShuffle;
      if (["off", "all", "one"].includes(saved.repeatMode)) repeatMode = saved.repeatMode;
      if (typeof saved.lastTrackId === "string" && saved.lastTrackId) {
        savedLastTrackId = saved.lastTrackId;
      }
      if (
        typeof saved.trackIndex === "number" &&
        saved.trackIndex >= 0 &&
        saved.trackIndex < tracks.length
      ) {
        currentIndex = saved.trackIndex;
      }
    } catch {
      audio.volume = 0.8;
      volumeSlider.value = "0.8";
    }
  }

  function savePreferences() {
    try {
      const activeTrack = tracks[currentIndex];
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          volume: audio.volume,
          muted: audio.muted,
          autoplay,
          isShuffle,
          repeatMode,
          trackIndex: activeTrack && !activeTrack.isLocal ? currentIndex : 0,
          lastTrackId: activeTrack ? activeTrack.id : null,
        })
      );
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  function getHiddenDefaultIds() {
    return safeReadJSON(localStorage, HIDDEN_DEFAULTS_KEY, []);
  }

  function saveHiddenDefaultIds(ids) {
    safeWriteJSON(localStorage, HIDDEN_DEFAULTS_KEY, Array.from(new Set(ids)));
  }

  function updateRestoreDefaultsUI() {
    const hidden = getHiddenDefaultIds();
    if (restoreDefaultsBtn) {
      restoreDefaultsBtn.hidden = hidden.length === 0;
    }
  }

  function showEmptyPlayerUI() {
    pauseAudio();
    audio.removeAttribute("src");
    audio.load();
    coverArt.src = "assets/covers/default-upload.svg";
    coverArt.alt = "No song selected";
    trackGenre.textContent = "Empty";
    trackTitle.textContent = "No songs in playlist";
    trackArtist.textContent = "Upload a song to start listening";
    trackUploader.hidden = true;
    trackKeyLabel.textContent = "No Key";
    trackHotkeyPill.hidden = true;
    deleteCurrentBtn.disabled = true;
    progressBar.value = "0";
    setSliderFill(progressBar, 0);
    currentTimeEl.textContent = "0:00";
    totalDurationEl.textContent = "0:00";
    statusText.textContent = "Playlist empty";
    document.title = "Cadence — JavaScript Music Player";
    renderPlaylist();
    savePreferences();
  }

  // ---------- Dynamic Theme Accent ----------

  function applyTrackAccent(track) {
    const root = document.documentElement;
    root.style.setProperty("--accent", track.accent);
    root.style.setProperty("--accent-rgb", track.accentRgb);
    root.style.setProperty("--accent-2", track.accent2);
    root.style.setProperty("--accent-2-rgb", track.accent2Rgb);
  }

  // ---------- Track Loading & Playback ----------

  function loadTrack(index, { shouldPlay = false } = {}) {
    if (tracks.length === 0) return;
    currentIndex = (index + tracks.length) % tracks.length;
    const track = tracks[currentIndex];

    // Smooth artwork transition
    coverArt.classList.add("is-swapping");
    setTimeout(() => {
      coverArt.src = track.cover;
      coverArt.alt = `Album cover for ${track.title}`;
      coverArt.classList.remove("is-swapping");
    }, 130);

    trackGenre.textContent = track.genre;
    trackTitle.textContent = track.title;
    trackArtist.textContent = track.artist;
    if (track.uploadedByName) {
      trackUploader.textContent = `Uploaded by ${track.uploadedByName}`;
      trackUploader.hidden = false;
    } else {
      trackUploader.hidden = true;
    }
    deleteCurrentBtn.disabled = false;
    updateActiveTrackKeyUI(track);
    document.title = `${track.title} — ${track.artist} | Cadence`;

    applyTrackAccent(track);

    audio.src = track.src;
    audio.load();

    // Reset progress UI
    progressBar.value = "0";
    setSliderFill(progressBar, 0);
    currentTimeEl.textContent = "0:00";
    totalDurationEl.textContent = formatTime(track.duration);

    renderPlaylist();
    savePreferences();

    if (shouldPlay) {
      playAudio();
    } else {
      updatePlaybackUI(false);
    }
  }

  function playAudio() {
    if (!audio.src) loadTrack(currentIndex);
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          updatePlaybackUI(true);
        })
        .catch(() => {
          updatePlaybackUI(false);
          showToast("Click Play to start audio playback");
        });
    }
  }

  function pauseAudio() {
    audio.pause();
    updatePlaybackUI(false);
  }

  function togglePlayPause() {
    if (tracks.length === 0) return;
    if (isPlaying) {
      pauseAudio();
    } else {
      playAudio();
    }
  }

  function updatePlaybackUI(playing) {
    isPlaying = playing;
    document.body.classList.toggle("is-playing", playing);
    playPauseBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    statusText.textContent = playing ? "Now playing" : audio.currentTime > 0 ? "Paused" : "Ready to play";
  }

  function getNextIndex() {
    if (tracks.length <= 1) return currentIndex;
    if (isShuffle) {
      let randomIdx = currentIndex;
      while (randomIdx === currentIndex) {
        randomIdx = Math.floor(Math.random() * tracks.length);
      }
      return randomIdx;
    }
    return (currentIndex + 1) % tracks.length;
  }

  function nextTrack({ auto = false } = {}) {
    if (tracks.length === 0) return;
    const isLast = currentIndex === tracks.length - 1;
    if (auto && !isShuffle && isLast && repeatMode === "off" && !autoplay) {
      pauseAudio();
      return;
    }
    loadTrack(getNextIndex(), { shouldPlay: true });
  }

  function prevTrack() {
    if (tracks.length === 0) return;
    // Standard music player UX: restart song if more than 3s in
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      progressBar.value = "0";
      setSliderFill(progressBar, 0);
      currentTimeEl.textContent = "0:00";
      return;
    }
    const prevIdx = isShuffle
      ? getNextIndex()
      : (currentIndex - 1 + tracks.length) % tracks.length;
    loadTrack(prevIdx, { shouldPlay: true });
  }

  // ---------- Volume & Mode Toggles ----------

  function updateVolumeUI() {
    const effectiveVol = audio.muted ? 0 : audio.volume;
    const pct = Math.round(effectiveVol * 100);
    volumeSlider.value = String(effectiveVol);
    volumeValue.textContent = `${pct}%`;
    setSliderFill(volumeSlider, pct);

    let level = "high";
    if (effectiveVol === 0) level = "muted";
    else if (effectiveVol < 0.5) level = "low";

    muteBtn.dataset.level = level;
    muteBtn.setAttribute("aria-label", level === "muted" ? "Unmute volume" : "Mute volume");
  }

  function toggleMute() {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      audio.volume = lastVolume > 0 ? lastVolume : 0.8;
    } else {
      lastVolume = audio.volume;
      audio.muted = true;
    }
    updateVolumeUI();
    savePreferences();
  }

  function updateModeButtonsUI() {
    shuffleBtn.classList.toggle("is-active", isShuffle);
    shuffleBtn.setAttribute("aria-pressed", String(isShuffle));

    repeatBtn.dataset.mode = repeatMode;
    repeatBtn.classList.toggle("is-active", repeatMode !== "off");
    const repeatLabels = {
      off: "Repeat mode: Off",
      all: "Repeat mode: All",
      one: "Repeat mode: One",
    };
    repeatBtn.setAttribute("aria-label", repeatLabels[repeatMode]);

    autoplayBtn.setAttribute("aria-checked", String(autoplay));
    autoplayIndicator.textContent = autoplay ? "Autoplay ON" : "Autoplay OFF";
    autoplayIndicator.classList.toggle("is-off", !autoplay);
  }

  function toggleShuffle() {
    isShuffle = !isShuffle;
    updateModeButtonsUI();
    savePreferences();
    showToast(isShuffle ? "Shuffle enabled" : "Shuffle disabled");
  }

  function cycleRepeatMode() {
    const order = ["off", "all", "one"];
    const next = order[(order.indexOf(repeatMode) + 1) % order.length];
    repeatMode = next;
    updateModeButtonsUI();
    savePreferences();
    const msg = next === "off" ? "Repeat: Off" : next === "all" ? "Repeat: All tracks" : "Repeat: Current track";
    showToast(msg);
  }

  function toggleAutoplay() {
    autoplay = !autoplay;
    updateModeButtonsUI();
    savePreferences();
    showToast(autoplay ? "Autoplay turned ON" : "Autoplay turned OFF");
  }

  function formatShortKey(keyStr) {
    if (!keyStr) return "";
    return keyStr.replace(/\bMajor\b/i, "Maj").replace(/\bMinor\b/i, "Min");
  }

  function updateActiveTrackKeyUI(track) {
    if (!track) return;
    trackKeyLabel.textContent = track.songKey ? `Key: ${track.songKey}` : "+ Add Key";
    if (track.shortcutKey) {
      trackHotkeyPill.textContent = track.shortcutKey.toUpperCase();
      trackHotkeyPill.hidden = false;
    } else {
      trackHotkeyPill.hidden = true;
    }
  }

  // ---------- Authentication & Per-User Song Keys ----------

  function safeReadJSON(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteJSON(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota/restriction errors
    }
  }

  function getStoredUsers() {
    return safeReadJSON(localStorage, USERS_KEY, []);
  }

  function getAllSongKeyMaps() {
    return safeReadJSON(localStorage, SONG_KEYS_KEY, {});
  }

  function generateSalt() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  async function hashPassword(password, salt) {
    const input = `${salt}:${password}`;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        const data = new TextEncoder().encode(input);
        const digest = await window.crypto.subtle.digest("SHA-256", data);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      } catch {
        // Fallback below for restricted contexts
      }
    }
    // Lightweight fallback hash when crypto.subtle is unavailable (e.g., file://)
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fnv-${(h >>> 0).toString(16)}`;
  }

  function getInitials(name) {
    const parts = (name || "U").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function loadSession() {
    const session =
      safeReadJSON(localStorage, SESSION_KEY, null) ||
      safeReadJSON(sessionStorage, SESSION_KEY, null);
    if (!session || !session.email) {
      currentUser = null;
      return;
    }
    const found = getStoredUsers().find((u) => u.email === session.email);
    currentUser = found ? { name: found.name, email: found.email } : null;
  }

  function saveSession(user, persist) {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    const store = persist ? localStorage : sessionStorage;
    safeWriteJSON(store, SESSION_KEY, { email: user.email });
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function updateAuthUI() {
    const signedIn = Boolean(currentUser);
    openAuthBtn.hidden = signedIn;
    userMenuWrap.hidden = !signedIn;
    songKeyAuthBanner.hidden = signedIn;
    uploadAuthBanner.hidden = signedIn;

    if (signedIn) {
      userAvatar.textContent = getInitials(currentUser.name);
      userNameLabel.textContent = currentUser.name.split(/\s+/)[0];
      dropdownUserName.textContent = currentUser.name;
      dropdownUserEmail.textContent = currentUser.email;
    } else {
      closeUserDropdown();
    }
  }

  function applyUserSongKeys() {
    const defaultsById = new Map(DEFAULT_TRACKS.map((t) => [t.id, t]));
    const allMaps = getAllSongKeyMaps();
    const userMap = currentUser ? allMaps[currentUser.email] || {} : {};

    tracks.forEach((track) => {
      const saved = userMap[track.id];
      if (saved) {
        track.songKey = saved.songKey || "";
        track.shortcutKey = saved.shortcutKey || "";
      } else {
        const def = defaultsById.get(track.id);
        track.songKey = def ? def.songKey : "";
        track.shortcutKey = def ? def.shortcutKey : "";
      }
    });

    if (tracks[currentIndex]) {
      updateActiveTrackKeyUI(tracks[currentIndex]);
    }
  }

  function saveUserSongKey(trackId, songKey, shortcutKey) {
    if (!currentUser) return;
    const allMaps = getAllSongKeyMaps();
    if (!allMaps[currentUser.email]) allMaps[currentUser.email] = {};
    allMaps[currentUser.email][trackId] = {
      songKey: songKey || "",
      shortcutKey: shortcutKey || "",
    };
    safeWriteJSON(localStorage, SONG_KEYS_KEY, allMaps);
  }

  function deleteUserSongKey(trackId) {
    if (!currentUser) return;
    const allMaps = getAllSongKeyMaps();
    if (!allMaps[currentUser.email]) return;
    allMaps[currentUser.email][trackId] = { songKey: "", shortcutKey: "" };
    safeWriteJSON(localStorage, SONG_KEYS_KEY, allMaps);
  }

  function closeUserDropdown() {
    userDropdown.hidden = true;
    userMenuBtn.setAttribute("aria-expanded", "false");
  }

  function toggleUserDropdown() {
    const nextOpen = userDropdown.hidden;
    userDropdown.hidden = !nextOpen;
    userMenuBtn.setAttribute("aria-expanded", String(nextOpen));
  }

  function setAuthTab(mode) {
    const isLogin = mode === "login";
    loginTab.classList.toggle("is-active", isLogin);
    registerTab.classList.toggle("is-active", !isLogin);
    loginTab.setAttribute("aria-selected", String(isLogin));
    registerTab.setAttribute("aria-selected", String(!isLogin));
    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;
    authError.hidden = true;
    authError.textContent = "";
    authModalTitle.textContent = isLogin ? "Welcome back" : "Create your account";
    authModalSub.textContent = isLogin
      ? "Sign in to save your custom song keys and shortcuts."
      : "Set up a local account to personalize your music library.";
  }

  function openAuthModal(mode = "login") {
    closeUserDropdown();
    setAuthTab(mode);
    authModal.hidden = false;
    setTimeout(() => {
      const target = mode === "login" ? loginEmail : registerName;
      target.focus();
    }, 30);
  }

  function closeModal(modal) {
    modal.hidden = true;
    if (modal === authModal) {
      authError.hidden = true;
      if (!currentUser) {
        reopenSongKeyAfterAuth = false;
        reopenUploadAfterAuth = false;
      }
    }
    if (modal === songKeyModal) {
      songKeyError.hidden = true;
    }
    if (modal === uploadSongModal) {
      uploadError.hidden = true;
      uploadAudioPreview.pause();
    }
    if (modal === deleteConfirmModal) {
      pendingDeleteTrackId = null;
    }
  }

  function populateTrackSelect(selectedId) {
    keyTrackSelect.innerHTML = "";
    tracks.forEach((track) => {
      const opt = document.createElement("option");
      opt.value = track.id;
      opt.textContent = `${track.title} — ${track.artist}`;
      keyTrackSelect.appendChild(opt);
    });
    if (selectedId && tracks.some((t) => t.id === selectedId)) {
      keyTrackSelect.value = selectedId;
    } else if (tracks[currentIndex]) {
      keyTrackSelect.value = tracks[currentIndex].id;
    }
  }

  function syncSongKeyFormFields(trackId) {
    const track = tracks.find((t) => t.id === trackId) || tracks[currentIndex];
    if (!track) return;

    songKeyError.hidden = true;
    const val = track.songKey || "";
    const hasOption = Array.from(musicalKeySelect.options).some(
      (opt) => opt.value === val && opt.value !== "__custom__"
    );

    if (!val || hasOption) {
      musicalKeySelect.value = val;
      customKeyField.hidden = true;
      customKeyInput.value = "";
    } else {
      musicalKeySelect.value = "__custom__";
      customKeyField.hidden = false;
      customKeyInput.value = val;
    }

    shortcutKeyInput.value = track.shortcutKey ? track.shortcutKey.toUpperCase() : "";
  }

  function openSongKeyModal(trackId = null) {
    closeUserDropdown();
    const targetId = trackId || (tracks[currentIndex] ? tracks[currentIndex].id : null);
    populateTrackSelect(targetId);
    syncSongKeyFormFields(keyTrackSelect.value);
    songKeyAuthBanner.hidden = Boolean(currentUser);
    songKeyError.hidden = true;
    songKeyModal.hidden = false;
    setTimeout(() => musicalKeySelect.focus(), 30);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // ---------- IndexedDB Real Song Storage ----------

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function openSongsDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB not supported"));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(SONGS_STORE)) {
          db.createObjectStore(SONGS_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Failed to open database"));
    });
  }

  async function saveSongToDB(record) {
    const db = await openSongsDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SONGS_STORE, "readwrite");
      tx.objectStore(SONGS_STORE).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error("Failed to save song"));
      };
    });
  }

  async function getAllSongsFromDB() {
    try {
      const db = await openSongsDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(SONGS_STORE, "readonly");
        const req = tx.objectStore(SONGS_STORE).getAll();
        req.onsuccess = () => {
          db.close();
          resolve(req.result || []);
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      });
    } catch {
      return [];
    }
  }

  async function deleteSongFromDB(id) {
    try {
      const db = await openSongsDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(SONGS_STORE, "readwrite");
        tx.objectStore(SONGS_STORE).delete(id);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      });
    } catch {
      // Ignore DB delete failure in restricted modes
    }
  }

  function hydrateUploadedRecord(record, idxOffset = 0) {
    const palette = LOCAL_PALETTES[idxOffset % LOCAL_PALETTES.length];
    let audioBlob = null;
    if (record.audioBuffer instanceof ArrayBuffer) {
      audioBlob = new Blob([record.audioBuffer], { type: record.audioType || "audio/mpeg" });
    } else if (record.audioBlob) {
      audioBlob = record.audioBlob;
    }
    if (!audioBlob) return null;

    let coverBlob = null;
    if (record.coverBuffer instanceof ArrayBuffer) {
      coverBlob = new Blob([record.coverBuffer], { type: record.coverType || "image/png" });
    } else if (record.coverBlob) {
      coverBlob = record.coverBlob;
    }

    const audioUrl = URL.createObjectURL(audioBlob);
    const coverUrl = coverBlob
      ? URL.createObjectURL(coverBlob)
      : "assets/covers/default-upload.svg";

    return {
      id: record.id,
      title: record.title,
      artist: record.artist,
      genre: record.genre || "Member Upload",
      songKey: record.songKey || "",
      shortcutKey: record.shortcutKey || "",
      src: audioUrl,
      cover: coverUrl,
      coverIsBlob: Boolean(coverBlob),
      duration: record.duration || 0,
      accent: record.accent || palette.accent,
      accentRgb: record.accentRgb || palette.accentRgb,
      accent2: record.accent2 || palette.accent2,
      accent2Rgb: record.accent2Rgb || palette.accent2Rgb,
      isLocal: true,
      uploadedBy: record.uploadedBy || "",
      uploadedByName: record.uploadedByName || "Member",
    };
  }

  async function loadSavedSongs() {
    const records = await getAllSongsFromDB();
    if (!records.length) return;
    records.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    records.forEach((rec, i) => {
      if (!tracks.some((t) => t.id === rec.id)) {
        const hydrated = hydrateUploadedRecord(rec, i);
        if (hydrated) tracks.push(hydrated);
      }
    });
    applyUserSongKeys();
  }

  // ---------- Upload Song Modal Helpers ----------

  function isAudioFile(file) {
    return Boolean(
      file &&
        (file.type.startsWith("audio/") ||
          /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name))
    );
  }

  function clearDraftAudioPreview() {
    uploadAudioPreview.pause();
    uploadAudioPreview.removeAttribute("src");
    uploadAudioPreview.load();
    if (draftAudioPreviewUrl) {
      URL.revokeObjectURL(draftAudioPreviewUrl);
      draftAudioPreviewUrl = null;
    }
  }

  function clearDraftCover() {
    draftCoverFile = null;
    if (draftCoverPreviewUrl) {
      URL.revokeObjectURL(draftCoverPreviewUrl);
      draftCoverPreviewUrl = null;
    }
    uploadCoverPreview.src = "assets/covers/default-upload.svg";
    clearCoverBtn.hidden = true;
    uploadCoverInput.value = "";
  }

  function resetUploadForm() {
    draftAudioFile = null;
    draftAudioDuration = 0;
    clearDraftAudioPreview();
    clearDraftCover();
    uploadSongForm.reset();
    dropzonePrompt.hidden = false;
    selectedAudioCard.hidden = true;
    audioPreviewWrap.hidden = true;
    uploadError.hidden = true;
    uploadAudioInput.value = "";
    uploadSubmitBtn.disabled = false;
    uploadSubmitBtn.textContent = "Upload & Add to Playlist";
  }

  async function setSelectedAudioFile(file) {
    uploadError.hidden = true;
    if (!isAudioFile(file)) {
      uploadError.textContent = "Please select a valid audio file (MP3, WAV, OGG, M4A, FLAC, or AAC).";
      uploadError.hidden = false;
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      uploadError.textContent = `File is too large (${formatBytes(file.size)}). Please upload an audio file under 50 MB.`;
      uploadError.hidden = false;
      return;
    }

    clearDraftAudioPreview();
    draftAudioFile = file;
    draftAudioPreviewUrl = URL.createObjectURL(file);
    uploadAudioPreview.src = draftAudioPreviewUrl;
    dropzonePrompt.hidden = true;
    selectedAudioCard.hidden = false;
    audioPreviewWrap.hidden = false;
    selectedAudioName.textContent = file.name;
    selectedAudioMeta.textContent = `Reading duration… · ${formatBytes(file.size)}`;

    const parsed = parseFileName(file.name);
    if (!uploadTitleInput.value.trim()) uploadTitleInput.value = parsed.title;
    if (!uploadArtistInput.value.trim() && parsed.artist !== "Local File") {
      uploadArtistInput.value = parsed.artist;
    }

    const dur = await probeAudioDuration(draftAudioPreviewUrl);
    if (draftAudioFile === file) {
      draftAudioDuration = dur;
      selectedAudioMeta.textContent = `${dur > 0 ? formatTime(dur) : "Unknown length"} · ${formatBytes(file.size)}`;
    }
  }

  function setSelectedCoverFile(file) {
    uploadError.hidden = true;
    if (!file || !file.type.startsWith("image/")) {
      uploadError.textContent = "Please choose a valid image file (PNG, JPG, WebP, or SVG).";
      uploadError.hidden = false;
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      uploadError.textContent = "Cover image should be under 8 MB.";
      uploadError.hidden = false;
      return;
    }

    if (draftCoverPreviewUrl) URL.revokeObjectURL(draftCoverPreviewUrl);
    draftCoverFile = file;
    draftCoverPreviewUrl = URL.createObjectURL(file);
    uploadCoverPreview.src = draftCoverPreviewUrl;
    clearCoverBtn.hidden = false;
  }

  function openUploadSongModal(prefillFile = null) {
    closeUserDropdown();
    uploadAuthBanner.hidden = Boolean(currentUser);
    uploadError.hidden = true;
    uploadSongModal.hidden = false;
    if (prefillFile) {
      setSelectedAudioFile(prefillFile);
    }
    setTimeout(() => {
      if (prefillFile) uploadTitleInput.focus();
      else uploadDropzone.focus();
    }, 30);
  }

  // ---------- Playlist Rendering & Local Audio Upload ----------

  function updatePlaylistSummary() {
    const countLabel = tracks.length === 1 ? "1 track" : `${tracks.length} tracks`;
    trackCountEl.textContent = countLabel;

    const totalSeconds = tracks.reduce((sum, t) => sum + (Number.isFinite(t.duration) ? t.duration : 0), 0);
    playlistTotalTimeEl.textContent = totalSeconds > 0 ? `${formatTime(totalSeconds)} total` : "—";
  }

  function renderPlaylist() {
    const query = searchQuery.trim().toLowerCase();
    const filtered = tracks
      .map((track, index) => ({ track, index }))
      .filter(({ track }) => {
        if (!query) return true;
        return (
          track.title.toLowerCase().includes(query) ||
          track.artist.toLowerCase().includes(query) ||
          track.genre.toLowerCase().includes(query) ||
          (track.songKey || "").toLowerCase().includes(query)
        );
      });

    playlistList.innerHTML = "";
    if (tracks.length === 0) {
      emptyState.hidden = false;
      emptyState.querySelector("p").textContent = "Your playlist is empty. Upload a song or restore defaults.";
      resetSearchBtn.hidden = true;
      playlistList.hidden = true;
      updatePlaylistSummary();
      updateRestoreDefaultsUI();
      return;
    }
    resetSearchBtn.hidden = false;
    emptyState.querySelector("p").textContent = "No tracks match your search.";
    emptyState.hidden = filtered.length > 0;
    playlistList.hidden = filtered.length === 0;

    filtered.forEach(({ track, index }) => {
      const li = document.createElement("li");
      li.className = "track-item" + (index === currentIndex ? " is-active" : "");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(index === currentIndex));
      li.tabIndex = 0;

      li.innerHTML = `
        <div class="track-thumb-wrap">
          <img class="track-thumb" src="${track.cover}" alt="" loading="lazy" />
          <div class="thumb-overlay" aria-hidden="true">
            <svg class="thumb-play-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.5v13l11-6.5L8 5.5z" />
            </svg>
            <div class="mini-eq"><span></span><span></span><span></span></div>
          </div>
        </div>
        <div class="track-item-info">
          <div class="track-item-title"></div>
          <div class="track-item-sub">
            <span class="track-item-artist"></span>
            ${track.songKey ? `<span class="track-key-badge"></span>` : ""}
            ${track.shortcutKey ? `<kbd class="track-hotkey-badge"></kbd>` : ""}
            ${track.isLocal ? '<span class="local-badge">Member</span>' : ""}
          </div>
        </div>
        <div class="track-item-actions">
          <span class="track-item-duration">${formatTime(track.duration)}</span>
          <button type="button" class="remove-btn" aria-label="Delete song" title="Delete song permanently">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
          </button>
        </div>
      `;

      // Safe text insertion (prevents HTML injection from uploaded filenames)
      li.querySelector(".track-item-title").textContent = track.title;
      li.querySelector(".track-item-artist").textContent = `${track.artist} · ${track.genre}`;
      const keyBadge = li.querySelector(".track-key-badge");
      if (keyBadge) keyBadge.textContent = formatShortKey(track.songKey);
      const hotkeyBadge = li.querySelector(".track-hotkey-badge");
      if (hotkeyBadge) hotkeyBadge.textContent = track.shortcutKey.toUpperCase();

      li.addEventListener("click", (e) => {
        if (e.target.closest(".remove-btn")) return;
        if (index === currentIndex) {
          togglePlayPause();
        } else {
          loadTrack(index, { shouldPlay: true });
        }
      });

      li.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (index === currentIndex) togglePlayPause();
          else loadTrack(index, { shouldPlay: true });
        }
      });

      const removeBtn = li.querySelector(".remove-btn");
      if (removeBtn) {
        removeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openDeleteConfirmModal(track.id);
        });
      }

      playlistList.appendChild(li);
    });

    updatePlaylistSummary();
    updateRestoreDefaultsUI();
  }

  function openDeleteConfirmModal(trackId) {
    const target = tracks.find((t) => t.id === trackId);
    if (!target) return;
    pendingDeleteTrackId = trackId;
    deleteSongTitle.textContent = target.title;
    deleteSongMeta.textContent = `${target.artist} · ${target.isLocal ? "Uploaded song" : "Built-in song"}`;
    deleteModalSub.textContent = target.isLocal
      ? "This uploaded song will be permanently deleted from your browser storage (even after reload)."
      : "This built-in song will be removed from your playlist. You can restore defaults anytime.";
    deleteConfirmModal.hidden = false;
    setTimeout(() => confirmDeleteBtn.focus(), 30);
  }

  async function deleteTrackById(trackId) {
    const index = tracks.findIndex((t) => t.id === trackId);
    if (index === -1) return;
    const target = tracks[index];
    const wasActive = index === currentIndex;
    const wasPlaying = isPlaying;

    if (target.isLocal) {
      if (target.src && target.src.startsWith("blob:")) {
        URL.revokeObjectURL(target.src);
      }
      if (target.coverIsBlob && target.cover && target.cover.startsWith("blob:")) {
        URL.revokeObjectURL(target.cover);
      }
      await deleteSongFromDB(target.id);
    } else {
      const hidden = getHiddenDefaultIds();
      hidden.push(target.id);
      saveHiddenDefaultIds(hidden);
    }

    // Remove saved key override for deleted track if signed in
    if (currentUser) {
      const allMaps = getAllSongKeyMaps();
      if (allMaps[currentUser.email] && allMaps[currentUser.email][target.id]) {
        delete allMaps[currentUser.email][target.id];
        safeWriteJSON(localStorage, SONG_KEYS_KEY, allMaps);
      }
    }

    tracks.splice(index, 1);

    if (tracks.length === 0) {
      currentIndex = 0;
      showEmptyPlayerUI();
    } else if (wasActive) {
      const nextIdx = Math.min(index, tracks.length - 1);
      loadTrack(nextIdx, { shouldPlay: wasPlaying });
    } else {
      if (index < currentIndex) currentIndex -= 1;
      renderPlaylist();
      savePreferences();
    }

    showToast(`Deleted "${target.title}"`);
  }

  function restoreDefaultTracks() {
    saveHiddenDefaultIds([]);
    const existingIds = new Set(tracks.map((t) => t.id));
    const missingDefaults = DEFAULT_TRACKS
      .filter((d) => !existingIds.has(d.id))
      .map((d) => ({ ...d }));

    if (missingDefaults.length === 0) {
      updateRestoreDefaultsUI();
      return;
    }

    const hadNoTracks = tracks.length === 0;
    const activeId = tracks[currentIndex] ? tracks[currentIndex].id : null;
    tracks = [...missingDefaults, ...tracks];
    applyUserSongKeys();

    if (hadNoTracks) {
      loadTrack(0, { shouldPlay: false });
    } else {
      currentIndex = Math.max(0, tracks.findIndex((t) => t.id === activeId));
      renderPlaylist();
      savePreferences();
    }
    updateRestoreDefaultsUI();
    showToast("Default songs restored");
  }

  function parseFileName(name) {
    const clean = name.replace(/\.[^/.]+$/, "").replace(/_/g, " ").trim();
    const parts = clean.split(" - ");
    if (parts.length >= 2) {
      return {
        artist: parts[0].trim() || "Local Artist",
        title: parts.slice(1).join(" - ").trim() || clean,
      };
    }
    return { title: clean || "Untitled Track", artist: "Local File" };
  }

  function probeAudioDuration(url) {
    return new Promise((resolve) => {
      const temp = new Audio();
      temp.preload = "metadata";
      temp.src = url;
      temp.addEventListener("loadedmetadata", () => resolve(temp.duration || 0), { once: true });
      temp.addEventListener("error", () => resolve(0), { once: true });
    });
  }

  // ---------- Event Listeners ----------

  playPauseBtn.addEventListener("click", togglePlayPause);
  prevBtn.addEventListener("click", prevTrack);
  nextBtn.addEventListener("click", () => nextTrack({ auto: false }));
  shuffleBtn.addEventListener("click", toggleShuffle);
  repeatBtn.addEventListener("click", cycleRepeatMode);
  autoplayBtn.addEventListener("click", toggleAutoplay);
  muteBtn.addEventListener("click", toggleMute);

  // Audio Element Lifecycle
  audio.addEventListener("loadedmetadata", () => {
    const dur = audio.duration;
    if (Number.isFinite(dur) && dur > 0) {
      totalDurationEl.textContent = formatTime(dur);
      if (tracks[currentIndex]) {
        tracks[currentIndex].duration = dur;
        renderPlaylist();
      }
    }
  });

  audio.addEventListener("timeupdate", () => {
    if (isSeeking || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    progressBar.value = String(pct);
    setSliderFill(progressBar, pct);
    currentTimeEl.textContent = formatTime(audio.currentTime);
  });

  audio.addEventListener("play", () => updatePlaybackUI(true));
  audio.addEventListener("pause", () => updatePlaybackUI(false));

  audio.addEventListener("ended", () => {
    if (repeatMode === "one") {
      audio.currentTime = 0;
      playAudio();
      return;
    }

    const isLastTrack = currentIndex === tracks.length - 1;

    if (repeatMode === "all") {
      loadTrack(getNextIndex(), { shouldPlay: true });
      return;
    }

    if (autoplay) {
      if (isShuffle || !isLastTrack) {
        loadTrack(getNextIndex(), { shouldPlay: true });
      } else {
        // Loop smoothly back to track 1 or stop cleanly at end of playlist
        updatePlaybackUI(false);
        statusText.textContent = "Playlist ended";
        showToast("Reached the end of the playlist");
      }
    } else {
      updatePlaybackUI(false);
      statusText.textContent = "Track finished";
    }
  });

  audio.addEventListener("error", () => {
    updatePlaybackUI(false);
    showToast("Could not load this audio file");
  });

  // Seek / Progress Bar Interactions
  progressBar.addEventListener("input", () => {
    isSeeking = true;
    const pct = Number(progressBar.value);
    setSliderFill(progressBar, pct);
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      currentTimeEl.textContent = formatTime((pct / 100) * audio.duration);
    }
  });

  progressBar.addEventListener("change", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = (Number(progressBar.value) / 100) * audio.duration;
    }
    isSeeking = false;
  });

  // Hover Timestamp Preview Tooltip
  progressWrapper.addEventListener("mousemove", (e) => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const rect = progressBar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTooltip.textContent = formatTime(ratio * audio.duration);
    seekTooltip.style.left = `${ratio * 100}%`;
    seekTooltip.classList.add("is-visible");
  });

  progressWrapper.addEventListener("mouseleave", () => {
    seekTooltip.classList.remove("is-visible");
  });

  // Volume Slider
  volumeSlider.addEventListener("input", () => {
    const val = Number(volumeSlider.value);
    audio.volume = val;
    audio.muted = val === 0;
    if (val > 0) lastVolume = val;
    updateVolumeUI();
    savePreferences();
  });

  // Search Filter
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderPlaylist();
  });

  resetSearchBtn.addEventListener("click", () => {
    searchQuery = "";
    searchInput.value = "";
    renderPlaylist();
    searchInput.focus();
  });

  // Member Upload Song Modal Trigger
  uploadTrigger.addEventListener("click", () => openUploadSongModal());
  dropdownUploadBtn.addEventListener("click", () => openUploadSongModal());
  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) {
      openUploadSongModal(fileInput.files[0]);
      fileInput.value = "";
    }
  });

  // Drag & Drop Audio Files onto Playlist -> Opens Upload Modal pre-filled
  ["dragenter", "dragover"].forEach((evtName) => {
    playlistPanel.addEventListener(evtName, (e) => {
      e.preventDefault();
      playlistPanel.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((evtName) => {
    playlistPanel.addEventListener(evtName, (e) => {
      e.preventDefault();
      if (evtName === "dragleave" && playlistPanel.contains(e.relatedTarget)) return;
      playlistPanel.classList.remove("is-dragover");
    });
  });

  playlistPanel.addEventListener("drop", (e) => {
    if (e.dataTransfer && e.dataTransfer.files.length > 0) {
      const dropped = Array.from(e.dataTransfer.files).find(isAudioFile);
      if (dropped) {
        openUploadSongModal(dropped);
      } else {
        showToast("Please drop a valid audio file (MP3, WAV, OGG, M4A)");
      }
    }
  });

  // Upload Song Modal Interactions
  uploadSignInBtn.addEventListener("click", () => {
    reopenUploadAfterAuth = true;
    closeModal(uploadSongModal);
    openAuthModal("login");
  });

  uploadDropzone.addEventListener("click", (e) => {
    if (e.target.closest("#changeAudioBtn")) return;
    uploadAudioInput.click();
  });

  uploadDropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      uploadAudioInput.click();
    }
  });

  changeAudioBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    uploadAudioInput.click();
  });

  uploadAudioInput.addEventListener("change", () => {
    if (uploadAudioInput.files && uploadAudioInput.files[0]) {
      setSelectedAudioFile(uploadAudioInput.files[0]);
      uploadAudioInput.value = "";
    }
  });

  ["dragenter", "dragover"].forEach((evtName) => {
    uploadDropzone.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadDropzone.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((evtName) => {
    uploadDropzone.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (evtName === "dragleave" && uploadDropzone.contains(e.relatedTarget)) return;
      uploadDropzone.classList.remove("is-dragover");
    });
  });

  uploadDropzone.addEventListener("drop", (e) => {
    if (e.dataTransfer && e.dataTransfer.files[0]) {
      setSelectedAudioFile(e.dataTransfer.files[0]);
    }
  });

  pickCoverBtn.addEventListener("click", () => uploadCoverInput.click());
  uploadCoverInput.addEventListener("change", () => {
    if (uploadCoverInput.files && uploadCoverInput.files[0]) {
      setSelectedCoverFile(uploadCoverInput.files[0]);
      uploadCoverInput.value = "";
    }
  });
  clearCoverBtn.addEventListener("click", clearDraftCover);

  uploadSongForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    uploadError.hidden = true;

    if (!currentUser) {
      reopenUploadAfterAuth = true;
      closeModal(uploadSongModal);
      openAuthModal("login");
      showToast("Sign in first to upload a song");
      return;
    }

    if (!draftAudioFile) {
      uploadError.textContent = "Please choose an audio file to upload.";
      uploadError.hidden = false;
      return;
    }

    const title = uploadTitleInput.value.trim();
    const artist = uploadArtistInput.value.trim();
    const genre = uploadGenreInput.value.trim() || "Member Upload";
    const songKey = uploadSongKeySelect.value;

    if (!title) {
      uploadError.textContent = "Please enter a song title.";
      uploadError.hidden = false;
      uploadTitleInput.focus();
      return;
    }

    if (!artist) {
      uploadError.textContent = "Please enter the artist name.";
      uploadError.hidden = false;
      uploadArtistInput.focus();
      return;
    }

    uploadSubmitBtn.disabled = true;
    uploadSubmitBtn.textContent = "Saving permanently…";

    const palette = LOCAL_PALETTES[tracks.length % LOCAL_PALETTES.length];
    let audioBuffer = null;
    let coverBuffer = null;
    try {
      audioBuffer = await draftAudioFile.arrayBuffer();
      if (draftCoverFile) {
        coverBuffer = await draftCoverFile.arrayBuffer();
      }
    } catch (err) {
      console.error("Failed to read audio file:", err);
      uploadError.textContent = "Could not read the selected file. Please try again.";
      uploadError.hidden = false;
      uploadSubmitBtn.disabled = false;
      uploadSubmitBtn.textContent = "Upload & Add to Playlist";
      return;
    }

    const record = {
      id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      artist,
      genre,
      songKey,
      shortcutKey: "",
      duration: draftAudioDuration || 0,
      audioBuffer,
      audioType: draftAudioFile.type || "audio/mpeg",
      coverBuffer,
      coverType: draftCoverFile ? draftCoverFile.type || "image/png" : "",
      accent: palette.accent,
      accentRgb: palette.accentRgb,
      accent2: palette.accent2,
      accent2Rgb: palette.accent2Rgb,
      uploadedBy: currentUser.email,
      uploadedByName: currentUser.name,
      createdAt: Date.now(),
    };

    let savedPersistently = true;
    try {
      await saveSongToDB(record);
    } catch (err) {
      console.error("IndexedDB save failed:", err);
      savedPersistently = false;
    }

    if (songKey) {
      saveUserSongKey(record.id, songKey, "");
    }

    const newTrack = hydrateUploadedRecord(record, tracks.length);
    const newIndex = tracks.length;
    tracks.push(newTrack);

    const playNow = uploadAutoPlayCheck.checked;
    searchQuery = "";
    searchInput.value = "";
    resetUploadForm();
    closeModal(uploadSongModal);
    renderPlaylist();

    if (playNow) {
      loadTrack(newIndex, { shouldPlay: true });
    }

    showToast(
      savedPersistently
        ? `Uploaded "${title}" permanently!`
        : `Added "${title}" (session only — browser blocked permanent storage)`
    );
  });

  // Auth & Song Key Event Listeners
  openAuthBtn.addEventListener("click", () => openAuthModal("login"));
  openSongKeyBtn.addEventListener("click", () => openSongKeyModal());
  trackKeyBtn.addEventListener("click", () => openSongKeyModal());
  dropdownSongKeyBtn.addEventListener("click", () => openSongKeyModal());

  userMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleUserDropdown();
  });

  document.addEventListener("click", (e) => {
    if (!userDropdown.hidden && !userMenuWrap.contains(e.target)) {
      closeUserDropdown();
    }
  });

  logoutBtn.addEventListener("click", () => {
    const prevName = currentUser ? currentUser.name : "";
    currentUser = null;
    clearSession();
    applyUserSongKeys();
    renderPlaylist();
    updateAuthUI();
    showToast(prevName ? `Signed out of ${prevName}` : "Signed out");
  });

  loginTab.addEventListener("click", () => setAuthTab("login"));
  registerTab.addEventListener("click", () => setAuthTab("register"));

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetModal = document.getElementById(btn.dataset.closeModal);
      if (targetModal) closeModal(targetModal);
    });
  });

  [authModal, songKeyModal, uploadSongModal, deleteConfirmModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  // Delete Song & Restore Defaults Listeners
  deleteCurrentBtn.addEventListener("click", () => {
    if (tracks[currentIndex]) {
      openDeleteConfirmModal(tracks[currentIndex].id);
    }
  });

  confirmDeleteBtn.addEventListener("click", async () => {
    if (!pendingDeleteTrackId) return;
    const idToDelete = pendingDeleteTrackId;
    closeModal(deleteConfirmModal);
    await deleteTrackById(idToDelete);
  });

  restoreDefaultsBtn.addEventListener("click", restoreDefaultTracks);

  document.querySelectorAll(".toggle-password").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = registerName.value.trim();
    const email = registerEmail.value.trim().toLowerCase();
    const password = registerPassword.value;

    if (name.length < 2) {
      authError.textContent = "Please enter your full name.";
      authError.hidden = false;
      return;
    }
    if (!isValidEmail(email)) {
      authError.textContent = "Please enter a valid email address.";
      authError.hidden = false;
      return;
    }
    if (password.length < 6) {
      authError.textContent = "Password must be at least 6 characters.";
      authError.hidden = false;
      return;
    }

    const users = getStoredUsers();
    if (users.some((u) => u.email === email)) {
      authError.textContent = "An account with this email already exists. Try signing in.";
      authError.hidden = false;
      return;
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);
    users.push({ name, email, salt, passwordHash, createdAt: Date.now() });
    safeWriteJSON(localStorage, USERS_KEY, users);

    currentUser = { name, email };
    saveSession(currentUser, true);
    applyUserSongKeys();
    renderPlaylist();
    updateAuthUI();
    registerForm.reset();
    closeModal(authModal);
    showToast(`Welcome, ${name}!`);

    if (reopenUploadAfterAuth) {
      reopenUploadAfterAuth = false;
      openUploadSongModal();
    } else if (reopenSongKeyAfterAuth) {
      reopenSongKeyAfterAuth = false;
      openSongKeyModal(pendingSongKeyTrackId);
      pendingSongKeyTrackId = null;
    }
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = loginEmail.value.trim().toLowerCase();
    const password = loginPassword.value;

    if (!isValidEmail(email) || !password) {
      authError.textContent = "Please enter both your email and password.";
      authError.hidden = false;
      return;
    }

    const users = getStoredUsers();
    const user = users.find((u) => u.email === email);
    if (!user) {
      authError.textContent = "No account found for that email. Create one first.";
      authError.hidden = false;
      return;
    }

    const candidateHash = await hashPassword(password, user.salt);
    if (candidateHash !== user.passwordHash) {
      authError.textContent = "Incorrect password. Please try again.";
      authError.hidden = false;
      return;
    }

    currentUser = { name: user.name, email: user.email };
    saveSession(currentUser, rememberMe.checked);
    applyUserSongKeys();
    renderPlaylist();
    updateAuthUI();
    loginForm.reset();
    closeModal(authModal);
    showToast(`Signed in as ${user.name}`);

    if (reopenUploadAfterAuth) {
      reopenUploadAfterAuth = false;
      openUploadSongModal();
    } else if (reopenSongKeyAfterAuth) {
      reopenSongKeyAfterAuth = false;
      openSongKeyModal(pendingSongKeyTrackId);
      pendingSongKeyTrackId = null;
    }
  });

  songKeySignInBtn.addEventListener("click", () => {
    pendingSongKeyTrackId = keyTrackSelect.value;
    reopenSongKeyAfterAuth = true;
    closeModal(songKeyModal);
    openAuthModal("login");
  });

  keyTrackSelect.addEventListener("change", () => {
    syncSongKeyFormFields(keyTrackSelect.value);
  });

  musicalKeySelect.addEventListener("change", () => {
    const isCustom = musicalKeySelect.value === "__custom__";
    customKeyField.hidden = !isCustom;
    if (isCustom) customKeyInput.focus();
  });

  songKeyForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!currentUser) {
      pendingSongKeyTrackId = keyTrackSelect.value;
      reopenSongKeyAfterAuth = true;
      closeModal(songKeyModal);
      openAuthModal("login");
      showToast("Sign in first to save song keys");
      return;
    }

    const trackId = keyTrackSelect.value;
    const track = tracks.find((t) => t.id === trackId);
    if (!track) return;

    const chosenKey =
      musicalKeySelect.value === "__custom__"
        ? customKeyInput.value.trim()
        : musicalKeySelect.value;

    const rawHotkey = shortcutKeyInput.value.trim().toLowerCase();
    if (rawHotkey) {
      if (rawHotkey.length !== 1 || RESERVED_HOTKEYS.has(rawHotkey)) {
        songKeyError.textContent =
          "Please choose a single key other than Space, N, P, M, S, or R.";
        songKeyError.hidden = false;
        return;
      }
      const duplicate = tracks.find(
        (t) => t.id !== trackId && (t.shortcutKey || "").toLowerCase() === rawHotkey
      );
      if (duplicate) {
        songKeyError.textContent = `"${rawHotkey.toUpperCase()}" is already assigned to "${duplicate.title}".`;
        songKeyError.hidden = false;
        return;
      }
    }

    track.songKey = chosenKey;
    track.shortcutKey = rawHotkey;
    saveUserSongKey(track.id, chosenKey, rawHotkey);
    updateActiveTrackKeyUI(tracks[currentIndex]);
    renderPlaylist();
    closeModal(songKeyModal);
    showToast(
      chosenKey
        ? `Saved key "${chosenKey}" for ${track.title}`
        : `Updated song key for ${track.title}`
    );
  });

  clearSongKeyBtn.addEventListener("click", () => {
    if (!currentUser) {
      pendingSongKeyTrackId = keyTrackSelect.value;
      reopenSongKeyAfterAuth = true;
      closeModal(songKeyModal);
      openAuthModal("login");
      showToast("Sign in first to modify song keys");
      return;
    }

    const trackId = keyTrackSelect.value;
    const track = tracks.find((t) => t.id === trackId);
    if (!track) return;

    track.songKey = "";
    track.shortcutKey = "";
    deleteUserSongKey(track.id);
    updateActiveTrackKeyUI(tracks[currentIndex]);
    renderPlaylist();
    closeModal(songKeyModal);
    showToast(`Cleared key for ${track.title}`);
  });

  // Keyboard Shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!deleteConfirmModal.hidden) closeModal(deleteConfirmModal);
      else if (!authModal.hidden) closeModal(authModal);
      else if (!uploadSongModal.hidden) closeModal(uploadSongModal);
      else if (!songKeyModal.hidden) closeModal(songKeyModal);
      else if (!userDropdown.hidden) closeUserDropdown();
      return;
    }

    if (!authModal.hidden || !songKeyModal.hidden || !uploadSongModal.hidden || !deleteConfirmModal.hidden) return;

    const tag = e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target.isContentEditable) return;

    const pressed = e.key.toLowerCase();
    if (!e.metaKey && !e.ctrlKey && !e.altKey && pressed.length === 1 && !RESERVED_HOTKEYS.has(pressed)) {
      const matchedIdx = tracks.findIndex((t) => (t.shortcutKey || "").toLowerCase() === pressed);
      if (matchedIdx !== -1) {
        e.preventDefault();
        loadTrack(matchedIdx, { shouldPlay: true });
        showToast(`Playing "${tracks[matchedIdx].title}" [${pressed.toUpperCase()}]`);
        return;
      }
    }

    switch (e.code) {
      case "Space":
        e.preventDefault();
        togglePlayPause();
        break;
      case "ArrowRight":
        e.preventDefault();
        if (Number.isFinite(audio.duration)) {
          audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
        }
        break;
      case "ArrowLeft":
        e.preventDefault();
        audio.currentTime = Math.max(0, audio.currentTime - 5);
        break;
      case "ArrowUp":
        e.preventDefault();
        audio.muted = false;
        audio.volume = Math.min(1, audio.volume + 0.05);
        lastVolume = audio.volume;
        updateVolumeUI();
        savePreferences();
        break;
      case "ArrowDown":
        e.preventDefault();
        audio.volume = Math.max(0, audio.volume - 0.05);
        if (audio.volume === 0) audio.muted = true;
        updateVolumeUI();
        savePreferences();
        break;
      case "KeyN":
        nextTrack({ auto: false });
        break;
      case "KeyP":
        prevTrack();
        break;
      case "KeyM":
        toggleMute();
        break;
      case "KeyS":
        toggleShuffle();
        break;
      case "KeyR":
        cycleRepeatMode();
        break;
      default:
        break;
    }
  });

  // ---------- Initialize ----------

  async function init() {
    loadPreferences();
    loadSession();
    updateAuthUI();

    const hiddenIds = new Set(getHiddenDefaultIds());
    tracks = DEFAULT_TRACKS.filter((t) => !hiddenIds.has(t.id)).map((t) => ({ ...t }));

    await loadSavedSongs();
    applyUserSongKeys();
    updateVolumeUI();
    updateModeButtonsUI();
    updateRestoreDefaultsUI();

    if (tracks.length === 0) {
      showEmptyPlayerUI();
      return;
    }

    let startIdx = 0;
    if (savedLastTrackId) {
      const foundIdx = tracks.findIndex((t) => t.id === savedLastTrackId);
      if (foundIdx !== -1) startIdx = foundIdx;
    } else if (currentIndex >= 0 && currentIndex < tracks.length) {
      startIdx = currentIndex;
    }
    loadTrack(startIdx, { shouldPlay: false });
  }

  init();
})();
