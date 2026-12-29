import { LONGEST_MESSAGE, MESSAGE_DAYS } from '@cottage/core';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import type { Cottage, CottageState } from '../cottage/cottage.ts';
import { IconButton } from './controls.tsx';
import { PixelIcon } from './PixelIcon.tsx';

const hasSpace = (): boolean => window.matchMedia('(min-width: 40rem) and (min-height: 34rem)').matches;

interface ChatProps {
  cottage: Cottage;
  state: CottageState;
  /** Whether something else needs the space. Phones never have any, and show everything above the moths already. */
  isInTheWay: boolean;
}

export const Chat = ({ cottage, state, isInTheWay }: ChatProps) => {
  const { messages, draft, status, you, name: yourName, mode } = state;
  const [isOpen, setIsOpen] = useState(() => !isInTheWay && hasSpace());
  const [lastRead, setLastRead] = useState(() => state.messages.at(-1)?.number ?? 0);
  const log = useRef<HTMLOListElement>(null);
  const last = messages.at(-1)?.number ?? 0;
  const unread = messages.filter(({ number, by }) => number > lastRead && by !== you).length;

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [last, isOpen]);

  const toggle = (): void => {
    setLastRead(last);
    setIsOpen(!isOpen);
  };

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    cottage.say();
  };

  if (!isOpen) {
    return (
      <button type="button" className="button chat-toggle" onClick={toggle}>
        <PixelIcon name="chat" /> Chat{unread > 0 && ` (${unread})`}
      </button>
    );
  }

  return (
    <section className="card chat" aria-label="Chat">
      <header>
        <h2>Chat</h2>
        <IconButton icon="close" label="Hide the chat" onClick={toggle} />
      </header>
      <ol ref={log} role="log" aria-live="polite" tabIndex={0}>
        <li className="hint">
          We keep messages for {MESSAGE_DAYS} days. Only the admins of cottage.blue can look them up.
        </li>
        {messages.map(({ number, name, text }) => (
          <li key={number}><b><bdi>{name}</bdi></b> <bdi>{text}</bdi></li>
        ))}
      </ol>
      {!yourName && mode !== 'dress' && (
        <p className="hint">
          You are called Moth. <button type="button" className="link" onClick={() => cottage.setMode('dress')}>Pick a name</button>
        </p>
      )}
      <form onSubmit={submit}>
        <input
          type="text"
          aria-label="Message"
          placeholder="Say something"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={LONGEST_MESSAGE}
          value={draft}
          onChange={({ target }) => cottage.setDraft(target.value)}
        />
        <IconButton icon="send" label="Send" isDisabled={status !== 'online' || !draft.trim()} />
      </form>
    </section>
  );
};
