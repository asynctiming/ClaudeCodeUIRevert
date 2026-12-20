import type { ClientModule } from 'claude-code'

// Drawn inside the BesidePrompt cell. Two circle meters and a button that
// asks the hooks module to open the Context pane.
type Props = {
  five: number | null
  week: number | null
  fiveReset: string
  weekReset: string
}

// Fills up as usage approaches 100%.
const GLYPHS = ['○', '◔', '◑', '◕', '●']
const glyph = (p: number | null) =>
  p == null ? '○' : GLYPHS[Math.min(4, Math.max(0, Math.round((p / 100) * 4)))]
const tone = (p: number | null) =>
  p == null ? 'inactive' : p >= 90 ? 'error' : p >= 70 ? 'warning' : 'success'
const label = (p: number | null) => (p == null ? '--' : `${Math.round(p)}%`)

const Meters: ClientModule<Props, { hover: boolean }> = (props, surface) => {
  const { Box, Text } = surface.elements
  const hover = surface.state?.hover ?? false

  if (surface.state === undefined) {
    surface.onPointer(ev => {
      // The button is the last 5 columns of the region.
      const onButton = ev.x >= surface.columns - 5
      if (ev.type === 'move' || ev.type === 'enter') {
        if (onButton !== (surface.state?.hover ?? false))
          surface.setState({ hover: onButton })
      } else if (ev.type === 'leave') {
        if (surface.state?.hover) surface.setState({ hover: false })
      } else if (ev.type === 'up' && ev.button === 'left' && onButton) {
        surface.post({ action: 'toggle-context' })
      }
    })
    surface.setState({ hover: false })
  }

  return (
    <Box flexDirection="row" gap={1}>
      <Text color={tone(props.five)}>{glyph(props.five)}</Text>
      <Text dimColor>5h {label(props.five)}</Text>
      <Text dimColor> </Text>
      <Text color={tone(props.week)}>{glyph(props.week)}</Text>
      <Text dimColor>wk {label(props.week)}</Text>
      <Text dimColor> </Text>
      <Text color={hover ? 'claude' : 'inactive'} bold={hover}>[ctx]</Text>
    </Box>
  )
}

export default Meters
