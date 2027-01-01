# WAKEY. — Native iOS Architecture Proposal

**Status:** Phase 08 research / proposal  
**Date:** 2027-01-01  
**Decision:** Keep the current web prototype as the product/UI reference and build the real alarm engine as a native iOS app.

## 1. Product direction

WAKEY. needs two distinct layers:

- **WAKEY. Web Prototype:** the existing GitHub Pages app. It remains useful for validating screen structure, language, flows, and product ideas.
- **WAKEY. iOS App:** a native SwiftUI application responsible for reliable system alarm scheduling, permissions, alarm lifecycle, and device integration.

A web page or home-screen web app must not be presented as equivalent to a native alarm scheduler. The native app is the source of truth for alarms once migration begins.

## 2. Recommended Apple technologies

| Area | Technology | Responsibility |
|---|---|---|
| App UI | SwiftUI | Native iPhone interface |
| Alarm scheduling | AlarmKit | One-time and weekly repeating alarms, authorization, cancellation and alarm state |
| Countdown presentation | ActivityKit / Widget Extension | Lock Screen, Dynamic Island and StandBy countdown UI when a countdown is used |
| Custom alarm actions | App Intents | Handle supported system alarm button actions |
| Local persistence | SwiftData | Store alarm definitions, preferences and app-side history |
| Shared design assets | Asset Catalog | WAKEY. typography, symbols and visual assets |

AlarmKit was introduced for iOS/iPadOS 26. The first native build should therefore target an SDK that includes AlarmKit and verify API availability against the chosen minimum deployment target.

## 3. AlarmKit integration rules

1. Explain the alarm feature clearly before requesting permission.
2. Add a non-empty `NSAlarmKitUsageDescription` value to the app's Info.plist.
3. Request authorization with `AlarmManager` and inspect the resulting authorization state.
4. If authorization is denied or unavailable, show a clear status and never imply that an alarm was scheduled.
5. Schedule one-time alarms and weekly repeating alarms using AlarmKit.
6. Keep a stable app-side UUID for each alarm so edits and cancellations map to the correct system alarm.
7. Observe AlarmKit updates and reconcile the app's displayed state with the system's actual scheduled alarms.
8. Handle errors and permission changes without silently losing the user's alarm configuration.

AlarmKit supports prominent system alarm presentation and system-managed stop/countdown behavior. It is not a mechanism for making a custom app mission impossible to dismiss.

## 4. WAKEY. mission design

The mission experience should be layered on top of the system alarm lifecycle:

- AlarmKit presents and manages the system alarm.
- A supported app action can open WAKEY. or run an App Intent.
- The app can then present the selected mission, such as Quick Math or Memory Sequence.
- Mission completion is recorded by WAKEY. as an app event.

Do not promise that a custom full-screen mission can replace or block the system stop action on the Lock Screen. Validate every App Intent and alarm-button behavior on a physical device.

If WAKEY. uses an AlarmKit countdown presentation, implement the required Live Activity / Widget Extension for that countdown. Do not enable a countdown UI until its Live Activity implementation is included and tested.

## 5. Data model and migration

Use a stable domain model independent of SwiftUI views and AlarmKit API types.

Suggested entities:

- `AlarmDefinition`: UUID, time, repeat weekdays, enabled state, label, sound preference, snooze preference, vibration preference, mission type.
- `AlarmSystemState`: authorization status, scheduled system alarm IDs, last synchronization time.
- `WakeRecord`: UUID, alarm UUID, local date/time, outcome, mission result and record origin.
- `UserPreferences`: language, appearance, default snooze and other app preferences.

Keep the existing web keys (`wakey.alarms.v1`, `wakey.history.v1`, `wakey.language.v1`) intact in the web prototype. Do not assume browser localStorage is automatically shared with a native iOS app. During the migration, offer an explicit versioned JSON export/import path if users need to move prototype data.

The native app should treat AlarmKit as the source of truth for whether a system alarm is actually scheduled, and SwiftData as the source of truth for WAKEY.-specific metadata and history.

## 6. Suggested project structure

```text
WAKEY/
├── App/
│   └── WAKEYApp.swift
├── Features/
│   ├── Home/
│   ├── Alarms/
│   ├── Missions/
│   ├── History/
│   ├── Analytics/
│   └── Settings/
├── Domain/
│   ├── Models/
│   └── Services/
├── Infrastructure/
│   ├── AlarmKit/
│   └── Persistence/
├── Intents/
├── Widgets/
│   └── AlarmLiveActivity/
└── Resources/
```

Keep AlarmKit-specific types inside `Infrastructure/AlarmKit`. Feature screens should call a WAKEY-owned alarm service interface rather than depending directly on framework types. This keeps UI and business rules testable and makes OS availability handling easier.

## 7. Reliability and acceptance tests

Before describing WAKEY. as a dependable alarm app, test on supported physical iPhones:

- First-use permission request and denied-permission recovery
- One-time alarm scheduling, editing and cancellation
- Weekly recurrence and weekday mapping
- Lock Screen presentation
- Silent mode and Focus behavior
- Snooze / stop action behavior
- Time-zone and daylight-saving transitions
- App termination and device restart behavior
- Permission changes in Settings
- AlarmKit state reconciliation after app relaunch
- Japanese and English alarm labels
- VoiceOver labels and Dynamic Type
- Battery and long-duration reliability

Never rely on simulator-only success as proof of alarm reliability.

## 8. Open decisions before implementation

- Confirm installed Xcode version and available iOS SDK.
- Confirm the iPhone's iOS version for physical-device testing.
- Select the minimum supported iOS version.
- Decide whether countdown / Live Activity is part of the first native release or a later milestone.
- Confirm whether alarm sound customization is required for the first release.

## 9. Official references

- [Apple — AlarmKit](https://developer.apple.com/documentation/alarmkit)
- [Apple — Scheduling an alarm with AlarmKit](https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit)
- [Apple — AlarmManager](https://developer.apple.com/documentation/alarmkit/alarmmanager)
- [Apple — WWDC25: Wake up to the AlarmKit API](https://developer.apple.com/videos/play/wwdc2025/230/)

