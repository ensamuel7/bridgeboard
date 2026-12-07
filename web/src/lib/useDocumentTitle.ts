import { useEffect } from "react";

const APP = "BridgeBoard";

// The browser tab names the page, as "My week · BridgeBoard"; what was there comes back on unmount, so a sheet
// opened over a page hands the title back when it closes.
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = `${title} · ${APP}`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
