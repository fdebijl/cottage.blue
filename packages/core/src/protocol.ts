import type { Avatar } from './avatar.ts';
import type { Command, Refusal } from './command.ts';
import type { Moth, MothAction } from './moth.ts';
import type { Room } from './room.ts';

/** Raise this when a browser with an older version of the game can no longer talk to the server */
export const PROTOCOL = 1;

/** How many moths can be in a cottage at once, including the one of the owner. Owners choose a number themselves. */
export const VISITOR_LIMIT = { least: 1, standard: 10, most: 20 } as const;

/** How long the server keeps chat messages. Only the admins of cottage.blue can read them. */
export const MESSAGE_DAYS = 30;

/** Lengths in characters. Anything beyond them is cut off. */
export const LONGEST_NAME = 24;
export const LONGEST_MESSAGE = 200;

/** Only an owner can change the room */
export type Role = 'owner' | 'guest';

/** What players tell others about themselves */
export interface Introduction {
  name: string;
  avatar: Avatar;
}

export interface Visitor extends Introduction {
  id: string;
  role: Role;
  /** Whether the connection was lost. The moth waits for a while in case its player comes back. */
  isAway: boolean;
  moth: Moth;
}

export interface ChatMessage {
  number: number;
  /** The visitor who said it, who may have left */
  by: string;
  name: string;
  text: string;
}

/** Everything a player can do in a live room */
export type LiveAction =
  | MothAction
  | { type: 'wave' }
  | { type: 'introduce' } & Introduction
  | { type: 'say'; text: string }
  | { type: 'edit'; command: Command }
  /** Lets in no more than this many visitors at once. Whoever is inside already can stay. */
  | { type: 'limit'; visitors: number }
  /** Asks for everything there is to know, after something went wrong */
  | { type: 'sync' };

/** Players number their actions from 1, so that they can tell which ones have been answered */
export interface NumberedAction {
  number: number;
  action: LiveAction;
}

export type LiveRefusal =
  | Refusal
  | 'not-owner'
  | 'too-fast';

/** Everything that happens in a live room, in the order in which it happened */
export type LiveEvent =
  /** The room as it is now. The first thing that a visitor hears, also after coming back. */
  | {
    type: 'welcome';
    you: string;
    /** The number of the last action of this visitor that was handled */
    answered: number;
    room: Room;
    visitorLimit: number;
    visitors: readonly Visitor[];
    messages: readonly ChatMessage[];
  }
  | { type: 'arrived'; visitor: Visitor }
  | { type: 'left'; id: string }
  | { type: 'away'; id: string; isAway: boolean }
  | { type: 'introduced'; id: string } & Introduction
  | { type: 'moved'; id: string; moth: Moth; answered: number }
  | { type: 'waved'; id: string }
  | { type: 'said'; message: ChatMessage }
  /** The number is the one that the visitor gave to it */
  | { type: 'edited'; by: string; number: number; command: Command }
  | { type: 'limited'; visitorLimit: number }
  /** Only for the visitor who tried it */
  | { type: 'refused'; number: number; reason: LiveRefusal };
