import { getDefaultCostPkr, isIrishProductId, isThermalProductId } from "./bundles";
import type { CampaignRecord, OrderRecord, Product } from "./types";

export type DatePreset =
  | "this_month"
  | "last_month"
  | "last_7"
  | "last_30"
  | "all"
  | "custom";

export interface DateRangeBounds {
  start: Date | null;
  end: Date | null;
}

export function resolveDateBounds(
  preset: DatePreset,
  customFrom: string,
  customTo: string,
  now = new Date()
): DateRangeBounds {
  if (preset === "all") return { start: null, end: null };

  if (preset === "this_month") {
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
    };
  }

  if (preset === "last_month") {
    return {
      start: new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0),
      end: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
    };
  }

  if (preset === "last_7") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (preset === "last_30") {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  // custom
  const start = customFrom ? new Date(`${customFrom}T00:00:00`) : null;
  const end = customTo ? new Date(`${customTo}T23:59:59.999`) : null;
  return {
    start: start && !Number.isNaN(start.getTime()) ? start : null,
    end: end && !Number.isNaN(end.getTime()) ? end : null,
  };
}

export function isDateInBounds(isoOrDate: string, bounds: DateRangeBounds): boolean {
  const dt = new Date(isoOrDate.length === 10 ? `${isoOrDate}T12:00:00` : isoOrDate);
  if (Number.isNaN(dt.getTime())) return false;
  if (bounds.start && dt < bounds.start) return false;
  if (bounds.end && dt > bounds.end) return false;
  return true;
}

export interface OrderEconomics {
  pieces: number;
  productCostPkr: number;
  deliverySubsidyPkr: number;
  returnLossPkr: number;
  revenuePkr: number;
  grossProfitPkr: number;
  netProfitBeforeAdsPkr: number;
  profitPerPiecePkr: number;
}

export function getOrderEconomics(
  order: OrderRecord,
  productMap: Map<string, Product>,
  defaultShippingPkr: number
): OrderEconomics {
  const pieces = order.items.reduce((sum, it) => sum + it.quantity, 0);
  const rawCogs = order.items.reduce((sum, it) => {
    const live = productMap.get(it.productId);
    const unitCost =
      it.unitCostPkr != null
        ? it.unitCostPkr
        : live?.costPkr != null
        ? live.costPkr
        : getDefaultCostPkr(it.productId, it.name);
    return sum + unitCost * it.quantity;
  }, 0);

  if (order.status === "cancelled") {
    return {
      pieces: 0,
      productCostPkr: 0,
      deliverySubsidyPkr: 0,
      returnLossPkr: 0,
      revenuePkr: 0,
      grossProfitPkr: 0,
      netProfitBeforeAdsPkr: 0,
      profitPerPiecePkr: 0,
    };
  }

  if (order.status === "returned") {
    const returnLossPkr =
      order.returnLossPkr != null && order.returnLossPkr >= 0
        ? order.returnLossPkr
        : defaultShippingPkr;
    return {
      pieces: 0,
      productCostPkr: 0,
      deliverySubsidyPkr: 0,
      returnLossPkr,
      revenuePkr: 0,
      grossProfitPkr: 0,
      netProfitBeforeAdsPkr: -returnLossPkr,
      profitPerPiecePkr: 0,
    };
  }

  // Active / delivered order
  // When customer gets free delivery (shippingPkr === 0), brand pays courier fee out of pocket.
  const deliverySubsidyPkr = order.shippingPkr === 0 ? defaultShippingPkr : 0;
  const revenuePkr = order.subtotalPkr;
  const grossProfitPkr = revenuePkr - rawCogs;
  const netProfitBeforeAdsPkr = grossProfitPkr - deliverySubsidyPkr;

  return {
    pieces,
    productCostPkr: rawCogs,
    deliverySubsidyPkr,
    returnLossPkr: 0,
    revenuePkr,
    grossProfitPkr,
    netProfitBeforeAdsPkr,
    profitPerPiecePkr: pieces > 0 ? Math.round(netProfitBeforeAdsPkr / pieces) : 0,
  };
}

export interface CategoryStat {
  key: "thermal" | "irish" | "other";
  label: string;
  unitsSold: number;
  revenuePkr: number;
  cogsPkr: number;
  grossProfitPkr: number;
  avgSalePerPc: number;
  avgCostPerPc: number;
  avgProfitPerPc: number;
}

export interface MonthlyPoint {
  monthKey: string; // YYYY-MM
  label: string; // e.g. Jan 27
  orders: number;
  revenuePkr: number;
  cogsPkr: number;
  adSpendPkr: number;
  returnLossPkr: number;
  netProfitPkr: number;
}

export interface DashboardSummary {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  dispatchedOrders: number;
  deliveredOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  validOrders: number;
  piecesSold: number;
  grossRevenuePkr: number;
  productCogsPkr: number;
  deliverySubsidyPkr: number;
  returnLossPkr: number;
  adSpendPkr: number;
  activeDailyBudgetPkr: number;
  netProfitBeforeAdsPkr: number;
  netProfitAfterAdsPkr: number;
  avgProfitPerPiecePkr: number;
  avgOrderValuePkr: number;
  roas: number;
  cpaPkr: number;
  returnRatePct: number;
  categories: CategoryStat[];
  monthlySeries: MonthlyPoint[];
}

export function computeDashboardSummary(
  allOrders: OrderRecord[],
  filteredOrders: OrderRecord[],
  allCampaigns: CampaignRecord[],
  filteredCampaigns: CampaignRecord[],
  products: Product[],
  defaultShippingPkr: number
): DashboardSummary {
  const productMap = new Map(products.map((p) => [p.id, p]));

  let pendingOrders = 0;
  let confirmedOrders = 0;
  let dispatchedOrders = 0;
  let deliveredOrders = 0;
  let returnedOrders = 0;
  let cancelledOrders = 0;
  let validOrders = 0;
  let piecesSold = 0;
  let grossRevenuePkr = 0;
  let productCogsPkr = 0;
  let deliverySubsidyPkr = 0;
  let returnLossPkr = 0;

  const catBuckets: Record<
    "thermal" | "irish" | "other",
    { label: string; units: number; rev: number; cogs: number }
  > = {
    thermal: { label: "Thermal Henley", units: 0, rev: 0, cogs: 0 },
    irish: { label: "Irish Fabric Shirt", units: 0, rev: 0, cogs: 0 },
    other: { label: "Other Products", units: 0, rev: 0, cogs: 0 },
  };

  for (const order of filteredOrders) {
    if (order.status === "pending") pendingOrders++;
    else if (order.status === "confirmed") confirmedOrders++;
    else if (order.status === "dispatched") dispatchedOrders++;
    else if (order.status === "delivered") deliveredOrders++;
    else if (order.status === "returned") returnedOrders++;
    else if (order.status === "cancelled") cancelledOrders++;

    const econ = getOrderEconomics(order, productMap, defaultShippingPkr);
    returnLossPkr += econ.returnLossPkr;
    if (order.status !== "cancelled" && order.status !== "returned") {
      validOrders++;
      piecesSold += econ.pieces;
      grossRevenuePkr += econ.revenuePkr;
      productCogsPkr += econ.productCostPkr;
      deliverySubsidyPkr += econ.deliverySubsidyPkr;

      // Attribute line-item share of bundle-discounted order subtotal proportionally
      const rawOrderTotal = order.items.reduce(
        (s, it) => s + it.unitPricePkr * it.quantity,
        0
      );
      for (const it of order.items) {
        const key: "thermal" | "irish" | "other" = isThermalProductId(it.productId)
          ? "thermal"
          : isIrishProductId(it.productId)
          ? "irish"
          : "other";
        const lineRaw = it.unitPricePkr * it.quantity;
        const lineShare =
          rawOrderTotal > 0 ? (lineRaw / rawOrderTotal) * order.subtotalPkr : lineRaw;
        const live = productMap.get(it.productId);
        const unitCost =
          it.unitCostPkr != null
            ? it.unitCostPkr
            : live?.costPkr != null
            ? live.costPkr
            : getDefaultCostPkr(it.productId, it.name);

        catBuckets[key].units += it.quantity;
        catBuckets[key].rev += lineShare;
        catBuckets[key].cogs += unitCost * it.quantity;
      }
    }
  }

  const adSpendPkr = filteredCampaigns.reduce(
    (sum, c) => sum + (Number(c.spendPkr) || 0),
    0
  );
  const activeDailyBudgetPkr = allCampaigns
    .filter((c) => c.status === "active")
    .reduce((sum, c) => sum + (Number(c.dailyBudgetPkr) || 0), 0);

  const netProfitBeforeAdsPkr =
    grossRevenuePkr - productCogsPkr - deliverySubsidyPkr - returnLossPkr;
  const netProfitAfterAdsPkr = netProfitBeforeAdsPkr - adSpendPkr;

  const shippedBase = validOrders + returnedOrders;
  const categories: CategoryStat[] = (["thermal", "irish", "other"] as const)
    .filter((k) => k !== "other" || catBuckets[k].units > 0)
    .map((k) => {
      const b = catBuckets[k];
      const rev = Math.round(b.rev);
      const grossProfitPkr = rev - b.cogs;
      return {
        key: k,
        label: b.label,
        unitsSold: b.units,
        revenuePkr: rev,
        cogsPkr: b.cogs,
        grossProfitPkr,
        avgSalePerPc: b.units > 0 ? Math.round(rev / b.units) : 0,
        avgCostPerPc:
          b.units > 0
            ? Math.round(b.cogs / b.units)
            : k === "thermal"
            ? 600
            : k === "irish"
            ? 1200
            : 0,
        avgProfitPerPc: b.units > 0 ? Math.round(grossProfitPkr / b.units) : 0,
      };
    });

  // Monthly growth chart (starts at Jan 2027; never goes back to 2026)
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const LAUNCH_YEAR = 2027;
  const LAUNCH_MONTH = 0; // January
  const LAUNCH_KEY = "2027-01";
  const monthlyMap = new Map<string, MonthlyPoint>();
  const now = new Date();
  const monthsSinceLaunch =
    (now.getFullYear() - LAUNCH_YEAR) * 12 + (now.getMonth() - LAUNCH_MONTH);
  const windowEndOffset = Math.max(5, monthsSinceLaunch);
  const windowStartOffset = Math.max(0, windowEndOffset - 5);

  for (let offset = windowStartOffset; offset <= windowEndOffset; offset++) {
    const d = new Date(LAUNCH_YEAR, LAUNCH_MONTH + offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, {
      monthKey: key,
      label: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      orders: 0,
      revenuePkr: 0,
      cogsPkr: 0,
      adSpendPkr: 0,
      returnLossPkr: 0,
      netProfitPkr: 0,
    });
  }

  for (const order of allOrders) {
    const dt = new Date(order.createdAt);
    if (Number.isNaN(dt.getTime())) continue;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    if (key < LAUNCH_KEY) continue;
    let pt = monthlyMap.get(key);
    if (!pt) {
      pt = {
        monthKey: key,
        label: `${monthNames[dt.getMonth()]} ${String(dt.getFullYear()).slice(-2)}`,
        orders: 0,
        revenuePkr: 0,
        cogsPkr: 0,
        adSpendPkr: 0,
        returnLossPkr: 0,
        netProfitPkr: 0,
      };
      monthlyMap.set(key, pt);
    }
    const econ = getOrderEconomics(order, productMap, defaultShippingPkr);
    if (order.status !== "cancelled" && order.status !== "returned") {
      pt.orders += 1;
      pt.revenuePkr += econ.revenuePkr;
      pt.cogsPkr += econ.productCostPkr;
      pt.netProfitPkr += econ.netProfitBeforeAdsPkr;
    } else if (order.status === "returned") {
      pt.returnLossPkr += econ.returnLossPkr;
      pt.netProfitPkr -= econ.returnLossPkr;
    }
  }

  for (const camp of allCampaigns) {
    const raw = camp.startDate || camp.createdAt;
    const dt = new Date(raw.length === 10 ? `${raw}T12:00:00` : raw);
    if (Number.isNaN(dt.getTime())) continue;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    if (key < LAUNCH_KEY) continue;
    const pt = monthlyMap.get(key);
    if (pt) {
      pt.adSpendPkr += Number(camp.spendPkr) || 0;
      pt.netProfitPkr -= Number(camp.spendPkr) || 0;
    }
  }

  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  return {
    totalOrders: filteredOrders.length,
    pendingOrders,
    confirmedOrders,
    dispatchedOrders,
    deliveredOrders,
    returnedOrders,
    cancelledOrders,
    validOrders,
    piecesSold,
    grossRevenuePkr: Math.round(grossRevenuePkr),
    productCogsPkr: Math.round(productCogsPkr),
    deliverySubsidyPkr: Math.round(deliverySubsidyPkr),
    returnLossPkr: Math.round(returnLossPkr),
    adSpendPkr: Math.round(adSpendPkr),
    activeDailyBudgetPkr: Math.round(activeDailyBudgetPkr),
    netProfitBeforeAdsPkr: Math.round(netProfitBeforeAdsPkr),
    netProfitAfterAdsPkr: Math.round(netProfitAfterAdsPkr),
    avgProfitPerPiecePkr:
      piecesSold > 0 ? Math.round(netProfitAfterAdsPkr / piecesSold) : 0,
    avgOrderValuePkr:
      validOrders > 0 ? Math.round(grossRevenuePkr / validOrders) : 0,
    roas: adSpendPkr > 0 ? Number((grossRevenuePkr / adSpendPkr).toFixed(2)) : 0,
    cpaPkr: validOrders > 0 && adSpendPkr > 0 ? Math.round(adSpendPkr / validOrders) : 0,
    returnRatePct:
      shippedBase > 0 ? Number(((returnedOrders / shippedBase) * 100).toFixed(1)) : 0,
    categories,
    monthlySeries,
  };
}
