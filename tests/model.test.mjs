import { hundred } from "../web/model.mjs";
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
