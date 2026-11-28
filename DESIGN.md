# Architecture & Design Overview

ISD Messaging is a local-first Expo Router messaging application written in JavaScript and JSX. Application state persists on-device via `AsyncStorage`, while device permissions and hardware integrations (`expo-contacts`, `expo-image-picker`, `expo-audio`, `expo-notifications`, system phone dialer) are handled gracefully with fallbacks for denied permissions or unsupported platforms.

## App Structure & Data Flow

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

## Key Data Flows & Design Decisions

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

4. **Hardware Permissions, Previews & Media References (`src/components/one-ui/`, `src/services/deviceContacts.js`)**
   - **Contacts (`expo-contacts`)**: Permission is requested when syncing device contacts. Results are normalized and deduplicated by `contactHelpers.js` against existing threads and API contacts.
   - **Camera & Gallery (`expo-image-picker`)**: Permissions are checked/requested before launch. Selected or captured photos stay staged in a preview card in `ChatInputBar.jsx` before sending.
   - **Voice Messages (`expo-audio`)**: Microphone permission is requested before recording in `VoiceRecorderBar.jsx`, with a live waveform timer and pre-send audio preview player. Media URIs are stored alongside message metadata locally and exported as JSON metadata in device backups.
