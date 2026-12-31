import assert from "node:assert/strict";
import { test } from "node:test";
import { splitEmphasis } from "./helpers.ts";

test("terim yoksa metin tek parça kalır", () => {
  assert.deepEqual(splitEmphasis("Kayıt silindi"), [{ text: "Kayıt silindi", emphasized: false }]);
});

test("terimler büyük küçük harfe bakılmadan vurgulanır", () => {
  assert.deepEqual(splitEmphasis("Save the file", ["save"]), [
    { text: "Save", emphasized: true },
    { text: " the file", emphasized: false },
  ]);
});

test("uzun terim kısa olandan önce eşleşir", () => {
  assert.deepEqual(splitEmphasis("user name", ["user", "user name"]), [{ text: "user name", emphasized: true }]);
});

test("terimdeki özel karakterler düz metin sayılır", () => {
  assert.deepEqual(splitEmphasis("a.b axb", ["a.b"]), [
    { text: "a.b", emphasized: true },
    { text: " axb", emphasized: false },
  ]);
});
