import { readFileSync } from "node:fs";
import { hundred, difference, price, deck, basket, pair } from "../web/model.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("Apportion all 100 without inventing missing methods", () => {
  for (const vs of [
    [33.3, 33.3, 33.3],
    [17.9, 14.2, 26, 8, 6.7, 16, 2.7, 2.3, 6.2],
    [53.7, 18.3, 1, null, 24.7, null, null, null, 2.3],
  ]) {
    const mix = hundred(vs);
    assert.equal(mix.length, 100);
    assert.ok(mix.every((i) => vs[i] != null));
  }
});

const { rows, sample } = JSON.parse(readFileSync(new URL("../web/series.json",import.meta.url)));
test("Amounts are optional but only positive cent values are priced", () => {
  assert.equal(price("  "), null);
  assert.deepEqual(["2.1", "2,15", ".05", "0.29", "5"].map(price), [210,215,5,29,500]);
  for (const s of ["$3","1,234","0.0","-50","1e3","999999999999999999999"]) {
    assert.ok(Number.isNaN(price(s)));
  }
  const a=basket(sample);
  assert.deepEqual([a.cash,a.count,a.volume,a.bills,a.spent],[2,5,40,650,10620]);
  assert.equal(a.value.toFixed(1),"6.1");
  assert.equal(basket([]).volume,null);
  const partial=basket([["",false,null],["",true,200]]);
  assert.deepEqual([partial.volume,partial.value,partial.spent],[50,null,null]);
  assert.throws(()=>basket([["",true,Number.MAX_SAFE_INTEGER],["",true,1]]),RangeError);
});
test("Wallet differences use dollars and gaps propagate", () => {
  assert.deepEqual(pair(rows,2009,2025,0).map(r=>r.delta),[-35.8,-13.1,-19,69]);
  assert.deepEqual(pair(rows,2025,2009,0).map(r=>r.delta),[35.8,13.1,19,-69]);
  assert.deepEqual(pair(rows,2020,2025,3).map(r=>r.delta),[null,null,null,null]);
  assert.equal(difference(0,1.1),1.1);
});
test("Deck draws all years once, beginning with the requested survey", () => {
  const years=[...new Set(rows.map(r=>r[0]))];
  for(const first of years) {
    const draw=deck(years,first,()=>0.45);
    assert.equal(draw[0],first);
    assert.deepEqual(draw.sort(),years);
  }
});
