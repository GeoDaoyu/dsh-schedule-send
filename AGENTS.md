# AGENTS.md

This is a DSH 0.3.x Web plugin. It turns the current composer draft into a one-shot `@deepseek-ai/dsh-schedule` task for a chosen wall-clock time, without spending a model turn to register it. There is no build step, runtime dependency, or automated test suite.

User-visible behavior and limits live in [README.md](README.md) and [README.en.md](README.en.md). Update both when behavior changes.

## Constraints

- `index.js` waits for the official Schedule service (`inject = ['schedule']`). If it is absent, the row stays inactive. Do not add Host state or a second scheduling mechanism; `client.js` creates the task via `ctx.remote.schedule.create`.
- The browser half registers two public slots: `conversation.input.left` for the clock trigger and `conversation.input.dock` for the result bar. Keep both.
- Choosing a time creates the task immediately: the picker's time button calls `ctx.remote.schedule.create` directly, clears the draft on success, and reports in the dock slot. There is no staging state. The composer's own Send keeps its normal meaning and runs now.
- The trigger is absent from the composer tool row while the draft has no text (whitespace-only and attachment-only count as no text). If the draft empties while the picker is open, close it. Do not replace the trigger with a disabled state, an empty picker, or an empty-draft notice. The trigger is about to unmount after a successful schedule, so do not return focus to it.
- Quick times are the next 12:00 or 18:00 on the Beijing clock (fixed UTC+8), displayed in local time. The task stores the chosen date and time with the browser's IANA `time_zone`. The quick pick does not check working days, holidays, or whether it is currently off-peak; add no calendar logic silently. Custom times are capped at 24 hours ahead.
- Existing sessions target `{ kind: 'session', sessionId }`; a new-session home targets `{ kind: 'new_once', create: { cwd, agentPreset } }`. Preserve both.
- Only text is delivered: attachments are excluded and `/` and `@` remain plain text. Tasks are one-shot `at` tasks; recurring schedules belong to the Automation page, not here.
- UI copy is in `client.js` (`zh` and `en` dictionaries) and plugin-manager metadata in `locale/zh.json` and `locale/en.json`. Keep both languages in sync. `docs/picker.png` and `docs/scheduled.png` must match the current trigger placement, picker copy, and result bar; update them when they change.

## Verify

```bash
node --check index.js
node --check client.js
```

There is no test runner. With the plugin linked into DSH Web, reload and check both new and existing sessions: the trigger sits in the composer row, picks the next Beijing 12:00 or 18:00, previews local time, and picking a time creates a task visible in Automation tasks without a second confirmation. Test the result bar, the empty-draft guard, the 24-hour limit, a past time, attachments excluded, and the new-session target. When README and source disagree, fix the README.

## Commits

Follow the repo history: Conventional Commits with an English subject (`feat:`, `fix:`, `chore:`). Leave `package.json`'s version alone for ordinary changes. A release bumps `version`, commits `chore: release x.y.z`, and tags `vX.Y.Z`.
