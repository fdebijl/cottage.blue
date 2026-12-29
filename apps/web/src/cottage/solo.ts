import { WARDROBE } from '@cottage/art';
import { LiveRoom, VISITOR_LIMIT, type Introduction, type Room, type Rules } from '@cottage/core';

import type { Link, LinkEvents } from './link.ts';

const YOU = 'you';

/** Runs a room in this browser, by the same rules as on the server */
export const playSolo = (room: Room, introduction: Introduction, rules: Rules, { onStatus, onEvent }: LinkEvents): Link => {
  let isOpen = true;

  const live = new LiveRoom({
    room,
    // Nobody can come in until the cottage is on the server
    visitorLimit: VISITOR_LIMIT.standard,
    rules,
    wardrobe: WARDROBE,
    now: () => performance.now(),
    tell: (event) => isOpen && onEvent(event),
    // Whoever uses this link sees every edit already
    onChange: () => undefined
  });

  onStatus('solo');
  live.join(YOU, 'owner', introduction);

  return {
    send: (action) => live.act(YOU, action),
    close: () => {
      isOpen = false;
    }
  };
};
