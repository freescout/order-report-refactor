import * as path from "path";
import {
  parseCustomers,
  parseOrders,
  parseProducts,
  parsePromotions,
  parseShippingZone,
} from "./parsers/csv";

const base = path.join(__dirname, "../legacy/data");
const custPath = path.join(base, "customers.csv");
const orderPath = path.join(base, "orders.csv");
const productPath = path.join(base, "products.csv");
const shippingZonePath = path.join(base, "shipping_zones.csv");
const promotionPath = path.join(base, "promotions.csv");

const customers = parseCustomers(custPath);
const orders = parseOrders(orderPath);
const products = parseProducts(productPath);
const shippingZones = parseShippingZone(shippingZonePath);
const promotions = parsePromotions(promotionPath);
