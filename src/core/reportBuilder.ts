import { Customer, Product } from "../types";
import { CustomerSummary } from "../types";
import { JsonReportEntry } from "../io/fileWriter";
import {
  calculateVolumeDiscount,
  applyWeekendBonus,
  calculateLoyaltyDiscount,
  applyDiscountCap,
  calculateTax,
  calculateShipping,
  calculateHandling,
  getCurrencyRate,
} from "./calculator";

export interface ReportResult {
  reportText: string;
  jsonData: JsonReportEntry[];
}

export function buildReport(
  totalsByCustomer: Record<string, CustomerSummary>,
  customers: Record<string, Customer>,
  products: Record<string, Product>,
  loyaltyPoints: Record<string, number>,
  shippingZones: Record<string, any>,
): ReportResult {
  const outputLines: string[] = [];
  const jsonData: JsonReportEntry[] = [];
  let grandTotal = 0.0;
  let totalTaxCollected = 0.0;

  const sortedCustomerIds = Object.keys(totalsByCustomer).sort();

  for (const cid of sortedCustomerIds) {
    const cust = customers[cid] || {};
    const name = cust.name || "Unknown";
    const level = cust.level || "BASIC";
    const zone = cust.shipping_zone || "ZONE1";
    const currency = cust.currency || "EUR";

    const sub = totalsByCustomer[cid].subtotal;
    const weight = totalsByCustomer[cid].weight;
    const items = totalsByCustomer[cid].items;
    const morningBonus = totalsByCustomer[cid].morningBonus;
    const pts = loyaltyPoints[cid] || 0;

    let disc = calculateVolumeDiscount(sub, level);
    disc = applyWeekendBonus(disc, items[0]?.date || "");
    const loyaltyDiscount = calculateLoyaltyDiscount(pts);
    const {
      disc: finalDisc,
      loyaltyDiscount: finalLoyalty,
      totalDiscount,
    } = applyDiscountCap(disc, loyaltyDiscount);

    const tax = calculateTax(sub, totalDiscount, items, products);
    const ship = calculateShipping(sub, weight, zone, shippingZones);
    const handling = calculateHandling(items.length);
    const currencyRate = getCurrencyRate(currency);

    const total =
      Math.round(
        (sub - totalDiscount + tax + ship + handling) * currencyRate * 100,
      ) / 100;
    grandTotal += total;
    totalTaxCollected += tax * currencyRate;

    outputLines.push(`Customer: ${name} (${cid})`);
    outputLines.push(`Level: ${level} | Zone: ${zone} | Currency: ${currency}`);
    outputLines.push(`Subtotal: ${sub.toFixed(2)}`);
    outputLines.push(`Discount: ${totalDiscount.toFixed(2)}`);
    outputLines.push(`  - Volume discount: ${finalDisc.toFixed(2)}`);
    outputLines.push(`  - Loyalty discount: ${finalLoyalty.toFixed(2)}`);
    if (morningBonus > 0) {
      outputLines.push(`  - Morning bonus: ${morningBonus.toFixed(2)}`);
    }
    outputLines.push(`Tax: ${(tax * currencyRate).toFixed(2)}`);
    outputLines.push(
      `Shipping (${zone}, ${weight.toFixed(1)}kg): ${ship.toFixed(2)}`,
    );
    if (handling > 0) {
      outputLines.push(
        `Handling (${items.length} items): ${handling.toFixed(2)}`,
      );
    }
    outputLines.push(`Total: ${total.toFixed(2)} ${currency}`);
    outputLines.push(`Loyalty Points: ${Math.floor(pts)}`);
    outputLines.push("");

    jsonData.push({
      customer_id: cid,
      name,
      total,
      currency,
      loyalty_points: Math.floor(pts),
    });
  }

  outputLines.push(`Grand Total: ${grandTotal.toFixed(2)} EUR`);
  outputLines.push(`Total Tax Collected: ${totalTaxCollected.toFixed(2)} EUR`);

  return {
    reportText: outputLines.join("\n"),
    jsonData,
  };
}
