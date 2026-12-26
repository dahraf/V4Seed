// The map of the money: which addresses are open on it, and where each one stands. Pure functions, drawn by src/check-page.js.

export const START = ''; // the id of a transaction that the map starts from
export const FIRST = 6; // addresses that one press on + brings

// `open`: what the visitor opened, in order: [{ id, side: 'came' | 'went', limit }]. `sidesOf(id)`: { came, went } as in trace.js, undefined while unknown.
// Nodes: Map of id to { id, col, by }, `by` the place in `open` that brought it. Columns count along the way of the money, 0 is the start.
// Edges: { from, to, amount, count }. The same payment read from both of its ends is one edge. More: { id, side, col, count }, what is not shown yet.
export function buildGraph(root, open, sidesOf) {
  const nodes = new Map([[root, { id: root, col: 0, by: -1 }]]), edges = new Map(), more = [], used = new Set();
  // An address opened on a branch that was closed meanwhile is not on the map, so go on until nothing new comes.
  for (let grew = true; grew;) {
    grew = false;
    open.forEach(({ id, side, limit }, i) => {
      const list = sidesOf(id)?.[side], me = nodes.get(id);
      if (used.has(i) || !me || !list) return;
      used.add(i);
      grew = true;
      const col = me.col + (side === 'came' ? -1 : 1);
      for (const x of list.slice(0, limit)) {
        if (!nodes.has(x.address)) nodes.set(x.address, { id: x.address, col, by: i });
        const [from, to] = side === 'came' ? [x.address, id] : [id, x.address], name = `${from}>${to}`, old = edges.get(name);
        // Each end shows only its latest transfers, so the end that saw more is nearer to the truth.
        if (!old || old.amount < x.amount) edges.set(name, { from, to, amount: x.amount, count: x.count });
      }
      if (list.length > limit) more.push({ id, side, col, by: i, count: list.length - limit });
    });
  }
  return { nodes, edges: [...edges.values()], more };
}

// Closing a side takes away what only it brought, also what was opened further on.
export function close(root, open, id, side, sidesOf) {
  const left = open.filter((x) => x.id !== id || x.side !== side), { nodes } = buildGraph(root, left, sidesOf);
  return left.filter((x) => nodes.has(x.id));
}

// Heights that keep the order and a distance of 1, as near as possible to the wished ones.
export function spread(wished) {
  const blocks = [];
  wished.forEach((y, i) => {
    let b = { sum: y - i, n: 1 };
    while (blocks.length && blocks.at(-1).sum / blocks.at(-1).n > b.sum / b.n) { const a = blocks.pop(); b = { sum: a.sum + b.sum, n: a.n + b.n }; }
    blocks.push(b);
  });
  return blocks.flatMap((b) => Array(b.n).fill(b.sum / b.n)).map((y, i) => y + i);
}

// Height of every node and of every "more", in rows, 0 at the start: a Map of id to row, those of "more" under the object itself.
export function layout({ nodes, more }, open) {
  const all = [...[...nodes.values()].map((x) => ({ key: x.id, col: x.col, by: x.by })), ...more.map((x) => ({ key: x, col: x.col, by: x.by }))];
  const groups = Map.groupBy(all, (x) => x.by), columns = [...Map.groupBy(all, (x) => x.col).values()], rows = new Map(all.map((x) => [x.key, 0]));
  // A column that had to give way moves what hangs on it, so look a few times.
  for (let turn = 0; turn < 4; turn++) {
    const wish = new Map();
    for (const x of all) {
      const group = groups.get(x.by);
      wish.set(x, x.by < 0 ? 0 : rows.get(open[x.by].id) + group.indexOf(x) - (group.length - 1) / 2);
    }
    for (const column of columns) {
      const order = column.toSorted((a, b) => wish.get(a) - wish.get(b) || a.by - b.by);
      spread(order.map((x) => wish.get(x))).forEach((y, i) => rows.set(order[i].key, y));
    }
  }
  return rows;
}
