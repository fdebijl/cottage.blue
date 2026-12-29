import type { Avatar } from './avatar.ts';
import type { Command } from './command.ts';
import { LONGEST_MESSAGE, LONGEST_NAME, VISITOR_LIMIT, type LiveAction, type NumberedAction } from './protocol.ts';
import { isItemId, type Finish, type Item, type Spot, type Surface, type Wall } from './room.ts';
import type { Rotation } from './rotation.ts';

type Fields = Readonly<Record<string, unknown>>;

/** Longer than any name in the catalogue */
const LONGEST_TYPE = 64;

/** Undoing one step can take several commands, but never this many */
const MOST_COMMANDS = 100;
const DEEPEST_BATCH = 4;

/** These turn the text around them back to front, also outside the message */
const DIRECTION_OVERRIDES = /[\u202A-\u202E\u2066-\u2069]/gu;
const LINE_BREAKS_AND_CONTROLS = /[\p{Cc}\p{Zl}\p{Zp}]+/gu;
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);

const isType = (value: unknown): value is string => typeof value === 'string' && value.length <= LONGEST_TYPE;

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

const cleanText = (value: unknown, longest: number): string => {
  if (typeof value !== 'string') {
    return '';
  }

  const text = value
    // Nothing that is this long will fit, and it would only take time
    .slice(0, longest * 4)
    .toWellFormed()
    .normalize('NFC')
    .replace(DIRECTION_OVERRIDES, '')
    .replace(LINE_BREAKS_AND_CONTROLS, ' ')
    .trim();

  return VISIBLE.test(text) ? Array.from(text).slice(0, longest).join('').trim() : '';
};

/** Makes a message fit on one line. Empty if there is nothing to say. */
export const cleanMessage = (value: unknown): string => cleanText(value, LONGEST_MESSAGE);

export const cleanName = (value: unknown): string => cleanText(value, LONGEST_NAME) || 'Moth';

const readSpot = (value: unknown): Spot | null => {
  if (!isFields(value)) {
    return null;
  }

  const { wall, start, x, y, rotation, on } = value;

  if (wall !== undefined) {
    return typeof wall === 'string' && isNumber(start) ? { wall: wall as Wall, start } : null;
  }

  return isNumber(x) && isNumber(y) && isNumber(rotation) && (on === undefined || isItemId(on))
    ? { x, y, rotation: rotation as Rotation, ...(on !== undefined && { on }) }
    : null;
};

const readItem = (value: unknown): Item | null => {
  const spot = readSpot(value);

  if (!spot || !isFields(value)) {
    return null;
  }

  const { id, type, variant } = value;

  return isItemId(id) && isType(type) && isType(variant) ? { id, type, variant, ...spot } : null;
};

const readFinish = (value: unknown): Finish | null =>
  (isFields(value) && isType(value.type) && isType(value.variant) ? { type: value.type, variant: value.variant } : null);

/**
 * Checks the shape of a command that comes from elsewhere, and leaves out everything that does not belong in it. Whether
 * the names and numbers make sense is up to the rules.
 */
export const readCommand = (value: unknown): Command | null => {
  let count = 0;

  const read = (candidate: unknown, depth: number): Command | null => {
    count++;

    if (!isFields(candidate) || count > MOST_COMMANDS || depth > DEEPEST_BATCH) {
      return null;
    }

    const { type, id } = candidate;

    switch (type) {
      case 'place': {
        const item = readItem(candidate.item);

        return item && { type, item };
      }
      case 'move': {
        const to = readSpot(candidate.to);

        return to && isItemId(id) ? { type, id, to } : null;
      }
      case 'remove':
        return isItemId(id) ? { type, id } : null;
      case 'recolour':
        return isItemId(id) && isType(candidate.variant) ? { type, id, variant: candidate.variant } : null;
      case 'paint': {
        const finish = readFinish(candidate.finish);

        return finish && isType(candidate.surface) ? { type, surface: candidate.surface as Surface, finish } : null;
      }
      case 'batch': {
        if (!Array.isArray(candidate.commands)) {
          return null;
        }

        const commands: Command[] = [];

        for (const part of candidate.commands) {
          const command = read(part, depth + 1);

          if (!command) {
            return null;
          }

          commands.push(command);
        }

        return { type, commands };
      }
      default:
        return null;
    }
  };

  return read(value, 1);
};

const readLiveAction = (value: unknown): LiveAction | null => {
  if (!isFields(value)) {
    return null;
  }

  const { type } = value;

  switch (type) {
    case 'walk':
      return isFields(value.to) && isNumber(value.to.x) && isNumber(value.to.y)
        ? { type, to: { x: value.to.x, y: value.to.y } }
        : null;
    case 'sit':
      return isFields(value.seat) && isItemId(value.seat.item) && isNumber(value.seat.index)
        ? { type, seat: { item: value.seat.item, index: value.seat.index } }
        : null;
    case 'touch':
      return isItemId(value.item) ? { type, item: value.item } : null;
    case 'wave':
    case 'sync':
      return { type };
    case 'introduce':
      // Whether the avatar exists is up to the room, which knows the wardrobe
      return { type, name: cleanName(value.name), avatar: value.avatar as Avatar };
    case 'say': {
      const text = cleanMessage(value.text);

      return text ? { type, text } : null;
    }
    case 'edit': {
      const command = readCommand(value.command);

      return command && { type, command };
    }
    case 'limit': {
      const { visitors } = value;

      return isNumber(visitors) && Number.isInteger(visitors) && visitors >= VISITOR_LIMIT.least && visitors <= VISITOR_LIMIT.most
        ? { type, visitors }
        : null;
    }
    default:
      return null;
  }
};

/** Checks the shape of whatever a browser sends. Returns null if the game would never send it. */
export const readAction = (value: unknown): NumberedAction | null => {
  const action = isFields(value) ? readLiveAction(value.action) : null;
  const number = isFields(value) ? value.number : null;

  return action && Number.isSafeInteger(number) && (number as number) > 0 ? { number: number as number, action } : null;
};
