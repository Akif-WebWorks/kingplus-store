import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { listOrders } from "@/lib/db";
import { csvCell } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await listOrders();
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
    "Courier",
    "TrackingCode",
    "Notes",
  ];

  const rows = orders.map((o) => {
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
      "Content-Disposition": `attachment; filename="kingplus-orders-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
