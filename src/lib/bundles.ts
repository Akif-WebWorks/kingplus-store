import type { CartItem } from "./types";

export const THERMAL_SINGLE_PRICE = 1250;
export const THERMAL_COMPARE_PRICE = 2000;
export const THERMAL_DEFAULT_COST = 600;

export const IRISH_SINGLE_PRICE = 1850;
export const IRISH_COMPARE_PRICE = 2000;
export const IRISH_DEFAULT_COST = 1200;

export function getDefaultCostPkr(productId: string, collectionName?: string): number {
  if (productId.startsWith("kp-irish-") || (collectionName || "").toLowerCase().includes("irish")) {
    return IRISH_DEFAULT_COST;
  }
  return THERMAL_DEFAULT_COST;
}

export interface BundleOption {
  qty: 1 | 3 | 6;
  title: string;
  tag: string | null;
  totalPkr: number;
  compareTotalPkr: number;
  perPiecePkr: number;
  bundleDiscountPkr: number;
  freeDelivery: boolean;
}

export type ThermalBundleOption = BundleOption;

export const THERMAL_BUNDLES: BundleOption[] = [
  {
    qty: 1,
    title: "Single",
    tag: null,
    totalPkr: 1250,
    compareTotalPkr: 2000,
    perPiecePkr: 1250,
    bundleDiscountPkr: 0,
    freeDelivery: false,
  },
  {
    qty: 3,
    title: "3-Pack",
    tag: "Most Popular",
    totalPkr: 3499,
    compareTotalPkr: 6000,
    perPiecePkr: 1166,
    bundleDiscountPkr: 251,
    freeDelivery: false,
  },
  {
    qty: 6,
    title: "6-Pack",
    tag: "Best Value",
    totalPkr: 5999,
    compareTotalPkr: 12000,
    perPiecePkr: 1000,
    bundleDiscountPkr: 1501,
    freeDelivery: true,
  },
];

export const IRISH_BUNDLES: BundleOption[] = [
  {
    qty: 1,
    title: "Single",
    tag: null,
    totalPkr: 1850,
    compareTotalPkr: 2000,
    perPiecePkr: 1850,
    bundleDiscountPkr: 0,
    freeDelivery: false,
  },
  {
    qty: 3,
    title: "3-Pack",
    tag: "Most Popular",
    totalPkr: 5100,
    compareTotalPkr: 6000,
    perPiecePkr: 1700,
    bundleDiscountPkr: 450,
    freeDelivery: true,
  },
  {
    qty: 6,
    title: "6-Pack",
    tag: "Best Value",
    totalPkr: 9000,
    compareTotalPkr: 12000,
    perPiecePkr: 1500,
    bundleDiscountPkr: 2100,
    freeDelivery: true,
  },
];

export function isThermalProductId(productId: string): boolean {
  return productId.startsWith("kp-henley-");
}

export function isIrishProductId(productId: string): boolean {
  return productId.startsWith("kp-irish-");
}

export function hasBundlePricing(productId: string): boolean {
  return isThermalProductId(productId) || isIrishProductId(productId);
}

export function getBundlesForProductId(productId: string): BundleOption[] {
  return isIrishProductId(productId) ? IRISH_BUNDLES : THERMAL_BUNDLES;
}

/**
 * Computes the automatic Thermal Henley bundle discount for any cart mix
 * (supports mixing and matching colors & sizes freely, up to 6-Pack tiers).
 */
export function computeThermalBundleDiscount(thermalQty: number): number {
  let remaining = Math.max(0, Math.floor(thermalQty));
  let discount = 0;

  while (remaining >= 6) {
    discount += 1501;
    remaining -= 6;
  }
  if (remaining >= 3) {
    discount += 251;
    remaining -= 3;
  }

  return discount;
}

/**
 * Computes the automatic Irish Fabric Shirt bundle discount separately
 * so Irish & Thermal packs never mix.
 */
export function computeIrishBundleDiscount(irishQty: number): number {
  let remaining = Math.max(0, Math.floor(irishQty));
  let discount = 0;

  while (remaining >= 6) {
    discount += 2100;
    remaining -= 6;
  }
  if (remaining >= 3) {
    discount += 450;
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
  irishQty: number;
  bundleDiscount: number;
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
} {
  let rawSubtotal = 0;
  let thermalQty = 0;
  let irishQty = 0;

  for (const item of items) {
    rawSubtotal += item.unitPricePkr * item.quantity;
    if (isThermalProductId(item.productId)) {
      thermalQty += item.quantity;
    } else if (isIrishProductId(item.productId)) {
      irishQty += item.quantity;
    }
  }

  const bundleDiscount =
    computeThermalBundleDiscount(thermalQty) +
    computeIrishBundleDiscount(irishQty);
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
    irishQty,
    bundleDiscount,
    subtotal,
    shippingFee,
    grandTotal: subtotal + shippingFee,
  };
}
