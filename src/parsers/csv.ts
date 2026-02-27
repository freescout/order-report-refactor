import * as fs from "fs";

type Customer = any;
type Order = any;
type Product = any;
type ShippingZone = any;
type Promotion = any;

function readCsvLines(filePath: string): string[] {
  const data = fs.readFileSync(filePath, "utf-8");
  const lines = data.split("\n").filter((l) => l.trim());
  return lines;
}

export function parseCustomers(filePath: string): Record<string, Customer> {
  const lines = readCsvLines(filePath);
  const customers: Record<string, Customer> = {};
  const header = lines[0].split(",");
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(",");
    const id = parts[0];
    customers[id] = {
      id: parts[0],
      name: parts[1],
      level: parts[2] || "BASIC",
      shipping_zone: parts[3] || "ZONE1",
      currency: parts[4] || "EUR",
    };
  }
  return customers;
}

export function parseProducts(filePath: string): Record<string, Product> {
  const lines = readCsvLines(filePath);
  const products: Record<string, Product> = {};
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(",");
    try {
      products[parts[0]] = {
        id: parts[0],
        name: parts[1],
        category: parts[2],
        price: parseFloat(parts[3]),
        weight: parseFloat(parts[4] || "1.0"),
        taxable: parts[5] === "true",
      };
    } catch (e) {
      // Skip silencieux des erreurs
      continue;
    }
  }
  return products;
}

export function parseShippingZone(
  filePath: string,
): Record<string, ShippingZone> {
  const lines = readCsvLines(filePath);
  const shippingZones: Record<string, ShippingZone> = {};
  for (let i = 1; i < lines.length; i++) {
    const p = lines[i].split(",");
    shippingZones[p[0]] = {
      zone: p[0],
      base: parseFloat(p[1]),
      per_kg: parseFloat(p[2] || "0.5"),
    };
  }

  return shippingZones;
}

export function parsePromotions(filePath: string): Record<string, Promotion> {
  const promotions: Record<string, Promotion> = {};
  try {
    const lines = readCsvLines(filePath);
    for (let i = 1; i < lines.length; i++) {
      const p = lines[i].split(",");
      promotions[p[0]] = {
        code: p[0],
        type: p[1], // PERCENTAGE ou FIXED
        value: p[2],
        active: p[3] !== "false",
      };
    }
  } catch (error) {}
  return promotions;
}

export function parseOrders(filePath: string): Order[] {
  const orders: Order[] = [];
  const lines = readCsvLines(filePath);
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(",");
    try {
      const qty = parseInt(parts[3]);
      const price = parseFloat(parts[4]);

      orders.push({
        id: parts[0],
        customer_id: parts[1],
        product_id: parts[2],
        qty: qty,
        unit_price: price,
        date: parts[5],
        promo_code: parts[6] || "",
        time: parts[7] || "12:00",
      });
    } catch (e) {
      // Skip silencieux
      continue;
    }
  }
  return orders;
}
