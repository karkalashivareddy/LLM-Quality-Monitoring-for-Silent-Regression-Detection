/** Parse the documented dataset CSV format without discarding quoted commas or newlines. */
export function parseDatasetCsv(source: string): Record<string, string>[] {
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let closedQuote = false;

  const finishField = () => {
    row.push(field.trim());
    field = "";
    closedQuote = false;
  };
  const finishRow = () => {
    finishField();
    if (row.length > 1 || row[0] !== "") records.push(row);
    row = [];
  };

  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (quoted) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else {
        field += character;
      }
    } else if (character === '"') {
      if (field !== "" || closedQuote) throw new Error(`CSV row ${records.length + 1}: unexpected quote`);
      quoted = true;
    } else if (character === ",") {
      finishField();
    } else if (character === "\n" || character === "\r") {
      finishRow();
      if (character === "\r" && source[index + 1] === "\n") index++;
    } else if (closedQuote && character !== " " && character !== "\t") {
      throw new Error(`CSV row ${records.length + 1}: unexpected text after closing quote`);
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error(`CSV row ${records.length + 1}: unterminated quoted field`);
  if (field !== "" || row.length > 0 || closedQuote) finishRow();
  if (records.length < 2) throw new Error("CSV must have a header and at least one data row");

  const [headers, ...values] = records;
  if (!headers.includes("input")) throw new Error("CSV header must include input");
  if (headers.some((header) => header === "") || new Set(headers).size !== headers.length) {
    throw new Error("CSV headers must be nonempty and unique");
  }
  return values.map((cells, index) => {
    if (cells.length !== headers.length) {
      throw new Error(`CSV data row ${index + 1}: expected ${headers.length} fields, received ${cells.length}`);
    }
    return Object.fromEntries(headers.map((header, column) => [header, cells[column]]));
  });
}
