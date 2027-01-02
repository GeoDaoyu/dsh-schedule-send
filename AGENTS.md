# AGENTS.md

This is a DSH 0.4.x Web plugin. It turns the current composer draft into a one-shot `@deepseek-ai/dsh-schedule` task for a chosen wall-clock time, without spending a model turn to register it. The browser source is split under `src/client`; `scripts/build.mjs` (esbuild, a dev dependency only) bundles it into the single `client.js` the DSH loader serves. Unit tests use node:test.

User-visible behavior and limits live in [README.md](README.md) and [README.en.md](README.en.md). Update both when behavior changes.

## Constraints

- `index.js` waits for the official Schedule service (`inject = ['schedule']`). If it is absent, the row stays inactive. Do not add Host state or a second scheduling mechanism; the browser half creates the task via `ctx.remote.schedule.create`.
- Browser source entry `src/client/index.jsx` builds to `client.js`. The browser half registers two public slots: `conversation.input.left` for the clock trigger and `conversation.input.dock` for the result bar. Keep both. Edit `src/client`, never the generated `client.js`, and run `npm run build` after source changes.
- Choosing a time creates the task immediately: the picker's time button calls `ctx.remote.schedule.create` directly, clears the draft on success, and reports in the dock slot. There is no staging state. The composer's own Send keeps its normal meaning and runs now.
- The trigger always stays in the composer tool row and never looks disabled. With an empty or whitespace-only text draft (attachment-only counts too), a click opens the picker with a yellow "no content" status. Choosing a time while the draft is still empty is a silent no-op: no task or error, and the panel stays open. If the draft empties while the picker is open, keep it open and show the status. A successful schedule restores focus to the trigger. Keeping the trigger mounted avoids layout flashing.
- Quick times are the next 12:00 or 18:00 on the Beijing clock (fixed UTC+8), displayed in local time. The task stores the chosen date and time with the browser's IANA `time_zone`. The quick pick does not check working days, holidays, or whether it is currently off-peak; add no calendar logic silently. Custom times are capped at 24 hours ahead.
- Existing sessions target `{ kind: 'session', sessionId }`; a new-session home targets `{ kind: 'new_once', create: { workspaceId, agentPreset } }` (with `cwd` as the fallback when no Workspace is selected). Preserve both.
- Only text is delivered: attachments are excluded and `/` and `@` remain plain text. Tasks are one-shot `at` tasks; recurring schedules belong to the Automation page, not here.
- UI copy is in `src/client/messages.js` (`zh` and `en` dictionaries) and plugin-manager metadata in `locale/zh.json` and `locale/en.json`. Keep both languages in sync. `docs/picker.png` and `docs/scheduled.png` must match the current trigger placement, picker copy, and result bar; update them when they change.

## Verify

```bash
npm run build
npm test
npm run check
```

`npm run check` runs `node --check` on `index.js` and the generated `client.js`. With the plugin linked into DSH Web, reload and check both new and existing sessions: the trigger sits in the composer row, picks the next Beijing 12:00 or 18:00, previews local time, and picking a time creates a task visible in Automation tasks without a second confirmation. Test the result bar, the empty-draft picker with its warning, the silent empty-time no-op, the 24-hour limit, a past time, attachments excluded, and the new-session target. When README and source disagree, fix the README.

## Commits

Follow the repo history: Conventional Commits with an English subject (`feat:`, `fix:`, `chore:`). Leave `package.json`'s version alone for ordinary changes. A release bumps `version`, commits `chore: release x.y.z`, and tags `vX.Y.Z`.

## Publishing

Pushing a `vX.Y.Z` tag runs `.github/workflows/publish.yml`: it verifies that the tag matches the package version, builds, runs the tests and checks, confirms the committed bundle is current, and publishes through npm trusted publishing (GitHub OIDC). No npm token or GitHub secret is needed. The npm trusted publisher for `GeoDaoyu/dsh-schedule-send` must use workflow filename `publish.yml` and allow direct `npm publish`; a new configuration expires unless its first publish succeeds within two days. To publish an existing tag that predates the workflow, run the workflow manually from `main` and pass the tag as the `tag` input. Do not publish locally with a token.
