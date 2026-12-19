/**
 * Custom events for the self-hosted Umami tracker loaded in `__root.tsx`.
 * Umami goals match on these names, so renaming one breaks its goal.
 */
type Events = {
  /** The open-to-work dialog opened by itself. It does that once per visitor. */
  "open-to-work-view": undefined;
  /** The corner bubble was tapped to open the dialog again. */
  "open-to-work-reopen": undefined;
};

declare global {
  interface Window {
    umami?: {
      track: (event: string, data?: Record<string, string>) => void;
    };
  }
}

/**
 * Sends a custom event. The tracker is deferred, can be blocked, and only
 * reports from ramadan.zakiego.com, so a missing `window.umami` is normal.
 */
export function track<E extends keyof Events>(event: E, data?: Events[E]) {
  window.umami?.track(event, data);
}
