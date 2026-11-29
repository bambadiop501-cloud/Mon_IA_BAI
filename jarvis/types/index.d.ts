export type Action = { id: string; label: string; isDone: boolean }
export type Activity = { mode: 'idle' | 'think' | 'tool' | 'done'; label: string; seconds: number; actions: number }

declare module 'claude-code' {
  interface PluginState {
    jarvis: { activity: Shaped<Activity>; log: Shaped<readonly Action[]>; turns: number }
  }
}
