import { useEffect, useState } from 'react';

const SECONDS = 4;

/** A message that goes away by itself. Give it another key to show the same message again. */
export const Notice = ({ text }: { text: string }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(false), SECONDS * 1000);

    return () => clearTimeout(timer);
  }, []);

  return isVisible && <p className="card notice">{text}</p>;
};
