import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cssVars,
  getSiderStorageKey,
  parseStoredPinned,
  pickTheme,
  toCssSize,
} from "./helpers.ts";

test("toCssSize: number becomes px, string passes through", () => {
  assert.equal(toCssSize(280), "280px");
  assert.equal(toCssSize("4.85rem"), "4.85rem");
  assert.equal(toCssSize(undefined), undefined);
});

test("parseStoredPinned: boolean json, string flags, invalid", () => {
  assert.equal(parseStoredPinned("true"), true);
  assert.equal(parseStoredPinned("false"), false);
  assert.equal(parseStoredPinned("null"), null);
  assert.equal(parseStoredPinned(null), null);
});

test("storage key: default enum vs named instance", () => {
  assert.equal(getSiderStorageKey(undefined, "/app"), "is-menu-locked");
  assert.equal(getSiderStorageKey("shell", "/app"), "/app::shell::sider-pinned");
});

test("pickTheme prefers specific then fallback", () => {
  assert.equal(pickTheme("red", "blue"), "red");
  assert.equal(pickTheme(undefined, "blue"), "blue");
});

test("cssVars drops empty values", () => {
  const style = cssVars({ "--a": "1px", "--b": undefined });
  assert.equal(style["--a"], "1px");
  assert.equal(style["--b"], undefined);
});
