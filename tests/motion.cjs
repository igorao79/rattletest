// Run with Node.js 18+ after building GENESIS.html. No browser or npm install needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('GENESIS.html');
const wasm = html.match(/atob\('([\w+/=]+)'\)/)[1];
const world = read('src/world.js').replace('@@wasm@@', wasm);
const lens = read('src/lens.js');
assert(html.includes(world) && html.includes(lens), 'Rebuild with python3 build.py');
const sim = vm.runInNewContext(world + '\n' + lens + `
  ;({create, step, W, H, nutrient, radius, nearest,
     interpolate(c, t) { blend = t; return pose(c) }})
`, { atob, document: { querySelector: () => ({getContext() {}}) }, innerWidth: 1440 });

const { create, step, W, H, radius, nutrient, nearest, interpolate } = sim;
const a = create();
const seam = { ...a.cells[0], px: W - 1, x: 1, py: 1, y: H - 1 };
const middle = interpolate(seam, .5);
assert.equal(middle.x, 0);
assert.equal(middle.y, 0);
assert.equal(nearest({cells: [seam]}, 0, 0), seam);
assert.equal(nutrient(a.food, 0, 0), nutrient(a.food, W, H));
assert(Math.abs(nutrient(a.food, W - 1e-6, 70) - nutrient(a.food, 1e-6, 70)) < .00001);

// A tracked cell must start each interval precisely at its last displayed pose.
const b = create();
let births = 0;
for (let t = 0; t < 300; t++) {
  const before = new Map(a.cells.map(c => [c.id, interpolate(c, 1)]));
  step(a);
  step(b);
  for (const c of a.cells) {
    const start = interpolate(c, 0);
    const previous = before.get(c.id);
    if (previous) {
      // Interpolation can round the last bit of a floating-point value.
      for (const key of Object.keys(start)) {
        assert(Math.abs(start[key] - previous[key]) < 1e-9, 'Discontinuity in ' + key);
      }
    } else {
      births++;
      assert.equal(start.r, 0);
    }
    assert(c.x >= 0 && c.x < W && c.y >= 0 && c.y < H);
    assert(Math.abs(c.angle - c.pa) <= .115001);
    assert(Number.isFinite(c.beat));
    assert(previous ? c.beat > c.pb : c.beat === c.pb);
    assert(c.drive >= 0 && Number.isFinite(c.drive));
    assert.equal(interpolate(c, 1).r, radius(c));
  }
}
assert(births > 0);
assert.deepEqual(a, b);
b.light = 0;
for (let i = 0; i < 10; i++) { step(a); step(b) }
assert.notDeepEqual(a.cells, b.cells);
console.log('OK — motion, wrapping, cell division and deterministic replay');
