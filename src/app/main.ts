import * as path from "path";
import {
  parseCustomers,
  parseOrders,
  parseProducts,
  parsePromotions,
  parseShippingZone,
} from "../io/csvReader";
import {
  calculateLoyaltyPoints,
  groupOrdersByCustomer,
} from "../core/calculator";
import { buildReport } from "../core/reportBuilder";
import { printReport, writeJsonReport } from "../io/fileWriter";

const DATA_DIR = path.join(__dirname, "../../legacy/data");
const OUTPUT_PATH = path.join(__dirname, "../../legacy/output.json");

export function main(): void {
  const customers = parseCustomers(path.join(DATA_DIR, "customers.csv"));
  const orders = parseOrders(path.join(DATA_DIR, "orders.csv"));
  const products = parseProducts(path.join(DATA_DIR, "products.csv"));
  const shippingZones = parseShippingZone(
    path.join(DATA_DIR, "shipping_zones.csv"),
  );
  const promotions = parsePromotions(path.join(DATA_DIR, "promotions.csv"));

  const loyaltyPoints = calculateLoyaltyPoints(orders);
  const totalsByCustomer = groupOrdersByCustomer(orders, products, promotions);

  const { reportText, jsonData } = buildReport(
    totalsByCustomer,
    customers,
    products,
    loyaltyPoints,
    shippingZones,
  );

  printReport(reportText);
  writeJsonReport(jsonData, OUTPUT_PATH);
}
