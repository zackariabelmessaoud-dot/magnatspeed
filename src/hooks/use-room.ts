import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getRoomFn } from "@/lib/rooms.functions";
import type { RoomSnapshot } from "@/game/room-types";

export interface RoomTicket {
  code: string;
  playerId: string;
  token: string;
}

/**
 * Keeps one player's view of an online table fresh: a light "something changed"
 * ping between players, with a slow poll as a safety net.
 */
export function useRoom(ticket: RoomTicket) {
  const getRoom = useServerFn(getRoomFn);
  const queryClient = useQueryClient();
  const queryKey = ["room", ticket.code, ticket.token];
  const channelRef = useRef<RealtimeChannel | null>(null);

  const query = useQuery({
    queryKey,
    queryFn: () => getRoom({ data: { code: ticket.code, token: ticket.token } }),
    refetchInterval: 3000,
    retry: 1,
  });

  useEffect(() => {
    const key = ["room", ticket.code, ticket.token];
    const channel = supabase.channel(`room-${ticket.code}`);
    channel
      .on("broadcast", { event: "changed" }, () => {
        void queryClient.invalidateQueries({ queryKey: key });
      })
      .subscribe();
    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, ticket.code, ticket.token]);

  const notify = useCallback((fresh?: RoomSnapshot | null) => {
    const key = ["room", ticket.code, ticket.token];
    if (fresh) queryClient.setQueryData(key, fresh);
    else void queryClient.invalidateQueries({ queryKey: key });
    void channelRef.current?.send({ type: "broadcast", event: "changed", payload: {} });
  }, [queryClient, ticket.code, ticket.token]);

  return { ...query, notify };
}
