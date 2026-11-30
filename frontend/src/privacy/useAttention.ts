import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import { participantApi } from "@/src/api";

export type AttentionState = {
  revision: number;
  introduced: boolean;
  choice: "private" | "open" | null;
  outside: boolean;
  strikes: number;
  waiting: boolean;
};
export type AttentionAction = "exit" | "return" | "lock" | "unlock";

/** The server owns consent, counts and waiting status; no local-storage counter. */
export function useAttention(roomId: string, enabled: boolean) {
  const client = useQueryClient();
  const key = ["attention", roomId];
  const [error, setError] = useState<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const query = useQuery({
    queryKey: key,
    queryFn: () => participantApi<AttentionState>(roomId, "/attention"),
    enabled,
    refetchInterval: enabled ? 5000 : false,
  });
  const send = useCallback((action: AttentionAction) => {
    const task = async () => {
      setError(null);
      try {
        const state = client.getQueryData<AttentionState>(["attention", roomId]);
        if (!state) throw new Error("No se pudo cargar el modo privado. Intenta de nuevo.");
        const next = await participantApi<AttentionState>(roomId, "/attention", { body: { action, revision: state.revision } });
        client.setQueryData(["attention", roomId], next);
        if (next.waiting) await client.invalidateQueries({ queryKey: ["me", roomId] });
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo guardar el modo privado.");
        // Never replay a failed exit: it could count twice after a lost response.
        await client.invalidateQueries({ queryKey: ["attention", roomId] });
        await client.invalidateQueries({ queryKey: ["me", roomId] });
        throw e;
      }
    };
    const result = queue.current.then(task, task);
    queue.current = result.catch(() => {});
    return result;
  }, [client, roomId]);
  return { state: query.data, send, error: error ?? (query.isError ? "No se pudo cargar el modo privado." : null) };
}
