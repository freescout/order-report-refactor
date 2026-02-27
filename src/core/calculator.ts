import {
  CustomerSummary,
  Order,
  Product,
  Promotion,
  ShippingZone,
} from "../types";

const TAX_RATE = 0.2;
const SHIPPING_FREE_THRESHOLD = 50;
const LOYALTY_RATIO = 0.01;
const HANDLING_FEE = 2.5;
const MAX_DISCOUNT = 200;
const MORNING_BONUS_RATE = 0.03;
const MORNING_HOUR_LIMIT = 10;
const WEEKEND_BONUS_RATE = 1.05;

export function calculateLoyaltyPoints(
  orders: Order[],
): Record<string, number> {
  const loyaltyPoints: Record<string, number> = {};
  for (const order of orders) {
    const cid = order.customer_id;
    if (!loyaltyPoints[cid]) {
      loyaltyPoints[cid] = 0;
    }
    loyaltyPoints[cid] += order.qty * order.unit_price * LOYALTY_RATIO;
  }
  return loyaltyPoints;
}

export function calculateMorningBonus(lineTotal: number, time: string): number {
  const hour = parseInt(time.split(":")[0], 10);

  if (hour < MORNING_HOUR_LIMIT) {
    return lineTotal * MORNING_BONUS_RATE;
  }

  return 0;
}

export function calculateLineTotal(
  order: Order,
  basePrice: number,
  promotion: Promotion | undefined,
): { lineTotal: number; morningBonus: number } {
  let discountRate = 0;
  let fixedDiscount = 0;

  if (promotion && promotion.active) {
    if (promotion.type === "PERCENTAGE") {
      discountRate = parseFloat(promotion.value) / 100;
    } else if (promotion.type === "FIXED") {
      fixedDiscount = parseFloat(promotion.value);
    }
  }

  let lineTotal =
    order.qty * basePrice * (1 - discountRate) - fixedDiscount * order.qty;
  const morningBonus = calculateMorningBonus(lineTotal, order.time);
  lineTotal = lineTotal - morningBonus;

  return { lineTotal, morningBonus };
}

export function groupOrdersByCustomer(
  orders: Order[],
  products: Record<string, Product>,
  promotions: Record<string, Promotion>,
): Record<string, CustomerSummary> {
  const totalsByCustomer: Record<string, CustomerSummary> = {};
  for (const order of orders) {
    const cid = order.customer_id;
    const prod = products[order.product_id] || {};
    const basePrice = prod.price !== undefined ? prod.price : order.unit_price;
    const promotion = promotions[order.promo_code];

    const { lineTotal, morningBonus } = calculateLineTotal(
      order,
      basePrice,
      promotion,
    );
    if (!totalsByCustomer[cid]) {
      totalsByCustomer[cid] = {
        subtotal: 0.0,
        items: [],
        weight: 0.0,
        promoDiscount: 0.0,
        morningBonus: 0.0,
      };
    }
    totalsByCustomer[cid].subtotal += lineTotal;
    totalsByCustomer[cid].weight += (prod.weight || 1.0) * order.qty;
    totalsByCustomer[cid].items.push(order);
    totalsByCustomer[cid].morningBonus += morningBonus;
  }
  return totalsByCustomer;
}

export function calculateVolumeDiscount(
  subtotal: number,
  level: string,
): number {
  let disc = 0.0;
  if (subtotal > 50) {
    disc = subtotal * 0.05;
  }
  if (subtotal > 100) {
    disc = subtotal * 0.1;
  }
  if (subtotal > 500) {
    disc = subtotal * 0.15;
  }
  if (subtotal > 1000 && level === "PREMIUM") {
    disc = subtotal * 0.2;
  }
  return disc;
}

export function applyWeekendBonus(disc: number, date: string): number {
  const dayOfWeek = date ? new Date(date).getDay() : 0;
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    disc = disc * WEEKEND_BONUS_RATE;
  }
  return disc;
}

export function calculateLoyaltyDiscount(points: number): number {
  let loyaltyDiscount = 0.0;
  if (points > 100) {
    loyaltyDiscount = Math.min(points * 0.1, 50.0);
  }
  if (points > 500) {
    loyaltyDiscount = Math.min(points * 0.15, 100.0);
  }
  return loyaltyDiscount;
}

export function applyDiscountCap(
  disc: number,
  loyaltyDiscount: number,
): { disc: number; loyaltyDiscount: number; totalDiscount: number } {
  let totalDiscount = disc + loyaltyDiscount;
  if (totalDiscount > MAX_DISCOUNT) {
    const ratio = MAX_DISCOUNT / totalDiscount;
    disc = disc * ratio;
    loyaltyDiscount = loyaltyDiscount * ratio;
    totalDiscount = MAX_DISCOUNT;
  }
  return { disc, loyaltyDiscount, totalDiscount };
}

export function calculateTax(
  subtotal: number,
  totalDiscount: number,
  items: Order[],
  products: Record<string, Product>,
): number {
  let tax = 0.0;
  const taxable = subtotal - totalDiscount;
  let allTaxable = true;

  for (const item of items) {
    const prod = products[item.product_id];
    if (prod && prod.taxable === false) {
      allTaxable = false;
      break;
    }
  }
  if (allTaxable) {
    tax = Math.round(taxable * TAX_RATE * 100) / 100;
  } else {
    for (const item of items) {
      const prod = products[item.product_id];
      if (prod && prod.taxable !== false) {
        const itemTotal = item.qty * (prod.price || item.unit_price);
        tax += itemTotal * TAX_RATE;
      }
    }
    tax = Math.round(tax * 100) / 100;
  }

  return tax;
}

export function calculateShipping(
  subtotal: number,
  weight: number,
  zone: string,
  shippingZones: Record<string, ShippingZone>,
): number {
  let ship = 0.0;
  if (subtotal < SHIPPING_FREE_THRESHOLD) {
    const shipZone = shippingZones[zone] || { base: 5.0, per_kg: 0.5 };

    if (weight > 10) {
      ship = shipZone.base + (weight - 10) * shipZone.per_kg;
    } else if (weight > 5) {
      ship = shipZone.base + (weight - 5) * 0.3;
    } else {
      ship = shipZone.base;
    }

    if (zone === "ZONE3" || zone === "ZONE4") {
      ship = ship * 1.2;
    }
  } else {
    if (weight > 20) {
      ship = (weight - 20) * 0.25;
    }
  }

  return ship;
}

export function calculateHandling(itemCount: number): number {
  if (itemCount > 20) return HANDLING_FEE * 2;
  if (itemCount > 10) return HANDLING_FEE;
  return 0;
}

export function getCurrencyRate(currency: string): number {
  if (currency === "USD") return 1.1;
  if (currency === "GBP") return 0.85;
  return 1.0;
}
