// The payment for two pizzas of 22 May 2010, as it stands in the Bitcoin blockchain. Public, famous and complete, so the home page can show how money is followed.
// Transactions: a1075db5…f5d48d, cca75078…ff4d79, 3b8328fe…a2e22db, 9e744590…dd1957. Read on 26 December 2026 from mempool.space.
// at: place in percent. from: [number of the place it came from, bitcoin]. The fourth place is a bare public key, the old kind without an address.
export const MONEY = [
  { id: '1XPTgDRhN8RFnzniWCddobD9iKZatrvH4', at: [50, 92], role: 'buyer', time: 1274552191, from: [] },
  { id: '17SkEw2md5avVNyYgj6RiXuQKNwkXaxFyQ', at: [50, 70], role: 'seller', time: 1274552191, from: [[0, 10000]] },
  { id: '1MLh2UVHgonJY4ZtsakoXtkcXDJ2EPU6RY', at: [24, 48], time: 1274552768, from: [[1, 5777]] },
  { id: '04cd5e9726e6afeae357b1806be25a4c3d3811775835d235417ea746b7db9eeab33cf01674b944c64561ce3388fa1abd0fa88b06c44ce81e2234aa70fe578d455d', at: [76, 48], time: 1274552768, from: [[1, 4223]] },
  { id: '18ZChqRsb7eKgH8wLg9Pfkkezux34pf6eo', at: [24, 27], time: 1274555612, from: [[2, 5777]] },
  { id: '1PrwYMffhu1XJyVXs6Ba67NidGZVjbGHCq', at: [50, 8], role: 'met', time: 1278471384, from: [[4, 5777], [3, 4223]] },
];
