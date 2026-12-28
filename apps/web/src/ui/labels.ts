/** Turns a name such as `round-window` into a label */
export const toLabel = (name: string): string => {
  const words = name.replaceAll('-', ' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
};
