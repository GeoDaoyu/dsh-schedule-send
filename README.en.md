[简体中文](README.md) | **English**

# Schedule send · dsh-schedule-send

Run non-urgent work in DeepSeek's off-peak hours: write it in the composer,
have it start later.

## Why this plugin exists

DeepSeek bills tokens by time of day. In Beijing time, on workdays (public
holidays excluded), 9:00–12:00 and 14:00–18:00 are peak; the rest is off-peak,
at half the peak price. Most of my work is not urgent and a few hours' delay
costs nothing, so I kept moving execution into the off-peak window.

Telling dsh "run this at 12:00" does not work. It does not wait: that turn
starts reading files, searching, and planning immediately, so the most
token-heavy part still runs at peak and the saving is cut in half. The
reminder is also appended to the current conversation, so whatever was
gathered at registration time is still in context when the time comes.

This plugin keeps the model out of the timing decision. Open **Schedule send**,
pick a time, and the browser calls `create` on the official
[@deepseek-ai/dsh-schedule](https://www.npmjs.com/package/@deepseek-ai/dsh-schedule)
service, registering the draft as a one-shot task:

- Registration: no model call, no tokens.
- At the chosen time: only the text you wrote is delivered, starting from its
  first sentence.
- So the first token is already billed at the off-peak price.

| | "Run this at 12:00" to the model | This plugin |
| --- | --- | --- |
| Registration | One model turn, which usually starts the work | A browser call to the Schedule service; no tokens |
| At the chosen time | Delivered with the whole registration conversation as context | Delivered with only the message you scheduled |
| Saving | Only the wrap-up runs off-peak | Off-peak from the first token |

The longer story, with the price table and the writing recipe, is in the post
[“dsh 延时任务”](https://geodaoyu.github.io/2026/10/19/dsh%20%E5%BB%B6%E6%97%B6%E4%BB%BB%E5%8A%A1/).

## Install

Search `dsh-schedule-send` in **Plugins → Add plugin** in the Web or Desktop
app, or use the CLI:

```bash
dsh plugin --profile web add dsh-schedule-send
```

Refresh the page afterwards. The browser half loads automatically; the Host
half only waits for the `schedule` service and keeps no state of its own.

## Use

![Pick a time](docs/picker.png)

![Scheduled](docs/scheduled.png)

1. Write the task in the composer. The scheduled task sends **that text** to the
   model at the chosen time, so write it the way you would write a first
   message: goal, scope, output, constraints.
2. Click **Schedule send** in the composer tool row, after the access-mode
   control. It stays there on the new-session home and inside a conversation.
   With no text (including attachments only), the entry still looks the same and
   still opens the panel. The panel shows a yellow "Nothing to send yet. Write a
   message first, then schedule it." status. Choosing a time or pressing
   **Schedule** while the draft is still empty is a silent no-op: no task is
   created and no error is shown. Write the message in the composer, then choose
   a time.
3. The panel has a single quick time: the **next 12:00 or 18:00 in Beijing
   time** (the off-peak start on workdays). The panel shows it in your local
   time.
   - Before 12:00 Beijing time: today at 12:00.
   - After 12:00 Beijing time: today at 18:00.
   - After 18:00 Beijing time: tomorrow at 12:00.

   Pick **Another time** for anything else (up to 24 hours ahead, entered in
   your local time). If you are already inside an off-peak window, just send the
   message now — no scheduled task needed.
4. Choosing a time creates the task immediately, with no second confirmation:
   click the quick time, or enter another time and press **Schedule**. The draft
   clears at once and a bar above the composer reports the scheduled time. If
   you picked the wrong time, cancel the task in **Automation tasks**; the
   bar's **Dismiss** only hides the report.
5. At that time the message is delivered and the model starts working. Where it
   lands depends on the composer you scheduled from: an existing conversation
   receives it with its history, while the new-session home starts a fresh
   conversation from that text. Review, pause, or delete the task under
   **Automation tasks** in the sidebar. To change the wording after it has been
   scheduled, edit or append to that task's content text there; no need to
   schedule it again.
6. When you cannot wait for the chosen time, run it now: open **Automation
   tasks** in the sidebar, select the task, and choose **⋯** → **Run now**. The
   text is delivered immediately, the same way it would be at the scheduled
   time. Two caveats:
   - Run now only adds this one extra execution. It does not move or cancel the
     scheduled occurrence, which still fires at its time; pause or delete the
     task if you no longer want that one.
   - A draft that is not in the task list (including one that could not be
     scheduled because the draft was empty or creation failed) is not a task;
     press the composer's own Send to run it now.

## Behaviour and limits

- One-shot `at` tasks only; there are no recurrence rules. Use the Automation
  tasks page or `schedule_create` for recurring work.
- The quick time picks the next 12:00 or 18:00 in Beijing time and shows it
  locally. It does not know about workdays, public holidays, or whether you are
  already off-peak; if you are, just send the message now.
- Times can be at most 24 hours ahead; build longer-range work in Automation
  tasks.
- The delivery target follows the composer: an existing conversation receives
  the message in place, while a task scheduled from the new-session home creates
  its own conversation at delivery (same workspace and preset). Several messages
  scheduled at the same moment in one workspace therefore stay in separate
  conversations.
- Text only: attachments are not scheduled (the picker flags "Attachments will
  not be included"), and `/` commands or `@` references travel as plain text
  instead of running or resolving.
- The task title is the first line of the draft, truncated to 60 characters.
- In a narrow composer tool row (phone or narrow window, 460px or less), the
  trigger collapses to the clock icon only, like the mode controls beside it;
  its accessible name stays complete. The success report also wraps on narrow
  screens instead of widening the composer into horizontal scrolling.
- The actual task time uses the browser's IANA time zone (for example
  `Asia/Shanghai`); the quick 12:00 / 18:00 slots always mean Beijing time.
  Changing machine or time zone changes the local display and how a custom time
  is read.
- Picking a time creates the task: there is no pending state and no stored draft
  copy. The success report stays on the current page for about 10 seconds and
  disappears on refresh. A failed creation keeps the draft and leaves the picker
  open with the error so you can retry. Created tasks are durable.
- **Schedule send** is always shown and looks the same with an empty draft. With
  an empty or whitespace-only draft, or a draft with attachments but no text,
  clicking it opens the time panel with a yellow "Nothing to send yet. Write a
  message first, then schedule it." status. Choosing a quick time or pressing
  **Schedule** while the draft is still empty is a silent no-op: no task is
  created and no error appears. Once you have written text and reopen the
  picker, the status is gone and you can schedule normally. If the draft becomes
  empty while the picker is open, the picker stays open and shows the status.
- The Host must be running to deliver. An occurrence that comes due while the
  Host is stopped is delivered once on the next start.
- Requires DSH 0.4.0-rc.1 or later within 0.4.x with
  `@deepseek-ai/dsh-schedule` present (shipped by `dsh-base` and `dsh-web-app`).
  Without that service the composer control does not appear.

## Uninstall

Remove it in **Plugins**, or:

```bash
dsh plugin --profile web remove dsh-schedule-send
```

Removing the plugin leaves created tasks in place; they still fire under
Automation tasks.

## Development

The DSH browser module loader serves one `./client` file, so the source is split
under `src/client` and esbuild bundles it into `client.js`. Do not edit
`client.js` directly.

```
index.js                  Host half: inject = ['schedule'], no logic
src/client/index.jsx      Browser entry: registers conversation.input.left and input.dock
src/client/components/    ClockTrigger, TimePanel, ReportBar, and icons
src/client/time.js        Pure Beijing-time, quick-time, and title helpers
src/client/report.js      Per-session in-memory result report
src/client/styles/        Trigger, time-panel, and result-bar CSS
src/client/messages.js    zh / en copy
src/client/constants.js   Panel size and report lifetime
src/client/lib/           Placement and error-text helpers
client.js                 Browser bundle generated by scripts/build.mjs; do not edit
scripts/build.mjs         esbuild bundle script
test/                     node:test tests
locale/*.json             Plugin list title and description
cordis.patch.yml          Bundle patch that inserts the plugin row
```

```bash
npm install
npm run build     # write client.js
npm run watch     # rebuild when src/client changes
npm test
npm run check     # node --check index.js and client.js
```

A local-directory install is a symlink, so rebuild and refresh the page after
editing source; changing `package.json` or adding files needs a reinstall from
the Plugins page.

## License

MIT
