import { describe, expect, it } from "vitest";
import { parseDatasetCsv } from "./parse-dataset-csv";

describe("dataset CSV import", () => {
  it("preserves quoted commas, escaped quotes, empty cells and quoted line breaks", () => {
    expect(parseDatasetCsv('input,expected_output,rubric,tags\r\n"Hello, world","He said ""yes""",,"a;b"\r\n"two\nlines",ok,,\r\n')).toEqual([
      { input: "Hello, world", expected_output: 'He said "yes"', rubric: "", tags: "a;b" },
      { input: "two\nlines", expected_output: "ok", rubric: "", tags: "" },
    ]);
  });

  it("rejects malformed records with a row-specific message", () => {
    expect(() => parseDatasetCsv('input,expected_output\n"open,value')).toThrow(/row 2: unterminated quoted field/);
    expect(() => parseDatasetCsv('input,expected_output\na,b,c')).toThrow(/data row 1: expected 2 fields, received 3/);
    expect(() => parseDatasetCsv('input,input\na,b')).toThrow(/headers must be nonempty and unique/);
  });
});
