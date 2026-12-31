import type { CartItem } from "./types";

export const THERMAL_SINGLE_PRICE = 1750;
export const THERMAL_COMPARE_PRICE = 2000;

export interface ThermalBundleOption {
  qty: 1 | 3 | 6 | 9;
  title: string;
  tag: string | null;
  totalPkr: number;
  compareTotalPkr: number;
  perPiecePkr: number;
  bundleDiscountPkr: number;
  freeDelivery: boolean;
}

export const THERMAL_BUNDLES: ThermalBundleOption[] = [
  {
    qty: 1,
    title: "Single",
    tag: null,
    totalPkr: 1750,
    compareTotalPkr: 2000,
    perPiecePkr: 1750,
    bundleDiscountPkr: 0,
    freeDelivery: false,
  },
  {
    qty: 3,
    title: "3-Pack",
    tag: "Most Popular",
    totalPkr: 5000,
    compareTotalPkr: 6000,
    perPiecePkr: 1667,
    bundleDiscountPkr: 250,
    freeDelivery: true,
  },
  {
    qty: 6,
    title: "6-Pack",
    tag: "Best Value",
    totalPkr: 8999,
    compareTotalPkr: 12000,
    perPiecePkr: 1500,
    bundleDiscountPkr: 1501,
    freeDelivery: true,
  },
  {
    qty: 9,
    title: "9-Pack",
    tag: "Save Big",
    totalPkr: 12599,
    compareTotalPkr: 18000,
    perPiecePkr: 1400,
    bundleDiscountPkr: 3151,
    freeDelivery: true,
  },
];

export function isThermalProductId(productId: string): boolean {
  return productId.startsWith("kp-henley-");
}

/**
 * Computes the automatic Thermal Henley bundle discount for any cart mix
 * (supports mixing and matching colors & sizes freely).
 */
export function computeThermalBundleDiscount(thermalQty: number): number {
  let remaining = Math.max(0, Math.floor(thermalQty));
  let discount = 0;

  while (remaining >= 9) {
    discount += 3151;
    remaining -= 9;
  }
  if (remaining >= 6) {
    discount += 1501;
    remaining -= 6;
  }
  if (remaining >= 3) {
    discount += 250;
    remaining -= 3;
  }

  return discount;
}

export function computeCartSummary(
  items: Pick<CartItem, "productId" | "unitPricePkr" | "quantity">[],
  shippingFlatPkr: number,
  freeShippingThresholdPkr: number
): {
  rawSubtotal: number;
  thermalQty: number;
  bundleDiscount: number;
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
} {
  let rawSubtotal = 0;
  let thermalQty = 0;

  for (const item of items) {
    rawSubtotal += item.unitPricePkr * item.quantity;
    if (isThermalProductId(item.productId)) {
      thermalQty += item.quantity;
    }
  }

  const bundleDiscount = computeThermalBundleDiscount(thermalQty);
  const subtotal = Math.max(0, rawSubtotal - bundleDiscount);
  const shippingFee =
    subtotal === 0
      ? 0
      : subtotal >= freeShippingThresholdPkr
      ? 0
      : shippingFlatPkr;

  return {
    rawSubtotal,
    thermalQty,
    bundleDiscount,
    subtotal,
    shippingFee,
    grandTotal: subtotal + shippingFee,
  };
}
