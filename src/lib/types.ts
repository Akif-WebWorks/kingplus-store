export type GarmentSize = "S" | "M" | "L" | "XL";

export const GARMENT_SIZES: GarmentSize[] = ["S", "M", "L", "XL"];

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  collectionName: string;
  colorName: string;
  colorHex: string;
  pricePkr: number;
  comparePricePkr: number | null;
  fabricGsm: string;
  composition: string;
  fitNote: string;
  description: string;
  frontImage: string;
  detailImage: string;
  badge: string | null;
  stock: Record<GarmentSize, number>;
  sortOrder: number;
  active: boolean;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  colorName: string;
  colorHex: string;
  size: GarmentSize;
  quantity: number;
  unitPricePkr: number;
  frontImage: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  phone: string;
  email: string | null;
  city: string;
  address: string;
  notes: string | null;
  paymentMethod: "COD";
  status: OrderStatus;
  trackingCode: string | null;
  courierName: string | null;
  subtotalPkr: number;
  shippingPkr: number;
  totalPkr: number;
  items: CartItem[];
  metaEventId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  announcementText: string;
  currency: string;
  shippingFlatPkr: number;
  freeShippingThresholdPkr: number;
  whatsappNumber: string;
  supportEmail: string;
  metaPixelId: string;
  metaCapiToken: string;
  metaTestEventCode: string;
}

export interface PublicSettings {
  brandName: string;
  tagline: string;
  announcementText: string;
  currency: string;
  shippingFlatPkr: number;
  freeShippingThresholdPkr: number;
  whatsappNumber: string;
  supportEmail: string;
  metaPixelId: string;
}

export interface StoreSizeGuideRow {
  size: GarmentSize;
  lengthIn: number;
  shoulderIn: number;
  chestIn: number;
  sleeveIn: number;
  armholeIn: number;
}

export const SIZE_GUIDE_ROWS: StoreSizeGuideRow[] = [
  { size: "S", lengthIn: 26, shoulderIn: 21, chestIn: 21, sleeveIn: 21.5, armholeIn: 8.5 },
  { size: "M", lengthIn: 27, shoulderIn: 22, chestIn: 22, sleeveIn: 22, armholeIn: 9 },
  { size: "L", lengthIn: 28, shoulderIn: 23, chestIn: 23, sleeveIn: 23, armholeIn: 9.5 },
  { size: "XL", lengthIn: 29, shoulderIn: 24, chestIn: 24, sleeveIn: 23.5, armholeIn: 10 },
];

export const SIZE_CHART_METRICS: {
  key: keyof Omit<StoreSizeGuideRow, "size">;
  label: string;
}[] = [
  { key: "lengthIn", label: "LENGTH" },
  { key: "shoulderIn", label: "SHOULDER" },
  { key: "chestIn", label: "CHEST" },
  { key: "sleeveIn", label: "SLEEVE" },
  { key: "armholeIn", label: "ARMHOLE" },
];
