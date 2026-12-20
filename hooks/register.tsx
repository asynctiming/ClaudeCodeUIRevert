import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Limits } from '../types'

const PANE = 'context-breakdown'
const TITLE = 'Context'
const limits = atom({ plugin: 'usage-meters', key: 'limits' } as const, {} as Limits)

let paneOpen = false

const toLimits = (list: readonly SessionRateLimit[]): Limits => {
  const pick = (kind: string) => {
    const r = list.find(l => l.kind === kind)
    return r ? { percentUsed: r.percentUsed, resetsAt: r.resetsAt } : undefined
  }
  return { fiveHour: pick('five_hour'), weekly: pick('seven_day') }
}

const resetText = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleString()
}

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`

async function togglePane($: EngineInterface) {
  if (paneOpen) {
    await $.ui.close({ id: PANE })
    paneOpen = false
  } else {
    await $.ui.open({ id: PANE, title: TITLE })
    paneOpen = true
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'context-pane',
      description: 'Toggle the docked Context breakdown pane',
    })
    const u = await $.session.usage()
    await update($, limits, () => toLimits(u.rateLimits))
    return next(e)
  })

  on('command.run', { command: 'context-pane' }, async $ => {
    await togglePane($)
    return { text: paneOpen ? 'Context pane opened.' : 'Context pane closed.' }
  })

  // Pushed by the engine after each turn and whenever a window moves a point.
  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) await update($, limits, () => toLimits(e.rateLimits))
    if (e.changed.includes('context') && paneOpen) $.ui.invalidate('ui.render')
    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    const data = e.data as { action?: string } | null
    if (data?.action === 'toggle-context') await togglePane($)
    return next(e)
  })

  // The meters, beside the message box.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    if (e.props.floatColumns < 32) return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const l = await read($, limits)
    // A zero-width cell always fits; the meters float from it, just above the
    // message box's top-right corner, so they never need gutter room.
    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" right={0}>
          <Client
            key="meters"
            module="./meters.tsx"
            props={{
              five: l.fiveHour?.percentUsed ?? null,
              week: l.weekly?.percentUsed ?? null,
              fiveReset: resetText(l.fiveHour?.resetsAt),
              weekReset: resetText(l.weekly?.resetsAt),
            }}
          />
        </Box>
      </Box>
    )
  })

  // The docked Context breakdown, as /context shows it.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const columns = Math.max(20, e.props.bodyColumns)
    const usage = await $.session.usage({ breakdown: 'summary', columns })
    const b = usage.context.breakdown
    const l = await read($, limits)

    const limitRow = (name: string, p?: { percentUsed: number; resetsAt?: string }) => (
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between">
          <Text>{name}</Text>
          <Text dimColor>{p ? `${Math.round(p.percentUsed)}% used` : 'no reading yet'}</Text>
        </Box>
        <Box backgroundColor="promptBorder" height={e.surface === 'terminal' ? 1 : 0.3} width="100%">
          <Box
            backgroundColor={(p?.percentUsed ?? 0) >= 90 ? 'error' : (p?.percentUsed ?? 0) >= 70 ? 'warning' : 'claude'}
            width={`${Math.min(100, Math.round(p?.percentUsed ?? 0))}%`}
            height={e.surface === 'terminal' ? 1 : 0.3}
          />
        </Box>
        {p?.resetsAt && <Text dimColor>resets {resetText(p.resetsAt)}</Text>}
      </Box>
    )

    if (!b) {
      return (
        <Box flexDirection="column" gap={1}>
          <Text dimColor>Context breakdown not available yet.</Text>
          {limitRow('5-hour', l.fiveHour)}
          {limitRow('Weekly', l.weekly)}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" justifyContent="space-between">
          <Text bold>{b.model}</Text>
          <Button key="refresh" onPress={() => $.ui.invalidate('ui.render')}>Refresh</Button>
        </Box>
        <Text>
          {fmt(b.totalTokens)} / {fmt(b.rawMaxTokens)} tokens ({b.percentage}%)
        </Text>
        <Box flexDirection="column" mono>
          {b.gridRows.map(row => (
            <Box flexDirection="row">
              {row.map(sq => (
                <Text color={sq.color}>
                  {sq.isFilled ? (sq.squareFullness >= 0.7 ? '⛁ ' : '⛀ ') : '⛶ '}
                </Text>
              ))}
            </Box>
          ))}
        </Box>
        <Box flexDirection="column">
          {b.categories
            .filter(c => c.tokens > 0 || c.kind === 'free')
            .map(c => (
              <Box flexDirection="row" justifyContent="space-between">
                <Text>
                  <Text color={c.color}>{c.isDeferred ? '⛶ ' : '⛁ '}</Text>
                  {c.name}
                </Text>
                <Text dimColor>
                  {fmt(c.tokens)}
                  {c.isDeferred ? '' : ` · ${((c.tokens / b.rawMaxTokens) * 100).toFixed(1)}%`}
                </Text>
              </Box>
            ))}
        </Box>
        {b.isAutoCompactEnabled && b.autoCompactThreshold != null && (
          <Text dimColor>Auto-compact at {fmt(b.autoCompactThreshold)} tokens</Text>
        )}
        <Text bold>Usage limits</Text>
        {limitRow('5-hour', l.fiveHour)}
        {limitRow('Weekly', l.weekly)}
      </Box>
    )
  })
}
