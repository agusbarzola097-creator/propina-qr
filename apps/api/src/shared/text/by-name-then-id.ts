// One ordering for every list of named things, applied in code rather than by the database:
// a SQL ORDER BY follows the server's collation, which differs between PGlite (C) and
// production (en_US.utf8). The ICU collator ignores case and accents; the id breaks ties.
const NAME_COLLATOR = new Intl.Collator('es', { sensitivity: 'base' });

export function byNameThenId<T>(
  nameOf: (item: T) => string,
  idOf: (item: T) => string,
): (a: T, b: T) => number {
  return (a, b) => {
    const byName = NAME_COLLATOR.compare(nameOf(a), nameOf(b));
    if (byName !== 0) return byName;
    const [idA, idB] = [idOf(a), idOf(b)];
    return idA < idB ? -1 : idA > idB ? 1 : 0;
  };
}
