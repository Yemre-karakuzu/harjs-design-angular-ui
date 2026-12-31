import assert from "node:assert/strict";
import { test } from "node:test";
import STYLE from "./STYLE.ts";

test("ToLength sayıya px ekler, metni olduğu gibi bırakır", () => {
  assert.equal(STYLE.ToLength(12), "12px");
  assert.equal(STYLE.ToLength("var(--space-12)"), "var(--space-12)");
  assert.equal(STYLE.ToLength(), undefined);
});

test("ToGap rowGap ve columnGap değerlerini gap'in önüne koyar", () => {
  assert.equal(STYLE.ToGap(), undefined);
  assert.equal(STYLE.ToGap("var(--space-12)"), "var(--space-12)");
  assert.equal(STYLE.ToGap(8, 4), "4px 8px");
  assert.equal(STYLE.ToGap(undefined, undefined, 16), "normal 16px");
  assert.equal(STYLE.ToGap("4px calc(1px + 2px)", 8), "8px calc(1px + 2px)");
});

test("Compact boş alanları atar, 0 değerini korur", () => {
  assert.deepEqual(STYLE.Compact({ flex: 0, gap: undefined, width: null }), { flex: 0 });
});
