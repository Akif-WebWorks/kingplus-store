"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  LogOut,
  Megaphone,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
} from "lucide-react";
import {
  CAMPAIGN_PLATFORM_LABELS,
  CAMPAIGN_STATUS_LABELS,
  GARMENT_SIZES,
  ORDER_STATUS_LABELS,
  type CampaignPlatform,
  type CampaignRecord,
  type CampaignStatus,
  type OrderRecord,
  type OrderStatus,
  type Product,
  type StoreSettings,
} from "@/lib/types";
import {
  computeDashboardSummary,
  getOrderEconomics,
  isDateInBounds,
  resolveDateBounds,
  type DatePreset,
} from "@/lib/analytics";
import {
  getDefaultCostPkr,
  IRISH_COMPARE_PRICE,
  IRISH_DEFAULT_COST,
  IRISH_SINGLE_PRICE,
  THERMAL_COMPARE_PRICE,
  THERMAL_DEFAULT_COST,
  THERMAL_SINGLE_PRICE,
} from "@/lib/bundles";
import { formatPrice, formatWhatsAppNumber } from "@/lib/format";

type AdminTab = "overview" | "orders" | "marketing" | "products" | "settings";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "returned",
  "cancelled",
];

const CAMPAIGN_PLATFORMS: CampaignPlatform[] = [
  "meta",
  "tiktok",
  "google",
  "influencer",
  "other",
];

const CAMPAIGN_STATUSES: CampaignStatus[] = ["active", "paused", "ended"];

const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: "this_month", label: "This Month" },
  { id: "last_month", label: "Last Month" },
  { id: "last_7", label: "Last 7 Days" },
  { id: "last_30", label: "Last 30 Days" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom" },
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatCompactPkr(val: number): string {
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
  if (abs >= 1000000) return `${sign}${(abs / 1000000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `${sign}${abs}`;
}

export function AdminClient() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [dbEngine, setDbEngine] = useState<"mysql" | "json">("json");
  const [defaultPwdWarning, setDefaultPwdWarning] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [adminEmail, setAdminEmail] = useState("kingplusmenswear@gmail.com");

  const [authMode, setAuthMode] = useState<"login" | "forgot" | "reset">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Settings tab: Admin account security
  const [secEmail, setSecEmail] = useState("kingplusmenswear@gmail.com");
  const [secNewPassword, setSecNewPassword] = useState("");
  const [secSaving, setSecSaving] = useState(false);

  const [tab, setTab] = useState<AdminTab>("overview");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone?: "ok" | "err" } | null>(null);

  // Global date filter
  const [datePreset, setDatePreset] = useState<DatePreset>("this_month");
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState(todayIso);

  // Order filters
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all" | OrderStatus>("all");

  // Chart hover state
  const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);

  // Campaign form state
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);
  const [campForm, setCampForm] = useState({
    name: "",
    platform: "meta" as CampaignPlatform,
    status: "active" as CampaignStatus,
    dailyBudgetPkr: 1000,
    spendPkr: 0,
    startDate: todayIso(),
    endDate: "",
    notes: "",
  });

  // Add new product form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newProd, setNewProd] = useState({
    collectionName: "Thermal Fabric Henley",
    name: "Thermal Henley",
    colorName: "",
    colorHex: "#5B4A3C",
    costPkr: THERMAL_DEFAULT_COST,
    pricePkr: THERMAL_SINGLE_PRICE,
    comparePricePkr: THERMAL_COMPARE_PRICE,
    fabricGsm: "Thermal Waffle Knit",
    composition: "100% Combed Cotton",
    description: "Warm textured waffle-knit cotton thermal Henley.",
    frontImage: "/images/products/henley-rust-front.webp",
    detailImage: "/images/products/henley-rust-back.webp",
    badge: "New Drop",
    stockS: 10,
    stockM: 15,
    stockL: 15,
    stockXL: 8,
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  const flash = useCallback((text: string, tone: "ok" | "err" = "ok") => {
    setNotice({ text, tone });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ordRes, prodRes, cmpRes, setRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/products?all=1", { cache: "no-store" }),
        fetch("/api/campaigns", { cache: "no-store" }),
        fetch("/api/settings?scope=admin", { cache: "no-store" }),
      ]);
      if (ordRes.ok) {
        const d = await ordRes.json();
        setOrders(d.orders || []);
      }
      if (prodRes.ok) {
        const d = await prodRes.json();
        setProducts(d.products || []);
      }
      if (cmpRes.ok) {
        const d = await cmpRes.json();
        setCampaigns(d.campaigns || []);
      }
      if (setRes.ok) {
        const d = await setRes.json();
        setSettings(d.settings || null);
      }
      setLastSyncedAt(new Date().toLocaleTimeString());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const token = sp.get("reset")?.trim();
      if (token) {
        setResetToken(token);
        setAuthMode("reset");
      }
    }
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        setDbEngine(d.engine || "json");
        setDefaultPwdWarning(Boolean(d.usingDefaultPassword));
        setEmailConfigured(Boolean(d.emailConfigured));
        if (d.adminEmail) {
          setAdminEmail(String(d.adminEmail));
          setSecEmail(String(d.adminEmail));
        }
        if (d.authenticated) {
          void loadAll();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadAll]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setAuthNotice(null);
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid email or password.");
        return;
      }
      if (data.email) {
        setAdminEmail(String(data.email));
        setSecEmail(String(data.email));
      }
      setAuthenticated(true);
      setPassword("");
      await loadAll();
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setAuthNotice(null);
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Could not send reset link.");
        return;
      }
      setAuthNotice(
        data.message ||
          "Password reset link aapki registered email par bhej diya gaya hai."
      );
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setAuthNotice(null);
    if (newPassword.length < 8) {
      setLoginError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setLoginError("Passwords do not match.");
      return;
    }
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Could not reset password.");
        return;
      }
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", "/admin");
      }
      if (data.email) {
        setAdminEmail(String(data.email));
        setSecEmail(String(data.email));
      }
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setAuthMode("login");
      setAuthenticated(true);
      flash("Password updated! Welcome back.");
      await loadAll();
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleSaveAdminSecurity(e: React.FormEvent) {
    e.preventDefault();
    if (secNewPassword && secNewPassword.length < 8) {
      flash("New password must be at least 8 characters.", "err");
      return;
    }
    setSecSaving(true);
    try {
      const payload: { email?: string; newPassword?: string } = {
        email: secEmail.trim(),
      };
      if (secNewPassword.trim()) payload.newPassword = secNewPassword;
      const res = await fetch("/api/admin/change-password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        flash(data.error || "Could not update admin account.", "err");
        return;
      }
      setAdminEmail(data.adminEmail || secEmail.trim());
      setSecNewPassword("");
      setDefaultPwdWarning(false);
      flash("Admin email & password settings saved!");
    } finally {
      setSecSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setAuthMode("login");
    setLoginError(null);
    setAuthNotice(null);
  }

  async function handleUpdateOrder(
    id: string,
    patch: {
      status?: OrderStatus;
      courierName?: string;
      trackingCode?: string;
      returnLossPkr?: number | null;
    }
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
    } else {
      flash("Could not update order.", "err");
    }
  }

  async function handleDeleteOrder(id: string, code: string) {
    if (!window.confirm(`Delete order ${code} permanently?`)) return;
    const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== id));
      flash(`Order ${code} deleted.`);
    } else {
      flash("Could not delete order.", "err");
    }
  }

  function resetCampaignForm() {
    setEditingCampaignId(null);
    setCampForm({
      name: "",
      platform: "meta",
      status: "active",
      dailyBudgetPkr: 1000,
      spendPkr: 0,
      startDate: todayIso(),
      endDate: "",
      notes: "",
    });
    setShowCampaignForm(false);
  }

  function startEditCampaign(camp: CampaignRecord) {
    setEditingCampaignId(camp.id);
    setCampForm({
      name: camp.name,
      platform: camp.platform,
      status: camp.status,
      dailyBudgetPkr: camp.dailyBudgetPkr,
      spendPkr: camp.spendPkr,
      startDate: camp.startDate,
      endDate: camp.endDate || "",
      notes: camp.notes || "",
    });
    setShowCampaignForm(true);
  }

  async function handleSubmitCampaign(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: campForm.name.trim(),
      platform: campForm.platform,
      status: campForm.status,
      dailyBudgetPkr: Math.max(0, Math.round(Number(campForm.dailyBudgetPkr) || 0)),
      spendPkr: Math.max(0, Math.round(Number(campForm.spendPkr) || 0)),
      startDate: campForm.startDate,
      endDate: campForm.endDate.trim() ? campForm.endDate.trim() : null,
      notes: campForm.notes.trim() ? campForm.notes.trim() : null,
    };

    const url = editingCampaignId
      ? `/api/campaigns/${editingCampaignId}`
      : "/api/campaigns";
    const method = editingCampaignId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      if (editingCampaignId) {
        setCampaigns((prev) =>
          prev.map((c) => (c.id === editingCampaignId ? data.campaign : c))
        );
        flash("Campaign updated.");
      } else {
        setCampaigns((prev) => [data.campaign, ...prev]);
        flash("Campaign added.");
      }
      resetCampaignForm();
    } else {
      flash(data.error || "Could not save campaign.", "err");
    }
  }

  async function handleQuickCampaignPatch(
    id: string,
    patch: Partial<Pick<CampaignRecord, "status" | "dailyBudgetPkr" | "spendPkr">>
  ) {
    const res = await fetch(`/api/campaigns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setCampaigns((prev) => prev.map((c) => (c.id === id ? data.campaign : c)));
      flash("Campaign updated.");
    } else {
      flash("Could not update campaign.", "err");
    }
  }

  async function handleDeleteCampaign(id: string, name: string) {
    if (!window.confirm(`Delete campaign "${name}"?`)) return;
    const res = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      flash("Campaign deleted.");
    } else {
      flash("Could not delete campaign.", "err");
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
    } else {
      flash("Could not save product.", "err");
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
        flash(data.error || "Upload failed.", "err");
      }
    } finally {
      setUploadingImage(false);
    }
  }

  function handleCollectionPresetChange(collectionName: string) {
    const isIrish = collectionName.toLowerCase().includes("irish");
    setNewProd((p) => ({
      ...p,
      collectionName,
      name: isIrish ? "Irish Fabric Shirt" : "Thermal Henley",
      costPkr: isIrish ? IRISH_DEFAULT_COST : THERMAL_DEFAULT_COST,
      pricePkr: isIrish ? IRISH_SINGLE_PRICE : THERMAL_SINGLE_PRICE,
      comparePricePkr: isIrish ? IRISH_COMPARE_PRICE : THERMAL_COMPARE_PRICE,
      fabricGsm: isIrish ? "Irish Linen-Cotton Blend" : "Thermal Waffle Knit",
      composition: isIrish ? "No Front Pocket · Band Collar" : "100% Combed Cotton",
      description: isIrish
        ? "Clean band-collar Irish fabric shirt without front pocket."
        : "Warm textured waffle-knit cotton thermal Henley.",
    }));
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProd.name,
        subtitle: `${newProd.colorName} · ${newProd.collectionName}`,
        collectionName: newProd.collectionName,
        colorName: newProd.colorName,
        colorHex: newProd.colorHex,
        costPkr: Math.max(0, Number(newProd.costPkr) || 0),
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
      flash(data.error || "Could not add product.", "err");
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
      flash("Could not save settings.", "err");
    }
  }

  const defaultShippingPkr = settings?.shippingFlatPkr ?? 250;
  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const dateBounds = useMemo(
    () => resolveDateBounds(datePreset, customFrom, customTo),
    [datePreset, customFrom, customTo]
  );

  const filteredOrders = useMemo(
    () => orders.filter((o) => isDateInBounds(o.createdAt, dateBounds)),
    [orders, dateBounds]
  );

  const filteredCampaigns = useMemo(
    () =>
      campaigns.filter((c) => isDateInBounds(c.startDate || c.createdAt, dateBounds)),
    [campaigns, dateBounds]
  );

  const summary = useMemo(
    () =>
      computeDashboardSummary(
        orders,
        filteredOrders,
        campaigns,
        filteredCampaigns,
        products,
        defaultShippingPkr
      ),
    [orders, filteredOrders, campaigns, filteredCampaigns, products, defaultShippingPkr]
  );

  const visibleOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return filteredOrders.filter((o) => {
      if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    });
  }, [filteredOrders, orderSearch, orderStatusFilter]);

  const activeCampaigns = useMemo(
    () => campaigns.filter((c) => c.status === "active"),
    [campaigns]
  );

  const chartScaleMax = useMemo(() => {
    let maxVal = 1000;
    for (const m of summary.monthlySeries) {
      maxVal = Math.max(
        maxVal,
        m.revenuePkr,
        Math.abs(m.netProfitPkr),
        m.adSpendPkr
      );
    }
    return Math.ceil(maxVal / 1000) * 1000;
  }, [summary.monthlySeries]);

  const periodLabel =
    datePreset === "custom"
      ? `${customFrom || "..."} → ${customTo || "..."}`
      : DATE_PRESETS.find((p) => p.id === datePreset)?.label || "This Month";

  if (checkingAuth) {
    return (
      <div className="kp-admin-shell" style={{ padding: 60, textAlign: "center" }}>
        Loading KingPlus Operations Dashboard...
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
              {authMode === "forgot"
                ? "Forgot Password"
                : authMode === "reset"
                ? "Set New Password"
                : "Brand Operations"}
            </h1>
            <p style={{ fontSize: 12.5, color: "var(--ink-secondary)", marginTop: 4 }}>
              {authMode === "forgot"
                ? "Apni registered admin email enter karein — reset link inbox mein aa jaega."
                : authMode === "reset"
                ? "Kam az kam 8 characters ka naya password choose karein."
                : "Orders, wholesale costs, profit analytics, returns & ad campaigns."}
            </p>
          </div>
          {defaultPwdWarning && authMode === "login" && (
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
          {authNotice && (
            <div
              style={{
                fontSize: 12.5,
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                background: "var(--status-delivered-bg)",
                color: "var(--status-delivered)",
                marginBottom: 14,
                lineHeight: 1.45,
              }}
            >
              {authNotice}
            </div>
          )}

          {authMode === "login" && (
            <form onSubmit={handleLogin}>
              <div className="kp-field">
                <label htmlFor="admin-email">Admin Email</label>
                <input
                  id="admin-email"
                  type="email"
                  className="kp-input"
                  placeholder="kingplusmenswear@gmail.com"
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>
              <div className="kp-field">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <label htmlFor="admin-pass" style={{ marginBottom: 0 }}>
                    Admin Password
                  </label>
                  <button
                    type="button"
                    className="kp-adm-inline-link"
                    style={{ fontSize: 11.5 }}
                    onClick={() => {
                      setLoginError(null);
                      setAuthNotice(null);
                      setForgotEmail(loginEmail || "kingplusmenswear@gmail.com");
                      setAuthMode("forgot");
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  className="kp-input"
                  placeholder="Enter admin password"
                  autoComplete="current-password"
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
          )}

          {authMode === "forgot" && (
            <form onSubmit={handleForgotPassword}>
              {!emailConfigured && (
                <div
                  style={{
                    fontSize: 11.5,
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--status-pending-bg)",
                    color: "var(--status-pending)",
                    marginBottom: 14,
                    lineHeight: 1.45,
                  }}
                >
                  Reset email bhejne ke liye Hostinger Env Vars mein{" "}
                  <code>RESEND_API_KEY</code> (ya <code>SMTP_HOST</code>,{" "}
                  <code>SMTP_USER</code>, <code>SMTP_PASS</code>) add hona zaroori hai.
                </div>
              )}
              <div className="kp-field">
                <label htmlFor="forgot-email">Registered Admin Email</label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  className="kp-input"
                  placeholder="kingplusmenswear@gmail.com"
                  autoComplete="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="kp-btn-primary"
                disabled={loginLoading}
              >
                {loginLoading ? "Sending link..." : "Send Reset Link"}
              </button>
              <div style={{ textAlign: "center", marginTop: 12 }}>
                <button
                  type="button"
                  className="kp-adm-inline-link"
                  style={{ fontSize: 12 }}
                  onClick={() => {
                    setLoginError(null);
                    setAuthNotice(null);
                    setAuthMode("login");
                  }}
                >
                  ← Back to Sign in
                </button>
              </div>
            </form>
          )}

          {authMode === "reset" && (
            <form onSubmit={handleResetPassword}>
              <div className="kp-field">
                <label htmlFor="new-pass">New Password (min 8 chars)</label>
                <input
                  id="new-pass"
                  type="password"
                  required
                  minLength={8}
                  className="kp-input"
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="kp-field">
                <label htmlFor="confirm-pass">Confirm New Password</label>
                <input
                  id="confirm-pass"
                  type="password"
                  required
                  minLength={8}
                  className="kp-input"
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="kp-btn-primary"
                disabled={loginLoading}
              >
                {loginLoading ? "Updating..." : "Save Password & Sign in"}
              </button>
              <div style={{ textAlign: "center", marginTop: 12 }}>
                <button
                  type="button"
                  className="kp-adm-inline-link"
                  style={{ fontSize: 12 }}
                  onClick={() => {
                    setLoginError(null);
                    setAuthNotice(null);
                    if (typeof window !== "undefined") {
                      window.history.replaceState(null, "", "/admin");
                    }
                    setAuthMode("login");
                  }}
                >
                  ← Back to Sign in
                </button>
              </div>
            </form>
          )}

          <div style={{ textAlign: "center", marginTop: 14 }}>
            <Link href="/" style={{ fontSize: 12, color: "var(--ink-secondary)" }}>
              ← Back to Live Rack Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: {
    id: AdminTab;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: "overview",
      label: "Overview",
      subtitle: "Sales, profit & growth analytics",
      icon: <BarChart3 size={17} />,
    },
    {
      id: "orders",
      label: "Orders",
      subtitle: "COD management, profit & RTO returns",
      icon: <ShoppingBag size={17} />,
      badge: filteredOrders.length,
    },
    {
      id: "marketing",
      label: "Marketing",
      subtitle: "Active ad campaigns, budget & ROAS",
      icon: <Megaphone size={17} />,
      badge: activeCampaigns.length,
    },
    {
      id: "products",
      label: "Products",
      subtitle: "Rack garments, stock & wholesale costs",
      icon: <Package size={17} />,
      badge: products.length,
    },
    {
      id: "settings",
      label: "Settings",
      subtitle: "Meta Pixel, CAPI, shipping & DB status",
      icon: <Settings size={17} />,
    },
  ];
  const activeNav = navItems.find((n) => n.id === tab) || navItems[0];

  return (
    <div className="kp-adm-layout">
      {/* LEFT SIDEBAR NAVIGATION */}
      <aside className="kp-adm-sidebar">
        <div className="kp-adm-sb-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/kingplus-logo.png"
            alt="KingPlus"
            style={{ height: 36 }}
          />
          <div>
            <div className="kp-adm-sb-title">KingPlus</div>
            <div className="kp-adm-sb-sub">Command Center</div>
          </div>
        </div>

        <nav className="kp-adm-sb-nav" aria-label="Dashboard sections">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`kp-adm-sb-item ${tab === item.id ? "is-active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <span className="kp-adm-sb-icon">{item.icon}</span>
              <span className="kp-adm-sb-label">{item.label}</span>
              {item.badge !== undefined && (
                <span className="kp-adm-sb-badge">{item.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="kp-adm-sb-footer">
          <div className="kp-adm-sb-status">
            <span
              className={`kp-adm-dot ${
                dbEngine === "mysql" ? "is-live" : "is-warn"
              }`}
            />
            <span>
              {dbEngine === "mysql" ? "MySQL Connected" : "JSON Fallback"}
            </span>
          </div>
          <Link href="/" className="kp-adm-sb-action">
            <ExternalLink size={14} /> View Store
          </Link>
          <button
            type="button"
            className="kp-adm-sb-action is-logout"
            onClick={handleLogout}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="kp-adm-workspace">
        <header className="kp-adm-topbar">
          <div className="kp-adm-topbar-left">
            {/* Mobile compact brand mark */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/kingplus-logo.png"
              alt="KingPlus"
              className="kp-adm-mobile-logo"
            />
            <div>
              <h1 className="kp-adm-page-title">{activeNav.label}</h1>
              <p className="kp-adm-page-sub">
                {activeNav.subtitle}
                {lastSyncedAt && (
                  <span style={{ opacity: 0.72 }}> · Synced {lastSyncedAt}</span>
                )}
              </p>
            </div>
          </div>
          <div className="kp-adm-topbar-actions">
            <button
              className="kp-icon-btn"
              onClick={() => void loadAll()}
              title="Refresh live data"
              disabled={refreshing}
            >
              <RefreshCw size={15} className={refreshing ? "kp-spin" : ""} />
            </button>
            <Link
              href="/"
              className="kp-btn-compact kp-adm-mobile-only"
              style={{ padding: "7px 12px", fontSize: 12 }}
            >
              <ExternalLink size={13} /> Store
            </Link>
            <button
              className="kp-icon-btn kp-adm-mobile-only"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={15} />
            </button>
          </div>
        </header>

        {/* Mobile horizontal tab fallback */}
        <div className="kp-adm-mobile-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`kp-adm-sb-item ${tab === item.id ? "is-active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <span className="kp-adm-sb-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="kp-adm-sb-badge">{item.badge}</span>
              )}
            </button>
          ))}
        </div>

        <main className="kp-admin-container kp-adm-main">
          {notice && (
            <div
              className={`kp-adm-notice ${notice.tone === "err" ? "is-err" : ""}`}
            >
              {notice.text}
            </div>
          )}

          {/* CRITICAL DB PERSISTENCE WARNING */}
          {dbEngine === "json" && (
            <div className="kp-adm-alert">
              <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div className="kp-adm-alert-title">
                  Orders disappear warning — Hostinger MySQL not connected yet
                </div>
                <p className="kp-adm-alert-text">
                  Store abhi temporary <strong>JSON fallback</strong> par chal raha hai
                  (isi liye Redeploy ya server restart ke baad orders gayab ho sakte hain).
                  Permanent storage ke liye Hostinger{" "}
                  <strong>hPanel → Databases → MySQL</strong> se database bana kar Node.js{" "}
                  <strong>Environment Variables</strong> mein yeh 4 values add karein aur{" "}
                  <strong>Redeploy</strong> click karein:
                </p>
                <div className="kp-adm-env-chips">
                  <code>MYSQL_HOST</code>
                  <code>MYSQL_USER</code>
                  <code>MYSQL_PASSWORD</code>
                  <code>MYSQL_DATABASE</code>
                </div>
              </div>
            </div>
          )}

        {/* GLOBAL DATE / MONTH FILTER */}
        {(tab === "overview" || tab === "orders" || tab === "marketing") && (
          <div className="kp-adm-datebar">
            <div className="kp-adm-datebar-label">
              <Calendar size={14} /> Period: <strong>{periodLabel}</strong>
            </div>
            <div className="kp-adm-preset-row">
              {DATE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  className={`kp-adm-chip ${datePreset === p.id ? "is-active" : ""}`}
                  onClick={() => setDatePreset(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {datePreset === "custom" && (
              <div className="kp-adm-custom-dates">
                <input
                  type="date"
                  className="kp-input"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                />
                <span>to</span>
                <input
                  type="date"
                  className="kp-input"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================= OVERVIEW TAB ========================= */}
        {tab === "overview" && (
          <div className="kp-adm-stack">
            {/* 8 KPI CARDS */}
            <div className="kp-adm-kpi-grid">
              <div className="kp-stat-card">
                <div className="kp-stat-label">Total Orders</div>
                <div className="kp-stat-value">{summary.totalOrders}</div>
                <div className="kp-stat-sub">
                  {summary.validOrders} active · {summary.piecesSold} pcs sold
                </div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Gross Sales</div>
                <div className="kp-stat-value">
                  {formatPrice(summary.grossRevenuePkr)}
                </div>
                <div className="kp-stat-sub">
                  Avg Order: {formatPrice(summary.avgOrderValuePkr)}
                </div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Product Cost (COGS)</div>
                <div className="kp-stat-value">
                  {formatPrice(summary.productCogsPkr)}
                </div>
                <div className="kp-stat-sub">
                  Thermal Rs. 600 · Irish Rs. 1,200
                </div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Marketing Spend</div>
                <div className="kp-stat-value">
                  {formatPrice(summary.adSpendPkr)}
                </div>
                <div className="kp-stat-sub">
                  Daily Active: {formatPrice(summary.activeDailyBudgetPkr)}/day
                </div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Return Loss (RTO)</div>
                <div className="kp-stat-value is-neg">
                  {summary.returnLossPkr > 0
                    ? `-${formatPrice(summary.returnLossPkr)}`
                    : formatPrice(0)}
                </div>
                <div className="kp-stat-sub">
                  {summary.returnedOrders} returned ({summary.returnRatePct}%)
                </div>
              </div>
              <div
                className={`kp-stat-card kp-stat-highlight ${
                  summary.netProfitAfterAdsPkr >= 0 ? "is-pos" : "is-neg"
                }`}
              >
                <div className="kp-stat-label">Net Profit (After Ads)</div>
                <div className="kp-stat-value">
                  {summary.netProfitAfterAdsPkr < 0 ? "-" : ""}
                  {formatPrice(Math.abs(summary.netProfitAfterAdsPkr))}
                </div>
                <div className="kp-stat-sub">
                  Before ads: {formatPrice(summary.netProfitBeforeAdsPkr)}
                  {summary.deliverySubsidyPkr > 0
                    ? ` (incl. ${formatPrice(summary.deliverySubsidyPkr)} free-ship cost)`
                    : ""}
                </div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Avg Profit / Piece</div>
                <div
                  className={`kp-stat-value ${
                    summary.avgProfitPerPiecePkr >= 0 ? "is-pos-text" : "is-neg"
                  }`}
                >
                  {summary.avgProfitPerPiecePkr < 0 ? "-" : ""}
                  {formatPrice(Math.abs(summary.avgProfitPerPiecePkr))}
                </div>
                <div className="kp-stat-sub">Net after COGS, RTO &amp; ads</div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">ROAS / CPA</div>
                <div className="kp-stat-value">
                  {summary.roas > 0 ? `${summary.roas}×` : "—"}
                </div>
                <div className="kp-stat-sub">
                  {summary.cpaPkr > 0
                    ? `CPA: ${formatPrice(summary.cpaPkr)} / order`
                    : "Log ad spend in Marketing"}
                </div>
              </div>
            </div>

            {/* ORDER STATUS PIPELINE */}
            <div className="kp-panel-card">
              <div className="kp-adm-sec-head">
                <div>
                  <h3>Order Status Pipeline</h3>
                  <p>Click any status to jump to filtered orders.</p>
                </div>
              </div>
              <div className="kp-adm-pipeline">
                {(
                  [
                    ["pending", summary.pendingOrders],
                    ["confirmed", summary.confirmedOrders],
                    ["dispatched", summary.dispatchedOrders],
                    ["delivered", summary.deliveredOrders],
                    ["returned", summary.returnedOrders],
                    ["cancelled", summary.cancelledOrders],
                  ] as [OrderStatus, number][]
                ).map(([st, cnt]) => (
                  <button
                    key={st}
                    className={`kp-adm-pipe-item kp-status-${st}`}
                    onClick={() => {
                      setOrderStatusFilter(st);
                      setTab("orders");
                    }}
                  >
                    <span className="kp-adm-pipe-count">{cnt}</span>
                    <span className="kp-adm-pipe-label">
                      {ORDER_STATUS_LABELS[st]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 6-MONTH GROWTH CHART + ACTIVE CAMPAIGNS */}
            <div className="kp-adm-two-col">
              <div className="kp-panel-card">
                <div className="kp-adm-sec-head">
                  <div>
                    <h3 style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <TrendingUp size={18} /> Monthly Brand Growth (From Jan 2027)
                    </h3>
                    <p>Sales Revenue, Net Profit, Ad Spend &amp; order volume.</p>
                  </div>
                  <div className="kp-adm-legend">
                    <span>
                      <i style={{ background: "#231f1b" }} /> Sales
                    </span>
                    <span>
                      <i style={{ background: "#1d6f42" }} /> Net Profit
                    </span>
                    <span>
                      <i style={{ background: "#c87a28" }} /> Ad Spend
                    </span>
                  </div>
                </div>

                <div className="kp-adm-chart-wrap">
                  <div className="kp-adm-chart-grid">
                    {summary.monthlySeries.map((pt) => {
                      const revH = Math.max(
                        pt.revenuePkr > 0 ? 4 : 0,
                        (pt.revenuePkr / chartScaleMax) * 100
                      );
                      const profH = Math.max(
                        pt.netProfitPkr !== 0 ? 4 : 0,
                        (Math.abs(pt.netProfitPkr) / chartScaleMax) * 100
                      );
                      const adH = Math.max(
                        pt.adSpendPkr > 0 ? 4 : 0,
                        (pt.adSpendPkr / chartScaleMax) * 100
                      );
                      const isHover = hoveredMonthKey === pt.monthKey;
                      return (
                        <div
                          key={pt.monthKey}
                          className={`kp-adm-bar-col ${isHover ? "is-hover" : ""}`}
                          onMouseEnter={() => setHoveredMonthKey(pt.monthKey)}
                          onMouseLeave={() => setHoveredMonthKey(null)}
                        >
                          {isHover && (
                            <div className="kp-adm-tooltip">
                              <strong>{pt.label}</strong>
                              <div>Orders: {pt.orders}</div>
                              <div>Sales: {formatPrice(pt.revenuePkr)}</div>
                              <div>
                                Profit: {pt.netProfitPkr < 0 ? "-" : ""}
                                {formatPrice(Math.abs(pt.netProfitPkr))}
                              </div>
                              <div>Ads: {formatPrice(pt.adSpendPkr)}</div>
                              {pt.returnLossPkr > 0 && (
                                <div>RTO: -{formatPrice(pt.returnLossPkr)}</div>
                              )}
                            </div>
                          )}
                          <div className="kp-adm-bar-top-val">
                            {pt.revenuePkr > 0 ? formatCompactPkr(pt.revenuePkr) : ""}
                          </div>
                          <div className="kp-adm-bars">
                            <div
                              className="kp-adm-bar is-rev"
                              style={{ height: `${revH}%` }}
                              title={`Sales: ${formatPrice(pt.revenuePkr)}`}
                            />
                            <div
                              className={`kp-adm-bar ${
                                pt.netProfitPkr >= 0 ? "is-prof" : "is-loss"
                              }`}
                              style={{ height: `${profH}%` }}
                              title={`Net Profit: ${formatPrice(pt.netProfitPkr)}`}
                            />
                            <div
                              className="kp-adm-bar is-ad"
                              style={{ height: `${adH}%` }}
                              title={`Ad Spend: ${formatPrice(pt.adSpendPkr)}`}
                            />
                          </div>
                          <div className="kp-adm-bar-label">{pt.label}</div>
                          <div className="kp-adm-bar-orders">
                            {pt.orders} {pt.orders === 1 ? "ord" : "ords"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="kp-panel-card">
                <div className="kp-adm-sec-head">
                  <div>
                    <h3>Active Ad Campaigns</h3>
                    <p>
                      Total daily burn:{" "}
                      <strong>{formatPrice(summary.activeDailyBudgetPkr)}/day</strong>
                    </p>
                  </div>
                  <button
                    className="kp-adm-link-btn"
                    onClick={() => setTab("marketing")}
                  >
                    Manage →
                  </button>
                </div>

                {activeCampaigns.length === 0 ? (
                  <div className="kp-adm-empty-mini">
                    No active campaigns yet. Add your Meta / TikTok ads inside{" "}
                    <button
                      className="kp-adm-inline-link"
                      onClick={() => {
                        setTab("marketing");
                        setShowCampaignForm(true);
                      }}
                    >
                      Marketing
                    </button>{" "}
                    to track daily budget, ROAS, and real net profit.
                  </div>
                ) : (
                  <div className="kp-adm-mini-list">
                    {activeCampaigns.slice(0, 5).map((c) => (
                      <div key={c.id} className="kp-adm-mini-item">
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                            {c.name}
                          </div>
                          <div style={{ fontSize: 11.5, color: "var(--ink-secondary)" }}>
                            {CAMPAIGN_PLATFORM_LABELS[c.platform]} · Started {c.startDate}
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>
                            {formatPrice(c.dailyBudgetPkr)}/day
                          </div>
                          <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                            Spent: {formatPrice(c.spendPkr)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* CATEGORY PROFIT BREAKDOWN */}
            <div className="kp-panel-card">
              <div className="kp-adm-sec-head">
                <div>
                  <h3>Category Profit Breakdown ({periodLabel})</h3>
                  <p>
                    Exact wholesale cost vs bundle-adjusted revenue (before ad spend &amp;
                    free-delivery subsidy).
                  </p>
                </div>
              </div>
              <table className="kp-table kp-adm-cat-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Units Sold</th>
                    <th>Revenue</th>
                    <th>Wholesale Cost</th>
                    <th>Gross Profit</th>
                    <th>Avg Sale / pc</th>
                    <th>Avg Cost / pc</th>
                    <th>Profit / pc</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.categories.map((cat) => (
                    <tr key={cat.key}>
                      <td style={{ fontWeight: 700 }}>{cat.label}</td>
                      <td>{cat.unitsSold}</td>
                      <td>{formatPrice(cat.revenuePkr)}</td>
                      <td>{formatPrice(cat.cogsPkr)}</td>
                      <td className="is-pos-text" style={{ fontWeight: 700 }}>
                        {formatPrice(cat.grossProfitPkr)}
                      </td>
                      <td>
                        {cat.unitsSold > 0 ? formatPrice(cat.avgSalePerPc) : "—"}
                      </td>
                      <td>{formatPrice(cat.avgCostPerPc)}</td>
                      <td style={{ fontWeight: 700 }}>
                        {cat.unitsSold > 0 ? formatPrice(cat.avgProfitPerPc) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================= ORDERS TAB ========================= */}
        {tab === "orders" && (
          <div className="kp-panel-card">
            <div className="kp-adm-sec-head" style={{ marginBottom: 14 }}>
              <div>
                <h3>COD Orders &amp; Profit Per Order</h3>
                <p>
                  Showing <strong>{visibleOrders.length}</strong> of {orders.length} total
                  orders · Mark returned parcels as <strong>Returned (RTO)</strong> to
                  deduct courier loss from net profit.
                </p>
              </div>
              <a
                href="/api/orders/export"
                className="kp-btn-compact"
                style={{ padding: "9px 16px" }}
              >
                <Download size={14} /> Export Courier + Profit CSV
              </a>
            </div>

            <div className="kp-adm-order-toolbar">
              <div className="kp-adm-search">
                <Search size={14} />
                <input
                  placeholder="Search order code, customer, phone, or city..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>
              <div className="kp-adm-preset-row">
                <button
                  className={`kp-adm-chip ${orderStatusFilter === "all" ? "is-active" : ""}`}
                  onClick={() => setOrderStatusFilter("all")}
                >
                  All ({filteredOrders.length})
                </button>
                {ORDER_STATUSES.map((st) => {
                  const count = filteredOrders.filter((o) => o.status === st).length;
                  return (
                    <button
                      key={st}
                      className={`kp-adm-chip ${orderStatusFilter === st ? "is-active" : ""}`}
                      onClick={() => setOrderStatusFilter(st)}
                    >
                      {ORDER_STATUS_LABELS[st]} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleOrders.length === 0 ? (
              <div className="kp-adm-empty-mini" style={{ padding: "40px 16px" }}>
                No orders match this period/filter. Place a test order on the storefront or
                select <strong>All Time</strong> above.
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="kp-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Sale / Cost / Profit</th>
                      <th>Status &amp; RTO Loss</th>
                      <th>Courier / Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleOrders.map((order) => {
                      const econ = getOrderEconomics(
                        order,
                        productMap,
                        defaultShippingPkr
                      );
                      return (
                        <tr key={order.id}>
                          <td>
                            <strong>{order.orderCode}</strong>
                            <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                              {new Date(order.createdAt).toLocaleDateString()}
                            </div>
                            <span
                              className={`kp-status-badge kp-status-${order.status}`}
                              style={{ marginTop: 6 }}
                            >
                              {ORDER_STATUS_LABELS[order.status]}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{order.customerName}</div>
                            <div style={{ fontSize: 12, color: "var(--ink-secondary)" }}>
                              {order.phone} · {order.city}
                            </div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: "var(--ink-muted)",
                                maxWidth: 210,
                              }}
                            >
                              {order.address}
                            </div>
                          </td>
                          <td>
                            {order.items.map((it, idx) => (
                              <div key={idx} style={{ fontSize: 12 }}>
                                {it.colorName} {it.name} ({it.size}) × {it.quantity}
                              </div>
                            ))}
                            <div
                              style={{
                                fontSize: 11,
                                color: "var(--ink-muted)",
                                marginTop: 3,
                              }}
                            >
                              {order.items.reduce((s, it) => s + it.quantity, 0)} pc(s) ·
                              Ship: {order.shippingPkr === 0 ? "Free" : formatPrice(order.shippingPkr)}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                              COD: {formatPrice(order.totalPkr)}
                            </div>
                            {order.status === "cancelled" ? (
                              <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                                Cancelled (excluded)
                              </div>
                            ) : order.status === "returned" ? (
                              <div
                                className="is-neg"
                                style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}
                              >
                                Loss: -{formatPrice(econ.returnLossPkr)}
                              </div>
                            ) : (
                              <div className="kp-adm-econ-mini">
                                <div>Cost: {formatPrice(econ.productCostPkr)}</div>
                                {econ.deliverySubsidyPkr > 0 && (
                                  <div>
                                    Ship cost: -{formatPrice(econ.deliverySubsidyPkr)}
                                  </div>
                                )}
                                <div
                                  className={
                                    econ.netProfitBeforeAdsPkr >= 0
                                      ? "is-pos-text"
                                      : "is-neg"
                                  }
                                  style={{ fontWeight: 700 }}
                                >
                                  Profit: {formatPrice(econ.netProfitBeforeAdsPkr)} (
                                  {formatPrice(econ.profitPerPiecePkr)}/pc)
                                </div>
                              </div>
                            )}
                          </td>
                          <td>
                            <select
                              className="kp-select"
                              style={{ padding: "6px 8px", fontSize: 12, minWidth: 132 }}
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
                            {order.status === "returned" && (
                              <div style={{ marginTop: 6 }}>
                                <label
                                  style={{
                                    display: "block",
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: "var(--ink-muted)",
                                    marginBottom: 2,
                                  }}
                                >
                                  RTO Courier Loss (Rs.)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  className="kp-input"
                                  style={{ padding: "4px 8px", fontSize: 12, width: 120 }}
                                  defaultValue={order.returnLossPkr ?? defaultShippingPkr}
                                  onBlur={(e) => {
                                    const val = Math.max(0, Number(e.target.value) || 0);
                                    if (val !== (order.returnLossPkr ?? defaultShippingPkr)) {
                                      void handleUpdateOrder(order.id, {
                                        returnLossPkr: val,
                                      });
                                    }
                                  }}
                                />
                              </div>
                            )}
                          </td>
                          <td>
                            <div
                              style={{
                                display: "flex",
                                gap: 6,
                                flexDirection: "column",
                                minWidth: 155,
                              }}
                            >
                              <input
                                className="kp-input"
                                style={{ padding: "5px 8px", fontSize: 12 }}
                                placeholder="Courier (PostEx/TCS)"
                                defaultValue={order.courierName || ""}
                                onBlur={(e) => {
                                  if (e.target.value !== (order.courierName || "")) {
                                    void handleUpdateOrder(order.id, {
                                      courierName: e.target.value,
                                    });
                                  }
                                }}
                              />
                              <input
                                className="kp-input"
                                style={{ padding: "5px 8px", fontSize: 12 }}
                                placeholder="Tracking #"
                                defaultValue={order.trackingCode || ""}
                                onBlur={(e) => {
                                  if (e.target.value !== (order.trackingCode || "")) {
                                    void handleUpdateOrder(order.id, {
                                      trackingCode: e.target.value,
                                    });
                                  }
                                }}
                              />
                              <div style={{ display: "flex", gap: 6 }}>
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
                                    className="kp-adm-wa-btn"
                                  >
                                    <MessageCircle size={13} />
                                    {order.trackingCode ? "Tracking WA" : "WA Confirm"}
                                  </a>
                                )}
                                <button
                                  className="kp-adm-del-btn"
                                  onClick={() =>
                                    void handleDeleteOrder(order.id, order.orderCode)
                                  }
                                  title="Delete order"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================= MARKETING TAB ========================= */}
        {tab === "marketing" && (
          <div className="kp-adm-stack">
            <div className="kp-admin-stats" style={{ marginBottom: 0 }}>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Active Daily Budget</div>
                <div className="kp-stat-value">
                  {formatPrice(summary.activeDailyBudgetPkr)}
                </div>
                <div className="kp-stat-sub">
                  {activeCampaigns.length} active campaign(s)
                </div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Spend ({periodLabel})</div>
                <div className="kp-stat-value">
                  {formatPrice(summary.adSpendPkr)}
                </div>
                <div className="kp-stat-sub">
                  {filteredCampaigns.length} campaign(s) in period
                </div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">ROAS</div>
                <div className="kp-stat-value">
                  {summary.roas > 0 ? `${summary.roas}×` : "—"}
                </div>
                <div className="kp-stat-sub">Revenue ÷ Ad Spend</div>
              </div>
              <div className="kp-stat-card">
                <div className="kp-stat-label">Cost Per Order (CPA)</div>
                <div className="kp-stat-value">
                  {summary.cpaPkr > 0 ? formatPrice(summary.cpaPkr) : "—"}
                </div>
                <div className="kp-stat-sub">Ad Spend ÷ Active Orders</div>
              </div>
            </div>

            <div className="kp-panel-card">
              <div className="kp-adm-sec-head" style={{ marginBottom: 16 }}>
                <div>
                  <h3>Ad Campaigns Tracker</h3>
                  <p>
                    Track active Meta, TikTok, Google &amp; Influencer campaigns with daily
                    budget and actual spend.
                  </p>
                </div>
                <button
                  className="kp-btn-compact"
                  onClick={() => {
                    if (showCampaignForm && !editingCampaignId) {
                      resetCampaignForm();
                    } else {
                      resetCampaignForm();
                      setShowCampaignForm(true);
                    }
                  }}
                >
                  <Plus size={15} /> {showCampaignForm ? "Close Form" : "Add Campaign"}
                </button>
              </div>

              {showCampaignForm && (
                <form className="kp-adm-form-box" onSubmit={handleSubmitCampaign}>
                  <h4 style={{ marginBottom: 12, fontFamily: "var(--font-serif)", fontSize: 20 }}>
                    {editingCampaignId ? "Edit Campaign" : "New Ad Campaign"}
                  </h4>
                  <div className="kp-form-row">
                    <div className="kp-field">
                      <label>Campaign Name</label>
                      <input
                        className="kp-input"
                        required
                        placeholder="e.g. Thermal Henley - Lahore + KHI Broad"
                        value={campForm.name}
                        onChange={(e) =>
                          setCampForm((c) => ({ ...c, name: e.target.value }))
                        }
                      />
                    </div>
                    <div className="kp-field">
                      <label>Platform</label>
                      <select
                        className="kp-select"
                        value={campForm.platform}
                        onChange={(e) =>
                          setCampForm((c) => ({
                            ...c,
                            platform: e.target.value as CampaignPlatform,
                          }))
                        }
                      >
                        {CAMPAIGN_PLATFORMS.map((pl) => (
                          <option key={pl} value={pl}>
                            {CAMPAIGN_PLATFORM_LABELS[pl]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="kp-form-row">
                    <div className="kp-field">
                      <label>Status</label>
                      <select
                        className="kp-select"
                        value={campForm.status}
                        onChange={(e) =>
                          setCampForm((c) => ({
                            ...c,
                            status: e.target.value as CampaignStatus,
                          }))
                        }
                      >
                        {CAMPAIGN_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {CAMPAIGN_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="kp-field">
                      <label>Daily Budget (Rs.)</label>
                      <input
                        type="number"
                        min={0}
                        className="kp-input"
                        required
                        value={campForm.dailyBudgetPkr}
                        onChange={(e) =>
                          setCampForm((c) => ({
                            ...c,
                            dailyBudgetPkr: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                    <div className="kp-field">
                      <label>Total Spend So Far (Rs.)</label>
                      <input
                        type="number"
                        min={0}
                        className="kp-input"
                        required
                        value={campForm.spendPkr}
                        onChange={(e) =>
                          setCampForm((c) => ({
                            ...c,
                            spendPkr: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div className="kp-form-row">
                    <div className="kp-field">
                      <label>Start Date</label>
                      <input
                        type="date"
                        className="kp-input"
                        required
                        value={campForm.startDate}
                        onChange={(e) =>
                          setCampForm((c) => ({ ...c, startDate: e.target.value }))
                        }
                      />
                    </div>
                    <div className="kp-field">
                      <label>End Date (Optional)</label>
                      <input
                        type="date"
                        className="kp-input"
                        value={campForm.endDate}
                        onChange={(e) =>
                          setCampForm((c) => ({ ...c, endDate: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="kp-field">
                    <label>Notes (Creative / Audience / Cities)</label>
                    <input
                      className="kp-input"
                      placeholder="e.g. 2 reel creatives, LHR/KHI/ISB/RWP"
                      value={campForm.notes}
                      onChange={(e) =>
                        setCampForm((c) => ({ ...c, notes: e.target.value }))
                      }
                    />
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button type="submit" className="kp-btn-compact">
                      <Save size={14} />{" "}
                      {editingCampaignId ? "Update Campaign" : "Save Campaign"}
                    </button>
                    <button
                      type="button"
                      className="kp-admin-tab"
                      onClick={resetCampaignForm}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {campaigns.length === 0 ? (
                <div className="kp-adm-empty-mini" style={{ padding: "36px 16px" }}>
                  No campaigns logged yet. Click <strong>Add Campaign</strong> to track your
                  Meta / TikTok daily budget and spend!
                </div>
              ) : (
                <div className="kp-adm-camp-grid">
                  {campaigns.map((camp) => (
                    <div key={camp.id} className="kp-adm-camp-card">
                      <div className="kp-adm-camp-head">
                        <div>
                          <span className={`kp-adm-camp-pill is-${camp.status}`}>
                            {CAMPAIGN_STATUS_LABELS[camp.status]}
                          </span>
                          <span className="kp-adm-camp-plat">
                            {CAMPAIGN_PLATFORM_LABELS[camp.platform]}
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="kp-adm-icon-mini"
                            onClick={() => startEditCampaign(camp)}
                            title="Edit campaign"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            className="kp-adm-del-btn"
                            onClick={() => void handleDeleteCampaign(camp.id, camp.name)}
                            title="Delete campaign"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{camp.name}</div>
                      <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                        {camp.startDate}
                        {camp.endDate ? ` → ${camp.endDate}` : " · Ongoing"}
                        {camp.notes ? ` · ${camp.notes}` : ""}
                      </div>

                      <div className="kp-adm-camp-inputs">
                        <div>
                          <label>Status</label>
                          <select
                            className="kp-select"
                            style={{ padding: "6px 8px", fontSize: 12 }}
                            value={camp.status}
                            onChange={(e) =>
                              void handleQuickCampaignPatch(camp.id, {
                                status: e.target.value as CampaignStatus,
                              })
                            }
                          >
                            {CAMPAIGN_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {CAMPAIGN_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label>Daily Budget (Rs.)</label>
                          <input
                            type="number"
                            min={0}
                            className="kp-input"
                            style={{ padding: "6px 8px", fontSize: 12 }}
                            defaultValue={camp.dailyBudgetPkr}
                            onBlur={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              if (val !== camp.dailyBudgetPkr) {
                                void handleQuickCampaignPatch(camp.id, {
                                  dailyBudgetPkr: val,
                                });
                              }
                            }}
                          />
                        </div>
                        <div>
                          <label>Total Spend (Rs.)</label>
                          <input
                            type="number"
                            min={0}
                            className="kp-input"
                            style={{ padding: "6px 8px", fontSize: 12 }}
                            defaultValue={camp.spendPkr}
                            onBlur={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              if (val !== camp.spendPkr) {
                                void handleQuickCampaignPatch(camp.id, {
                                  spendPkr: val,
                                });
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================= PRODUCTS TAB ========================= */}
        {tab === "products" && (
          <div className="kp-panel-card">
            <div className="kp-adm-sec-head" style={{ marginBottom: 18 }}>
              <div>
                <h3>Studio Rack Garments &amp; Wholesale Costs</h3>
                <p>
                  Thermal defaults to <strong>Rs. 600</strong> cost · Irish defaults to{" "}
                  <strong>Rs. 1,200</strong> cost. Edit per product anytime for future
                  drops.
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
              <form className="kp-adm-form-box" onSubmit={handleCreateProduct}>
                <div className="kp-form-row">
                  <div className="kp-field">
                    <label>Collection</label>
                    <select
                      className="kp-select"
                      value={newProd.collectionName}
                      onChange={(e) => handleCollectionPresetChange(e.target.value)}
                    >
                      <option value="Thermal Fabric Henley">Thermal Fabric Henley</option>
                      <option value="Irish Fabric Shirt">Irish Fabric Shirt</option>
                    </select>
                  </div>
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
                </div>

                <div className="kp-form-row">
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
                </div>

                <div className="kp-form-row">
                  <div className="kp-field">
                    <label>Wholesale Cost (Rs.)</label>
                    <input
                      type="number"
                      min={0}
                      className="kp-input"
                      required
                      value={newProd.costPkr}
                      onChange={(e) =>
                        setNewProd((p) => ({ ...p, costPkr: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div className="kp-field">
                    <label>Sale Price (Rs.)</label>
                    <input
                      type="number"
                      min={1}
                      className="kp-input"
                      required
                      value={newProd.pricePkr}
                      onChange={(e) =>
                        setNewProd((p) => ({ ...p, pricePkr: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div className="kp-field">
                    <label>Compare Price (Rs.)</label>
                    <input
                      type="number"
                      min={0}
                      className="kp-input"
                      value={newProd.comparePricePkr}
                      onChange={(e) =>
                        setNewProd((p) => ({
                          ...p,
                          comparePricePkr: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="kp-form-row">
                  <div className="kp-field">
                    <label>Front Hanger PNG/WebP Upload</label>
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
                      {uploadingImage ? "Uploading..." : "Upload Front Image"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={(e) => void handleUploadImage(e, "frontImage")}
                      />
                    </label>
                  </div>
                  <div className="kp-field">
                    <label>Back / Detail Image Upload</label>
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
                      Upload Back Image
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
              {products.map((product) => {
                const cost =
                  product.costPkr ??
                  getDefaultCostPkr(product.id, product.collectionName);
                const profitPerPc = product.pricePkr - cost;
                const marginPct =
                  product.pricePkr > 0
                    ? Math.round((profitPerPc / product.pricePkr) * 100)
                    : 0;
                return (
                  <div className="kp-product-admin-card" key={product.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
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
                        <div
                          className={`kp-adm-margin-pill ${
                            profitPerPc >= 0 ? "is-pos" : "is-neg"
                          }`}
                        >
                          Profit: {formatPrice(profitPerPc)}/pc ({marginPct}%)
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

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 8,
                      }}
                    >
                      <div className="kp-field" style={{ marginBottom: 4 }}>
                        <label>Wholesale Cost (Rs.)</label>
                        <input
                          type="number"
                          min={0}
                          className="kp-input"
                          style={{ padding: "6px 10px" }}
                          defaultValue={cost}
                          onBlur={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            if (val !== cost) {
                              void handleUpdateProduct(product.id, { costPkr: val });
                            }
                          }}
                        />
                      </div>
                      <div className="kp-field" style={{ marginBottom: 4 }}>
                        <label>Sale Price (Rs.)</label>
                        <input
                          type="number"
                          min={1}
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
                );
              })}
            </div>
          </div>
        )}

        {/* ========================= SETTINGS TAB ========================= */}
        {tab === "settings" && settings && (
          <div className="kp-adm-stack">
            <div className="kp-panel-card">
              <div className="kp-adm-db-status">
                {dbEngine === "mysql" ? (
                  <CheckCircle2 size={22} style={{ color: "#1d6f42", flexShrink: 0 }} />
                ) : (
                  <Database size={22} style={{ color: "#b45309", flexShrink: 0 }} />
                )}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    {dbEngine === "mysql"
                      ? "Hostinger MySQL Database Connected"
                      : "Running on Local JSON Fallback Storage"}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--ink-secondary)", marginTop: 2 }}>
                    {dbEngine === "mysql"
                      ? "All orders, stock changes, campaigns, and wholesale costs are permanently stored in MySQL."
                      : "To prevent Hostinger redeploys/restarts from wiping orders, add MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, and MYSQL_DATABASE in Hostinger Node.js Environment Variables, then Redeploy."}
                  </div>
                </div>
              </div>
            </div>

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
                <code>InitiateCheckout</code>, and <code>Purchase</code> fires via both
                browser Meta Pixel and server-side Conversions API (CAPI) with shared{" "}
                <code>event_id</code> deduplication.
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
                  <label>Flat Delivery Fee (Rs.)</label>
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
                  <label>Free Delivery Threshold (Rs.)</label>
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

            <form className="kp-panel-card" onSubmit={handleSaveAdminSecurity}>
              <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 24, marginBottom: 6 }}>
                Admin Login &amp; Password Recovery
              </h2>
              <p
                style={{
                  fontSize: 12.5,
                  color: "var(--ink-secondary)",
                  marginBottom: 18,
                }}
              >
                Current registered email: <strong>{adminEmail}</strong> · Reset email
                service:{" "}
                <strong style={{ color: emailConfigured ? "#1d6f42" : "#b45309" }}>
                  {emailConfigured ? "Ready" : "Not configured (add RESEND_API_KEY or SMTP)"}
                </strong>
              </p>

              <div className="kp-form-row">
                <div className="kp-field">
                  <label>Registered Recovery Email</label>
                  <input
                    type="email"
                    required
                    className="kp-input"
                    value={secEmail}
                    onChange={(e) => setSecEmail(e.target.value)}
                  />
                </div>
                <div className="kp-field">
                  <label>New Admin Password (optional, min 8 chars)</label>
                  <input
                    type="password"
                    minLength={8}
                    className="kp-input"
                    placeholder="Leave blank to keep current password"
                    value={secNewPassword}
                    onChange={(e) => setSecNewPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="kp-btn-compact"
                disabled={secSaving}
                style={{ marginTop: 4 }}
              >
                <Save size={15} /> {secSaving ? "Saving..." : "Update Admin Security"}
              </button>
            </form>
          </div>
        )}
        </main>
      </div>
    </div>
  );
}
