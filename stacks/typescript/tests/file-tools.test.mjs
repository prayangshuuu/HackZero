import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectText } from "../app/dashboard/file-tools/text-tools.ts";

test("text tools handle CRLF, empty files and invalid JSON", () => {
  assert.deepEqual(inspectText("hello world\r\nsecond line"), {
    lines: 2,
    words: 4,
    formatted: null,
  });
  assert.deepEqual(inspectText(""), { lines: 0, words: 0, formatted: null });
  assert.equal(
    inspectText('{"hello":[1,true]}').formatted,
    '{\n  "hello": [\n    1,\n    true\n  ]\n}\n',
  );
});
