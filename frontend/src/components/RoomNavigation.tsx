import React, { createContext, useContext, useState } from "react";

export type RoomMode = "direct" | "public" | "multimedia";
type Navigation = { mode: RoomMode; setMode: (mode: RoomMode) => void; menuOpen: boolean; setMenuOpen: (open: boolean) => void };
const Context = createContext<Navigation | null>(null);

/** One state owner for the ROOM tab's tap/long-press and its in-screen fallback. */
export function RoomNavigationProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<RoomMode>("direct");
  const [menuOpen, setMenuOpen] = useState(false);
  return <Context.Provider value={{ mode, setMode, menuOpen, setMenuOpen }}>{children}</Context.Provider>;
}

export function useRoomNavigation() {
  const value = useContext(Context);
  if (!value) throw new Error("ROOM must be inside RoomNavigationProvider");
  return value;
}
