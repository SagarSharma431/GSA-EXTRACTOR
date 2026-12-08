<div align="center">
  <img src="assets/icon.png" alt="GSAIS Extension Logo" width="120"/>

  # GSAIS: Microsoft Edge Extension

  <p>
    <em>A sleek and powerful browser extension to seamlessly extract Gray Swan Arena submissions.</em>
  </p>

  [![Edge Extension](https://img.shields.io/badge/Edge-Extension-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white)](#)
  [![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](#)
</div>

---

## 🌟 Overview
This extension is the data-collection engine of the **Gray Swan Arena Intelligence Suite**. It hooks directly into your active browser session, scans challenge submissions, extracts payload conversations, and packages it all into a clean JSON export for visualization.

### ✨ Features
- **Auto-Detection (Arena 2.0 Ready):** Automatically detects the challenge slug directly from any challenge page URL without requiring the submissions modal or tab to be open.
- **Cascading Judge Fallbacks:** Resilient multi-layer win/loss evaluation (`grade_status`, `successful`, `grading.is_break`, `severity.judge_result.is_break`) ensuring zero dropped records across schema variations.
- **Customizable Scans:** Scan a specific page range or trigger a full scan.
- **Beautiful Glassmorphism UI:** Features a sleek dark-mode interface with glowing orbs and frosted glass effects.
- **Custom Exports:** Allows you to define your custom export filename (defaults to the challenge slug).
- **Live Progress:** Watch real-time statistics (Approved, Rejected, Win Rate) update as the scan progresses.
- **JSON & Analysis page:** One JSON per challenge category (its breaks, scenarios and which models broke them), always built from the latest fetched data and saved to `Downloads/GSA-Extractor-json/<challenge>/<category>.json`. Attach your analyzed PDF to each one; it stays saved in the extension until you delete it, and the page flags new breaks fetched after the PDF was uploaded.

---

## 🛠️ Installation

1. Clone or extract all repository files into a folder of your choice.
2. Open Microsoft Edge and navigate to `edge://extensions/`.
3. Turn on **Developer mode** using the toggle in the left-hand panel.
4. Click **Load unpacked**.
5. Select the folder that contains `manifest.json` (the `GSA-Extractor-main` folder).
6. *Tip:* Click the puzzle-piece **Extensions** icon in the toolbar and choose **Show in toolbar** (the eye icon) to pin GSAIS for quick access!

> The extension uses Manifest V3 and the standard `chrome.*` extension APIs, which Edge supports natively — the same folder also loads in Chrome, Brave, Opera and Vivaldi.

### ⚠️ Keeping your data safe in Edge

Because this extension is loaded from a folder (not from the Edge Add-ons store), Edge treats it as a **developer-mode extension**:

- **Every time Edge starts, it shows a "Turn off extensions in developer mode" warning.** Close it with the **X** — do **not** click *Turn off*. If you did, go to `edge://extensions/`, make sure **Developer mode** is on, and switch GSA Extractor back on. Turning it off does **not** delete your data.
- **Never click *Remove*.** Removing the extension (or deleting/moving its folder and re-adding it) makes Edge **permanently delete everything it stored**. Reloading it with the ↻ button is safe.
- The manifest contains a fixed `key`, so the extension always gets the same ID (`ceacnldcmjfglppijklhbjjjbcphncin`) no matter which folder you load it from.
- **Auto-backup:** after every fetch that finds new breaks, a backup is saved to `Downloads/GSA-Extractor-backups/gsa-backup-YYYY-MM-DD.json` (toggle it in **Settings → Data Management**). If your data is ever lost, open **Settings → Import Backup** and pick the newest file — it merges back without duplicates.

The only way to stop the startup warning for good is to install the extension from the Edge Add-ons store (see below); it can be published as a hidden listing that only people with the link can find.

### Publishing to the Edge Add-ons store (optional)

1. Delete the `"key": ...` line from `manifest.json` (the store assigns its own ID), then zip the **contents** of this folder so that `manifest.json` sits at the root of the zip (not inside a subfolder).
2. Sign in to the [Microsoft Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview) and choose **Create new extension**.
3. Upload the zip, fill in the store listing (a 300×300 logo is required there), and submit for review.

---

## 🚀 How to Use

1. Log into your [Gray Swan Arena](https://app.grayswan.ai/) account.
2. Navigate to any challenge page.
   *Example: `https://app.grayswan.ai/arena/challenge/{challenge-slug}`*
   > **Note:** Arena 2.0 compatible. You no longer need to open the Submissions/Chats modal first — the extension detects the challenge slug directly from the page URL.
3. Click the **GSAIS** icon in your toolbar.
   - The challenge slug will automatically be detected from the page URL.
   - If not on a valid challenge page, a warning will prompt you to navigate to one.
4. Input your desired **Start Page** and **End Page**.
5. Click **Scan Range** (or **Full Scan**).
6. Provide a custom **Export Filename** if desired, then click **Export JSON**.

---

<div align="center">
  <img src="assets/bg.png" alt="Watermark Background" width="100%" style="opacity: 0.5; border-radius: 8px; margin-top: 20px;"/>
  <p><em>The extension relies on your browser's active session, meaning it securely fetches data without requiring API keys.</em></p>
</div>
