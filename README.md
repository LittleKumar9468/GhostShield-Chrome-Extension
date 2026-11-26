# 🛡️ GhostShield (Chrome Extension - Manifest V3)

A lightweight, zero-dependency Chrome extension built with Vanilla JavaScript for strict privacy, ad/tracker blocking, adult/scam protection, and hardware permission locking.

## ✨ Key Features
- **Network-Level Ad & Tracker Blocker:** Blocks ads, trackers, crypto-miners, strips URL tracking parameters (`utm_*`, `fbclid`, `gclid`), and upgrades HTTP to HTTPS via `declarativeNetRequest`.
- **Adult, Mirror & Scam Auto-Killer:** Instantly closes adult, gambling, and phishing tabs (including search queries and mirror domains) and deletes their history.
- **Floating Video & Popup Cleaner:** Removes sticky video players and promo banners while keeping web apps (WhatsApp Web, AI tools) intact.
- **Browser-Level Hardware Lock:** Toggleable block for Camera, Microphone, Location, Popups, and Notifications.
- **Privacy & Password Guard:** Anti-fingerprinting, clipboard hijack blocker, hidden password autofill trap blocker, and Google OAuth login tracker.
- **Auto-Wipe & Red Panic Button:** Clears site history, cookies, and storage on tab close, plus a 1-click emergency wipe and close-all-tabs button.

## 🛠️ Tech Stack
- **Manifest V3** (Chrome Extension APIs)
- **Vanilla JavaScript**, **HTML5**, **CSS3**
- Zero external frameworks or build tools

## 📁 Project Structure
- `manifest.json` — Extension permissions and Manifest V3 configuration
- `rules.json` — Network-level blocking, SafeSearch lock, and URL cleanup rules
- `background.js` — Service worker for tab killing, auto-wipe, hardware locks, and stats
- `content.js` — Page-level ad/floating cleaner, mirror site scanner, and JS shields
- `popup.html` & `popup.js` — Compact dark-mode dashboard with live stats and toggles

## 🚀 Installation (Local / Developer Mode)
1. Download or clone this repository.
2. Open Google Chrome and go to `chrome://extensions/`.
3. Turn **ON** **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the `GhostShield-Extension` folder.
5. Pin **GhostShield** from the extensions toolbar to access the dashboard.