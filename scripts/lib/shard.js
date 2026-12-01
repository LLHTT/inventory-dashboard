// A case of the containers takes minutes to build and start, so CI runs it in a part of
// its own, named "smoke".
const isSmoke = (item) => item.command === 'pnpm test:smoke';

/**
 * The part of `items` that one of several parallel runs takes: "smoke", or one of the
 * numbered parts of the others, named as "1/2". Without a name, all of them.
 */
export function selectShard(items, shard) {
  let selected = [];
  if (shard === undefined) selected = items;
  else if (shard === 'smoke') selected = items.filter(isSmoke);
  else {
    const [, index, count] = /^([1-9]\d*)\/([1-9]\d*)$/.exec(shard) ?? [];
    if (Number(index) <= Number(count)) {
      selected = items
        .filter((item) => !isSmoke(item))
        .filter((_, position) => position % Number(count) === Number(index) - 1);
    }
  }
  // A run that holds nothing would pass without proving anything.
  if (!selected.length) {
    throw new Error(
      `VIOLATION_SHARD must be "smoke" or "i/n" with a case for it, not "${shard}".`,
    );
  }
  return selected;
}
