// Native devices do not generate cursor/visibility attention strikes.
import type { AttentionAction } from "./useAttention";

export function useAttentionMonitor(_enabled: boolean, _suspended: boolean, _send: (action: AttentionAction) => Promise<unknown>) {}
