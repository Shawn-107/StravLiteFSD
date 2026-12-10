// The chosen route IDs. An empty string means that drop-down is not set.

export function toggleSelection(ids, id) {
  const chosen = ids.filter(Boolean);
  if (chosen.includes(id)) return chosen.filter((item) => item !== id);
  return chosen.length < 2 ? [...chosen, id] : chosen;
}

export function addSelection(ids, id) {
  const chosen = ids.filter(Boolean);
  if (chosen.includes(id)) return chosen;
  return chosen.length < 2 ? [...chosen, id] : [chosen[0], id];
}

export function setSlot(ids, index, id) {
  const next = [ids[0] ?? '', ids[1] ?? ''];
  next[index] = id;
  if (id && next[1 - index] === id) next[1 - index] = '';
  return next;
}
