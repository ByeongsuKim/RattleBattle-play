// 단계와 코드를 Rattle 프로그램이 읽는 바이트로 바꾸고, 돌아온 기록을 풉니다.
const TILE = { ' ': 0, '.': 1, '#': 2, 'G': 3, '*': 4, 'N': 5 };
function readMap(map) {
  const h = map.rows.length, w = Math.max(...map.rows.map(r => r.length)), cells = [], nums = [], num = (map.num || []).slice();
  let x = 0, y = 0, way = 0;
  map.rows.forEach((r, j) => { for (let i = 0; i < w; i++) {
    let c = r[i] || ' '; const d = '>v<^'.indexOf(c);
    if (d >= 0) { x = i; y = j; way = d; c = '.'; }
    cells.push(TILE[c]); nums.push(c === 'N' ? num.shift() : 0);
  } });
  return { w, h, cells, nums, x, y, way, say: map.say || [] };
}
function pack(level, map, source) {
  const m = level.judge ? readMap({ rows: ['>'] }) : readMap(map), J = level.judge;
  const head = [J ? 1 : 0, m.w, m.h, m.x, m.y, m.way, m.say.length, J ? J.inputs : 0, (J ? J.lo : 0) + 128, (J ? J.hi : 0) + 128, 0, 0, 0, 0, 0, 0];
  const says = m.say.flatMap(v => [(v + 32768) & 255, (v + 32768) >> 8]);
  const text = new TextEncoder().encode(source + (J ? '\n' + J.src : ''));
  return new Uint8Array([...head, ...m.cells, ...m.nums.map(n => n + 128), ...says, ...text]);
}
function unpack(bytes) {
  const b = new Uint8Array(bytes), v = new DataView(b.buffer, b.byteOffset, b.length), records = [], out = { records, error: 1, a: 0, b: 0, line: 0, from: 0, size: 0, used: 0 };
  for (let i = 0; i + 16 <= b.length; i += 16) {
    const [k, x, y, z] = [0, 4, 8, 12].map(o => v.getInt32(i + o, true));
    if (k === 99) { out.error = x; out.a = y; out.b = z; }
    else if (k === 98) { out.line = x; out.from = y; out.size = z; }
    else if (k === 97) out.used = x;
    else if (k === 96) out.counter = [x, y, z];
    else records.push([k, x, y, z]);
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { pack, unpack, readMap };
