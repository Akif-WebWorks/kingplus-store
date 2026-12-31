"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  GARMENT_SIZES,
  ORDER_STATUS_LABELS,
  type OrderRecord,
  type OrderStatus,
  type Product,
  type StoreSettings,
} from "@/lib/types";
import { formatPrice, formatWhatsAppNumber } from "@/lib/format";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
];

export function AdminClient() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [dbEngine, setDbEngine] = useState<"mysql" | "json">("json");
  const [defaultPwdWarning, setDefaultPwdWarning] = useState(false);

  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [tab, setTab] = useState<"orders" | "products" | "settings">("orders");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add new product form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newProd, setNewProd] = useState({
    name: "Thermal Henley",
    colorName: "",
    colorHex: "#5B4A3C",
    pricePkr: 2850,
    comparePricePkr: 3400,
    fabricGsm: "280 GSM Thermal Waffle",
    composition: "100% Combed Cotton",
    description: "Heavyweight waffle-knit cotton thermal Henley.",
    frontImage: "/images/products/henley-rust-front.png",
    detailImage: "/images/products/henley-rust-detail.jpg",
    badge: "New Drop",
    stockS: 10,
    stockM: 15,
    stockL: 15,
    stockXL: 8,
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    const [ordRes, prodRes, setRes] = await Promise.all([
      fetch("/api/orders"),
      fetch("/api/products?all=1"),
      fetch("/api/settings?scope=admin"),
    ]);
    if (ordRes.ok) {
      const d = await ordRes.json();
      setOrders(d.orders || []);
    }
    if (prodRes.ok) {
      const d = await prodRes.json();
      setProducts(d.products || []);
    }
    if (setRes.ok) {
      const d = await setRes.json();
      setSettings(d.settings || null);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        setDbEngine(d.engine || "json");
        setDefaultPwdWarning(Boolean(d.usingDefaultPassword));
        if (d.authenticated) {
          void loadAll();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadAll]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid password.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await loadAll();
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
  }

  async function handleUpdateOrder(
    id: string,
    patch: { status?: OrderStatus; courierName?: string; trackingCode?: string }
  ) {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
      flash("Order updated.");
    }
  }

  async function handleUpdateProduct(id: string, patch: Partial<Product>) {
    const res = await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setProducts((prev) => prev.map((p) => (p.id === id ? data.product : p)));
      flash("Product saved.");
    }
  }

  async function handleDeleteProduct(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" from the rack?`)) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      flash("Product removed.");
    }
  }

  async function handleUploadImage(
    e: React.ChangeEvent<HTMLInputElement>,
    field: "frontImage" | "detailImage"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setNewProd((prev) => ({ ...prev, [field]: data.url }));
        flash("Image uploaded.");
      } else {
        flash(data.error || "Upload failed.");
      }
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProd.name,
        subtitle: `${newProd.colorName} · Waffle Knit`,
        collectionName: "Thermal Fabric Henley",
        colorName: newProd.colorName,
        colorHex: newProd.colorHex,
        pricePkr: Number(newProd.pricePkr),
        comparePricePkr: newProd.comparePricePkr
          ? Number(newProd.comparePricePkr)
          : null,
        fabricGsm: newProd.fabricGsm,
        composition: newProd.composition,
        fitNote: "Tailored Regular Fit",
        description: newProd.description,
        frontImage: newProd.frontImage,
        detailImage: newProd.detailImage || newProd.frontImage,
        badge: newProd.badge || null,
        stock: {
          S: Number(newProd.stockS),
          M: Number(newProd.stockM),
          L: Number(newProd.stockL),
          XL: Number(newProd.stockXL),
        },
        sortOrder: products.length + 1,
        active: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setProducts((prev) => [...prev, data.product]);
      setShowNewForm(false);
      setNewProd((prev) => ({ ...prev, colorName: "" }));
      flash("New garment added to rack!");
    } else {
      flash(data.error || "Could not add product.");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      const d = await res.json();
      setSettings(d.settings);
      flash("Settings & Meta Pixel/CAPI config saved!");
    } else {
      flash("Could not save settings.");
    }
  }

  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== "cancelled");
    const revenue = activeOrders.reduce((s, o) => s + o.totalPkr, 0);
    const pending = orders.filter((o) => o.status === "pending").length;
    const dispatched = orders.filter((o) => o.status === "dispatched").length;
    return {
      totalOrders: orders.length,
      revenue,
      pending,
      dispatched,
    };
  }, [orders]);

  if (checkingAuth) {
    return (
      <div className="kp-admin-shell" style={{ padding: 60, textAlign: "center" }}>
        Loading KingPlus Admin...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div
        className="kp-admin-shell"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <div className="kp-modal" style={{ maxWidth: 420 }}>
          <div style={{ textAlign: "center", marginBottom: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/kingplus-logo.png"
              alt="KingPlus"
              style={{ height: 52, margin: "0 auto 10px" }}
            />
            <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 30 }}>
              Store Admin
            </h1>
            <p style={{ fontSize: 12.5, color: "var(--ink-secondary)", marginTop: 4 }}>
              Manage COD orders, rack inventory &amp; Meta Pixel / CAPI.
            </p>
          </div>
          {defaultPwdWarning && (
            <div
              style={{
                fontSize: 11.5,
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                background: "var(--status-pending-bg)",
                color: "var(--status-pending)",
                marginBottom: 14,
              }}
            >
              Demo mode: Set <code>ADMIN_PASSWORD</code> in Hostinger Environment
              Variables before going live. (Temporary default:{" "}
              <code>kingplus-admin-2026</code>)
            </div>
          )}
          {loginError && <div className="kp-error-box">{loginError}</div>}
          <form onSubmit={handleLogin}>
            <div className="kp-field">
              <label htmlFor="admin-pass">Admin Password</label>
              <input
                id="admin-pass"
                type="password"
                required
                className="kp-input"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="kp-btn-primary"
              disabled={loginLoading}
            >
              {loginLoading ? "Signing in..." : "Sign in to Dashboard"}
            </button>
          </form>
          <div style={{ textAlign: "center", marginTop: 14 }}>
            <Link href="/" style={{ fontSize: 12, color: "var(--ink-secondary)" }}>
              ← Back to Live Rack Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="kp-admin-shell">
      <header className="kp-admin-header">
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/kingplus-logo.png"
            alt="KingPlus"
            style={{ height: 38 }}
          />
          <div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 22, lineHeight: 1 }}>
              KingPlus Admin
            </div>
            <div style={{ fontSize: 11, color: "var(--ink-muted)", marginTop: 2 }}>
              Database:{" "}
              <strong style={{ color: dbEngine === "mysql" ? "#166534" : "#a16207" }}>
                {dbEngine === "mysql"
                  ? "Hostinger MySQL (Live)"
                  : "Local JSON Fallback"}
              </strong>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            className="kp-icon-btn"
            onClick={() => void loadAll()}
            title="Refresh data"
          >
            <RefreshCw size={15} />
          </button>
          <Link href="/" className="kp-btn-compact" style={{ padding: "8px 16px" }}>
            <ExternalLink size={14} /> View Store
          </Link>
          <button
            className="kp-admin-tab"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            onClick={handleLogout}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <main className="kp-admin-container">
        {notice && (
          <div
            style={{
              marginBottom: 16,
              padding: "10px 14px",
              borderRadius: "var(--radius-sm)",
              background: "var(--status-delivered-bg)",
              color: "var(--status-delivered)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {notice}
          </div>
        )}

        <div className="kp-admin-stats">
          <div className="kp-stat-card">
            <div className="kp-stat-label">Total Revenue (Active)</div>
            <div className="kp-stat-value">{formatPrice(stats.revenue)}</div>
          </div>
          <div className="kp-stat-card">
            <div className="kp-stat-label">Total Orders</div>
            <div className="kp-stat-value">{stats.totalOrders}</div>
          </div>
          <div className="kp-stat-card">
            <div className="kp-stat-label">Pending Confirm</div>
            <div className="kp-stat-value">{stats.pending}</div>
          </div>
          <div className="kp-stat-card">
            <div className="kp-stat-label">Rack Garments</div>
            <div className="kp-stat-value">{products.length}</div>
          </div>
        </div>

        <div className="kp-admin-tabs">
          <button
            className={`kp-admin-tab ${tab === "orders" ? "is-active" : ""}`}
            onClick={() => setTab("orders")}
          >
            Orders ({orders.length})
          </button>
          <button
            className={`kp-admin-tab ${tab === "products" ? "is-active" : ""}`}
            onClick={() => setTab("products")}
          >
            Products &amp; Stock ({products.length})
          </button>
          <button
            className={`kp-admin-tab ${tab === "settings" ? "is-active" : ""}`}
            onClick={() => setTab("settings")}
          >
            Meta Pixel, CAPI &amp; Shipping
          </button>
        </div>

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="kp-panel-card">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 24 }}>
                  COD Orders
                </h2>
                <p style={{ fontSize: 12, color: "var(--ink-secondary)" }}>
                  Export courier-ready CSV for PostEx, TCS, Leopards, or Trax.
                </p>
              </div>
              <a
                href="/api/orders/export"
                className="kp-btn-compact"
                style={{ padding: "9px 16px" }}
              >
                <Download size={14} /> Export Courier CSV
              </a>
            </div>

            {orders.length === 0 ? (
              <div
                style={{
                  padding: "40px 16px",
                  textAlign: "center",
                  color: "var(--ink-secondary)",
                  fontSize: 13.5,
                }}
              >
                No orders yet. Place a test order on the storefront to see live
                COD order tracking here!
              </div>
            ) : (
              <table className="kp-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>COD Total</th>
                    <th>Status</th>
                    <th>Courier / Tracking</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>{order.orderCode}</strong>
                        <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                          {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{order.customerName}</div>
                        <div style={{ fontSize: 12, color: "var(--ink-secondary)" }}>
                          {order.phone} · {order.city}
                        </div>
                        <div style={{ fontSize: 11.5, color: "var(--ink-muted)", maxWidth: 220 }}>
                          {order.address}
                        </div>
                      </td>
                      <td>
                        {order.items.map((it, idx) => (
                          <div key={idx} style={{ fontSize: 12 }}>
                            {it.colorName} {it.name} ({it.size}) × {it.quantity}
                          </div>
                        ))}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {formatPrice(order.totalPkr)}
                      </td>
                      <td>
                        <select
                          className="kp-select"
                          style={{ padding: "6px 8px", fontSize: 12, minWidth: 125 }}
                          value={order.status}
                          onChange={(e) =>
                            void handleUpdateOrder(order.id, {
                              status: e.target.value as OrderStatus,
                            })
                          }
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexDirection: "column", minWidth: 150 }}>
                          <input
                            className="kp-input"
                            style={{ padding: "5px 8px", fontSize: 12 }}
                            placeholder="Courier (PostEx/TCS)"
                            defaultValue={order.courierName || ""}
                            onBlur={(e) =>
                              void handleUpdateOrder(order.id, {
                                courierName: e.target.value,
                              })
                            }
                          />
                          <input
                            className="kp-input"
                            style={{ padding: "5px 8px", fontSize: 12 }}
                            placeholder="Tracking #"
                            defaultValue={order.trackingCode || ""}
                            onBlur={(e) =>
                              void handleUpdateOrder(order.id, {
                                trackingCode: e.target.value,
                              })
                            }
                          />
                          {formatWhatsAppNumber(order.phone) && (
                            <a
                              href={`https://wa.me/${formatWhatsAppNumber(
                                order.phone
                              )}?text=${encodeURIComponent(
                                order.trackingCode
                                  ? [
                                      `Assalam-o-Alaikum ${
                                        order.customerName.trim().split(/\s+/)[0] ||
                                        "Customer"
                                      }! 📦`,
                                      `Your *KingPlus* order *${order.orderCode}* has been dispatched!`,
                                      order.courierName
                                        ? `Courier: *${order.courierName}*`
                                        : "",
                                      `Tracking #: *${order.trackingCode}*`,
                                      `Total COD: *${formatPrice(order.totalPkr)}*`,
                                      `Thank you for shopping with KingPlus!`,
                                    ]
                                      .filter(Boolean)
                                      .join("\n")
                                  : [
                                      `Assalam-o-Alaikum ${
                                        order.customerName.trim().split(/\s+/)[0] ||
                                        "Customer"
                                      }! 🎉`,
                                      `Thank you for ordering from *KingPlus*!`,
                                      ``,
                                      `*Order Code:* ${order.orderCode}`,
                                      ...order.items.map(
                                        (it) =>
                                          `• ${it.colorName} ${it.name} (${it.size}) × ${it.quantity}`
                                      ),
                                      `*Total Payable (COD):* ${formatPrice(
                                        order.totalPkr
                                      )}`,
                                      `*Address:* ${order.address}, ${order.city}`,
                                      ``,
                                      `Please reply *YES* to confirm your order for fast dispatch all over Pakistan.`,
                                      `— Team KingPlus`,
                                    ].join("\n")
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 5,
                                padding: "6px 10px",
                                borderRadius: 8,
                                background: "#1d6f42",
                                color: "#ffffff",
                                fontSize: 11.5,
                                fontWeight: 600,
                                textDecoration: "none",
                              }}
                            >
                              <MessageCircle size={13} />
                              {order.trackingCode
                                ? "Send Tracking WA"
                                : "WhatsApp Confirm"}
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {tab === "products" && (
          <div className="kp-panel-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div>
                <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 24 }}>
                  Studio Rack Garments
                </h2>
                <p style={{ fontSize: 12, color: "var(--ink-secondary)" }}>
                  Update prices, sizes, stock, or add a new hanger photo — the 3D
                  rack updates immediately.
                </p>
              </div>
              <button
                className="kp-btn-compact"
                onClick={() => setShowNewForm((p) => !p)}
              >
                <Plus size={15} /> {showNewForm ? "Close Form" : "Add Garment"}
              </button>
            </div>

            {showNewForm && (
              <form
                onSubmit={handleCreateProduct}
                style={{
                  marginBottom: 24,
                  padding: 18,
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-strong)",
                  background: "var(--bg-studio)",
                }}
              >
                <div className="kp-form-row">
                  <div className="kp-field">
                    <label>Product Name</label>
                    <input
                      className="kp-input"
                      required
                      value={newProd.name}
                      onChange={(e) =>
                        setNewProd((p) => ({ ...p, name: e.target.value }))
                      }
                    />
                  </div>
                  <div className="kp-field">
                    <label>Color Name</label>
                    <input
                      className="kp-input"
                      required
                      placeholder="e.g. Espresso Brown"
                      value={newProd.colorName}
                      onChange={(e) =>
                        setNewProd((p) => ({ ...p, colorName: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="kp-form-row">
                  <div className="kp-field">
                    <label>Swatch Color (Hex)</label>
                    <input
                      type="color"
                      className="kp-input"
                      style={{ height: 42, padding: 4 }}
                      value={newProd.colorHex}
                      onChange={(e) =>
                        setNewProd((p) => ({ ...p, colorHex: e.target.value }))
                      }
                    />
                  </div>
                  <div className="kp-field">
                    <label>Price (PKR)</label>
                    <input
                      type="number"
                      className="kp-input"
                      required
                      value={newProd.pricePkr}
                      onChange={(e) =>
                        setNewProd((p) => ({
                          ...p,
                          pricePkr: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="kp-form-row">
                  <div className="kp-field">
                    <label>Front Hanger PNG Upload</label>
                    <label
                      className="kp-input"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        cursor: "pointer",
                      }}
                    >
                      <Upload size={14} />
                      {uploadingImage ? "Uploading..." : "Upload Transparent PNG"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={(e) => void handleUploadImage(e, "frontImage")}
                      />
                    </label>
                  </div>
                  <div className="kp-field">
                    <label>Fabric Macro Detail Upload</label>
                    <label
                      className="kp-input"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        cursor: "pointer",
                      }}
                    >
                      <Upload size={14} />
                      Upload Macro JPG/PNG
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={(e) => void handleUploadImage(e, "detailImage")}
                      />
                    </label>
                  </div>
                </div>

                <div className="kp-field">
                  <label>Description</label>
                  <textarea
                    className="kp-textarea"
                    rows={2}
                    required
                    value={newProd.description}
                    onChange={(e) =>
                      setNewProd((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 8,
                    marginBottom: 14,
                  }}
                >
                  {(["S", "M", "L", "XL"] as const).map((sz) => (
                    <div className="kp-field" key={sz} style={{ marginBottom: 0 }}>
                      <label>Stock {sz}</label>
                      <input
                        type="number"
                        min={0}
                        className="kp-input"
                        value={newProd[`stock${sz}`]}
                        onChange={(e) =>
                          setNewProd((p) => ({
                            ...p,
                            [`stock${sz}`]: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <button type="submit" className="kp-btn-compact">
                  <Save size={14} /> Save to Rack
                </button>
              </form>
            )}

            <div className="kp-product-admin-grid">
              {products.map((product) => (
                <div className="kp-product-admin-card" key={product.id}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.frontImage}
                      alt={product.colorName}
                      style={{
                        width: 58,
                        height: 82,
                        objectFit: "contain",
                        background: "#fff",
                        borderRadius: 8,
                        padding: 4,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {product.colorName} {product.name}
                      </div>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 12,
                          color: "var(--ink-secondary)",
                          marginTop: 2,
                        }}
                      >
                        <span
                          className="kp-swatch-micro"
                          style={{ background: product.colorHex }}
                        />
                        {formatPrice(product.pricePkr)}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        void handleDeleteProduct(
                          product.id,
                          `${product.colorName} ${product.name}`
                        )
                      }
                      style={{ color: "var(--ink-muted)" }}
                      title="Delete product"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="kp-field" style={{ marginBottom: 4 }}>
                    <label>Price (PKR)</label>
                    <input
                      type="number"
                      className="kp-input"
                      style={{ padding: "6px 10px" }}
                      defaultValue={product.pricePkr}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (val > 0 && val !== product.pricePkr) {
                          void handleUpdateProduct(product.id, { pricePkr: val });
                        }
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: 6,
                    }}
                  >
                    {GARMENT_SIZES.map((sz) => (
                      <div key={sz}>
                        <div
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            color: "var(--ink-muted)",
                            marginBottom: 2,
                          }}
                        >
                          {sz}
                        </div>
                        <input
                          type="number"
                          min={0}
                          className="kp-input"
                          style={{ padding: "5px 6px", fontSize: 12 }}
                          defaultValue={product.stock[sz]}
                          onBlur={(e) => {
                            const val = Math.max(0, Number(e.target.value));
                            if (val !== product.stock[sz]) {
                              void handleUpdateProduct(product.id, {
                                stock: { ...product.stock, [sz]: val },
                              });
                            }
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === "settings" && settings && (
          <form className="kp-panel-card" onSubmit={handleSaveSettings}>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 24, marginBottom: 6 }}>
              Meta Pixel, Conversions API &amp; Store Settings
            </h2>
            <p
              style={{
                fontSize: 12.5,
                color: "var(--ink-secondary)",
                marginBottom: 20,
              }}
            >
              Every <code>ViewContent</code>, <code>AddToCart</code>,{" "}
              <code>InitiateCheckout</code>, and <code>Purchase</code> fires via
              both browser Meta Pixel and server-side Conversions API (CAPI) with
              shared <code>event_id</code> deduplication.
            </p>

            <div className="kp-form-row">
              <div className="kp-field">
                <label>Meta Pixel ID</label>
                <input
                  className="kp-input"
                  placeholder="e.g. 123456789012345"
                  value={settings.metaPixelId}
                  onChange={(e) =>
                    setSettings({ ...settings, metaPixelId: e.target.value })
                  }
                />
              </div>
              <div className="kp-field">
                <label>Meta Test Event Code (Optional)</label>
                <input
                  className="kp-input"
                  placeholder="e.g. TEST12345"
                  value={settings.metaTestEventCode}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      metaTestEventCode: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="kp-field">
              <label>Meta Conversions API Access Token (Server-Side)</label>
              <input
                type="password"
                className="kp-input"
                placeholder="Paste Meta Events Manager CAPI token"
                value={settings.metaCapiToken}
                onChange={(e) =>
                  setSettings({ ...settings, metaCapiToken: e.target.value })
                }
              />
            </div>

            <div className="kp-form-row">
              <div className="kp-field">
                <label>Flat Delivery Fee (PKR)</label>
                <input
                  type="number"
                  className="kp-input"
                  value={settings.shippingFlatPkr}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      shippingFlatPkr: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="kp-field">
                <label>Free Delivery Threshold (PKR)</label>
                <input
                  type="number"
                  className="kp-input"
                  value={settings.freeShippingThresholdPkr}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      freeShippingThresholdPkr: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="kp-form-row">
              <div className="kp-field">
                <label>WhatsApp Order Confirm Number</label>
                <input
                  className="kp-input"
                  placeholder="923001234567"
                  value={settings.whatsappNumber}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsappNumber: e.target.value })
                  }
                />
              </div>
              <div className="kp-field">
                <label>Support Email</label>
                <input
                  className="kp-input"
                  value={settings.supportEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, supportEmail: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="kp-field">
              <label>Bottom Marquee Ticker Text (separate items with · )</label>
              <input
                className="kp-input"
                value={settings.announcementText}
                onChange={(e) =>
                  setSettings({ ...settings, announcementText: e.target.value })
                }
              />
            </div>

            <button type="submit" className="kp-btn-compact" style={{ marginTop: 8 }}>
              <Save size={15} /> Save All Settings
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
