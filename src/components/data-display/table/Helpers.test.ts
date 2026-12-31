import assert from "node:assert/strict";
import { test } from "node:test";
import { GetColumnId } from "./Helpers.ts";

type Row = { name: string; contact: { city: string; email: string } };

test("columns of the same nested object get separate ids", () => {
  const columns = [{ key: { field: "contact", nestedKey: "city" } }, { key: { field: "contact", nestedKey: "email" } }];
  const ids = columns.map((column, index) => GetColumnId<Row>({ title: "", ...column } as never, index));
  assert.deepEqual(ids, ["contact.city", "contact.email"]);
});

test("a column id falls back to its title", () => {
  assert.equal(GetColumnId<Row>({ title: "Name", key: "name" }, 0), "name");
  assert.equal(GetColumnId<Row>({ title: "Actions" } as never, 1), "Actions");
});
