export type Limit = { percentUsed: number; resetsAt?: string }
export type Limits = { fiveHour?: Limit; weekly?: Limit }

declare module 'claude-code' {
  interface PluginState {
    'usage-meters': { limits: Limits }
  }
}
