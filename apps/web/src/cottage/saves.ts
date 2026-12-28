import type { Avatar, Room } from '@cottage/core';

const KEY = 'cottage.blue';
/** Where a save goes that this version cannot read completely, so that the next save does not destroy it */
const SET_ASIDE = `${KEY}/set-aside`;

/** Raise this when an older version of the game could not read the save any more */
const VERSION = 1;

/** What was saved, which may be damaged or made by another version. Check it before use. */
export interface Save {
  room: unknown;
  avatar: unknown;
}

/** Returns null if there is no save, or none that this version can read */
export const load = (): Save | null => {
  try {
    const save = JSON.parse(localStorage.getItem(KEY) ?? 'null') as (Save & { version: number }) | null;

    return save?.version === VERSION ? { room: save.room, avatar: save.avatar } : null;
  } catch (error) {
    console.error(error);

    return null;
  }
};

/** Returns whether it worked. Browsers refuse if their storage is full, or if the player blocked it. */
export const store = (room: Room, avatar: Avatar): boolean => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, room, avatar }));

    return true;
  } catch (error) {
    console.error(error);

    return false;
  }
};

/** Keeps a copy of the save as it is now */
export const setAside = (): void => {
  try {
    const save = localStorage.getItem(KEY);

    if (save !== null) {
      localStorage.setItem(SET_ASIDE, save);
    }
  } catch (error) {
    console.error(error);
  }
};

/** Calls back when another tab has saved something */
export const watch = (onChange: () => void): void =>
  window.addEventListener('storage', ({ key }) => {
    if (key === KEY) {
      onChange();
    }
  });
