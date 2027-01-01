# WAKEY. — UI/UX Specification (Initial)

## Navigation

Primary destinations:
- HOME
- ALARM
- MISSION
- HISTORY
- ANALYTICS
- SETTINGS

The first prototype uses a compact bottom navigation on small screens and a persistent navigation rail/sidebar on wider screens.

## HOME

Purpose: show the next scheduled alarm and provide a clear overview of configured alarms.

### Components
1. Header with WAKEY. wordmark and current date
2. Signature split-flap clock showing the current local time\n3. Next alarm card with time and repeat summary
3. Quick action to add an alarm
4. Alarm list with enabled/disabled visual states
6. Bottom navigation

### States
- No alarms: explain how to create the first alarm.
- Upcoming alarm: show next time and label.
- Disabled alarm: visually distinguish without relying on color alone.
- Prototype notice: state that the web prototype does not ring or schedule real alarms.

## Visual system

- Background: near-white
- Text: near-black
- Secondary text: neutral gray
- Borders: subtle gray
- Accent: restrained monochrome contrast
- Typography: system sans-serif stack
- Controls: clear focus indicators and accessible labels
- Motion: split-flap number changes with restrained mechanical rotation; respect reduced-motion preferences\n- Clock: four independent monochrome flap tiles with a center seam and live local time

## Interaction principles

- Every visible control must have a meaningful action or be clearly presented as a non-interactive preview.
- Do not imply that toggling a prototype switch schedules a real alarm.
- Use text labels in addition to icons.
- Keep touch targets comfortable on mobile.

## Open decisions

- Final navigation labels and information architecture
- Detailed alarm creation flow
- Light/dark mode policy
- Accessibility requirements for mission completion
- Native iOS alarm behavior and permission flow
