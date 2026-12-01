/** The part of `items` that one of several parallel runs takes, named as "1/2". */
export function selectShard(items, shard = '1/1') {
  const [, index, count] = /^([1-9]\d*)\/([1-9]\d*)$/.exec(shard) ?? [];
  const selected =
    Number(index) <= Number(count)
      ? items.filter((_, position) => position % Number(count) === Number(index) - 1)
      : [];
  // A run that holds nothing would pass without proving anything.
  if (!selected.length) {
    throw new Error(`VIOLATION_SHARD must be "i/n" with a case for i, not "${shard}".`);
  }
  return selected;
}
