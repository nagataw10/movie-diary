/* Tujuan modul
 * Menggabungkan perubahan arsip dari dua perangkat dan mendeteksi perubahan yang bertabrakan.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MovieArchiveMerge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === 'object')
      return Object.fromEntries(
        Object.keys(value)
          .sort()
          .map((key) => [key, canonical(value[key])]),
      );
    return value;
  }
  const equal = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
  const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  // Menggabungkan perubahan lokal dan cloud berdasarkan versi dasar.
  function merge(base, local, remote) {
    if (!base || !local || !remote) return null;
    const result = {};
    for (const key of new Set([
      ...Object.keys(base),
      ...Object.keys(local),
      ...Object.keys(remote),
    ])) {
      const b = base[key],
        l = local[key],
        r = remote[key];
      if (equal(l, r)) {
        result[key] = copy(l);
        continue;
      }
      if (equal(l, b)) {
        result[key] = copy(r);
        continue;
      }
      if (equal(r, b)) {
        result[key] = copy(l);
        continue;
      }
      if (![b, l, r].every(Array.isArray)) return null;
      if (
        ![b, l, r].every(
          (items) =>
            items.every((x) => x && typeof x.id === 'string') &&
            new Set(items.map((x) => x.id)).size === items.length,
        )
      )
        return null;
      const maps = [b, l, r].map((items) => new Map(items.map((x) => [x.id, x])));
      const common = b.map((x) => x.id).filter((id) => maps[1].has(id) && maps[2].has(id));
      const commonSet = new Set(common),
        lo = l.map((x) => x.id).filter((id) => commonSet.has(id)),
        ro = r.map((x) => x.id).filter((id) => commonSet.has(id));
      const localReordered = !equal(common, lo),
        remoteReordered = !equal(common, ro);
      if (localReordered && remoteReordered && !equal(lo, ro)) return null;
      const first = localReordered && !remoteReordered ? l : r,
        second = first === l ? r : l;
      const ids = [
          ...new Set([
            ...first.map((x) => x.id),
            ...second.map((x) => x.id),
            ...b.map((x) => x.id),
          ]),
        ],
        items = [];
      for (const id of ids) {
        const [bv, lv, rv] = maps.map((m) => m.get(id));
        let chosen;
        if (equal(lv, rv)) chosen = lv;
        else if (equal(lv, bv)) chosen = rv;
        else if (equal(rv, bv)) chosen = lv;
        else return null;
        if (chosen !== undefined) items.push(copy(chosen));
      }
      result[key] = items;
    }
    return result;
  }
  return { equal, merge };
});
