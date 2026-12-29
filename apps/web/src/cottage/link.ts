import type { LiveEvent, NumberedAction } from '@cottage/core';

/** How a player is connected to the room they are in */
export type LinkStatus =
  /** Alone, in a room that only exists in this browser */
  | 'solo'
  /** On the way in */
  | 'connecting'
  | 'online'
  /** Was online, and is trying to get back in */
  | 'interrupted'
  /** Waiting until someone leaves */
  | 'full'
  /** There is no such cottage */
  | 'missing'
  /** The server speaks a newer version of the protocol, so the page has to be reloaded */
  | 'outdated';

export interface LinkEvents {
  onStatus: (status: LinkStatus) => void;
  /** Everything that happens in the room. Starts with a welcome, and so does everything after an interruption. */
  onEvent: (event: LiveEvent) => void;
}

/** Whatever has the last word about the room: a server, or this browser if the player is alone */
export interface Link {
  /** Gets lost while there is no connection */
  send: (action: NumberedAction) => void;
  close: () => void;
}
