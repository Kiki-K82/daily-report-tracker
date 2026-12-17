# 🏗️ Construction Daily Report Tracker (PWA)

A field-ready, offline-first Progressive Web App (PWA) for construction superintendents and project managers. Log daily site activity, dictate field notes hands-free with voice recognition, document job site photos with captions, and export clean PDF daily reports.

**Live app:** [app.k2ktechllc.com](https://app.k2ktechllc.com) · **Product page:** [k2ktechllc.com/daily-report-tracker](https://k2ktechllc.com/daily-report-tracker/) · by [K2K Tech LLC](https://k2ktechllc.com)

**Legal:** [Privacy Policy](https://k2ktechllc.com/privacy/) · [Terms of Service](https://k2ktechllc.com/terms/) (company-wide pages on the K2K Tech website, with a Daily Report Tracker section in the Privacy Policy)

![Daily Report Tracker dashboard](docs/dashboard.png)

## 🌟 Key Features

- **📱 Installable PWA** – Installs on iOS, Android, macOS, and Windows with its own app icon (a report page as a microphone, to show voice-first reporting for any field-work industry) and home-screen name ("Daily Reports"). Critical assets and icons are cached locally, so the app opens and runs in job site dead zones with no cell service.
- **🔄 Automatic Updates** – The app checks for a new version every time it comes back to the screen and every hour while it's open, then reloads itself once the new version has downloaded (usually within a few seconds). This also works for home-screen apps on iPhone, which are often paused instead of closed. New reports are protected by automatic drafts during the reload. The profile menu shows **Version:** with the date and time the current version was built, so it's easy to confirm a phone has the latest update.
- **🔐 Accounts & Login** – Email and password sign-up (Supabase Auth): after **Create Account**, a **6-digit confirmation code** is emailed and entered on a **Confirm your email** screen (with **Send a new code**), which signs the person in. New passwords (sign-up, reset, and Change Password) need at least 8 characters; existing users can still sign in with older 6-character passwords. Plus **Forgot password**: a **6-digit code** is emailed, entered in the app, and followed by a Set New Password screen. A code is used instead of a link because company email scanners often open links before the person does, which uses them up. Signed-in users can also **Change Password** from the profile menu (at least 8 characters; needs a connection). Users stay signed in on their device, and the sign-in check works offline. Row Level Security ensures each user can only see and change their own data.
- **☁️ Offline-First Cloud Sync** – Every change is saved on the device first, marked as unsent, and synced to Supabase automatically: when the app opens, a few seconds after each change, when the connection returns after a dead zone, and every 5 minutes (plus a **sync button** in the header). Changes from other devices are downloaded, the newest version wins, and unsent local edits are never overwritten. Deletions sync too.
- **🚪 Safe Sign-Out** – Signing out sends any unsent changes first, warns if something couldn't be sent, then clears the device so the next person can't see the previous user's reports. Data returns automatically on the next sign-in. The app also remembers which user the data on the device belongs to (`owner` in the `meta` table): if a **different user** signs in without a sign-out first (for example after a session expired), the old data is cleared and the app reloads once before syncing, so one user's data can never show up or upload in another account (`ensureLocalOwner()` and `clearLocalData()` in `sync.js`).
- **🗑️ Delete My Account** – At the bottom of **Edit Profile**, users can permanently delete their account after typing "delete" (any capitalization) to confirm; the button stays gray until then and turns red when ready. A secure server function removes all their photos, reports, projects, profile, and login from the cloud, then the app clears the device and returns to the sign-in screen. The app suggests downloading project PDFs first. (Required by the Apple App Store and Google Play.)
- **💾 Offline Storage with IndexedDB** – Profiles, reports, and photos are stored on the device in IndexedDB (via Dexie.js), so the app works fully without signal. The app only confirms a save after the data is actually stored.
- **🖼️ Cloud Photo Storage** – Photos are uploaded once to a private Supabase Storage bucket (one folder per user, protected by a security policy) and downloaded only on devices that don't have them yet. Reports in the cloud store just each photo's ID, caption, and location. Removing a photo, deleting a report, or deleting a project also deletes the photo files from Storage.
- **🆕 Clean Start for New Users** – New accounts start empty: the profile menu shows "Welcome!" with a **Set Up Profile** option, and the dashboard shows an **Add your first project** screen.
- **👤 Required Profile** – A teal **Set up your profile** card appears at the top of the dashboard until the user's **name and company** are filled in, since both appear on every report. Until then, **Add Project** and new reports open Edit Profile with a reminder instead (opening existing reports still works). The check waits for the first sync, so existing users on a new device aren't asked again. Users who already had reports without a profile see the card on their next visit. Old sample data is removed automatically from devices (only if it was never edited or synced).
- **✉️ Invite-Only Testing** – Public sign-ups are turned off until launch: **"Allow new users to sign up"** is off in Supabase, and `SIGNUPS_OPEN = false` at the top of `AuthScreen.jsx` hides the **Create an account** link. At launch, turn both on (and push). Until then, testers are added from **Authentication → Users → Add user → Create new user** with a temporary password and **Auto Confirm User** checked; they sign in, then set their own password with **Change Password** in the profile menu. (Invite links also work, but company email scanners can use them up.)
- **📧 Branded App Emails** – Sign-in emails are sent from **Daily Report Tracker &lt;noreply@k2ktechllc.com&gt;** through Resend (custom SMTP in Supabase), with SPF, DKIM, and DMARC set up on the K2K Tech domain for better delivery.
- **🗂️ Project Management** – Add, edit, and delete projects (name, code, location, and optional start and end dates, which appear on the report when filled in). The newest project appears as the first tab and opens by default. Deleting a project also deletes its reports, after a confirmation warning. Deleting the last project returns to the "Add your first project" screen.
- **🗄️ Project Archiving** – Finished projects can be **archived** from the Edit Project window: they disappear from the tabs but their reports and photos stay safe in the cloud. An **Archived (n)** link next to + Add Project opens the archived list, where each project can be **restored**, or saved with **Download PDF** as one combined PDF (every report with photos, oldest first, each starting on a new page, with page numbers through the whole file). **Delete Project** only appears after the PDF has been saved, so a project is never removed without a copy, and deleting it removes the project, its reports, and its photos from the app and the cloud. After a year in the archive, a yellow reminder on the dashboard asks the user to download and delete it, every time the app opens, until it's done (nothing is deleted automatically).
- **📅 Smart Report Defaults** – New reports open with today's date (with a calendar picker to change it) and the current local weather, fetched automatically from your location. Both can be edited manually.
- **🎙️ AI Voice Dictation** – Tap **Record**, speak, and tap **Stop**. The recording is transcribed by OpenAI (`gpt-4o-mini-transcribe`) through a Supabase Edge Function, with a built-in list of construction terms (FF&E, RFI, MEP, punch list, and more) to improve spelling of site language. Works on iPhone (Safari) as well as Chrome and Edge. The OpenAI key stays on the server and is never exposed to the app, and only signed-in users can use the function.
- **✅ AI Consent** – Before the first recording, a window explains that voice notes are sent to OpenAI to be turned into text, and asks the user to **Agree & Record** or say **No thanks** (they can always type notes instead). Consent is saved to the user's profile in the cloud (`ai_consent_at`), so it's asked once per account and kept as a record of when they agreed. It can be turned off anytime under **AI voice notes** in **Edit Profile**, and they'll be asked again on their next recording. (Required by Apple guideline 5.1.2 for sharing data with third-party AI.)
- **⏱️ Recording Limit** – While recording, a timer shows the length (e.g. "2:35 / 10:00"). In the last minute it turns yellow with a countdown, and at **10 minutes** the recording stops by itself and is transcribed as usual, so a forgotten recording can't run on (or run up AI costs). Leaving the form, including with the browser's Back button, always turns the microphone off. The limit is `MAX_RECORDING_SECONDS` at the top of `App.jsx`.
- **✨ AI Cleanup** – Each transcript is tidied by an OpenAI text model (`gpt-4o-mini`) into short, professional bullet points: one fact per bullet, counts written as digits ("six people" → "6 people"), part and lot numbers kept exactly as spoken, misheard terms fixed from context (e.g. "epiphany" → "FF&E"), filler and side conversations removed, and every number, name, and location kept exactly. If cleanup fails, the plain transcript is used instead.
- **📑 Report Sections** – When you split your notes into sections while dictating (for example "in mechanical…, in electrical…", or naming the sections up front), the AI gives each section its own heading with its bullets underneath. Headings appear in bold in the report preview and the PDF, and work for offline voice notes too. Passing mentions of a trade, area, or floor don't create headings, and notes without sections stay as plain bullets. You can also type a heading yourself: any line that doesn't start with "•" and ends with ":" (e.g. "Plumbing:") is shown as a heading.
- **⌨️ Smart Bullets** – In the notes box, pressing **Enter** starts a new bullet automatically, and tapping into an empty box starts the first one, so typed additions match dictated ones. **Shift + Enter** makes a plain new line.
- **📝 Automatic Drafts** – New reports save themselves while you work: about 1.5 seconds after each change, the title, notes, and photos are saved on the phone (with or without signal) and synced to the cloud, and a green "Draft saved on this phone" line shows the time. If the phone closes the app in the background, nothing is lost. Unfinished reports appear at the top of the list with a yellow **DRAFT** label and the time they were last saved; tapping one opens it right where you left off. **Back** and **Cancel** keep the draft (delete it with the trash can if it isn't needed). Tapping **Save Report** finishes the report and removes the label. A draft is only created once there is something to keep (notes, photos, or a waiting voice note), and photos already uploaded are never uploaded again. Editing a finished report works as before.
- **↩️ Browser Back Button** – Opening a report or the report form adds a step to the browser's history, so the browser's **Back** button moves back through the app's screens (form → report → dashboard) instead of leaving the app. After saving, Back goes to the dashboard rather than into the finished form. If Back is pressed while a draft is still waiting to save, it's saved on the way out.
- **⚖️ Privacy & Terms Links** – The sign-in screen says "By signing in, you agree to our Terms of Service and Privacy Policy" with links, the profile menu links to both (above the Version line), and the AI consent window has a **Learn more** link to the Daily Report Tracker section of the Privacy Policy. Links open in a new tab, so the app stays open. (Apple requires the privacy policy to be reachable inside the app.)
- **🎁 Free Trial** – New accounts get **3 projects and 10 finished reports in total** (drafts don't count). A counter on the dashboard shows "7 of 10 free reports left" with a **Subscribe – $25/month** link (on the website and Android; the iPhone app shows "then $25/month" until Apple in-app purchases are added). The count is for the account's lifetime: deleting a report doesn't give it back. When the trial is used up, the account becomes **read-only**: reports can still be opened, exported as PDFs, and shared, projects can be archived, downloaded as one PDF, and deleted, and the account can be deleted, but editing, drafts, new reports, voice notes, and new projects stop, with a **Subscribe – $25/month** button (in the iPhone app, a message to contact support@k2ktechllc.com). The rules are also enforced **in Supabase**, so a modified app can't get around them.
- **🏷️ PDF Branding** – Every page of every PDF has a small footer: "Created with **Daily Report Tracker** by K2K Tech LLC · k2ktechllc.com" on the left (the app name links to the product page) and "Page X of Y" on the right.
- **📡 Offline Voice Notes** – With no signal (or too weak a signal to reach the server), recordings are saved on the device and the form shows how many are waiting. A note under the notes box explains that the text won't appear until the phone is back online and that **Save Report** must be tapped. Leaving a new, unsaved report with waiting notes shows a warning so they aren't lost. Once the phone is back online, waiting notes are transcribed automatically, added to their report in the order they were recorded, and synced to the cloud.
- **📸 Photo Documentation & Labeling** – Add photos from the camera or device storage, store them offline, and attach trade or location captions. Photos are automatically resized (max 1600px) and compressed to JPEG before saving, typically about 15–20× smaller (e.g., 2.7 MB → 159 KB). iPhone HEIC photos are converted automatically, so they also work in Windows browsers. In the report, photos are shown in full without cropping.
- **📄 PDF Export** – The app builds the **Daily Report** PDF itself with jsPDF (no browser printing), so it looks identical on iPhone, Android, Chrome, and Edge, and works in the installed home-screen app. Pages after the first repeat a header with the project name and report date, every page shows "Page X of Y", photos appear in rows of 3 and are never split across pages, and photos are resized for the PDF to keep files small (about 1 MB for a report with 10 photos). On phones, **Export PDF Report** opens the Share menu (Mail, Messages, Files); on laptops it downloads the file. Files are named `Daily Report - Project - Date.pdf`. After saving, the report opens straight to the preview, with an **Edit Report** button for quick fixes.
- **🧭 Simple Dashboard** – A clean header with a **sync** icon (spins while syncing) and a round **profile button** with the user's initials, which opens a menu with **Edit Profile** and **Sign Out**. A yellow **No signal** banner appears on every screen when the phone is offline and shows how many reports are saved on the phone, waiting to sync. A small **+ Add Project** link sits above the project tabs. Tabs are narrower on phones (about 2½ visible, swipe for more), long names are cut off with "…", and the full name shows on hover. The project name is smaller and wraps neatly next to the project code. A large **Add New Report** button floats at the bottom of the screen and stays in place while scrolling.
- **📋 Clean Report List** – Each report shows only its full title (wrapping to two lines if needed) with the date below, plus large Edit and Delete buttons, so the report history is easy to scan on a phone. Search still finds reports by their note text.
- **👓 Readable on Phones** – Larger, darker text on phones for report previews, field notes, and form fields, tested with users of different ages. Form text is 16px, which also stops iPhones from auto-zooming when a field is tapped.
- **⚡ Responsive, High-Contrast UI** – Built with React 19, Vite, and Tailwind CSS v4, with high contrast for outdoor visibility.

## 🛠️ Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | React 19 + Vite |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Offline Storage | IndexedDB via Dexie.js |
| Backend & Auth | Supabase (Postgres, Auth, Row Level Security, Storage) via `@supabase/supabase-js` |
| Hosting | Netlify (auto-deploys from GitHub `main`), custom domain `app.k2ktechllc.com` |
| PWA / Offline | vite-plugin-pwa (service worker) |
| Weather | Open-Meteo API (free, no API key) + browser Geolocation |
| Photo Processing | Browser Canvas API (resize & compress) + heic2any (HEIC → JPEG) |
| Speech-to-Text | Browser `MediaRecorder` + OpenAI transcription API via Supabase Edge Function (`transcribe`) |
| PDF Export | jsPDF (built in the app, loaded only when exporting) + Web Share API on phones |

## 📁 Project Structure

```
daily-report-tracker/
├── docs/                  # README screenshots
├── public/
│   ├── favicon.svg            # App icon (browser tab, app header & login screen)
│   ├── apple-touch-icon.png   # iPhone/iPad home-screen icon (180×180)
│   ├── pwa-192x192.png        # Android home-screen icon
│   ├── pwa-512x512.png        # Android splash screen / large icon
│   ├── maskable-512x512.png   # Android icon for circle/rounded crops
│   ├── .well-known/assetlinks.json  # Proves the Android app belongs to this site (full screen, no address bar)
│   └── icons.svg
├── src/
│   ├── App.jsx            # Main component, views & state management
│   ├── AuthScreen.jsx     # Sign-in, create-account, forgot & set-new-password screens
│   ├── db.js              # IndexedDB database setup (Dexie.js)
│   ├── supabase.js        # Supabase connection
│   ├── sync.js            # Offline-first cloud sync (send & receive)
│   ├── voiceQueue.js      # Offline voice notes: transcribe when back online
│   ├── pdf.js             # Builds the Daily Report PDF (jsPDF)
│   ├── main.jsx           # Application entry point (and automatic update checks)
│   └── index.css          # Tailwind directives & @media print styles
├── supabase/functions/    # Backup copies of the Edge Functions (deployed in the Supabase dashboard)
│   ├── transcribe/index.ts      # Voice note → transcript → clean bullets and section headings
│   ├── delete-account/index.ts  # Deletes the signed-in user's account and all their data
│   ├── create-checkout-session/index.ts  # Opens Stripe Checkout ($25/month)
│   ├── stripe-webhook/index.ts           # Turns the paid plan on/off from Stripe's messages
│   └── create-portal-session/index.ts    # Opens Stripe's "manage subscription" page
├── assets/                # Source icon and splash images for the iPhone app
├── ios/                   # iPhone app project (Capacitor; built in the cloud by Codemagic)
├── capacitor.config.json  # Capacitor settings (app ID, web folder)
├── codemagic.yaml         # Cloud build recipe for the iPhone simulator test build
├── .env.local             # Supabase settings (not committed to Git)
├── vite.config.js         # Vite config with Tailwind CSS v4 & PWA plugin
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js v18 or later
- Google Chrome or Microsoft Edge (recommended for voice dictation)

### Installation

```bash
git clone https://github.com/Kiki-K82/daily-report-tracker.git
cd daily-report-tracker
npm install
```

### Supabase Settings

Create a file named `.env.local` in the project folder (next to `package.json`) with your Supabase project's URL and **publishable** key:

```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

- Use the base URL only (no `/rest/v1/` at the end).
- Never use the **secret** key in this app.
- `.env.local` is excluded from Git. For the live site, add the same two variables in **Netlify → Project configuration → Environment variables** (not marked as secret).

### Custom Domain (app.k2ktechllc.com)

The app is served at **https://app.k2ktechllc.com** (the old `daily-report-tracker.netlify.app` address forwards there).

1. **Netlify → Domain management → Add a domain** → `app.k2ktechllc.com`. Because the domain is registered elsewhere, Netlify first asked for a **TXT record** to prove ownership (added in Cloudflare with the Host and Value Netlify showed).
2. **Cloudflare → DNS → Records**: CNAME, name `app`, target `daily-report-tracker.netlify.app`, **DNS only** (gray cloud). If it's proxied (orange), Netlify can't issue its certificate.
3. Netlify issued the free **HTTPS certificate** (Let's Encrypt) once the record was visible. Until then, the browser shows a "not private / ERR_CERT_COMMON_NAME_INVALID" warning; that's expected and goes away on its own (it took about an hour). Netlify made the new address the **primary domain** automatically.
4. **Supabase → Authentication → URL Configuration**: Site URL `https://app.k2ktechllc.com`; Redirect URLs `https://app.k2ktechllc.com/**`, `https://daily-report-tracker.netlify.app/**`, and `http://localhost:5173`.

**Moving users to the new address:** each web address keeps its own saved data and login in the browser, so users open the old app once with signal and tap **sync**, delete the old home-screen icon (if any), then sign in at app.k2ktechllc.com and add it to the home screen again. Their projects and reports come back from the cloud.

**"Powered by Netlify" badge:** Netlify shows this badge on new free-plan projects. It's switched off for both projects (app and website) in **Project configuration → General → Powered by Netlify badge**, which is allowed on the free plan and needs no deploy.

### Android App (Google Play, Trusted Web Activity)

The Android app is a **Trusted Web Activity (TWA)**: a small Android wrapper, made with **PWABuilder** (www.pwabuilder.com → Package For Stores → Android), that opens app.k2ktechllc.com full screen. App updates arrive through the website as usual; a new Play release is only needed to change the wrapper itself (name, icon, version).

- **Package ID:** `com.k2ktechllc.dailyreporttracker` (permanent once published). App name "Daily Report Tracker", launcher name "Daily Reports", version 1.0.0 (code 1).
- **Files from PWABuilder:** `.aab` (upload to Google Play), `.apk` (for testing), `assetlinks.json`, and the **signing key** (`signing.keystore` + `signing-key-info`). The signing key and its passwords are kept outside the project with a backup, and are **never committed to Git**; every future update must be signed with the same key.
- **assetlinks.json** is in `public/.well-known/` and is served at `https://app.k2ktechllc.com/.well-known/assetlinks.json`. It proves the app and site belong together, so Android hides the address bar. After the first upload, Google Play re-signs the app with its own key: add the **SHA-256 fingerprint** from **Play Console → App integrity** as a second entry in `sha256_cert_fingerprints`, then push.
- The service worker skips `/.well-known/` (`navigateFallbackDenylist` in `vite.config.js`), so those files open normally in the browser.
- **Manifest:** `id`, `start_url`, and `scope` are all `/`, `orientation` is `any`, and `categories` are business and productivity (all in `vite.config.js`).
- **Testing without an Android phone:** Android Studio's emulator (Virtual Device Manager → Pixel 8, Google Play image). Drag the `.apk` onto the phone window to install. Turn on **⋯ → Microphone → Virtual microphone uses host audio input** for voice notes, and take a picture with the emulator's Camera app to test photos. Tested Dec 15, 2026: full screen with no address bar; sign-in, recording, photos, weather, and PDF sharing all work.

### iPhone App (App Store, Capacitor)

The iPhone app is built with **Capacitor**, which packs the built web app (`dist`) **inside** a real iOS app, so it opens offline and is safer for Apple review than a wrapped website. Web changes reach the iPhone app only with a new App Store release (each release goes through Apple review).

- **Branch:** all iPhone work is on the **`ios`** branch until it's merged into `main`. Netlify deploys only `main` (**Branch deploys: Deploy only the production branch**), so pushing `ios` uses no credits.
- **App ID:** `com.k2ktechllc.dailyreporttracker` (same as Android), in `capacitor.config.json` (`webDir: dist`).
- **Setup on Windows:** `npm install @capacitor/core @capacitor/ios`, `npm install -D @capacitor/cli`, `npx cap init`, `npx cap add ios`. Capacitor uses Swift Package Manager (no CocoaPods). `npx cap add ios` / `npx cap sync ios` create symlinks, which need **Windows Developer Mode** (Settings → System → Advanced → For developers). The `ios/App/CapApp-SPM/symlinks/` folder is in `.gitignore`; the cloud Mac recreates it.
- **Permission messages:** `ios/App/App/Info.plist` has the texts Apple shows in the "Allow access?" pop-ups for the microphone, camera, photo library, and location (`NS...UsageDescription`).
- **Icon and splash:** source images in `assets/` (`icon-only.png` 1024×1024 with no transparency, `splash.png` and `splash-dark.png` 2732×2732), made from `public/favicon.svg`. `npx @capacitor/assets generate --ios` creates every size.
- **No web updater in the app:** `src/main.jsx` registers the service worker only when `!Capacitor.isNativePlatform()`; the website and the Android app still update automatically.
- **Notch and home bar:** `index.html` uses `viewport-fit=cover`; the header has `pt-[env(safe-area-inset-top)]`, a fixed teal strip sits behind the clock/battery area, and the Add New Report button uses `bottom-[calc(1.25rem+env(safe-area-inset-bottom))]`. All these values are 0 on the website and Android, so nothing changes there.
- **Cloud build (no Mac needed):** **Codemagic** (signed in with GitHub, access to this repository only) runs `codemagic.yaml` on the `ios` branch: workflow **iPhone simulator test build** (Node 24, latest Xcode) runs `npm ci`, `npm run build`, `npx cap sync ios`, then builds an unsigned simulator app and saves `DailyReportTracker-simulator.zip` under **Artifacts**. The Supabase settings (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) are saved in Codemagic's **Environment variables** in a group named `supabase`, because `.env.local` isn't on GitHub.
- **Testing without an iPhone:** upload the zip to **Appetize** (appetize.io, signed up with admin@k2ktechllc.com; the free plan allows short sessions and a limited number of minutes a month). Tested Dec 16, 2026: sign-in, reports, the PDF share sheet (Save to Files, Print, Markup), Terms/Privacy links (open in Safari with "◀ Daily Reports" to return), and the notch/home-bar fixes. The microphone and camera will be tested on a real iPhone through TestFlight.
- **Still to do (needs the Apple Developer account):** signing, a TestFlight build, real-iPhone testing, Apple in-app purchases, then App Store submission.

### Company Email (Cloudflare Email Routing)

**admin@k2ktechllc.com** (used for the Apple Developer account) and **support@k2ktechllc.com** forward to the owner's inbox through Cloudflare's free **Email Routing** (Cloudflare → k2ktechllc.com → Email → Email Routing). Activating it added 3 MX records and two TXT records (`v=spf1...` and a Cloudflare `v=DKIM1` key) for the main domain; these don't conflict with Resend's records on `send`/`rsend`.

> Order matters in Cloudflare: first add and verify the **destination address** (your inbox), then create the **routing rule** (email pattern → Send to an email → destination). This only receives mail; replying *from* these addresses would need a separate setup.

### Email Sending (Resend + Cloudflare)

The domain **k2ktechllc.com** is registered at Cloudflare (WHOIS redaction and auto-renew on). App emails are sent through **Resend**:

1. **Resend → Domains → Add Domain** → `k2ktechllc.com` (US East). Resend added its DNS records to Cloudflare automatically: `send` and `rsend` (CNAME) and `resend._domainkey` (TXT). All must be **DNS only** (gray cloud), not proxied.
2. A DMARC record was added in Cloudflare: TXT, name `_dmarc`, content `v=DMARC1; p=none;`.
3. **Resend → API Keys** → a key with **Sending access** for `k2ktechllc.com` (never share it or put it in the app).
4. **Supabase → Authentication → Emails → SMTP Settings** → custom SMTP on: sender `noreply@k2ktechllc.com`, name `Daily Report Tracker`, host `smtp.resend.com`, port `465`, username `resend`, password = the Resend API key.
5. **Reset password template** (Supabase → Authentication → Emails → Templates): subject "Your Daily Report Tracker reset code", body shows `{{ .Token }}` with no link (a scanner opening a link would also use up the code). **Email OTP Length** is set to 6 under **Authentication → Sign In / Providers → Email**.
6. **Confirm sign up template**: subject "Your Daily Report Tracker confirmation code", body shows `{{ .Token }}` (no link), for the same reason. The app verifies it with `verifyOtp({ type: "email" })`.

> Tip: in Supabase's template editor, click inside the body and press Enter once if the fields don't respond.

### Voice Dictation (Supabase Edge Function)

The `transcribe` Edge Function is created in the Supabase dashboard (**Edge Functions → Deploy a new function → Via Editor**). Name it `transcribe` *before* the first save, since the first name becomes its web address. Keep **Verify JWT** on so only signed-in users can call it.

Store the OpenAI API key under **Edge Functions → Secrets** as `OPENAI_API_KEY`. Never put this key in the app, `.env.local`, or Netlify. Use a low spending limit and keep auto-recharge off while testing.

To improve recognition of site terms, edit the `CONSTRUCTION_TERMS` list in the function and redeploy. The cleanup rules are in `CLEANUP_INSTRUCTIONS`, written in plain English, and can be adjusted the same way. A backup copy of the function's code is kept in `supabase/functions/transcribe/index.ts`. Update it whenever the function is changed in Supabase.

### Free Trial Rules (Supabase)

Created in the SQL Editor:

- **`user_plans`** (`user_id`, `plan` = `tester` or `active`): who has unlimited use. Everyone else is on the free trial. Users can read their own row but can't change it; plans are set from the dashboard. All accounts that existed when the trial was added were marked `tester`. To give someone unlimited use (for example a new tester), add a row with their user ID and `tester`.
- **`report_usage`** (`user_id`, `report_id`, `created_at`): every report a **trial** user has finished (only the ID and date). Kept when a report is deleted, so the count is lifetime; removed automatically when the account is deleted. Not recorded for testers or paying users.
- **Triggers:** `enforce_trial_reports` (on `reports`: after 10 finished reports, any new or changed report is refused) and `enforce_trial_projects` (on `projects`: no 4th project, and no new projects after the trial ends). Both skip users in `user_plans`.
- **In the app:** `TRIAL_REPORTS = 10` and `TRIAL_PROJECTS = 3` in `App.jsx` drive the counter and hide the buttons. `fetchTrialStatus()` in `sync.js` reads the plan and usage after every sync and saves them on the phone (`meta` table) so the limits also work offline.

> To test, temporarily set `TRIAL_REPORTS = 2` and use a new test user (not in `user_plans`); set it back to 10 afterward.

### Payments (Stripe)

Subscriptions on the website are paid through **Stripe Checkout**: the card is entered on Stripe's own page, never in the app. Everything below is currently in Stripe's **sandbox (test mode)**; going live needs the business bank account (Stripe → Set up payments), then live keys and the same setup in live mode.

- **Product:** "Daily Report Tracker", $25/month (recurring). Team pricing ($20 per user for 3+) comes later.
- **Supabase secrets (Edge Functions → Secrets):** `STRIPE_SECRET_KEY` (`sk_test_...`, never in the app or chat), `STRIPE_PRICE_ID` (the price's `price_...` ID), and `STRIPE_WEBHOOK_SECRET` (`whsec_...`).
- **`create-checkout-session`** (Verify JWT on): checks who is signed in and asks Stripe for a checkout page with their user ID (`client_reference_id`). Returns to `/?checkout=success` or `/?checkout=cancel` on the app (or `http://localhost:5173` while testing).
- **`stripe-webhook`** (Verify JWT **off**; Stripe's signature is checked instead): Stripe sends it `checkout.session.completed` (adds or updates the user's `user_plans` row as `active` with `stripe_customer_id` and `stripe_subscription_id`), and `customer.subscription.updated` / `customer.subscription.deleted` (removes the `active` row when the subscription ends, is canceled, or goes unpaid). Testers are never downgraded or removed. Set up in Stripe under **Developers → Webhooks** (event destination) with the function's URL.
- **`create-portal-session`** (Verify JWT on): opens Stripe's **customer portal**, where subscribers cancel (at the end of the billing period) or update their card. Turned on in Stripe under **Settings → Billing → Customer portal**.
- **In the app:** `handleSubscribe` and `handleManageSubscription` in `App.jsx` call those functions and go to Stripe's page. **Manage subscription** appears in the profile menu for users with a Stripe subscription (`subscribed` from `fetchTrialStatus()` in `sync.js`). After checkout, the app shows a thank-you message and refreshes the plan a few seconds later. Both buttons are hidden in the iPhone app (`Capacitor.isNativePlatform()`), because Apple requires its own in-app purchases there.
- **Testing:** use a trial user (not in `user_plans`) and Stripe's test card **4242 4242 4242 4242** with any future date, CVC, and ZIP. Tested Dec 17, 2026: subscribe → full access; cancel in the portal → "Access ends" at the end of the period; canceled immediately in the Stripe dashboard → the row is removed and the trial banner returns.
- **Before the Google Play release:** Google also requires its own billing for subscriptions inside Android apps, so the Stripe button must be hidden in the Android app too.
- **Before going live:** decide which payment methods to offer (Stripe turns on Cash App, Klarna, and bank by default), and confirm with Cloudflare that Stripe Checkout is fine with the domain on Cloudflare's free plan.

### Delete Account (Supabase Edge Function)

The `delete-account` Edge Function is created the same way (named `delete-account` before the first save, **Verify JWT** on). It reads who is calling from their own sign-in, so it can only delete that person's account. It uses Supabase's admin key from the built-in `SUPABASE_SECRET_KEYS` secret (the `default` key), which exists only on the server; the older `SUPABASE_SERVICE_ROLE_KEY` is deprecated and isn't used. Backup copy: `supabase/functions/delete-account/index.ts`.

> Always test account deletion with a test user (**Authentication → Users → Add user**, Auto Confirm on), never a real account.

Then start the app:

```bash
npm run dev
```

Open http://localhost:5173/ in your browser.

> ⚠️ **Note:** Test in a regular Chrome or Edge window, not an embedded IDE preview (such as VS Code's built-in browser), so microphone, location, and storage permissions work correctly.

### Inspecting Stored Data

Press **F12 → Application → IndexedDB → DailyReportTrackerDB** to see the `reports`, `profile`, `projects`, `deletions`, and `meta` tables. Records with `dirty: 1` haven't been sent to the cloud yet. Use **Refresh database** to update the view (never **Delete database**).

Cloud data is in the Supabase dashboard under **Table Editor** (`projects`, `reports`, `profiles`). Photo files are under **Storage → photos**, organized as `user-id/report-id/photo-id.jpg`.

**Checking old archived projects:** to see which users are leaving archived projects in the app for more than a year, run this in **Supabase → SQL Editor** (saved as a snippet):

```sql
-- Archived projects older than a year, per user
select u.email, count(*) as overdue_archived
from projects p
join auth.users u on u.id = p.user_id
where p.archived_at < now() - interval '1 year'
group by u.email
order by overdue_archived desc;
```

If this list keeps growing, the next step is automatic removal after a grace period (which needs to be stated in the terms of service first).

**Testing sync on one laptop:** An InPrivate/Incognito window has its own storage, so it acts like a second device. Sign in with the same account in both windows.

## 📱 Testing on Your Phone

**Phone view in the browser:** Press **F12**, then **Ctrl + Shift + M**, and choose a phone from the **Dimensions** dropdown.

**On a real phone:** With the phone and laptop on the same Wi-Fi, start the server with:

```bash
npm run dev -- --host
```

Then open the **Network** address shown in the terminal (e.g., `http://192.168.1.25:5173/`) in the phone's browser.

> ⚠️ **Note:** The microphone and automatic weather usually won't work this way, because phones only allow them on secure (https) sites. Layout and text sizes are accurate.

## 📲 Testing Offline Mode

Service workers only run in a production build:

```bash
npm run build
npm run preview
```

1. Open the preview URL (usually http://localhost:4173/).
2. Press **F12** to open Developer Tools.
3. In the **Network** tab, set throttling to **Offline** (or check **Offline** under **Application → Service Workers**), then refresh the page. A yellow **No signal** banner appears under the header.

## 📝 Usage Guide

1. **Sign In** – Accept your invite email and set a password (or sign in if you already have an account). Forgot it? Tap **Forgot password?**, enter your email, and type the 6-digit code from the email (check spam the first time). To change your password while signed in, open the profile menu and tap **Change Password**.
2. **Profile Setup** – Tap **Set Up Profile** on the teal card at the top of the dashboard (or in the profile menu) and enter your name and company (required) and role. They appear on your reports. Projects and reports can be added once this is done.
3. **Projects** – Tap **+ Add Project** above the tabs to create a project, optionally with start and end dates (for sequenced projects, use the current sequence's dates). Use the **pencil** next to the project code to edit, archive, or delete it. When a project is finished, **Archive** it; later, open **Archived**, tap **Download PDF** to keep a full copy, then **Delete Project** to free up space.
4. **Create a Daily Report** – Select a project tab and tap the **Add New Report** button at the bottom of the screen. Your work saves itself as a draft, so you can move between areas and come back to it from the list. Today's date and local weather fill in automatically (allow location access when prompted); change either if needed.
5. **Voice Dictation** – Tap **Record** (the first time, agree to the AI notice), speak your field observations naturally, then tap **Stop**. Each recording can be up to 10 minutes; for longer notes, record in parts. The AI turns them into clean bullet points. To add something by hand, tap at the end and press **Enter** for a new bullet. No signal? The note is saved and added automatically once you're back online. Just save the report as usual. Working in sections (e.g. Mechanical, Electrical)? Say the section name before its notes, and each one gets its own heading.
6. **Photos** – Click **+ Add Site Photo**, then add a caption (e.g., "Foundation Pour – Grid C4").
7. **Save & Export** – Click **Save Report**. The finished report opens immediately. Click **Export PDF Report**: on a phone, choose Mail, Messages, or Files from the Share menu (if the button changes to **Share PDF**, tap it once more); on a laptop, the PDF downloads. Use **Edit Report** to make changes.
8. **Sync** – Happens automatically. Tap the **sync icon** at the top right to sync immediately. With no signal, a yellow banner shows how many reports are waiting. Sign in on another device to see the same reports.
9. **Sign Out** – Tap the profile button, then **Sign Out**. It sends unsent changes, then clears the device. Your data stays in the cloud.
10. **Delete Account** – In **Edit Profile**, type "delete" and tap **Delete my account** to permanently remove your account and all your data. Download any project PDFs you want to keep first.

![Daily report view](docs/reportpage.png)

## ⚠️ Known Limitations

- **Free trial offline:** the app counts finished reports on the phone, so the limit works without signal. If a trial account somehow saved changes after its trial ended (for example on an old app version), Supabase refuses them when syncing and sync shows an error until they're removed.
- **Old address:** Home-screen apps installed from `daily-report-tracker.netlify.app` keep working from their saved copy but no longer receive updates; users need to move to app.k2ktechllc.com once (see **Custom Domain**).
- **Updating from older versions:** Phones that installed the app before automatic updates were added (Nov 20, 2026) need one manual update: open the app with signal and tap the sync icon, delete the home-screen icon, delete the netlify.app website data in Settings → Safari → Advanced → Website Data, then open the site in Safari, sign in, and add it to the home screen again. After that, updates arrive on their own.
- **Reload during an update:** Unsaved changes to a *finished* report being edited at the exact moment an update reloads the app can be lost (new reports and drafts are saved automatically).
- **Older photos:** Reports synced before photo storage was added keep their images inside the report's cloud record. They move to Storage automatically the next time the report is edited and saved.
- **PDF fonts:** The PDF uses a standard built-in font, so a few special characters outside Western European languages (for example "č", "ć", "đ") may not display correctly.
- **Email delivery:** The K2K Tech domain is new, so the first emails may land in spam (seen with Outlook). Marking them "Not junk" helps, and delivery usually improves over a few weeks as the domain builds a sending history.
- **Voice dictation:** Accuracy depends on how clearly terms are spoken; the AI cleanup fixes many misheard terms from context, but supers should still review the bullets before saving. Background conversations on a noisy site may be picked up. Holding the phone close or using earbuds with a mic helps.
- **Offline voice notes:** Notes recorded in a report that is never saved (form cancelled) are discarded after 7 days.
- **Weather:** Automatic weather requires location permission and an internet connection. Offline, the field stays blank for manual entry.

## 🗺️ Roadmap

- [x] Move storage to IndexedDB (Dexie.js) for larger, more reliable offline storage
- [x] Default to today's date with a calendar picker, and auto-fill local weather
- [x] Open the saved report directly after saving
- [x] Add, edit, and delete projects (newest project first)
- [x] Larger, higher-contrast text for phone readability
- [x] Compress photos before saving to reduce storage use (with HEIC support)
- [x] Data export/import backup (temporary, for testing; removed once cloud sync was added)
- [x] Accounts and login with Supabase (email & password, Row Level Security)
- [x] Offline-first cloud sync across devices (automatic, with safe sign-out)
- [x] Move photos to Supabase Storage (with cleanup of deleted photos)
- [x] "Forgot password" flow (now a 6-digit code)
- [x] Remove the temporary backup buttons
- [x] AI transcription with construction terminology (OpenAI via Supabase Edge Function)
- [x] Offline recording that transcribes automatically once back online
- [x] Remove sample data; clean start for new users
- [x] Invite-only tester accounts
- [x] AI cleanup of dictated notes (split into clean bullets, fix terms, drop off-topic chatter)
- [x] Automatic bullets when typing (Enter key)
- [x] Edit Report button on the report view
- [x] New app icon (report page as a microphone, suitable for any field-work industry)
- [x] PDF polish: "Daily Report" title, "Prepared By", repeating page header, page numbers, removed placeholder "Status: Verified" label
- [x] Optional project start and end dates (shown on the report)
- [x] App-built PDFs (jsPDF): same on every device, works in the home-screen app, small files, Share menu on phones
- [x] Pop-up messages moved to the top of the screen
- [x] Offline voice note reminder and leave-without-saving warning
- [x] Cleaner report list (title with date below)
- [x] Change password from the profile menu
- [x] Free trial: 3 projects and 10 finished reports, then read-only (enforced in Supabase)
- [x] Small "Created with Daily Report Tracker" footer on every PDF page
- [x] Sign-up with a 6-digit confirmation code (ready, switched off until launch)
- [x] Reliable sign-in emails for company addresses: 6-digit reset code, sent from noreply@k2ktechllc.com via Resend
- [x] Automatic updates for home-screen apps, with a version label in the profile menu
- [x] Report sections with bold headings (AI, report preview, PDF, and offline notes)
- [x] Automatic drafts (reports save themselves while you work, with a yellow DRAFT label in the list)
- [x] Cleaner dashboard: header sync icon and profile menu, No signal banner, Add Project link, narrower tabs, smaller project name, floating Add New Report button
- [x] K2K Tech company website (k2ktechllc.com) with a product page, Privacy Policy, and Terms of Service, linked from the app
- [x] AI consent before the first recording (Apple 5.1.2), changeable in Edit Profile
- [x] Voice recordings stop automatically at 10 minutes, with a timer
- [x] Delete my account (secure server function, removes all data and the login)
- [x] Browser Back button moves between app screens (and saves a waiting draft)
- [x] Archive finished projects: restore, download the whole project as one PDF, delete after download, one-year reminder
- [x] Clear the previous user's data when a different user signs in (e.g. after an expired session)
- [x] Required profile (name and company) before adding projects or reports, with a setup card on the dashboard
- [x] Android app package (Trusted Web Activity via PWABuilder), verified with assetlinks.json and tested in the Android emulator
- [x] "Powered by Netlify" badge switched off
- [x] Stripe subscriptions in test mode: Subscribe, webhook, Manage subscription (customer portal)
- [ ] Stripe live mode (after the business bank account)
- [ ] Hide the Stripe button in the Android app (Google Play billing rules)
- [ ] Google Play release (after the business bank account and Play Console account)
- [x] iPhone app project (Capacitor), cloud-built with Codemagic and tested in the Appetize simulator
- [ ] iPhone app release: TestFlight, in-app purchases, App Store (after the Apple Developer account)
- [x] Hosted deployment on Netlify (accessible from any network)
- [x] Official address app.k2ktechllc.com, with admin@ and support@ company email
- [x] Custom app icons and PWA manifest (installable with its own icon)
