# Claude Code UI Revert: usage meters + Context pane

A small Claude Code plugin that **puts your usage limits and context breakdown back in view**.

Anthropic's December 2026 Claude Code UI update stopped showing your 5-hour and weekly usage all the time, and the context breakdown now only opens as a popup. This plugin is a quick fix that puts both back where you can see them at a glance.

```
◔ 5h 23%   ◑ wk 48%   [ctx]
```

## What it does

- **Two circle meters**, one for the 5-hour window and one for the weekly window. Each circle fills (○ ◔ ◑ ◕ ●) as you get closer to 100% of the limit. It turns amber at 70% and red at 90%. The meters float just above the top-right corner of the message box.
- **A docked Context pane.** Click `[ctx]`, or run `/context-pane`, to open the context breakdown in the side panel instead of a popup. Click or run it again to close the pane. The pane shows:
  - the model, and tokens used out of the context window
  - the `/context` square grid, colored by category
  - each category's tokens and share (system prompt, tools, MCP tools, memory files, skills, messages, free space…)
  - the auto-compact threshold
  - bars for the 5-hour and weekly limits, with their reset times
- **Updates by itself.** The meters refresh after every turn and whenever a usage window moves by a point. The pane redraws when the context fills, and has a Refresh button.

## Install

In a terminal session of Claude Code:

```
/plugin install usage-meters --marketplace AsyncTiming/ClaudeCodeUIRevert
```

Answer `y` to add the marketplace, then pick a scope (User is the default, so it loads in every session).

From a shell:

```
claude plugin install usage-meters --marketplace AsyncTiming/ClaudeCodeUIRevert
```

In the desktop app, where `/plugin` doesn't run: click **+** next to the prompt box → **Plugins** → **Add marketplace** with `AsyncTiming/ClaudeCodeUIRevert` → **Add plugin**. A plugin installed at the User scope from a terminal also loads in the desktop app's Code tab.

## Notes and limits

- **Placement.** Plugins can't draw inside the app's own footer row (the folder, branch and model chips), so the meters float just above the message box. They hide when the window is too narrow.
- **Subscription only.** The 5-hour and weekly figures come from the rate-limit windows that Claude subscriptions report. With an API key there are none, and the meters show `--`. They also show `--` until the first response of a session comes back.
- **Percent used.** The numbers are percent *used*, matching how the circles fill.
- **Estimates.** The Context pane counts the breakdown locally, as `/context`'s summary mode does, so it can differ slightly from a full `/context` count. It doesn't send any token-count requests.
- Works on the terminal (fullscreen layout) and in the desktop app.

## Files

| File | What it does |
| --- | --- |
| `hooks/register.tsx` | Reads usage from the session, keeps the meter values, draws the Context pane, and adds `/context-pane` |
| `hooks/meters.tsx` | Draws the circle meters and the `[ctx]` button |
| `types/index.d.ts` | Types for the stored meter values |
| `tests/meters.test.tsx` | Test, run with `claude plugin test .` |

## Disclaimer

This is an unofficial community plugin. It is not made, endorsed or supported by Anthropic. It only reads figures that Claude Code already gives plugins, and sends nothing anywhere.

## License

[MIT](LICENSE)
