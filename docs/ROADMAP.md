# WAKEY. — Development Roadmap

## Phase 00 — Foundation
- [x] Create GitHub repository
- [x] Define product direction
- [x] Establish documentation
- [x] Establish initial web project structure

## Phase 01 — HOME screen prototype
- [x] Responsive monochrome HOME screen
- [x] Navigation between prototype sections
- [x] Alarm list visual states
- [ ] Review on iPhone and refine spacing/accessibility

**Acceptance:** The HOME screen renders at mobile and desktop sizes, navigation is understandable, and prototype-only behavior is clearly labeled.

## Phase 02 — Alarm management
- [x] Define alarm data model
- [x] Add alarm form
- [x] Edit and delete alarms
- [x] Repeat-day selection
- [x] Persist prototype data locally
- [x] Add validation and empty states

## Phase 03 — Alarm customization
- [x] Sound preferences (preset selection UI; no actual playback in web prototype)
- [x] Snooze settings (per-alarm saved preference)
- [x] Vibration preference (per-alarm saved preference; device vibration not active)
- [x] Per-alarm mission settings (selection saved; mission flow comes in Phase 04)

## Phase 04 — Mission experience
- [x] Mission selection screen
- [x] Interactive math mission prototype
- [x] Interactive memory sequence prototype
- [x] QR mission feasibility review (requires camera permission and native/web compatibility review; deferred)
- [ ] Photo mission feasibility review
- [ ] Combined mission flow

## Phase 05 — History
- [x] Define local wake-up event model
- [x] Store manually entered completed/not-completed records
- [x] Calendar and daily detail views

## Phase 06 — Analytics
- [x] Weekly summary (rolling 7-day window)
- [x] Monthly summary (current calendar month)
- [x] Wake-up time trend chart (valid completed records only)
- [x] Explain metric definitions in the Analytics screen

## Phase 07 — Web integration
- [ ] Integrate modules
- [ ] Responsive and accessibility review
- [ ] Cross-browser testing
- [ ] Document prototype limitations

## Phase 08 — Native iOS feasibility and implementation
- [x] Research Apple's AlarmKit framework and authorization flow
- [x] Define SwiftUI + AlarmKit native architecture
- [x] Define migration strategy from the web prototype
- [ ] Confirm local Xcode / iOS SDK versions and deployment target
- [ ] Create the native iOS project
- [ ] Implement native alarm scheduling and management
- [ ] Connect the mission experience to the alarm lifecycle
- [ ] Device testing and reliability review

## Working agreement

Complete one phase at a time. Each phase needs:
1. A clear scope
2. A working implementation or documented decision
3. Manual verification
4. A commit with a descriptive message
5. Updated documentation

## Phase 07 — Japanese / English localization
- [x] Add persistent Japanese / English language selection
- [x] Translate navigation, screens, forms, buttons, notices, and empty states
- [x] Localize dates, weekdays, calendar labels, and analytics periods
- [x] Preserve user-entered alarm labels
- [x] Apply language choice to dynamically rendered content

- [x] Preserve original English text when switching languages in either direction
- [x] Keep custom alarm labels unchanged when translating the interface


## Phase 07 — Web integration
- [x] Connect HOME alarm preview to the alarm manager data
- [x] Synchronize alarm changes across HOME and Alarms views
- [x] Support direct view links and browser back / forward hash navigation
- [x] Add active navigation semantics and mobile menu Escape handling
- [x] Improve keyboard focus visibility and touch target sizing
- [x] Improve narrow-screen layout for the clock and alarm controls
- [x] Add local-storage write error feedback
- [ ] Manual verification on current Safari and Chrome versions
- [ ] Screen-reader review on iOS VoiceOver and desktop

**Verification note:** Code-level integration is implemented. Real-device browser and assistive-technology checks remain pending. The web prototype still cannot ring reliably in the background or replace native iOS alarms.


**Phase 08 research result:** AlarmKit is Apple's native framework for prominent scheduled alarms and timers, introduced for iOS/iPadOS 26. It supports one-time and weekly repeating schedules, authorization, scheduling, cancellation, state updates, and snooze/countdown flows. A native app must include a meaningful `NSAlarmKitUsageDescription` and handle denied authorization clearly. See [Apple AlarmKit](https://developer.apple.com/documentation/alarmkit) and [Scheduling an alarm with AlarmKit](https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit).

**Important product boundary:** AlarmKit owns the system alarm presentation and stop/countdown actions. WAKEY.'s custom mission should be treated as an app experience launched after the user opens the app or invokes an app action; do not promise that a custom mission can prevent the system alarm from being stopped. Countdown-style system UI requires a Live Activity implementation. The current web prototype remains a design/data prototype and is not itself a reliable alarm scheduler.
