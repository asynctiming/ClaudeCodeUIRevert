import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'usage-meters',
  component: 'Pane',
  requestId: 'context-breakdown',
  props: {
    title: 'Context',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

test('pane shows usage limits when no breakdown is ready', async ($, on) => {
  on('command.register', () => ({ value: { command: 'context-pane' } }))
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { window: 200000 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 42 },
        { kind: 'seven_day', percentUsed: 91.5 },
      ],
    },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /42% used/ }))?.text).toBe('42% used')
  expect((await ui.find({ type: 'Text', text: /92% used/ }))?.text).toBe('92% used')
  await ui.unmount()
})
