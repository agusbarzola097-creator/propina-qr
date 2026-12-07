const letterOf = (word: string): string => (Array.from(word)[0] ?? '').toLocaleUpperCase('es');

/** First letter of the first and the last word of the name, uppercased; one word gives one letter. */
export function initialsOf(displayName: string): string {
  const words = displayName.split(/\s+/).filter((word) => word !== '');
  const first = words[0];
  const last = words[words.length - 1];
  if (first === undefined || last === undefined) return '';
  return words.length === 1 ? letterOf(first) : `${letterOf(first)}${letterOf(last)}`;
}
