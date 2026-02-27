import * as fs from "fs";
import * as path from "path";

export interface JsonReportEntry {
  customer_id: string;
  name: string;
  total: number;
  currency: string;
  loyalty_points: number;
}

export function printReport(report: string): void {
  console.log(report);
}

export function writeJsonReport(
  jsonData: JsonReportEntry[],
  outputPath: string,
): void {
  fs.writeFileSync(outputPath, JSON.stringify(jsonData, null, 2));
}
