import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { DEFAULT_SETTINGS, IRISH_SEED_PRODUCTS, SEED_PRODUCTS } from "./seed";
import {
  computeCartSummary,
  IRISH_COMPARE_PRICE,
  IRISH_SINGLE_PRICE,
  isIrishProductId,
  isThermalProductId,
  THERMAL_COMPARE_PRICE,
  THERMAL_SINGLE_PRICE,
} from "./bundles";
import type {
  CartItem,
  GarmentSize,
  OrderRecord,
  OrderStatus,
  Product,
  PublicSettings,
  StoreSettings,
} from "./types";

interface LocalStoreData {
  products: Product[];
  orders: OrderRecord[];
  settings: StoreSettings;
  nextOrderSeq: number;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

let mysqlPool: Pool | null = null;
let mysqlInitialized = false;

export function getDbEngine(): "mysql" | "json" {
  const hasMysql =
    Boolean(process.env.MYSQL_HOST?.trim()) &&
    Boolean(process.env.MYSQL_USER?.trim()) &&
    Boolean(process.env.MYSQL_DATABASE?.trim());
  return hasMysql ? "mysql" : "json";
}

function getPool(): Pool {
  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 8,
      queueLimit: 0,
      charset: "utf8mb4",
    });
  }
  return mysqlPool;
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val == null) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function mapProductRow(row: RowDataPacket): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    subtitle: String(row.subtitle || ""),
    collectionName: String(row.collection_name || "Thermal Fabric Henley"),
    colorName: String(row.color_name),
    colorHex: String(row.color_hex),
    pricePkr: Number(row.price_pkr),
    comparePricePkr:
      row.compare_price_pkr != null ? Number(row.compare_price_pkr) : null,
    fabricGsm: String(row.fabric_gsm || "280 GSM Thermal Waffle"),
    composition: String(row.composition || "100% Combed Cotton"),
    fitNote: String(row.fit_note || "Tailored Regular Fit"),
    description: String(row.description || ""),
    frontImage: String(row.front_image),
    detailImage: String(row.detail_image || row.front_image),
    badge: row.badge ? String(row.badge) : null,
    stock: parseJsonField<Record<GarmentSize, number>>(row.stock_json, {
      S: 0,
      M: 0,
      L: 0,
      XL: 0,
    }),
    sortOrder: Number(row.sort_order || 0),
    active: Boolean(row.active),
  };
}

function mapOrderRow(row: RowDataPacket): OrderRecord {
  return {
    id: String(row.id),
    orderCode: String(row.order_code),
    customerName: String(row.customer_name),
    phone: String(row.phone),
    email: row.email ? String(row.email) : null,
    city: String(row.city),
    address: String(row.address),
    notes: row.notes ? String(row.notes) : null,
    paymentMethod: "COD",
    status: String(row.status) as OrderStatus,
    trackingCode: row.tracking_code ? String(row.tracking_code) : null,
    courierName: row.courier_name ? String(row.courier_name) : null,
    subtotalPkr: Number(row.subtotal_pkr),
    shippingPkr: Number(row.shipping_pkr),
    totalPkr: Number(row.total_pkr),
    items: parseJsonField<CartItem[]>(row.items_json, []),
    metaEventId: row.meta_event_id ? String(row.meta_event_id) : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

async function ensureMysql(): Promise<Pool> {
  const pool = getPool();
  if (mysqlInitialized) return pool;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS kp_products (
      id VARCHAR(64) PRIMARY KEY,
      slug VARCHAR(120) NOT NULL UNIQUE,
      name VARCHAR(160) NOT NULL,
      subtitle VARCHAR(200) NOT NULL DEFAULT '',
      collection_name VARCHAR(120) NOT NULL DEFAULT 'Thermal Fabric Henley',
      color_name VARCHAR(80) NOT NULL,
      color_hex VARCHAR(16) NOT NULL,
      price_pkr INT NOT NULL,
      compare_price_pkr INT NULL,
      fabric_gsm VARCHAR(64) NOT NULL DEFAULT '280 GSM Thermal Waffle',
      composition VARCHAR(120) NOT NULL DEFAULT '100% Combed Cotton',
      fit_note VARCHAR(120) NOT NULL DEFAULT 'Tailored Regular Fit',
      description TEXT NOT NULL,
      front_image VARCHAR(500) NOT NULL,
      detail_image VARCHAR(500) NOT NULL,
      badge VARCHAR(40) NULL,
      stock_json JSON NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS kp_orders (
      id VARCHAR(64) PRIMARY KEY,
      order_code VARCHAR(32) NOT NULL UNIQUE,
      customer_name VARCHAR(140) NOT NULL,
      phone VARCHAR(40) NOT NULL,
      email VARCHAR(160) NULL,
      city VARCHAR(80) NOT NULL,
      address TEXT NOT NULL,
      notes TEXT NULL,
      payment_method VARCHAR(32) NOT NULL DEFAULT 'COD',
      status VARCHAR(32) NOT NULL DEFAULT 'pending',
      tracking_code VARCHAR(100) NULL,
      courier_name VARCHAR(60) NULL,
      subtotal_pkr INT NOT NULL,
      shipping_pkr INT NOT NULL,
      total_pkr INT NOT NULL,
      items_json JSON NOT NULL,
      meta_event_id VARCHAR(100) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_kp_orders_created (created_at DESC),
      INDEX idx_kp_orders_status (status),
      INDEX idx_kp_orders_phone (phone)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS kp_settings (
      id TINYINT PRIMARY KEY,
      brand_name VARCHAR(80) NOT NULL DEFAULT 'KingPlus',
      tagline VARCHAR(120) NOT NULL DEFAULT 'The Right Choice!',
      announcement_text VARCHAR(255) NOT NULL,
      currency VARCHAR(8) NOT NULL DEFAULT 'PKR',
      shipping_flat_pkr INT NOT NULL DEFAULT 250,
      free_shipping_threshold_pkr INT NOT NULL DEFAULT 5000,
      whatsapp_number VARCHAR(32) NOT NULL DEFAULT '',
      support_email VARCHAR(140) NOT NULL DEFAULT 'orders@kingplus.pk',
      meta_pixel_id VARCHAR(64) NOT NULL DEFAULT '',
      meta_capi_token VARCHAR(255) NOT NULL DEFAULT '',
      meta_test_event_code VARCHAR(64) NOT NULL DEFAULT '',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Seed products once if empty
  const [prodCountRows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM kp_products"
  );
  if (Number(prodCountRows[0]?.cnt || 0) === 0) {
    for (const p of SEED_PRODUCTS) {
      await pool.query(
        `INSERT INTO kp_products (
          id, slug, name, subtitle, collection_name, color_name, color_hex,
          price_pkr, compare_price_pkr, fabric_gsm, composition, fit_note,
          description, front_image, detail_image, badge, stock_json, sort_order, active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.slug,
          p.name,
          p.subtitle,
          p.collectionName,
          p.colorName,
          p.colorHex,
          p.pricePkr,
          p.comparePricePkr,
          p.fabricGsm,
          p.composition,
          p.fitNote,
          p.description,
          p.frontImage,
          p.detailImage,
          p.badge,
          JSON.stringify(p.stock),
          p.sortOrder,
          p.active ? 1 : 0,
        ]
      );
    }
  }

  // Seed settings row once
  await pool.query(
    `INSERT IGNORE INTO kp_settings (
      id, brand_name, tagline, announcement_text, currency,
      shipping_flat_pkr, free_shipping_threshold_pkr, whatsapp_number,
      support_email, meta_pixel_id, meta_capi_token, meta_test_event_code
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      DEFAULT_SETTINGS.brandName,
      DEFAULT_SETTINGS.tagline,
      DEFAULT_SETTINGS.announcementText,
      DEFAULT_SETTINGS.currency,
      DEFAULT_SETTINGS.shippingFlatPkr,
      DEFAULT_SETTINGS.freeShippingThresholdPkr,
      DEFAULT_SETTINGS.whatsappNumber,
      DEFAULT_SETTINGS.supportEmail,
      DEFAULT_SETTINGS.metaPixelId,
      DEFAULT_SETTINGS.metaCapiToken,
      DEFAULT_SETTINGS.metaTestEventCode,
    ]
  );

  mysqlInitialized = true;
  return pool;
}

async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalStoreData;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : SEED_PRODUCTS,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      nextOrderSeq: Number(parsed.nextOrderSeq || 1001),
    };
  } catch {
    const initial: LocalStoreData = {
      products: SEED_PRODUCTS,
      orders: [],
      settings: DEFAULT_SETTINGS,
      nextOrderSeq: 1001,
    };
    await writeLocalStore(initial);
    return initial;
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

// ------------------------------------------------------------------
// Public / Admin Data Access Functions
// ------------------------------------------------------------------

export async function listProducts(includeInactive = false): Promise<Product[]> {
  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    const [irishRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS cnt FROM kp_products WHERE id LIKE 'kp-irish-%'"
    );
    if (Number(irishRows[0]?.cnt || 0) === 0) {
      await pool.query(
        "UPDATE kp_products SET sort_order = sort_order + 6 WHERE id LIKE 'kp-henley-%'"
      );
      for (const p of IRISH_SEED_PRODUCTS) {
        await pool.query(
          `INSERT IGNORE INTO kp_products (
            id, slug, name, subtitle, collection_name, color_name, color_hex,
            price_pkr, compare_price_pkr, fabric_gsm, composition, fit_note,
            description, front_image, detail_image, badge, stock_json, sort_order, active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id,
            p.slug,
            p.name,
            p.subtitle,
            p.collectionName,
            p.colorName,
            p.colorHex,
            p.pricePkr,
            p.comparePricePkr,
            p.fabricGsm,
            p.composition,
            p.fitNote,
            p.description,
            p.frontImage,
            p.detailImage,
            p.badge,
            JSON.stringify(p.stock),
            p.sortOrder,
            p.active ? 1 : 0,
          ]
        );
      }
    }

    // Ensure any newly added seed products (e.g., new Thermal colors) appear automatically
    for (const p of SEED_PRODUCTS) {
      await pool.query(
        `INSERT IGNORE INTO kp_products (
          id, slug, name, subtitle, collection_name, color_name, color_hex,
          price_pkr, compare_price_pkr, fabric_gsm, composition, fit_note,
          description, front_image, detail_image, badge, stock_json, sort_order, active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.slug,
          p.name,
          p.subtitle,
          p.collectionName,
          p.colorName,
          p.colorHex,
          p.pricePkr,
          p.comparePricePkr,
          p.fabricGsm,
          p.composition,
          p.fitNote,
          p.description,
          p.frontImage,
          p.detailImage,
          p.badge,
          JSON.stringify(p.stock),
          p.sortOrder,
          p.active ? 1 : 0,
        ]
      );
    }

    // Migrate legacy pre-bundle Thermal Henley prices (2850/2950/1750 -> 1250 / compare 2000)
    await pool.query(
      "UPDATE kp_products SET price_pkr = ?, compare_price_pkr = ? WHERE id LIKE 'kp-henley-%' AND price_pkr IN (2850, 2950, 1750)",
      [THERMAL_SINGLE_PRICE, THERMAL_COMPARE_PRICE]
    );
    // Migrate legacy Irish Fabric Shirt prices (3250/3350 -> 1850 / compare 2000)
    await pool.query(
      "UPDATE kp_products SET price_pkr = ?, compare_price_pkr = ? WHERE id LIKE 'kp-irish-%' AND price_pkr IN (3250, 3350)",
      [IRISH_SINGLE_PRICE, IRISH_COMPARE_PRICE]
    );

    const sql = includeInactive
      ? "SELECT * FROM kp_products ORDER BY sort_order ASC, created_at ASC"
      : "SELECT * FROM kp_products WHERE active = 1 ORDER BY sort_order ASC, created_at ASC";
    const [rows] = await pool.query<RowDataPacket[]>(sql);
    return rows.map(mapProductRow).map((p) => ({
      ...p,
      comparePricePkr: isThermalProductId(p.id)
        ? THERMAL_COMPARE_PRICE
        : isIrishProductId(p.id)
        ? IRISH_COMPARE_PRICE
        : p.comparePricePkr,
      badge: p.badge?.toLowerCase() === "sale" ? null : p.badge,
      fabricGsm: p.fabricGsm.replace(/\b\d+\s*GSM\s*/gi, "").trim() || "Premium Fabric",
      description: p.description.replace(/\b\d+\s*GSM\s*/gi, "").trim(),
      composition: p.id.startsWith("kp-irish-")
        ? "No Front Pocket · Band Collar"
        : p.composition,
    }));
  }

  const store = await readLocalStore();
  let didMutate = false;
  const hasIrish = store.products.some((p) => p.id.startsWith("kp-irish-"));
  if (!hasIrish) {
    store.products = [
      ...IRISH_SEED_PRODUCTS,
      ...store.products.map((p) =>
        p.id.startsWith("kp-henley-") ? { ...p, sortOrder: p.sortOrder + 6 } : p
      ),
    ];
    didMutate = true;
  }
  const existingIds = new Set(store.products.map((p) => p.id));
  const missingSeeds = SEED_PRODUCTS.filter((p) => !existingIds.has(p.id));
  if (missingSeeds.length > 0) {
    store.products = [...store.products, ...missingSeeds];
    didMutate = true;
  }
  store.products = store.products.map((p) => {
    if (
      isThermalProductId(p.id) &&
      (p.pricePkr === 2850 || p.pricePkr === 2950 || p.pricePkr === 1750)
    ) {
      didMutate = true;
      return {
        ...p,
        pricePkr: THERMAL_SINGLE_PRICE,
        comparePricePkr: THERMAL_COMPARE_PRICE,
      };
    }
    if (
      isIrishProductId(p.id) &&
      (p.pricePkr === 3250 || p.pricePkr === 3350)
    ) {
      didMutate = true;
      return {
        ...p,
        pricePkr: IRISH_SINGLE_PRICE,
        comparePricePkr: IRISH_COMPARE_PRICE,
      };
    }
    return p;
  });
  if (didMutate) {
    await writeLocalStore(store);
  }

  return store.products
    .filter((p) => (includeInactive ? true : p.active))
    .map((p) => ({
      ...p,
      comparePricePkr: isThermalProductId(p.id)
        ? THERMAL_COMPARE_PRICE
        : isIrishProductId(p.id)
        ? IRISH_COMPARE_PRICE
        : p.comparePricePkr,
      badge: p.badge?.toLowerCase() === "sale" ? null : p.badge,
      fabricGsm: p.fabricGsm.replace(/\b\d+\s*GSM\s*/gi, "").trim() || "Premium Fabric",
      description: p.description.replace(/\b\d+\s*GSM\s*/gi, "").trim(),
      composition: p.id.startsWith("kp-irish-")
        ? "No Front Pocket · Band Collar"
        : p.composition,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createProduct(
  input: Omit<Product, "id">
): Promise<Product> {
  const id = `kp-${crypto.randomBytes(5).toString("hex")}`;
  const product: Product = { ...input, id };

  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    await pool.query(
      `INSERT INTO kp_products (
        id, slug, name, subtitle, collection_name, color_name, color_hex,
        price_pkr, compare_price_pkr, fabric_gsm, composition, fit_note,
        description, front_image, detail_image, badge, stock_json, sort_order, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id,
        product.slug,
        product.name,
        product.subtitle,
        product.collectionName,
        product.colorName,
        product.colorHex,
        product.pricePkr,
        product.comparePricePkr,
        product.fabricGsm,
        product.composition,
        product.fitNote,
        product.description,
        product.frontImage,
        product.detailImage,
        product.badge,
        JSON.stringify(product.stock),
        product.sortOrder,
        product.active ? 1 : 0,
      ]
    );
    return product;
  }

  const store = await readLocalStore();
  store.products.push(product);
  await writeLocalStore(store);
  return product;
}

export async function updateProduct(
  id: string,
  patch: Partial<Omit<Product, "id">>
): Promise<Product | null> {
  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    const [existingRows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM kp_products WHERE id = ? LIMIT 1",
      [id]
    );
    if (!existingRows.length) return null;
    const current = mapProductRow(existingRows[0]);
    const next: Product = {
      ...current,
      ...patch,
      stock: patch.stock ? { ...current.stock, ...patch.stock } : current.stock,
      id: current.id,
    };

    await pool.query(
      `UPDATE kp_products SET
        slug = ?, name = ?, subtitle = ?, collection_name = ?,
        color_name = ?, color_hex = ?, price_pkr = ?, compare_price_pkr = ?,
        fabric_gsm = ?, composition = ?, fit_note = ?, description = ?,
        front_image = ?, detail_image = ?, badge = ?, stock_json = ?,
        sort_order = ?, active = ?
      WHERE id = ?`,
      [
        next.slug,
        next.name,
        next.subtitle,
        next.collectionName,
        next.colorName,
        next.colorHex,
        next.pricePkr,
        next.comparePricePkr,
        next.fabricGsm,
        next.composition,
        next.fitNote,
        next.description,
        next.frontImage,
        next.detailImage,
        next.badge,
        JSON.stringify(next.stock),
        next.sortOrder,
        next.active ? 1 : 0,
        id,
      ]
    );
    return next;
  }

  const store = await readLocalStore();
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const current = store.products[idx];
  const next: Product = {
    ...current,
    ...patch,
    stock: patch.stock ? { ...current.stock, ...patch.stock } : current.stock,
    id: current.id,
  };
  store.products[idx] = next;
  await writeLocalStore(store);
  return next;
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    const [result] = await pool.query<mysql.ResultSetHeader>(
      "DELETE FROM kp_products WHERE id = ?",
      [id]
    );
    return result.affectedRows > 0;
  }

  const store = await readLocalStore();
  const prevLen = store.products.length;
  store.products = store.products.filter((p) => p.id !== id);
  if (store.products.length === prevLen) return false;
  await writeLocalStore(store);
  return true;
}

export async function getSettings(): Promise<StoreSettings> {
  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM kp_settings WHERE id = 1 LIMIT 1"
    );
    if (!rows.length) return DEFAULT_SETTINGS;
    const r = rows[0];
    return {
      brandName: String(r.brand_name || DEFAULT_SETTINGS.brandName),
      tagline: String(r.tagline || DEFAULT_SETTINGS.tagline),
      announcementText: String(
        r.announcement_text || DEFAULT_SETTINGS.announcementText
      ),
      currency: String(r.currency || "PKR"),
      shippingFlatPkr: Number(r.shipping_flat_pkr ?? 250),
      freeShippingThresholdPkr: Number(r.free_shipping_threshold_pkr ?? 5000),
      whatsappNumber: String(r.whatsapp_number || ""),
      supportEmail: String(r.support_email || "orders@kingplus.pk"),
      metaPixelId: String(
        r.meta_pixel_id || process.env.NEXT_PUBLIC_META_PIXEL_ID || ""
      ),
      metaCapiToken: String(
        r.meta_capi_token || process.env.META_CAPI_ACCESS_TOKEN || ""
      ),
      metaTestEventCode: String(
        r.meta_test_event_code || process.env.META_TEST_EVENT_CODE || ""
      ),
    };
  }

  const store = await readLocalStore();
  return {
    ...DEFAULT_SETTINGS,
    ...store.settings,
    metaPixelId:
      store.settings.metaPixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID || "",
    metaCapiToken:
      store.settings.metaCapiToken || process.env.META_CAPI_ACCESS_TOKEN || "",
    metaTestEventCode:
      store.settings.metaTestEventCode || process.env.META_TEST_EVENT_CODE || "",
  };
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const s = await getSettings();
  const cleanAnnouncement =
    s.announcementText.includes("GSM") || s.announcementText.includes("SALE UP TO")
      ? DEFAULT_SETTINGS.announcementText
      : s.announcementText;
  return {
    brandName: s.brandName,
    tagline: s.tagline,
    announcementText: cleanAnnouncement,
    currency: s.currency,
    shippingFlatPkr: s.shippingFlatPkr,
    freeShippingThresholdPkr: s.freeShippingThresholdPkr,
    whatsappNumber: s.whatsappNumber,
    supportEmail: s.supportEmail,
    metaPixelId: s.metaPixelId,
  };
}

export async function updateSettings(
  patch: Partial<StoreSettings>
): Promise<StoreSettings> {
  const current = await getSettings();
  const next: StoreSettings = { ...current, ...patch };

  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    await pool.query(
      `UPDATE kp_settings SET
        brand_name = ?, tagline = ?, announcement_text = ?, currency = ?,
        shipping_flat_pkr = ?, free_shipping_threshold_pkr = ?,
        whatsapp_number = ?, support_email = ?, meta_pixel_id = ?,
        meta_capi_token = ?, meta_test_event_code = ?
      WHERE id = 1`,
      [
        next.brandName,
        next.tagline,
        next.announcementText,
        next.currency,
        next.shippingFlatPkr,
        next.freeShippingThresholdPkr,
        next.whatsappNumber,
        next.supportEmail,
        next.metaPixelId,
        next.metaCapiToken,
        next.metaTestEventCode,
      ]
    );
    return next;
  }

  const store = await readLocalStore();
  store.settings = next;
  await writeLocalStore(store);
  return next;
}

export async function createOrder(input: {
  customerName: string;
  phone: string;
  email: string | null;
  city: string;
  address: string;
  notes: string | null;
  items: { productId: string; size: GarmentSize; quantity: number }[];
  metaEventId: string;
}): Promise<{ order: OrderRecord } | { error: string }> {
  const settings = await getSettings();
  const now = new Date().toISOString();
  const id = `ord-${crypto.randomBytes(6).toString("hex")}`;

  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const verifiedItems: CartItem[] = [];
      let subtotal = 0;

      for (const line of input.items) {
        const [rows] = await conn.query<RowDataPacket[]>(
          "SELECT * FROM kp_products WHERE id = ? AND active = 1 FOR UPDATE",
          [line.productId]
        );
        if (!rows.length) {
          await conn.rollback();
          return { error: "One of the selected items is no longer available." };
        }
        const p = mapProductRow(rows[0]);
        const avail = Number(p.stock[line.size] || 0);
        if (avail < line.quantity) {
          await conn.rollback();
          return {
            error: `Only ${avail} left for ${p.name} (${p.colorName}, Size ${line.size}).`,
          };
        }
        const updatedStock = { ...p.stock, [line.size]: avail - line.quantity };
        await conn.query("UPDATE kp_products SET stock_json = ? WHERE id = ?", [
          JSON.stringify(updatedStock),
          p.id,
        ]);

        subtotal += p.pricePkr * line.quantity;
        verifiedItems.push({
          productId: p.id,
          slug: p.slug,
          name: p.name,
          colorName: p.colorName,
          colorHex: p.colorHex,
          size: line.size,
          quantity: line.quantity,
          unitPricePkr: p.pricePkr,
          frontImage: p.frontImage,
        });
      }

      const mysqlSummary = computeCartSummary(
        verifiedItems,
        settings.shippingFlatPkr,
        settings.freeShippingThresholdPkr
      );
      subtotal = mysqlSummary.subtotal;
      const shippingPkr = mysqlSummary.shippingFee;
      const totalPkr = mysqlSummary.grandTotal;
      const orderCode = `KP-${Math.floor(1000 + Math.random() * 9000)}-${crypto
        .randomBytes(1)
        .toString("hex")
        .toUpperCase()}`;

      await conn.query(
        `INSERT INTO kp_orders (
          id, order_code, customer_name, phone, email, city, address, notes,
          payment_method, status, subtotal_pkr, shipping_pkr, total_pkr,
          items_json, meta_event_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'COD', 'pending', ?, ?, ?, ?, ?)`,
        [
          id,
          orderCode,
          input.customerName,
          input.phone,
          input.email,
          input.city,
          input.address,
          input.notes,
          subtotal,
          shippingPkr,
          totalPkr,
          JSON.stringify(verifiedItems),
          input.metaEventId,
        ]
      );

      await conn.commit();
      return {
        order: {
          id,
          orderCode,
          customerName: input.customerName,
          phone: input.phone,
          email: input.email,
          city: input.city,
          address: input.address,
          notes: input.notes,
          paymentMethod: "COD",
          status: "pending",
          trackingCode: null,
          courierName: null,
          subtotalPkr: subtotal,
          shippingPkr,
          totalPkr,
          items: verifiedItems,
          metaEventId: input.metaEventId,
          createdAt: now,
          updatedAt: now,
        },
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // JSON fallback engine
  const store = await readLocalStore();
  const verifiedItems: CartItem[] = [];
  let subtotal = 0;

  for (const line of input.items) {
    const p = store.products.find((prod) => prod.id === line.productId && prod.active);
    if (!p) {
      return { error: "One of the selected items is no longer available." };
    }
    const avail = Number(p.stock[line.size] || 0);
    if (avail < line.quantity) {
      return {
        error: `Only ${avail} left for ${p.name} (${p.colorName}, Size ${line.size}).`,
      };
    }
    p.stock[line.size] = avail - line.quantity;
    subtotal += p.pricePkr * line.quantity;
    verifiedItems.push({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      colorName: p.colorName,
      colorHex: p.colorHex,
      size: line.size,
      quantity: line.quantity,
      unitPricePkr: p.pricePkr,
      frontImage: p.frontImage,
    });
  }

  const jsonSummary = computeCartSummary(
    verifiedItems,
    settings.shippingFlatPkr,
    settings.freeShippingThresholdPkr
  );
  subtotal = jsonSummary.subtotal;
  const shippingPkr = jsonSummary.shippingFee;
  const totalPkr = jsonSummary.grandTotal;
  const seq = store.nextOrderSeq || 1001;
  store.nextOrderSeq = seq + 1;
  const orderCode = `KP-${seq}`;

  const order: OrderRecord = {
    id,
    orderCode,
    customerName: input.customerName,
    phone: input.phone,
    email: input.email,
    city: input.city,
    address: input.address,
    notes: input.notes,
    paymentMethod: "COD",
    status: "pending",
    trackingCode: null,
    courierName: null,
    subtotalPkr: subtotal,
    shippingPkr,
    totalPkr,
    items: verifiedItems,
    metaEventId: input.metaEventId,
    createdAt: now,
    updatedAt: now,
  };

  store.orders.unshift(order);
  await writeLocalStore(store);
  return { order };
}

export async function listOrders(): Promise<OrderRecord[]> {
  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM kp_orders ORDER BY created_at DESC LIMIT 500"
    );
    return rows.map(mapOrderRow);
  }

  const store = await readLocalStore();
  return store.orders;
}

export async function findOrderByTracking(
  orderCode: string,
  phoneLastDigits: string
): Promise<OrderRecord | null> {
  const cleanCode = orderCode.trim().toUpperCase();
  const cleanPhone = phoneLastDigits.replace(/\D/g, "");
  if (!cleanCode || cleanPhone.length < 4) return null;

  const orders = await listOrders();
  return (
    orders.find(
      (o) =>
        o.orderCode.toUpperCase() === cleanCode &&
        o.phone.replace(/\D/g, "").endsWith(cleanPhone.slice(-4))
    ) || null
  );
}

export async function updateOrder(
  id: string,
  patch: {
    status?: OrderStatus;
    trackingCode?: string | null;
    courierName?: string | null;
    notes?: string | null;
  }
): Promise<OrderRecord | null> {
  if (getDbEngine() === "mysql") {
    const pool = await ensureMysql();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM kp_orders WHERE id = ? LIMIT 1",
      [id]
    );
    if (!rows.length) return null;
    const current = mapOrderRow(rows[0]);
    const next: OrderRecord = {
      ...current,
      status: patch.status ?? current.status,
      trackingCode:
        patch.trackingCode !== undefined ? patch.trackingCode : current.trackingCode,
      courierName:
        patch.courierName !== undefined ? patch.courierName : current.courierName,
      notes: patch.notes !== undefined ? patch.notes : current.notes,
      updatedAt: new Date().toISOString(),
    };
    await pool.query(
      `UPDATE kp_orders SET status = ?, tracking_code = ?, courier_name = ?, notes = ? WHERE id = ?`,
      [next.status, next.trackingCode, next.courierName, next.notes, id]
    );
    return next;
  }

  const store = await readLocalStore();
  const idx = store.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  const current = store.orders[idx];
  const next: OrderRecord = {
    ...current,
    status: patch.status ?? current.status,
    trackingCode:
      patch.trackingCode !== undefined ? patch.trackingCode : current.trackingCode,
    courierName:
      patch.courierName !== undefined ? patch.courierName : current.courierName,
    notes: patch.notes !== undefined ? patch.notes : current.notes,
    updatedAt: new Date().toISOString(),
  };
  store.orders[idx] = next;
  await writeLocalStore(store);
  return next;
}
