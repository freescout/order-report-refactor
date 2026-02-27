import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

const EXPECTED_PATH = path.resolve("legacy/expected/report.txt");

function run(command: string): string {
  return execSync(command, { encoding: "utf-8" });
}

beforeAll(() => {
  if (!fs.existsSync(EXPECTED_PATH)) {
    fs.mkdirSync(path.dirname(EXPECTED_PATH), { recursive: true });
    fs.writeFileSync(
      EXPECTED_PATH,
      run("ts-node legacy/orderReportLegacy.ts"),
      "utf-8",
    );
  }
});
describe("Golden Master", () => {
  it("refactored output is identical to legacy output character by character", () => {
    const expected = fs.readFileSync(EXPECTED_PATH, "utf-8");
    const actual = run("ts-node src/index.ts");
    expect(actual).toBe(expected);
  });
});
