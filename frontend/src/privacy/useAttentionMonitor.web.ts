import { useEffect, useRef } from "react";
import type { AttentionAction } from "./useAttention";

/** Deduplicate mouseleave + blur + visibilitychange into one excursion. */
export function useAttentionMonitor(enabled: boolean, suspended: boolean, send: (action: AttentionAction) => Promise<unknown>) {
  const outside = useRef(false);
  const needsReturn = useRef(true);
  useEffect(() => {
    if (!enabled || suspended || typeof document === "undefined") return;
    const area = document.querySelector('[data-testid="call-screen"]');
    if (!area) return;
    const exit = () => {
      if (outside.current) return;
      outside.current = true;
      void send("exit").catch(() => {});
    };
    const enter = () => {
      if (document.hidden || !document.hasFocus() || (!outside.current && !needsReturn.current)) return;
      needsReturn.current = false;
      outside.current = false;
      void send("return").catch(() => {});
    };
    const visibility = () => { if (document.hidden) exit(); };
    const pointerOut = (event: PointerEvent) => { if (!event.relatedTarget && event.pointerType === "mouse") exit(); };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = area.getBoundingClientRect();
      if (event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) enter();
      else exit();
    };
    // Focus recovery alone does not count a new excursion; return requires a pointer in the call.
    window.addEventListener("blur", exit);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("pointerout", pointerOut);
    document.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("blur", exit);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("pointerout", pointerOut);
      document.removeEventListener("pointermove", move);
    };
  }, [enabled, suspended, send]);
}
