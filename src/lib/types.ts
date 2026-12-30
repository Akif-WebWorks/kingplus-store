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
  chestCm: number;
  lengthCm: number;
  shoulderCm: number;
  sleeveCm: number;
}

export const SIZE_GUIDE_ROWS: StoreSizeGuideRow[] = [
  { size: "S", chestCm: 96, lengthCm: 69, shoulderCm: 43, sleeveCm: 62 },
  { size: "M", chestCm: 102, lengthCm: 71, shoulderCm: 45, sleeveCm: 64 },
  { size: "L", chestCm: 108, lengthCm: 73, shoulderCm: 47, sleeveCm: 66 },
  { size: "XL", chestCm: 114, lengthCm: 75, shoulderCm: 49, sleeveCm: 67 },
];
