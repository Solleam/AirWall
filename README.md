<div align="center">
  <p>
    <a href="README.md"><img src="https://img.shields.io/badge/Language-English-0369a1?style=for-the-badge" alt="English"></a>
    <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=for-the-badge" alt="简体中文"></a>
  </p>

  <img src="icons/icon-128.png" width="96" height="96" alt="AirWall Logo">
  <h1>AirWall</h1>
  <p><strong>An airy liquid frosted-glass Chrome New Tab, Smart OmniBox &amp; Offline Toolbox built for global users</strong></p>
  <p>
    <a href="https://airwall.solleam.com/en/"><b>Official Website (airwall.solleam.com/en/)</b></a> ·
    <a href="https://airwall.solleam.com/"><b>中文官网 (airwall.solleam.com)</b></a>
  </p>
  <p>
    <a href="https://t.me/AirWallApp"><img src="https://img.shields.io/badge/Telegram%20Channel-%40AirWallApp-26A5E4?style=flat-square&amp;logo=telegram&amp;logoColor=white" alt="Telegram Channel @AirWallApp"></a>
    <a href="https://t.me/AirWallChat"><img src="https://img.shields.io/badge/Telegram%20Group-%40AirWallChat-26A5E4?style=flat-square&amp;logo=telegram&amp;logoColor=white" alt="Telegram Group @AirWallChat"></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-0369a1?style=flat-square" alt="Manifest V3">
    <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%2FCSS%2FJS-047857?style=flat-square" alt="Vanilla Web">
    <img src="https://img.shields.io/badge/i18n-English%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-be185d?style=flat-square" alt="Bilingual EN & ZH">
    <img src="https://img.shields.io/badge/Permissions-On--Demand%20Only-4338ca?style=flat-square" alt="On-Demand Permissions">
    <img src="https://img.shields.io/badge/License-GPL--3.0-0f766e?style=flat-square" alt="GPL-3.0 License">
    <img src="https://img.shields.io/badge/Privacy-100%25%20Local--First-0f172a?style=flat-square" alt="100% Local-First">
  </p>
</div>

**AirWall** is a lightweight **Chrome Manifest V3** New Tab workspace and frosted-glass theme built around luminous, translucent liquid-glass aesthetics. It combines **6 crystalline prism gradient themes**, an **Auto Daylight solar cycle**, **multi-wallpaper rotation &amp; 10 global/domestic dynamic online wallpaper sources** (with Canvas WebP offline caching, auto-accent &amp; contrast extraction, and one-click local save), a **smart OmniBox command bar** (`=`, `ai `, `@`, `/`), **multi-workspace shortcut groups**, **tab session saving**, and a separated **Tools &amp; Games Hub** (Selfie Mirror, Calculator, Sticky Notes, background-persistent Offscreen White Noise, Pomodoro, Tank Battle, Tetris, and AI Directory) — all with **zero ads, zero feeds, zero tracking**.

---

## Visual Showcase

### Custom Wallpaper (Light Frosted Glass &amp; Auto-Accent Extraction)

<p align="center">
  <img src="docs/images/preview-en-wallpaper.png" alt="AirWall Custom Wallpaper Light Mode Preview">
  <br>
  <sub><b>Light Frosted Glass over Custom Wallpaper — Adaptive Contrast &amp; Auto-Extracted Accent</b></sub>
</p>

### New Tab (Light Mode · Ether Mist / Dark Mode · Aurora Silk)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/preview-en-light.png" alt="AirWall Light Mode Preview">
      <br>
      <sub><b>Light Mode — Workspaces, Smart OmniBox &amp; Live Status Pill</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/preview-en-dark.png" alt="AirWall Dark Mode Preview">
      <br>
      <sub><b>Dark Mode — Luminous Aurora Glass &amp; Pinned Focus</b></sub>
    </td>
  </tr>
</table>

### Tools &amp; Games Hub, AirWall Studio Drawer &amp; Toolbar Popup

<table>
  <tr>
    <td align="center" width="100%" colspan="2">
      <img src="docs/images/preview-en-hub.png" alt="AirWall Tools & Games Hub Preview">
      <br>
      <sub><b>Tools &amp; Games Hub — Mirror, Calculator, Notes, Background Noise, Pomodoro, Tank Battle, Tetris &amp; AI</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="64%">
      <img src="docs/images/preview-en-dark-drawer.png" alt="AirWall Studio Customization Drawer">
      <br>
      <sub><b>Slide-Over "AirWall Studio" Panel (Daylight, Gallery, Cloud Sync &amp; Sessions)</b></sub>
    </td>
    <td align="center" width="36%">
      <img src="docs/images/preview-en-popup.png" width="280" alt="AirWall Toolbar Popup">
      <br>
      <sub><b>Toolbar Popup Controls &amp; Tab Session Saver</b></sub>
    </td>
  </tr>
</table>

---

## Key Features

- **Luminous Airy Glassmorphism &amp; 6 Prism Presets**: Multi-layer CSS mesh gradients, prism refraction caustics, top/bottom specular glass rims, zero-flash pre-paint `color-scheme` boot, and `prefers-reduced-motion` / `forced-colors` accessibility support.
- **Auto Daylight Cycle, Local Album &amp; 10 Online Wallpaper Sources**:
  - Choose **System**, **Light**, **Dark**, or **Daylight** mode to automatically transition lighting across dawn, noon, sunset, and night.
  - Switch seamlessly in **AirWall Studio** between **Presets**, **Album** (up to **5 local wallpapers** compressed via `<canvas>`), and **Online** dynamic wallpapers with configurable rotation (**Every New Tab / 15m / 1h / 6h / 24h / Manual**) and automatic `--aw-accent` + center-luminance (`--aw-photo-tone`) adaptive contrast.
  - **7 Keyless Out-of-the-Box Sources**: **Wallhaven HD** (multi-select General / Anime / People categories &amp; SFW / Sketchy / NSFW purity), **360 壁纸 / 360 Wallpaper** (China high-speed 4K / Portraits / Nature / Anime / Minimal), **Yande.re**, **Konachan**, **Wikimedia Commons Featured** (nature, architecture, astronomy &amp; fine art), **Picsum Photography**, and **Bing Daily**.
  - **3 Global Photo Sources via Personal Free Key**: **Unsplash**, **Pexels 4K**, and **Pixabay** (personal keys are saved per source in local storage only and never synced).
  - **Quick Actions**: Switch to the next wallpaper directly from the bottom-left bar or click **Save Wallpaper** (shown strictly while an online wallpaper is active) to download a local copy without requiring extra Chrome permissions.
- **Smart OmniBox Command Bar (`/` to focus)**:
  - **Frosted Popover Engine Selector**: Switch Google, Bing, DuckDuckGo, Baidu, and GitHub without native OS `<select>` popups.
  - **`=` Instant Calculator**: Type `= (12 + 8) * 3` for live CSP-safe evaluation; press `Enter` to copy the result.
  - **`ai <prompt>` Launcher**: Type `ai summarize this` to copy your prompt and launch directly into your preferred AI assistant (ChatGPT, Claude, Gemini, DeepSeek, Kimi, Perplexity).
  - **`@engine` &amp; `/tool` Commands**: Switch engines on the fly (`@gh`, `@b`, `@ddg`) or jump straight into `/mirror`, `/calc`, `/notes`, `/noise`, `/pomo`, `/tank`, or `/tetris`.
  - **Multi-Source Suggestions**: Searches shortcuts across workspaces, granted Chrome bookmarks, and optional Chrome history cleanly.
- **Multi-Workspace Bookmark Dock**:
  - Switch between **Daily**, **Work**, and **Explore** workspaces via pills or `Alt + 1 / 2 / 3` shortcuts.
  - Symmetrically centered up to 8 cards per row, featuring **live website favicons** (12-hour TTL revalidation + manual refresh), **FLIP pointer drag-and-drop &amp; `Alt + Arrow` reordering**, and an on-demand `+ Add` bar hidden at rest.
  - Includes a **2-step First-Install Onboarding Guide** explaining Chrome's NTP sandbox with one-click synced/local Bookmarks Bar import and bottom attribution-bar hiding instructions.
- **Separated Tools &amp; Games Hub (`hub/hub.html`)**:
  - **Selfie Mirror**: Front webcam preview via `getUserMedia` (requested strictly on user click), horizontal flip, screen fill light, multi-camera selector, and local PNG snapshot download.
  - **Calculator**: Expression calculator with keyboard input, history tape, and copy button.
  - **Sticky Notes**: Multi-color frosted notes persisted locally; top pinned notes softly appear on your New Tab focus bar.
  - **Background-Persistent White Noise**: Pure Web Audio synthesized mixer (`Rain`, `Ocean`, `Fireplace`, `Wind`, `Pink Noise`) with sleep timer — runs persistently across tabs via MV3 **Offscreen Audio** while showing a discreet live capsule top-left on your New Tab page.
  - **Synchronized Pomodoro Timer**: 25m / 5m / 15m timer with Web Audio chime and live countdown pill synced to the New Tab page.
  - **Classic Mini Games**: **Tank Battle** (13×13 destructible brick/steel arena + AI enemy waves + D-pad) and **Tetris** (7-bag, ghost piece, hold, hard drop) with local high scores.
  - **AI Directory &amp; Custom Links**: Curated AI tools + 1-click Prompt Snippets bar + custom AI link manager.
- **Tab Session Saver, Cloud Sync &amp; Global Bilingual UI**:
  - Save all open HTTP/HTTPS tabs in the current window as a restorable session directly from the **Popup** or **AirWall Studio** drawer.
  - Optional **Chrome Cloud Sync** (`chrome.storage.sync`) for shortcuts &amp; preferences (automatically excluding heavy local image blobs), plus JSON config export/import and instant **English / 简体中文** switching.

---

## Built-In Wallpaper Presets

| Preset ID | Name (EN) | Name (ZH) | Visual Palette | Accent (Light / Dark) |
| :--- | :--- | :--- | :--- | :--- |
| `ether-mist` | **Ether Mist** | 晴空微风 | Crystalline sky cyan, periwinkle &amp; prism mist | `#0369a1` / `#38bdf8` |
| `aurora-silk` | **Aurora Silk** | 极光轻纱 | Emerald mint, ice aqua &amp; luminous aurora violet | `#047857` / `#34d399` |
| `peach-cloud` | **Sunset Cloud** | 暮色云岚 | Apricot glow, rose quartz &amp; twilight amethyst | `#be185d` / `#f472b6` |
| `glacier-glass` | **Glacier Prism** | 冰川棱镜 | Translucent glacier blue, cyan ice &amp; sapphire slate | `#1d4ed8` / `#60a5fa` |
| `forest-dew` | **Forest Dew** | 森氧晨露 | Fresh emerald dew, mint teal &amp; spring lime | `#15803d` / `#4ade80` |
| `obsidian-air` | **Obsidian Air** | 曜石微澜 | Iris indigo, cool lavender mist &amp; deep obsidian | `#4338ca` / `#818cf8` |

---

## Installation (Developer Mode)

1. Clone this repository:
   ```zsh
   git clone git@github.com:Solleam/AirWall.git
   ```
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `AirWall` folder.
5. Pin **AirWall** from the extensions puzzle menu for instant access to **Tab Session Saver** and theme controls.

---

## Shortcuts &amp; Tips

| Action | Description |
| :--- | :--- |
| `/` | Focus the Smart OmniBox search bar from anywhere on an idle New Tab page |
| `= expr` / `ai prompt` | Inline calculator evaluation / copy prompt and launch preferred AI assistant |
| `@engine` / `/tool` | Switch search engine (`@g`, `@b`, `@bd`, `@ddg`, `@gh`) or launch Hub tools (`/tank`, `/noise`, `/mirror`) |
| `Alt + 1 / 2 / 3` | Switch between **Daily**, **Work**, and **Explore** bookmark workspaces |
| Drag / `Alt + Arrow` | Reorder shortcut cards smoothly (`Esc` cancels mid-drag) |
| Hover dock / Customize | Reveal the on-demand `+ Add` shortcut button without cluttering the desktop |
| `Esc` / Backdrop click | Close Settings drawer, Shortcut modal, or return to Hub launchpad |

---

## Project Structure &amp; Architecture

```text
AirWall/
├── LICENSE                       # GNU General Public License v3.0
├── NOTICE                        # Attribution & AirWall brand/icon rights notice
├── manifest.json                 # Chrome Extension MV3 definition (storage, favicon, offscreen + optional perms)
├── _locales/                     # Extension metadata i18n (en / zh_CN)
├── background/
│   └── service-worker.js         # First-install seeding, bookmark fallback & offscreen audio coordinator
├── offscreen/
│   ├── audio.html                # MV3 offscreen playback host
│   └── audio.js                  # Persistent Web Audio noise playback across tabs
├── shared/
│   ├── theme-boot.js             # Pre-paint light/dark/daylight FOUC prevention
│   ├── tokens.css                # Design tokens, liquid-glass rims & light-dark() variables
│   ├── i18n.js                   # Bilingual EN / zh-CN dictionaries
│   ├── presets.js                # Presets, workspaces, daylight logic, local & cloud sync storage
│   ├── online-wallpaper.js       # 10 online wallpaper sources, WebP cache & per-source key helpers
│   ├── color-extract.js          # Client-side dominant accent & luminance contrast extractor
│   ├── math-eval.js              # CSP-safe recursive-descent expression parser
│   ├── omnibox.js                # Smart OmniBox engine (=, ai, @, /, bookmarks, history)
│   ├── noise-synth.js            # Pure Web Audio multi-channel soundscape synthesizer
│   ├── pomo-state.js             # Shared Pomodoro timer clock state
│   ├── sessions.js               # Window tab session saver & restorer
│   ├── bookmarks-import.js       # Synced & local Bookmarks Bar tree extractor
│   └── favicon.js                # Dynamic favicon resolution & 12h TTL cache
├── newtab/                       # Clean New Tab start page, OmniBox, workspaces & Studio drawer
├── hub/                          # Separated Tools & Games Hub (mirror, calc, notes, noise, pomo, tank, tetris, AI)
├── popup/                        # Toolbar quick controls & Tab Session Saver
├── site/                         # Official bilingual website (airwall.solleam.com)
└── docs/images/                  # Localized EN & ZH screenshots for README
```

---

## Privacy &amp; Permissions

- **Required Permissions**: Uses only `"storage"` (preferences &amp; local data), `"favicon"` (bookmark icons), and `"offscreen"` (optional background playback when you turn on White Noise).
- **On-Demand Optional Permissions**: `"bookmarks"`, `"history"`, `"tabs"`, and online wallpaper `optional_host_permissions` are requested **only when you explicitly click** Import Bookmarks, Enable History Search, Save Open Tabs, or enable a specific online wallpaper source. Webcam access (`getUserMedia`) in **Selfie Mirror** starts only when you click **Start Camera** and stops tracks immediately when closed.
- **100% Local-First**: Zero analytics, zero ad trackers, zero external uploads.

---

## Feedback &amp; Community

- **Feature Requests &amp; Bug Reports**: [GitHub Issues](https://github.com/Solleam/AirWall/issues/new)
- **Source Code**: [github.com/Solleam/AirWall](https://github.com/Solleam/AirWall)
- **Telegram Releases Channel**: [@AirWallApp](https://t.me/AirWallApp)
- **Telegram Discussion Group**: [@AirWallChat](https://t.me/AirWallChat)
- **Contact Email**: `airwall@solleam.com`

---

## License &amp; Brand Copyright

- **Source Code ([LICENSE](LICENSE))**: Licensed under the **GNU General Public License v3.0 (GPL-3.0)**. Derivative distributions **must remain open source under GPL-3.0**, **must retain `LICENSE` and `NOTICE`**, and **must credit original developer [Solleam](https://github.com/Solleam)**.
- **Name &amp; Icons ([NOTICE](NOTICE))**: Pursuant to GPL-3.0 Section 7(e), the **"AirWall"** name and official icon/logo artwork (`icons/icon-*.png`, `site/img/logo.png`, `site/favicon.png`) are copyrighted and reserved to **Solleam**.
