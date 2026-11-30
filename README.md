# ISD Messaging

ISD Messaging is a cross-platform messaging app built with Expo and React Native. It includes a message inbox, contacts, conversation threads, message search, profile and settings screens.

> This is a demo application. It does not send real SMS messages or provide production authentication.

## Features

- Browse conversations, filter unread or pinned threads, and search conversations and messages.
- Sync real device contacts (`expo-contacts`), view synced avatars, and place calls through the system phone dialer.
- Send text and photos from the gallery or camera (`expo-image-picker`) with a pre-send preview, and record voice messages (`expo-audio`) with an animated recorder and preview player.
- Expand the `+` attachment tray for quick responses, photos, and voice recording.
- Receive in-app heads-up notification banners with tap-to-open deep linking and simulated auto-replies.
- Pin conversations, mark messages as read, clear conversation history, export JSON backups, and customize the theme.
- Keep the demo session, conversations, messages, synced contacts, and preferences on the device.

## Screenshots

<p align="center">
  <img src="docs/screenshots/profile-screen.png" alt="ISD Messaging Profile Screen" width="280" />
</p>

## Tech stack

- **Expo SDK 58** and **React Native 0.88** for iOS, Android, and web.
- **React 19** with JavaScript and JSX.
- **Expo Router** for file-based navigation.
- **AsyncStorage** for local session, settings, contacts, and conversation data.
- **Expo Contacts**, **Expo ImagePicker**, **Expo Audio**, and **Expo Notifications** for device contacts, camera/gallery media, voice recording/playback, and notification permissions.
- **DummyJSON** for optional demo conversation/contact data and simulated replies. Local sample data is available as a fallback.
- **React Native Safe Area Context**, **React Native Gesture Handler**, **React Native Reanimated**, Expo vector icons, and **Lucide React Native** for mobile UI and icons.

## Getting started

Install the dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npm start
```

Then open the app in Expo Go or a development build. Platform-specific commands are also available:

```bash
npm run android
npm run ios
npm run web
```

## Useful commands

Run the linter:

```bash
npm run lint
```

Run unit tests:

```bash
npm test
```

Check the JavaScript project configuration with TypeScript:

```bash
npx tsc --noEmit -p jsconfig.json
```

## Project structure

```text
src/
  app/          Expo Router screens and layouts
  components/   Reusable UI components
  constants/    Theme and shared constants
  context/      Authentication and settings state
  hooks/        Theme and color-scheme hooks
  services/     Local storage repositories, sample data, and demo API access
  utils/        Shared formatting, alert, and reply helper functions
```

The main routes are:

- `src/app/index.jsx` — inbox and contacts tabs.
- `src/app/chat/[id].jsx` — conversation thread.
- `src/app/compose.jsx` — compose a message.
- `src/app/profile.jsx` — profile and appearance settings.
- `src/app/settings.jsx` — app settings.
- `src/app/(auth)/login.jsx` — local demo sign-in.

## Architecture & Design Overview

ISD Messaging is a local-first Expo Router messaging application written in JavaScript and JSX. Application state persists on-device via `AsyncStorage`, while device permissions and hardware integrations (`expo-contacts`, `expo-image-picker`, `expo-audio`, `expo-notifications`, system phone dialer) are handled gracefully with fallbacks for denied permissions or unsupported platforms.

### App Structure & Data Flow

```mermaid
flowchart TD
    Root["_layout.jsx (SettingsProvider + AuthProvider + NotificationProvider)"]
    Login["(auth)/login.jsx"]
    Home["index.jsx (Inbox & Contacts)"]
    Chat["chat/[id].jsx (Thread, Statuses, Media & Voice)"]
    Compose["compose.jsx (New Message / Group)"]
    Profile["profile.jsx (Account & Theme)"]
    Settings["settings.jsx (Preferences, Permissions & Backup)"]

    AuthCtx["AuthContext.jsx (Session state)"]
    SettingsCtx["SettingsContext.jsx (Theme, autoReply, notifications)"]
    NotifCtx["NotificationContext.jsx (AppState, Banners, expo-notifications)"]
    StorageFacade["storage.js (storageService)"]
    SessionStore["sessionStorage.js"]
    MsgStore["messageStorage.js"]
    DeviceContacts["deviceContacts.js (expo-contacts)"]
    ChatApi["chatApi.js (DummyJSON API)"]
    MockData["mockData.js (Bundled fallback)"]
    AsyncStore[("AsyncStorage")]
    Utils["utils/ (formatters, contactHelpers, replyGenerator, phone, alerts)"]

    Root --> AuthCtx
    Root --> SettingsCtx
    Root --> NotifCtx
    Root -->|Unauthenticated| Login
    Root -->|Authenticated| Home

    Home <--> Chat
    Home <--> Compose
    Home <--> Profile
    Home <--> Settings
    Compose --> Chat
    NotifCtx -->|Tap notification / deep-link| Chat

    Home --> StorageFacade
    Chat --> StorageFacade
    Compose --> StorageFacade
    Profile --> StorageFacade
    Settings --> StorageFacade

    StorageFacade --> SessionStore
    StorageFacade --> MsgStore
    MsgStore --> DeviceContacts
    MsgStore -->|First run / manual sync| ChatApi
    MsgStore -->|Offline fallback| MockData
    SessionStore --> AsyncStore
    MsgStore --> AsyncStore

    Home --> Utils
    Chat --> Utils
    Profile --> Utils
    Settings --> Utils
```

### Key Data Flows & Design Decisions

1. **Startup & Persistence Restoration (`src/app/_layout.jsx`, `src/context/`)**
   - `SettingsProvider` loads persisted preferences (`theme`, `autoReply`, `notifications`) from `AsyncStorage` on launch.
   - `AuthProvider` restores the saved user session via `storageService.getSession()` and ensures initial conversation data is seeded via `storageService.seedInitialData()` without overwriting existing local chats.
   - `NotificationProvider` listens to `AppState` transitions so returning from the background refreshes conversation state cleanly.

2. **Pull vs. Push & Live Updates (`src/context/NotificationContext.jsx`)**
   - **Pull on Focus & Foreground**: `index.jsx` refreshes conversations via `useFocusEffect` and when `AppState` returns to `'active'`, avoiding unnecessary battery-draining timer polling.
   - **Event-Driven Push**: `NotificationContext` maintains an in-process listener set (`subscribeIncoming`) and background-safe reply timers. Sending a message works even if the user immediately navigates back to the inbox: the incoming reply persists, increments `unreadCount` if that chat is not open, updates `index.jsx` live, displays the in-app `NotificationBanner` when foregrounded, and schedules an OS local notification (`expo-notifications`) when backgrounded.
   - **Duplicate Alert Prevention**: Notifications check `activeThreadIdRef` so no banner or OS alert fires for the conversation currently open on screen. Tapping either an in-app banner or an OS notification deep-links directly to `/chat/[threadId]`.

3. **Message Lifecycle & Failure Handling (`src/app/chat/[id].jsx`, `src/components/one-ui/MessageBubble.jsx`)**
   - Outgoing messages enter state optimistically as `sending`, transition to `sent` once persisted in `AsyncStorage`, update to `delivered` after 450ms, and move to `read` when an auto-reply runs.
   - If persistence fails, the message remains visible in the thread marked `failed` with a tap-to-retry action (`onRetry`), alongside an error banner. Inbox and thread screens also surface explicit loading and retry states.

4. **Hardware Permissions, Previews & Persisted Media References (`src/components/one-ui/`, `src/services/deviceContacts.js`, `src/services/mediaPersistence.js`)**
   - **Contacts (`expo-contacts`)**: Permission is requested when syncing device contacts. Results are normalized and deduplicated by `contactHelpers.js` against existing threads and API contacts.
   - **Camera & Gallery (`expo-image-picker`)**: Permissions are checked/requested before launch. Selected or captured photos stay staged as temporary cache URIs in a preview card inside `ChatInputBar.jsx` before sending.
   - **Voice Messages (`expo-audio`)**: Microphone permission is requested before recording in `VoiceRecorderBar.jsx`, with a live waveform timer and pre-send audio preview player.
   - **Temporary Preview vs. Persisted Media (`expo-file-system`)**: Staged preview files remain temporary until sent; on send, `persistMediaFile` copies local media into `Paths.document/persisted-media` (`mediaStorage: 'persisted'`) and persists the document URI with message metadata (`mediaStorage: 'temporary'` fallback on web).

5. **Per-User Storage Isolation & Local Account Authentication (`src/utils/localAccounts.js`, `src/utils/storageKeys.js`)**
   - Supports both **Sign In** and **Create Account** locally in `AsyncStorage` (plus two quick demo accounts: `hartej@galaxy.com` and `alex.rivera@galaxy.com`, with mirrored sample chats between them), with an automatic in-memory fallback when browser `localStorage` is restricted on web.
   - Every user's threads, messages, contacts, settings, and initialization flags are isolated under `@user_<scope>_*`. New custom accounts start with an empty inbox (`0` messages), and both `compose.jsx` and `chat/[id].jsx` schedule simulated replies with timeout fallbacks (`chatApi.js` + `replyGenerator.js`).

## Rubric Criteria Summary (Lectures 13–18)

| Criterion | Implementation Highlights |
| --- | --- |
| **1. Mobile Fundamentals & Native UI** | Pure `View`, `Text`, `Image`, `Pressable`, `TextInput`, `FlatList`, `KeyboardAvoidingView`, and `AppState` foreground/background recovery with zero web HTML elements. |
| **2. Screen Architecture & Navigation** | Expo Router Stack (`_layout.jsx`) with `(auth)/login`, `index`, `chat/[id]`, `compose`, `profile`, and `settings`, typed params, hardware back handling, and swipe-back gestures. |
| **3. Data Layer & Persistence** | DummyJSON REST integration with loading spinners (`index.jsx`, `chat/[id].jsx`, `settings.jsx`) and error/offline fallbacks; `FlatList` rendering; JSON `AsyncStorage` persistence scoped per user. |
| **4. Real-Time UX & Action Lifecycle** | Pinned `ChatInputBar` above keyboard, non-full-width grouped bubbles, optimistic `sending → sent → delivered → read / failed` indicators with retry, and pull-vs-push listener design. |
| **5. Device Hardware, Permissions & Media** | `expo-contacts`, `expo-image-picker`, `expo-audio`, `expo-file-system`, and `tel:` dialer with permission prompts, denial fallbacks, pre-send previews, and persisted media copying. |
| **6. Notifications, App State & Failures** | `expo-notifications` + foreground `NotificationBanner`, active-thread alert suppression, deep-link tap navigation to `/chat/[id]`, and failed-message retry UI. |

## Demo data, behavior, and privacy

The authentication screen offers **Sign In** (verifying registered credentials against local `AsyncStorage`), **Create Account** (registering new local profiles with clean empty inboxes), and two one-click demo accounts (`hartej@galaxy.com` and `alex.rivera@galaxy.com`). All sessions, local accounts, conversations, messages, and preferences remain on-device in `AsyncStorage` (with an in-memory fallback if web `localStorage` is blocked), which is not encrypted. Do not enter sensitive information.

On first run, the app may load public sample data from DummyJSON and falls back to bundled sample data when the request is unavailable. Sending messages and automatic replies are simulated; no message is delivered to a phone number. Photo and voice attachments are local demo content.
