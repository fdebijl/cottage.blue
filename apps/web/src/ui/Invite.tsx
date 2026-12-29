import { VISITOR_LIMIT } from '@cottage/core';
import { useState } from 'react';

import type { Cottage } from '../cottage/cottage.ts';
import { IconButton } from './controls.tsx';
import { PixelIcon } from './PixelIcon.tsx';

const { least, most } = VISITOR_LIMIT;
const LIMITS = Array.from({ length: most - least + 1 }, (_, index) => least + index);

interface InviteProps {
  cottage: Cottage;
  invitation: string | null;
  visitorLimit: number;
}

/** Gives the player a link to their cottage, and puts it on the server first if needed */
export const Invite = ({ cottage, invitation, visitorLimit }: InviteProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const open = async (): Promise<void> => {
    setIsCopied(false);
    setIsBusy(true);
    await cottage.invite();
    setIsBusy(false);
    setIsOpen(true);
  };

  const copy = async (link: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
    } catch (error) {
      // The link is still there to copy by hand
      console.error(error);
    }
  };

  return (
    <>
      <button type="button" className="button" disabled={isBusy} aria-expanded={isOpen && invitation !== null} onClick={() => (isOpen && invitation ? setIsOpen(false) : void open())}>
        <PixelIcon name="invite" /> Invite
      </button>
      {isOpen && invitation && (
        <section className="card invitation" aria-label="Invite friends">
          <header>
            <h2>Invite friends</h2>
            <IconButton icon="close" label="Close" onClick={() => setIsOpen(false)} />
          </header>
          <p>Anyone with this link can come in, also when you are not home. Only you can change the room.</p>
          <div className="row">
            <input type="text" readOnly aria-label="Link to your cottage" value={invitation} onFocus={({ target }) => target.select()} />
            <button type="button" className="button" onClick={() => void copy(invitation)}>{isCopied ? 'Copied' : 'Copy'}</button>
          </div>
          <label className="row">
            <span>How many moths fit in, including you</span>
            <select value={visitorLimit} onChange={({ target }) => cottage.setVisitorLimit(Number(target.value))}>
              {LIMITS.map((limit) => <option key={limit} value={limit}>{limit}</option>)}
            </select>
          </label>
        </section>
      )}
    </>
  );
};
