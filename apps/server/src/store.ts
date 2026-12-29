import type { ChatStore } from './chat-log.ts';
import type { CottageStore } from './cottages.ts';

/** Everything that the server has to remember */
export interface Store extends CottageStore, ChatStore {
  /** Called when nothing needs it any more */
  close: () => Promise<void>;
}
