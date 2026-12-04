import type { ReactNode } from "react";
import { LobbyTheme } from "@/components/LobbyTheme";
import { getEventByCode, toPublicEvent } from "@/lib/services/events";

type Props = { children: ReactNode; params: Promise<{ code: string }> };

/** Every guest screen for a party (lobby, picking songs, live queue, replay) wears the party's look. */
export default async function PartyLayout({ children, params }: Props) {
  const event = await getEventByCode((await params).code).catch(() => null);
  if (!event) return children;
  return <LobbyTheme lobby={toPublicEvent(event).lobby}>{children}</LobbyTheme>;
}
