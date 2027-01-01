# WAKEY. — Product Concept

## 1. Vision

WAKEY. is a comprehensive alarm and wake-up management app. It supports the transition from sleep to the day through configurable alarms, wake-up missions, records, and useful summaries.

**Product line:** Wake up. Take control.

## 2. Product principles

- **Reliable:** Clearly communicate what the platform can and cannot guarantee.
- **Understandable:** Make important actions easy to find.
- **Personal:** Allow each alarm to have its own configuration.
- **Useful:** Turn wake-up records into understandable feedback.
- **Minimal:** Use monochrome visual design and purposeful motion.

## 3. Core modules

### ALARM
Multiple alarms, repeat days, date-specific alarms, labels, sound and vibration preferences, snooze, temporary disable, duplicate, and per-alarm mission settings.

### MISSION
Planned mission types:
- MATH — arithmetic questions
- MEMORY — memory challenges
- QR SCAN — scan a configured QR code
- PHOTO — capture a configured target
- STEP — complete a defined sequence of app actions
- CUSTOM — extensible future mission types

Multiple missions may be combined. Mission behavior must be accessible and should not create unsafe pressure or impossible lockouts.

### HISTORY
Daily wake-up records, alarm events, mission completion, and calendar browsing.

### ANALYTICS
Wake-up time trends, completion rates, snooze usage, weekday patterns, and weekly/monthly summaries. Metrics must be described accurately and avoid implying medical conclusions.

### CUSTOMIZE
Sound, volume, vibration, snooze interval, mission difficulty, theme, notifications, and wake-up goals.

## 4. Platform strategy

Start with a web prototype to validate information architecture and interaction design. Then evaluate a native iOS implementation using Swift and SwiftUI.

A browser page alone cannot guarantee alarm delivery when suspended, closed, or restricted by iOS. Native alarm and notification APIs, entitlements, device behavior, and current Apple platform requirements must be verified before promising reliable alarm behavior.

## 5. Design direction

- Monochrome black, white, and neutral gray
- Clear typography and strong hierarchy
- Generous spacing
- Consistent line icons
- Restrained transitions
- Responsive layouts, with iPhone as the primary prototype viewport

## 6. Out of scope for the first prototype

- Real alarm scheduling or guaranteed background ringing
- Account and cloud synchronization
- Apple Watch integration
- Paid plans
- AI-based recommendations

These may be evaluated in later phases.
