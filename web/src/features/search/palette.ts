import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let open = false;

// One open flag for the whole app, so the keyboard shortcut, the header field and the palette agree without a provider.
export const palette = {
  open: () => set(true),
  close: () => set(false),
  toggle: () => set(!open),
  isOpen: () => open,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

function set(next: boolean) {
  open = next;
  listeners.forEach((l) => l());
}

export function usePaletteOpen() {
  return useSyncExternalStore(palette.subscribe, palette.isOpen);
}
