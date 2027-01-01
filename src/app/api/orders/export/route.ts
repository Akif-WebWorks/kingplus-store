import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getOrderEconomics } from "@/lib/analytics";
import { getSettings, listOrders, listProducts } from "@/lib/db";
import { csvCell } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [orders, products, settings] = await Promise.all([
    listOrders(),
    listProducts(true),
    getSettings(),
  ]);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const headers = [
    "OrderCode",
    "Date",
    "Status",
    "CustomerName",
    "Phone",
    "City",
    "Address",
    "Items",
    "SubtotalPKR",
    "ShippingPKR",
    "CODAmountPKR",
    "ItemsCostPKR",
    "DeliverySubsidyPKR",
    "ReturnLossPKR",
    "NetProfitPKR",
    "Courier",
    "TrackingCode",
    "Notes",
  ];

  const rows = orders.map((o) => {
    const econ = getOrderEconomics(o, productMap, settings.shippingFlatPkr);
    const itemsSummary = o.items
      .map((i) => `${i.name} (${i.colorName}, ${i.size}) x${i.quantity}`)
      .join(" | ");
    return [
      o.orderCode,
      o.createdAt,
      o.status,
      o.customerName,
      o.phone,
      o.city,
      o.address,
      itemsSummary,
      o.subtotalPkr,
      o.shippingPkr,
      o.totalPkr,
      econ.productCostPkr,
      econ.deliverySubsidyPkr,
      econ.returnLossPkr,
      econ.netProfitBeforeAdsPkr,
      o.courierName || "",
      o.trackingCode || "",
      o.notes || "",
    ]
      .map(csvCell)
      .join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "Content-Disposition": `attachment; filename="kingplus-orders-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
