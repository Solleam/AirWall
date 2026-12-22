<div align="center">
  <p>
    <a href="README.md"><img src="https://img.shields.io/badge/Language-English-0369a1?style=for-the-badge" alt="English"></a>
    <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=for-the-badge" alt="简体中文"></a>
  </p>

  <img src="icons/icon-128.png" width="96" height="96" alt="AirWall Logo">
  <h1>AirWall</h1>
  <p><strong>An airy frosted-glass Chrome New Tab &amp; dynamic wallpaper theme built for global users</strong></p>
  <p>
    <a href="https://airwall.solleam.com/en/"><b>Official Website (airwall.solleam.com/en/)</b></a> ·
    <a href="https://airwall.solleam.com/"><b>中文官网 (airwall.solleam.com)</b></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-0369a1?style=flat-square" alt="Manifest V3">
    <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%2FCSS%2FJS-047857?style=flat-square" alt="Vanilla Web">
    <img src="https://img.shields.io/badge/i18n-English%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-be185d?style=flat-square" alt="Bilingual EN & ZH">
    <img src="https://img.shields.io/badge/Permissions-storage%20%7C%20favicon%20%7C%20topSites-4338ca?style=flat-square" alt="Minimal Permissions">
    <img src="https://img.shields.io/badge/License-GPL--3.0-0f766e?style=flat-square" alt="GPL-3.0 License">
    <img src="https://img.shields.io/badge/Privacy-100%25%20Local-0f172a?style=flat-square" alt="100% Local">
  </p>
</div>

**AirWall** is a lightweight **Chrome Manifest V3** New Tab theme and wallpaper extension designed around airy frosted-glass aesthetics. It ships with 6 animated CSS gradient presets, automatic light/dark adaptation with zero flash on load, local custom wallpaper support, one-click **English / 简体中文** language switching, and zero network telemetry.

---

## Visual Showcase

### New Tab (Light Mode · Ether Mist / Dark Mode · Aurora Silk)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/preview-en-light.png" alt="AirWall Light Mode Preview">
      <br>
      <sub><b>Light Mode — Ether Mist</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/preview-en-dark.png" alt="AirWall Dark Mode Preview">
      <br>
      <sub><b>Dark Mode — Aurora Silk</b></sub>
    </td>
  </tr>
</table>

### AirWall Studio Drawer & Toolbar Popup

<table>
  <tr>
    <td align="center" width="64%">
      <img src="docs/images/preview-en-dark-drawer.png" alt="AirWall Studio Customization Drawer">
      <br>
      <sub><b>Slide-Over "AirWall Studio" Customization Panel</b></sub>
    </td>
    <td align="center" width="36%">
      <img src="docs/images/preview-en-popup.png" width="280" alt="AirWall Toolbar Popup">
      <br>
      <sub><b>Toolbar Popup Controls (Sunset Cloud)</b></sub>
    </td>
  </tr>
</table>

---

## Key Features

- **Bilingual Global Experience (`EN` / `简体中文`)**: Automatically matches your browser language (`chrome.i18n` + `_locales/en` & `_locales/zh_CN`), with one-click switching inside the **AirWall Studio** drawer and **Toolbar Popup**.
- **Distraction-Free Desktop Chrome**: Keeps only a single frosted **Customize** pill in the top-right corner — secondary controls are neatly organized inside an **iOS-inspired 4-tier settings hierarchy** (Appearance & Wallpaper → Glassmorphism → Desktop Widgets → Language & Data).
- **Airy Frosted-Glass Design**: Powered by native `backdrop-filter`, `color-scheme: light dark`, `light-dark()`, and `color-mix(in oklab, ...)`, with a synchronous boot script to prevent light/dark flash (FOUC).
- **6 Built-In Animated Presets & Breeze Motion**: Pure CSS multi-layer gradients, drifting ambient orbs, and an ambient breeze layer — plus gentle Ken Burns breathing for custom wallpapers, controllable anytime via the Customize drawer or Toolbar Popup and respectful of `prefers-reduced-motion` and `forced-colors`.
- **Custom Local Wallpaper**: Pick any local image; AirWall compresses it client-side via `<canvas>` (up to 1920×1080 WebP/JPEG) and saves it strictly inside `chrome.storage.local`.
- **Live Glassmorphism Sliders**: Tune **Backdrop Blur (4–40px)**, **Glass Opacity (25–90%)**, and **Background Dim (0–60%)** with instant live preview.
- **Focused Productivity Widgets**:
  - **Tabular Clock & Greeting**: Toggle 12/24-hour format, seconds, and localized greetings.
  - **IME-Safe Search Bar**: Switch between Google, Bing, DuckDuckGo, Baidu, and GitHub, navigate directly to typed URLs, and compose CJK text safely without premature Enter submission.
  - **Compact 8-Column Shortcuts Dock**: Symmetrically centered up to 8 cards per row; **automatically imports your Chrome Top Sites shortcuts on first install** (plus one-click optional Bookmarks Bar import), supports **live dynamic website favicons** (with 12-hour TTL revalidation, monogram fallback, and manual **Refresh Icons**), **smooth FLIP drag-and-drop & `Alt + Arrow` keyboard reordering**, and an on-demand `+ Add` pill that stays hidden at rest to keep the desktop pure.
  - **Today's Focus**: Lightweight single-line daily goal note with debounced auto-save.
- **Instant Cross-Surface Sync**: Changes made in the toolbar popup immediately sync to all open New Tab pages via `chrome.storage.onChanged`.

---

## Built-In Wallpaper Presets

| Preset ID | Name (EN) | Name (ZH) | Visual Palette | Accent (Light / Dark) |
| :--- | :--- | :--- | :--- | :--- |
| `ether-mist` | **Ether Mist** | 晴空微风 | Crisp sky blue, ice cyan & soft white mist | `#0369a1` / `#38bdf8` |
| `aurora-silk` | **Aurora Silk** | 极光轻纱 | Emerald teal, mint blue & subtle aurora violet | `#047857` / `#34d399` |
| `peach-cloud` | **Sunset Cloud** | 暮色云岚 | Soft peach, warm apricot & twilight rose | `#be185d` / `#f472b6` |
| `glacier-glass` | **Glacier Prism** | 冰川棱镜 | Cool silver slate, polar ice & deep indigo | `#1d4ed8` / `#60a5fa` |
| `forest-dew` | **Forest Dew** | 森氧晨露 | Fresh lime leaf, pine emerald & morning haze | `#15803d` / `#4ade80` |
| `obsidian-air` | **Obsidian Air** | 曜石微澜 | Minimal desaturated slate blue & deep obsidian | `#4338ca` / `#818cf8` |

---

## Installation (Developer Mode)

1. Clone this repository:
   ```zsh
   git clone git@github.com:Solleam/AirWall.git
   ```
2. Open Chrome and navigate to:
   ```text
   chrome://extensions/
   ```
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `AirWall` directory.
5. Pin **AirWall** from the extensions puzzle menu for instant access to the toolbar popup.

---

## Shortcuts & Tips

| Action | Description |
| :--- | :--- |
| `/` | Focus the search bar from anywhere on an idle New Tab page |
| `Enter` | Submit search or open a typed URL directly (IME composition safe) |
| Drag / `Alt + Arrow` | Reorder shortcut cards smoothly (`Esc` cancels mid-drag) |
| Hover dock / Customize | Reveal the on-demand `+ Add` shortcut pill without cluttering the desktop |
| Hover shortcut → `⋯` | Edit or delete an existing shortcut tile |
| `Esc` / Backdrop click | Dismiss the AirWall Studio drawer or Shortcut modal |
| Refresh Icons / Export / Reset | Re-fetch shortcut favicons or back up/restore `airwall-config.json` |

---

## Project Structure & Architecture

```text
AirWall/
├── LICENSE                       # GNU General Public License v3.0
├── NOTICE                        # Attribution & AirWall brand/icon rights notice
├── manifest.json                 # Chrome Extension Manifest V3 definition
├── _locales/
│   ├── en/messages.json          # English store & extension metadata
│   └── zh_CN/messages.json       # Simplified Chinese store & extension metadata
├── background/
│   └── service-worker.js         # Seeds default settings on first install
├── icons/
│   ├── icon-16.png               # Toolbar icon (16×16)
│   ├── icon-48.png               # Extension page icon (48×48)
│   └── icon-128.png              # Store & display icon (128×128)
├── shared/
│   ├── theme-boot.js             # Synchronous pre-paint color-scheme loader
│   ├── tokens.css                # light-dark() & glassmorphism design tokens
│   ├── i18n.js                   # Bilingual EN / zh-CN translation dictionary
│   ├── favicon.js                # Dynamic favicon resolution & 12h TTL cache
│   ├── shortcut-import.js        # First-install topSites & optional bookmark importer
│   └── presets.js                # Presets, storage sync, and URL sanitization
├── newtab/
│   ├── newtab.html               # New Tab markup, drawer & shortcut modal
│   ├── newtab.css                # Ambient orbs, frosted cards & drawer motion
│   └── newtab.js                 # Clock, IME-safe search, DnD shortcuts & settings
├── popup/
│   ├── popup.html                # Toolbar popup markup
│   ├── popup.css                 # Compact frosted popup styles
│   └── popup.js                  # Quick theme, preset, language & widget toggles
├── site/                         # Official bilingual website (airwall.solleam.com)
└── docs/
    └── images/                   # Localized EN & ZH screenshots for README
```

### State Synchronization Flow

```mermaid
flowchart LR
  SW["service-worker.js<br/>(onInstalled defaults)"] -->|Init| Store[("chrome.storage.local<br/>airwall_settings")]
  Popup["Toolbar Popup<br/>popup.js"] -->|saveSettings| Store
  NewTab["New Tab<br/>newtab.js"] -->|saveSettings| Store
  Store -->|chrome.storage.onChanged| NewTab
  Store -->|chrome.storage.onChanged| Popup
  Boot["shared/theme-boot.js<br/>(sync localStorage read)"] -->|Zero-FOUC paint| NewTab
  Boot -->|Zero-FOUC paint| Popup
```

---

## Privacy & Permissions

- **Minimal Permission**: Requests `"storage"`, `"favicon"`, and `"topSites"` in `manifest.json` (plus optional `"bookmarks"` requested only when you click **Import Bookmarks Bar**) — no `tabs`, `history`, or host content-script permissions.
- **100% Local Data**: All preferences, shortcuts, focus notes, and uploaded wallpapers stay strictly in your local browser storage.

---

## License & Brand Copyright

- **Source Code ([LICENSE](LICENSE))**: Licensed under the **GNU General Public License v3.0 (GPL-3.0)**. Any modified or derivative work you distribute **must remain open source under GPL-3.0**, **must retain the `LICENSE` and `NOTICE` files**, and **must clearly credit the original developer [Solleam](https://github.com/Solleam/AirWall)**.
- **Name & Icons ([NOTICE](NOTICE))**: Pursuant to GPL-3.0 Section 7(e), the **"AirWall"** name and official icon/logo artwork (`icons/icon-*.png`, `site/img/logo.png`, `site/favicon.png`) are copyrighted and reserved to **Solleam**. Public forks or derivative extensions must use their own distinct name and icons unless written permission is granted.
