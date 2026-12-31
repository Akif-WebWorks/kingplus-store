"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  MessageCircle,
  Minus,
  Moon,
  Package,
  Plus,
  Rotate3d,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import {
  GARMENT_SIZES,
  ORDER_STATUS_LABELS,
  SIZE_CHART_METRICS,
  SIZE_GUIDE_ROWS,
  type CartItem,
  type GarmentSize,
  type OrderRecord,
  type OrderStatus,
  type Product,
  type PublicSettings,
} from "@/lib/types";
import { formatPrice, formatWhatsAppNumber } from "@/lib/format";
import { generateEventId, getMetaCookies, trackPixelEvent } from "@/lib/pixel";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { ReviewsSection } from "@/components/ReviewsSection";
import { SiteFooter } from "@/components/SiteFooter";
import {
  computeCartSummary,
  isThermalProductId,
  THERMAL_BUNDLES,
} from "@/lib/bundles";

export type CollectionFilter = "all" | "irish" | "thermal";

interface StorefrontClientProps {
  initialProducts: Product[];
  settings: PublicSettings;
  collectionFilter?: CollectionFilter;
  isCollectionPage?: boolean;
}

const CART_STORAGE_KEY = "kingplus_cart_v1";
const THEME_STORAGE_KEY = "kingplus_theme_v1";

function matchesIrish(prod: Product): boolean {
  return (
    prod.id.startsWith("kp-irish-") ||
    prod.collectionName.toLowerCase().includes("irish")
  );
}

export function StorefrontClient({
  initialProducts,
  settings,
  collectionFilter = "all",
  isCollectionPage = false,
}: StorefrontClientProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [viewMode, setViewMode] = useState<"rack" | "focus">("rack");
  const [heroModelIdx, setHeroModelIdx] = useState<number>(0);
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    if (collectionFilter === "irish") {
      const idx = initialProducts.findIndex((p) => matchesIrish(p));
      return idx >= 0 ? idx : 0;
    }
    if (collectionFilter === "thermal") {
      const idx = initialProducts.findIndex((p) => !matchesIrish(p));
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [selectedSize, setSelectedSize] = useState<GarmentSize>("M");
  const [productQty, setProductQty] = useState<number>(1);
  const [selectedBundleQty, setSelectedBundleQty] = useState<1 | 3 | 6>(3);
  const [bundleSlots, setBundleSlots] = useState<
    { productId: string; size: GarmentSize }[]
  >([]);
  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState<number>(0);
  const [missingBackIds, setMissingBackIds] = useState<Record<string, boolean>>({});
  const [confettiKey, setConfettiKey] = useState<number>(0);
  const [confettiOriginY, setConfettiOriginY] = useState<number>(0.42);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // 3D drag/flip state for Focus Showcase
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [dragTiltY, setDragTiltY] = useState<number>(0);
  const [dragTiltX, setDragTiltX] = useState<number>(0);
  const [isDragging3D, setIsDragging3D] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragMoveRef = useRef<boolean>(false);

  // Rack horizontal scroll refs are managed per collection group below

  // Cart & Drawers
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState<boolean>(false);
  const [checkoutStep, setCheckoutStep] = useState<"bag" | "checkout" | "done">("bag");
  const [sizeGuideOpen, setSizeGuideOpen] = useState<boolean>(false);
  const [trackOpen, setTrackOpen] = useState<boolean>(false);

  // Checkout Form
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [orderNotifyStatus, setOrderNotifyStatus] = useState<{
    customerEmailSent: boolean;
    ownerEmailSent: boolean;
    whatsappSent: boolean;
    webhookSent: boolean;
  } | null>(null);

  // Track Order Modal
  const [trackCode, setTrackCode] = useState("");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<{
    orderCode: string;
    status: OrderStatus;
    city: string;
    courierName: string | null;
    trackingCode: string | null;
    totalPkr: number;
    itemCount: number;
    createdAt: string;
    items: { name: string; colorName: string; size: string; quantity: number }[];
  } | null>(null);

  // Load saved cart and theme on client
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCart(
            parsed.map((it: CartItem) => {
              const live = initialProducts.find((p) => p.id === it.productId);
              return live ? { ...it, unitPricePkr: live.pricePkr } : it;
            })
          );
        }
      }
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark") {
        setTheme("dark");
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        setTheme("light");
        document.documentElement.removeAttribute("data-theme");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    if (next === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const isIrishItem = (prod: Product) =>
    prod.id.startsWith("kp-irish-") ||
    prod.collectionName.toLowerCase().includes("irish");

  const activeProduct = products[activeIndex] ?? products[0];
  const activeIsIrish = activeProduct ? isIrishItem(activeProduct) : false;

  const focusProducts = useMemo(
    () =>
      products.filter((p) =>
        activeIsIrish ? isIrishItem(p) : !isIrishItem(p)
      ),
    [products, activeIsIrish]
  );

  const focusLocalIndex = useMemo(() => {
    if (!activeProduct) return 0;
    const found = focusProducts.findIndex((p) => p.id === activeProduct.id);
    return found >= 0 ? found : 0;
  }, [focusProducts, activeProduct]);

  const prevProduct =
    focusProducts.length > 1
      ? focusProducts[
          (focusLocalIndex - 1 + focusProducts.length) % focusProducts.length
        ]
      : null;
  const nextProduct =
    focusProducts.length > 1
      ? focusProducts[(focusLocalIndex + 1) % focusProducts.length]
      : null;

  // Fire Meta ViewContent when inspecting a product in focus view
  useEffect(() => {
    if (viewMode === "focus" && activeProduct) {
      trackPixelEvent("ViewContent", {
        currency: settings.currency || "PKR",
        value: activeProduct.pricePkr,
        content_ids: [activeProduct.id],
        content_name: `${activeProduct.name} — ${activeProduct.colorName}`,
        content_type: "product",
      });
    }
  }, [viewMode, activeProduct, settings.currency]);

  // Auto-select first available size if current is out of stock
  useEffect(() => {
    if (!activeProduct) return;
    if ((activeProduct.stock[selectedSize] || 0) <= 0) {
      const firstAvail = GARMENT_SIZES.find(
        (s) => (activeProduct.stock[s] || 0) > 0
      );
      if (firstAvail) setSelectedSize(firstAvail);
    }
  }, [activeProduct, selectedSize]);

  const activeSizeRow = useMemo(
    () =>
      SIZE_GUIDE_ROWS.find((r) => r.size === selectedSize) || SIZE_GUIDE_ROWS[1],
    [selectedSize]
  );

  const thermalProducts = useMemo(
    () => products.filter((p) => isThermalProductId(p.id)),
    [products]
  );

  function buildBundleSlots(
    leadProductId: string,
    qty: 1 | 3 | 6,
    defaultSize: GarmentSize
  ): { productId: string; size: GarmentSize }[] {
    if (!thermalProducts.length) return [];
    const leadIdx = Math.max(
      0,
      thermalProducts.findIndex((p) => p.id === leadProductId)
    );
    return Array.from({ length: qty }, (_, i) => {
      const prod = thermalProducts[(leadIdx + i) % thermalProducts.length];
      const size =
        (prod.stock[defaultSize] || 0) > 0
          ? defaultSize
          : GARMENT_SIZES.find((s) => (prod.stock[s] || 0) > 0) || defaultSize;
      return { productId: prod.id, size };
    });
  }

  useEffect(() => {
    if (activeProduct && isThermalProductId(activeProduct.id)) {
      setBundleSlots(
        buildBundleSlots(activeProduct.id, selectedBundleQty, selectedSize)
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProduct?.id, selectedBundleQty, thermalProducts.length]);

  const bagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSummary = useMemo(
    () =>
      computeCartSummary(
        cart,
        settings.shippingFlatPkr,
        settings.freeShippingThresholdPkr
      ),
    [cart, settings.shippingFlatPkr, settings.freeShippingThresholdPkr]
  );

  const {
    rawSubtotal,
    thermalQty: cartThermalQty,
    bundleDiscount,
    subtotal,
    shippingFee,
    grandTotal,
  } = cartSummary;

  function triggerCelebration(originY = 0.42) {
    setConfettiOriginY(originY);
    setConfettiKey((k) => k + 1);
  }

  function openFocusForIndex(idx: number) {
    setActiveIndex(idx);
    setSelectedGalleryIdx(0);
    setProductQty(1);
    setIsFlipped(false);
    setDragTiltY(0);
    setDragTiltX(0);
    setViewMode("focus");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function stepGarment(delta: number) {
    if (!focusProducts.length) return;
    const nextLocal =
      (focusLocalIndex + delta + focusProducts.length) % focusProducts.length;
    const target = focusProducts[nextLocal];
    const targetGlobalIdx = products.findIndex((p) => p.id === target.id);
    if (targetGlobalIdx >= 0) {
      setActiveIndex(targetGlobalIdx);
    }
    setSelectedGalleryIdx(0);
    setProductQty(1);
    setIsFlipped(false);
    setDragTiltY(0);
    setDragTiltX(0);
  }

  function switchCategoryInFocus(wantIrish: boolean) {
    const first = products.find((p) =>
      wantIrish ? isIrishItem(p) : !isIrishItem(p)
    );
    if (!first) return;
    const gi = products.findIndex((p) => p.id === first.id);
    if (gi >= 0) openFocusForIndex(gi);
  }


  // Interactive 3D pointer drag handlers
  function handle3DPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    didDragMoveRef.current = false;
    setIsDragging3D(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handle3DPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging3D || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      didDragMoveRef.current = true;
    }
    const clampedY = Math.max(-52, Math.min(52, dx * 0.35));
    const clampedX = Math.max(-14, Math.min(14, -dy * 0.14));
    setDragTiltY(clampedY);
    setDragTiltX(clampedX);
  }

  function handle3DPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    setIsDragging3D(false);
    dragStartRef.current = null;
    if (Math.abs(dx) > 78) {
      setIsFlipped((prev) => !prev);
    }
    setDragTiltY(0);
    setDragTiltX(0);
  }

  function handleAddToBag(openCheckoutImmediately = false) {
    if (!activeProduct) return;
    const avail = activeProduct.stock[selectedSize] || 0;
    if (avail <= 0) return;
    const qtyToAdd = Math.max(1, Math.min(avail, productQty));

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.productId === activeProduct.id && item.size === selectedSize
      );
      if (idx >= 0) {
        const nextQty = Math.min(avail, prev[idx].quantity + qtyToAdd);
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: nextQty };
        return copy;
      }
      return [
        ...prev,
        {
          productId: activeProduct.id,
          slug: activeProduct.slug,
          name: activeProduct.name,
          colorName: activeProduct.colorName,
          colorHex: activeProduct.colorHex,
          size: selectedSize,
          quantity: qtyToAdd,
          unitPricePkr: activeProduct.pricePkr,
          frontImage: activeProduct.frontImage,
        },
      ];
    });

    trackPixelEvent("AddToCart", {
      currency: settings.currency || "PKR",
      value: activeProduct.pricePkr * qtyToAdd,
      content_ids: [activeProduct.id],
      content_name: `${activeProduct.name} — ${activeProduct.colorName}`,
      content_type: "product",
      num_items: qtyToAdd,
    });

    triggerCelebration(0.36);

    setCheckoutError(null);
    setCheckoutStep(openCheckoutImmediately ? "checkout" : "bag");
    setBagOpen(true);

    if (openCheckoutImmediately) {
      trackPixelEvent("InitiateCheckout", {
        currency: settings.currency || "PKR",
        value: subtotal + activeProduct.pricePkr * qtyToAdd,
        content_ids: [activeProduct.id],
        num_items: bagCount + qtyToAdd,
      });
    }
  }

  function handleAddBundleToBag(openCheckoutImmediately = false) {
    if (!activeProduct || !isThermalProductId(activeProduct.id)) {
      handleAddToBag(openCheckoutImmediately);
      return;
    }
    const chosenBundle =
      THERMAL_BUNDLES.find((b) => b.qty === selectedBundleQty) || THERMAL_BUNDLES[0];
    if (selectedBundleQty === 1) {
      handleAddToBag(openCheckoutImmediately);
      return;
    }

    const validSlots = bundleSlots.length === selectedBundleQty
      ? bundleSlots
      : buildBundleSlots(activeProduct.id, selectedBundleQty, selectedSize);

    setCart((prev) => {
      const next = [...prev];
      for (const slot of validSlots) {
        const prod = products.find((p) => p.id === slot.productId);
        if (!prod) continue;
        const avail = prod.stock[slot.size] || 0;
        if (avail <= 0) continue;
        const idx = next.findIndex(
          (item) => item.productId === prod.id && item.size === slot.size
        );
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantity: Math.min(avail, next[idx].quantity + 1),
          };
        } else {
          next.push({
            productId: prod.id,
            slug: prod.slug,
            name: prod.name,
            colorName: prod.colorName,
            colorHex: prod.colorHex,
            size: slot.size,
            quantity: 1,
            unitPricePkr: prod.pricePkr,
            frontImage: prod.frontImage,
          });
        }
      }
      return next;
    });

    trackPixelEvent("AddToCart", {
      currency: settings.currency || "PKR",
      value: chosenBundle.totalPkr,
      content_ids: validSlots.map((s) => s.productId),
      content_name: `Thermal Henley ${chosenBundle.title}`,
      content_type: "product",
      num_items: chosenBundle.qty,
    });

    triggerCelebration(0.36);

    setCheckoutError(null);
    setCheckoutStep(openCheckoutImmediately ? "checkout" : "bag");
    setBagOpen(true);

    if (openCheckoutImmediately) {
      trackPixelEvent("InitiateCheckout", {
        currency: settings.currency || "PKR",
        value: subtotal + chosenBundle.totalPkr,
        content_ids: validSlots.map((s) => s.productId),
        num_items: bagCount + chosenBundle.qty,
      });
    }
  }

  function updateQty(productId: string, size: GarmentSize, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId || item.size !== size) return item;
          const prod = products.find((p) => p.id === productId);
          const maxStock = prod ? prod.stock[size] || 10 : 10;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(maxStock, next) };
        })
        .filter(Boolean) as CartItem[]
    );
  }

  function goToCheckout() {
    setCheckoutError(null);
    setCheckoutStep("checkout");
    trackPixelEvent("InitiateCheckout", {
      currency: settings.currency || "PKR",
      value: grandTotal,
      content_ids: cart.map((c) => c.productId),
      num_items: bagCount,
    });
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cart.length) return;
    setCheckoutError(null);
    setIsSubmitting(true);

    try {
      const eventId = generateEventId("purchase");
      const { fbp, fbc } = getMetaCookies();

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          email: email || undefined,
          city,
          address,
          notes: notes || undefined,
          items: cart.map((item) => ({
            productId: item.productId,
            size: item.size,
            quantity: item.quantity,
          })),
          metaEventId: eventId,
          eventSourceUrl: window.location.href,
          fbp,
          fbc,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Could not place order. Please try again.");
        setIsSubmitting(false);
        return;
      }

      const order = data.order as OrderRecord;
      setPlacedOrder(order);
      setOrderNotifyStatus(data.notifications ?? null);
      setCart([]);
      setCheckoutStep("done");
      triggerCelebration(0.42);

      // Fire browser Meta Pixel Purchase with EXACT SAME event_id (server CAPI already sent!)
      trackPixelEvent(
        "Purchase",
        {
          currency: settings.currency || "PKR",
          value: order.totalPkr,
          content_ids: order.items.map((it) => it.productId),
          content_name: order.items
            .map((it) => `${it.name} ${it.colorName}`)
            .join(", "),
          content_type: "product",
          num_items: order.items.reduce((acc, it) => acc + it.quantity, 0),
          order_id: order.orderCode,
        },
        eventId,
        true
      );

      // Refresh live stock counts silently
      fetch("/api/products")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.products)) setProducts(d.products);
        })
        .catch(() => {});
    } catch {
      setCheckoutError("Network error. Please check your connection and retry.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleTrackLookup(e: React.FormEvent) {
    e.preventDefault();
    setTrackError(null);
    setTrackedOrder(null);
    setTrackLoading(true);
    try {
      const res = await fetch(
        `/api/orders?code=${encodeURIComponent(trackCode)}&phone=${encodeURIComponent(
          trackPhone
        )}`
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || "Order not found.");
      } else {
        setTrackedOrder(data.order);
      }
    } catch {
      setTrackError("Could not reach server. Please retry.");
    } finally {
      setTrackLoading(false);
    }
  }

  const whatsappUrl = useMemo(() => {
    if (!placedOrder) return "";
    const waDigits = formatWhatsAppNumber(settings.whatsappNumber);
    if (!waDigits) return "";
    const lines = [
      `Assalam-o-Alaikum ${settings.brandName}!`,
      `I just placed order *${placedOrder.orderCode}* (COD).`,
      `Items: ${placedOrder.items
        .map((i) => `${i.name} (${i.colorName}, ${i.size}) x${i.quantity}`)
        .join(", ")}`,
      `Total: ${formatPrice(placedOrder.totalPkr, settings.currency)}`,
      `City: ${placedOrder.city}`,
      `Please confirm my dispatch.`,
    ];
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [placedOrder, settings.brandName, settings.currency, settings.whatsappNumber]);

  const tickerPhrases = useMemo(() => {
    return settings.announcementText
      .split("·")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [settings.announcementText]);

  const currentRotationY = (isFlipped ? 180 : 0) + dragTiltY;

  function withV2(src: string): string {
    if (!src) return src;
    if (src.startsWith("/images/") && !src.includes("?v=")) {
      return `${src}?v=7`;
    }
    return src;
  }

  function isIrishProduct(prod: Product): boolean {
    return (
      prod.id.startsWith("kp-irish-") ||
      prod.collectionName.toLowerCase().includes("irish")
    );
  }

  function getBackImage(prod: Product): string | null {
    if (prod.frontImage.includes("-front.png")) {
      return withV2(prod.frontImage.replace("-front.png", "-back.png"));
    }
    return null;
  }

  function getSideImage(prod: Product): string | null {
    if (prod.frontImage.includes("-front.png")) {
      return withV2(prod.frontImage.replace("-front.png", "-side.png"));
    }
    return null;
  }

  function getModelImage(prod: Product): string | null {
    if (prod.frontImage.includes("-front.png")) {
      if (isIrishProduct(prod) || prod.id === "kp-henley-rust") {
        return withV2(prod.frontImage.replace("-front.png", "-model.jpg"));
      }
    }
    return null;
  }

  function getGalleryImages(
    prod: Product
  ): { src: string; label: string; kind: "garment" | "photo" }[] {
    const front = withV2(prod.frontImage);
    const back = getBackImage(prod);
    const side = getSideImage(prod);
    const model = getModelImage(prod);

    const items: { src: string; label: string; kind: "garment" | "photo" }[] = [
      { src: front, label: "Front", kind: "garment" },
    ];
    if (back) items.push({ src: back, label: "Back", kind: "garment" });
    if (side) items.push({ src: side, label: "Side", kind: "garment" });
    if (model) items.push({ src: model, label: "Model", kind: "photo" });

    return items;
  }

  const collectionGroups = useMemo(() => {
    const irish = products.filter((p) => isIrishProduct(p));
    const henley = products.filter((p) => !isIrishProduct(p));
    const groups: {
      key: string;
      href: string;
      eyebrow: string;
      title: string;
      subtitle: string;
      items: Product[];
      isIrish: boolean;
    }[] = [];
    if (irish.length > 0 && collectionFilter !== "thermal") {
      groups.push({
        key: "irish",
        href: "/collections/irish",
        eyebrow: "New Release · Pure Irish Linen-Cotton",
        title: "Irish Fabric Shirt Collection",
        subtitle: "Mandarin band collar · No front pocket · Cash on Delivery",
        items: irish,
        isIrish: true,
      });
    }
    if (henley.length > 0 && collectionFilter !== "irish") {
      groups.push({
        key: "henley",
        href: "/collections/thermal",
        eyebrow: "Winter Studio Drop · Heavyweight Waffle Knit",
        title: "Thermal Fabric Henley Rack",
        subtitle: "100% combed cotton · Pre-shrunk regular fit · Cash on Delivery",
        items: henley,
        isIrish: false,
      });
    }
    return groups;
  }, [products, collectionFilter]);

  const [rackActiveMap, setRackActiveMap] = useState<Record<string, number>>({
    irish: 0,
    henley: 0,
  });
  const rackRefs = useRef<Record<string, HTMLDivElement | null>>({});

  function scrollCollectionRack(groupKey: string, delta: number) {
    const el = rackRefs.current[groupKey];
    if (!el) return;
    el.scrollBy({ left: delta * 260, behavior: "smooth" });
  }

  function handleCollectionRackScroll(groupKey: string, count: number) {
    const el = rackRefs.current[groupKey];
    if (!el || !count) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closest = 0;
    let minDist = Infinity;
    Array.from(el.children).forEach((child, idx) => {
      const node = child as HTMLElement;
      const mid = node.offsetLeft + node.offsetWidth / 2;
      const d = Math.abs(mid - center);
      if (d < minDist) {
        minDist = d;
        closest = idx;
      }
    });
    setRackActiveMap((prev) =>
      prev[groupKey] === closest ? prev : { ...prev, [groupKey]: closest }
    );
  }

  function scrollCollectionToIndex(groupKey: string, idx: number) {
    setRackActiveMap((prev) => ({ ...prev, [groupKey]: idx }));
    const el = rackRefs.current[groupKey];
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }

  if (!activeProduct) {
    return (
      <div className="kp-shell" style={{ padding: 60, textAlign: "center" }}>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 36 }}>
          {settings.brandName}
        </h1>
        <p style={{ marginTop: 12, color: "var(--ink-secondary)" }}>
          New collection coming soon. Check back shortly!
        </p>
      </div>
    );
  }

  const activeStockForSize = activeProduct.stock[selectedSize] || 0;
  const activeGallery = getGalleryImages(activeProduct);
  const safeGalleryIdx = Math.min(selectedGalleryIdx, activeGallery.length - 1);
  const primaryGalleryItem = activeGallery[safeGalleryIdx] ?? activeGallery[0];
  const allGalleryThumbs = activeGallery.map((item, idx) => ({ ...item, idx }));

  const heroModels = products
    .filter((p) => isIrishProduct(p))
    .map((p) => ({ product: p, modelSrc: getModelImage(p) }))
    .filter((x): x is { product: Product; modelSrc: string } =>
      Boolean(x.modelSrc)
    );
  const safeHeroIdx = heroModels.length
    ? ((heroModelIdx % heroModels.length) + heroModels.length) % heroModels.length
    : 0;
  const heroPrev =
    heroModels.length > 1
      ? heroModels[(safeHeroIdx - 1 + heroModels.length) % heroModels.length]
      : null;
  const heroCenter = heroModels[safeHeroIdx] ?? null;
  const heroNext =
    heroModels.length > 1
      ? heroModels[(safeHeroIdx + 1) % heroModels.length]
      : null;

  return (
    <div className="kp-shell">
      <ConfettiBurst triggerKey={confettiKey} originYRatio={confettiOriginY} />
      {/* Clean Centered Studio Header (Zero Admin link exposed on frontend) */}
      <header className="kp-header">
        {isCollectionPage ? (
          <Link
            id="brand-home-btn"
            href="/"
            className="kp-brand-btn"
            aria-label="KingPlus Home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withV2("/images/kingplus-logo.png")}
              alt={`${settings.brandName} — ${settings.tagline}`}
              className="kp-brand-logo"
            />
          </Link>
        ) : (
          <button
            id="brand-home-btn"
            className="kp-brand-btn"
            onClick={() => {
              setViewMode("rack");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="KingPlus Home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withV2("/images/kingplus-logo.png")}
              alt={`${settings.brandName} — ${settings.tagline}`}
              className="kp-brand-logo"
            />
          </button>
        )}

        <nav className="kp-header-nav" aria-label="Primary Navigation">
          <Link
            href="/"
            className={`kp-nav-link ${!isCollectionPage ? "is-active" : ""}`}
          >
            Home
          </Link>
          <Link
            id="nav-collections-link"
            href="/collections"
            className={`kp-nav-link ${
              isCollectionPage && collectionFilter === "all" ? "is-active" : ""
            }`}
          >
            Collections
          </Link>
          <Link
            href="/collections/irish"
            className={`kp-nav-link ${
              isCollectionPage && collectionFilter === "irish" ? "is-active" : ""
            }`}
          >
            Irish Shirts
          </Link>
          <Link
            href="/collections/thermal"
            className={`kp-nav-link ${
              isCollectionPage && collectionFilter === "thermal" ? "is-active" : ""
            }`}
          >
            Thermal Henleys
          </Link>
          <button
            id="open-size-guide-nav"
            type="button"
            className="kp-nav-link"
            onClick={() => setSizeGuideOpen(true)}
          >
            Size Guide
          </button>
          <button
            id="open-track-order-nav"
            type="button"
            className="kp-nav-link"
            onClick={() => {
              setTrackError(null);
              setTrackedOrder(null);
              setTrackOpen(true);
            }}
          >
            Track Order
          </button>
        </nav>

        <div className="kp-header-actions">
          <Link
            href="/collections"
            className={`kp-mobile-icon-btn ${isCollectionPage ? "is-active" : ""}`}
            aria-label="Collections"
          >
            <LayoutGrid size={15} strokeWidth={1.8} />
          </Link>
          <button
            type="button"
            className="kp-mobile-icon-btn"
            aria-label="Track Order"
            onClick={() => {
              setTrackError(null);
              setTrackedOrder(null);
              setTrackOpen(true);
            }}
          >
            <Package size={15} strokeWidth={1.8} />
          </button>
          <button
            id="theme-toggle-btn"
            type="button"
            className="kp-theme-btn"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            {theme === "dark" ? (
              <Sun size={15} strokeWidth={1.8} />
            ) : (
              <Moon size={15} strokeWidth={1.8} />
            )}
          </button>
          <button
            id="open-bag-btn"
            type="button"
            className="kp-bag-btn"
            onClick={() => {
              setCheckoutStep("bag");
              setBagOpen(true);
            }}
          >
            <ShoppingBag size={15} strokeWidth={1.8} />
            <span>Bag</span>
            {bagCount > 0 && <span className="kp-bag-count">{bagCount}</span>}
          </button>
        </div>
      </header>

      {/* Main Studio Stage */}
      <main className="kp-stage">
        {viewMode === "focus" && (
          <div className="kp-stage-eyebrow">
            <div className="kp-stage-eyebrow-label">
              {`${String(focusLocalIndex + 1).padStart(2, "0")} / ${String(
                focusProducts.length
              ).padStart(2, "0")} · ${activeProduct.collectionName}`}
            </div>
            <h1 className="kp-stage-heading">
              {`${activeProduct.colorName} ${activeProduct.name}`}
            </h1>

            <div className="kp-focus-back-row">
              <button
                id="mode-rack-btn"
                type="button"
                className="kp-cat-chip"
                onClick={() => setViewMode("rack")}
              >
                {isCollectionPage ? "← Back to Collection" : "← Back to Racks"}
              </button>
              {collectionGroups.length > 1 && (
                <button
                  type="button"
                  className="kp-cat-chip"
                  onClick={() => switchCategoryInFocus(!activeIsIrish)}
                >
                  {activeIsIrish
                    ? "Thermal Henleys →"
                    : "Irish Fabric Shirts →"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* MODE 1: Homepage Runway Hero + Racks OR Clean Easy Collection Grid */}
        {viewMode === "rack" ? (
          <div>
            {isCollectionPage ? (
              <div className="kp-collection-hero">
                <div className="kp-stage-eyebrow-label">
                  {collectionFilter === "irish"
                    ? "Pure Irish Linen-Cotton · Band Collar"
                    : collectionFilter === "thermal"
                    ? "Winter Drop · 3-Pack & 6-Pack Bundles"
                    : "KingPlus · Delivery All Over Pakistan"}
                </div>
                <h1 className="kp-collection-title">
                  {collectionFilter === "irish"
                    ? "Irish Fabric Shirts"
                    : collectionFilter === "thermal"
                    ? "Thermal Henleys"
                    : "Collections"}
                </h1>
                <p className="kp-collection-sub">
                  {collectionFilter === "irish"
                    ? "Pocket-free mandarin band collar shirts. Tap any color to choose size and order COD."
                    : collectionFilter === "thermal"
                    ? "Rs. 1,250 single · Rs. 3,499 (3-Pack) · Rs. 5,999 (6-Pack Free Delivery). Tap any shade to pick your pack."
                    : "Hover any shirt for Back View, tap to select size, bundle, and order Cash on Delivery."}
                </p>

                <nav
                  className="kp-collection-tabs"
                  aria-label="Filter Collections"
                >
                  <Link
                    href="/collections"
                    className={`kp-collection-tab ${
                      collectionFilter === "all" ? "is-active" : ""
                    }`}
                  >
                    All
                  </Link>
                  <Link
                    href="/collections/irish"
                    className={`kp-collection-tab ${
                      collectionFilter === "irish" ? "is-active" : ""
                    }`}
                  >
                    Irish Shirts
                  </Link>
                  <Link
                    href="/collections/thermal"
                    className={`kp-collection-tab ${
                      collectionFilter === "thermal" ? "is-active" : ""
                    }`}
                  >
                    Thermal Henleys
                  </Link>
                </nav>
              </div>
            ) : (
              heroCenter && (
                <section
                  className="kp-hero-runway"
                  aria-label="Irish Collar-Neck Shirt Model Lookbook"
                >
                  <div className="kp-hero-runway-head">
                    <div className="kp-stage-eyebrow-label">
                      Lookbook · Band Collar · No Front Pocket
                    </div>
                    <div className="kp-hero-runway-sub">
                      Tap pin <strong>1</strong> or any look to inspect all studio angles &amp; order COD.
                    </div>
                  </div>

                  <div className="kp-runway-stage">
                    <button
                      id="hero-model-prev"
                      type="button"
                      className="kp-circle-arrow is-left"
                      onClick={() =>
                        setHeroModelIdx(
                          (i) => (i - 1 + heroModels.length) % heroModels.length
                        )
                      }
                      aria-label="Previous collar-neck model look"
                    >
                      <ChevronLeft size={20} strokeWidth={1.6} />
                    </button>

                    {heroPrev && (
                      <button
                        type="button"
                        className="kp-runway-slide is-side"
                        onClick={() =>
                          setHeroModelIdx(
                            (i) => (i - 1 + heroModels.length) % heroModels.length
                          )
                        }
                        aria-label={`View ${heroPrev.product.colorName} on model`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={heroPrev.modelSrc}
                          alt={`${heroPrev.product.colorName} Irish collar-neck shirt on model`}
                          className="kp-runway-img"
                        />
                      </button>
                    )}

                    <div
                      role="button"
                      tabIndex={0}
                      className="kp-runway-slide is-center"
                      onClick={() => {
                        const gi = products.findIndex(
                          (p) => p.id === heroCenter.product.id
                        );
                        if (gi >= 0) openFocusForIndex(gi);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          const gi = products.findIndex(
                            (p) => p.id === heroCenter.product.id
                          );
                          if (gi >= 0) openFocusForIndex(gi);
                        }
                      }}
                      aria-label={`Shop ${heroCenter.product.colorName} Irish Collar-Neck Shirt`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={heroCenter.modelSrc}
                        alt={`${heroCenter.product.colorName} Irish collar-neck shirt modeled`}
                        className="kp-runway-img"
                      />
                      <span className="kp-runway-badge">
                        Collar-Neck · {heroCenter.product.colorName}
                      </span>
                      <button
                        id="hero-hotspot-pin"
                        type="button"
                        className="kp-runway-pin"
                        aria-label={`Quick shop ${heroCenter.product.colorName} shirt`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const gi = products.findIndex(
                            (p) => p.id === heroCenter.product.id
                          );
                          if (gi >= 0) openFocusForIndex(gi);
                        }}
                      >
                        1
                      </button>
                    </div>

                    {heroNext && (
                      <button
                        type="button"
                        className="kp-runway-slide is-side"
                        onClick={() =>
                          setHeroModelIdx((i) => (i + 1) % heroModels.length)
                        }
                        aria-label={`View ${heroNext.product.colorName} on model`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={heroNext.modelSrc}
                          alt={`${heroNext.product.colorName} Irish collar-neck shirt on model`}
                          className="kp-runway-img"
                        />
                      </button>
                    )}

                    <button
                      id="hero-model-next"
                      type="button"
                      className="kp-circle-arrow is-right"
                      onClick={() =>
                        setHeroModelIdx((i) => (i + 1) % heroModels.length)
                      }
                      aria-label="Next collar-neck model look"
                    >
                      <ChevronRight size={20} strokeWidth={1.6} />
                    </button>
                  </div>

                  <div className="kp-runway-meta-row">
                    <div className="kp-runway-progress" aria-hidden="true">
                      <div
                        className="kp-runway-progress-fill"
                        style={{
                          width: `${100 / Math.max(1, heroModels.length)}%`,
                          transform: `translateX(${safeHeroIdx * 100}%)`,
                        }}
                      />
                    </div>
                  </div>
                </section>
              )
            )}

            {isCollectionPage ? (
              <div className="kp-col-grid-wrap">
                {collectionGroups.map((group) => (
                  <section key={group.key} className="kp-col-grid-section">
                    {collectionFilter === "all" && (
                      <div className="kp-col-grid-head">
                        <h2>{group.title}</h2>
                        <span>{group.items.length} colors</span>
                      </div>
                    )}
                    <div className="kp-col-grid">
                      {group.items.map((product) => {
                        const globalIdx = products.findIndex(
                          (p) => p.id === product.id
                        );
                        const backUrl = getBackImage(product);
                        const hasBack = Boolean(
                          backUrl && !missingBackIds[product.id]
                        );
                        return (
                          <button
                            key={product.id}
                            type="button"
                            className={`kp-col-card ${hasBack ? "has-back" : ""}`}
                            onClick={() =>
                              openFocusForIndex(globalIdx >= 0 ? globalIdx : 0)
                            }
                            aria-label={`View ${product.colorName} ${product.name}`}
                          >
                            <div className="kp-col-card-media">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={withV2(product.frontImage)}
                                alt={`${product.name} in ${product.colorName} front view`}
                                className="kp-col-img is-front"
                              />
                              {hasBack && backUrl && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={backUrl}
                                  alt={`${product.name} in ${product.colorName} back view`}
                                  className="kp-col-img is-back"
                                  onError={() =>
                                    setMissingBackIds((prev) => ({
                                      ...prev,
                                      [product.id]: true,
                                    }))
                                  }
                                />
                              )}
                            </div>
                            <div className="kp-col-card-body">
                              <div className="kp-col-card-color">
                                <span
                                  className="kp-swatch-micro"
                                  style={{ backgroundColor: product.colorHex }}
                                />
                                <span>{product.colorName}</span>
                              </div>
                              <div className="kp-col-card-name">
                                {product.name}
                              </div>
                              <div className="kp-col-card-price">
                                <strong>
                                  {formatPrice(product.pricePkr, settings.currency)}
                                </strong>
                                {product.comparePricePkr &&
                                  product.comparePricePkr > product.pricePkr && (
                                    <span className="kp-hanger-compare">
                                      {formatPrice(
                                        product.comparePricePkr,
                                        settings.currency
                                      )}
                                    </span>
                                  )}
                              </div>
                              {isThermalProductId(product.id) && (
                                <div className="kp-col-card-bundle-hint">
                                  3-Pack Rs. 3,499 · 6-Pack Rs. 5,999 Free Delivery
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
            collectionGroups.map((group) => {
              const localActiveIdx = Math.min(
                rackActiveMap[group.key] || 0,
                group.items.length - 1
              );
              const groupActiveItem = group.items[localActiveIdx] ?? group.items[0];
              return (
                <div className="kp-rack-section" key={group.key}>
                  <div className="kp-rack-section-head">
                    <div className="kp-stage-eyebrow-label">{group.eyebrow}</div>
                    <h2 className="kp-rack-section-title">{group.title}</h2>
                    <div className="kp-rack-section-sub">{group.subtitle}</div>
                    {!isCollectionPage && (
                      <Link
                        href={group.href}
                        className="kp-rack-view-link"
                      >
                        <span>View full collection</span>
                        <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>

                  <section
                    className="kp-rack-viewport"
                    aria-label={group.title}
                  >
                    <button
                      id={`rack-scroll-left-${group.key}`}
                      className="kp-circle-arrow is-left"
                      onClick={() => scrollCollectionRack(group.key, -1)}
                      aria-label={`Scroll ${group.title} left`}
                    >
                      <ChevronLeft size={20} strokeWidth={1.6} />
                    </button>

                    <div className="kp-rack-rail-wrap">
                      <div className="kp-rack-bar" aria-hidden="true" />
                      <div
                        className="kp-rack-track"
                        ref={(el) => {
                          rackRefs.current[group.key] = el;
                        }}
                        onScroll={() =>
                          handleCollectionRackScroll(group.key, group.items.length)
                        }
                      >
                        {group.items.map((product, idx) => {
                          const globalIdx = products.findIndex(
                            (p) => p.id === product.id
                          );
                          const backUrl = getBackImage(product);
                          const hasBack = Boolean(
                            backUrl && !missingBackIds[product.id]
                          );
                          return (
                            <button
                              key={product.id}
                              id={`rack-item-${product.slug}`}
                              className={`kp-hanger-slot ${
                                idx === localActiveIdx ? "is-selected" : ""
                              } ${hasBack ? "has-back" : ""}`}
                              style={
                                { "--stagger": idx } as React.CSSProperties
                              }
                              onMouseEnter={() =>
                                setRackActiveMap((prev) => ({
                                  ...prev,
                                  [group.key]: idx,
                                }))
                              }
                              onFocus={() =>
                                setRackActiveMap((prev) => ({
                                  ...prev,
                                  [group.key]: idx,
                                }))
                              }
                              onClick={() =>
                                openFocusForIndex(globalIdx >= 0 ? globalIdx : 0)
                              }
                              aria-label={`Inspect ${product.colorName} ${product.name}`}
                            >
                              <div className="kp-hanger-garment">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={withV2(product.frontImage)}
                                  alt={`${product.name} in ${product.colorName} front view`}
                                  className="kp-hanger-img is-front"
                                />
                                {hasBack && backUrl && (
                                  <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={backUrl}
                                      alt={`${product.name} in ${product.colorName} back view`}
                                      className="kp-hanger-img is-back"
                                      onError={() =>
                                        setMissingBackIds((prev) => ({
                                          ...prev,
                                          [product.id]: true,
                                        }))
                                      }
                                    />
                                    <span className="kp-hover-view-pill">
                                      Back View
                                    </span>
                                  </>
                                )}
                                <div className="kp-hangtag" aria-hidden="true">
                                  <span className="kp-hangtag-brand">KingPlus</span>
                                  <span className="kp-hangtag-price">
                                    {formatPrice(product.pricePkr, settings.currency)}
                                  </span>
                                  {product.comparePricePkr &&
                                    product.comparePricePkr > product.pricePkr && (
                                      <span className="kp-hangtag-old">
                                        {formatPrice(
                                          product.comparePricePkr,
                                          settings.currency
                                        )}
                                      </span>
                                    )}
                                </div>
                              </div>

                              <div className="kp-hanger-meta">
                                <div className="kp-hanger-color-row">
                                  <span
                                    className="kp-swatch-micro"
                                    style={{ backgroundColor: product.colorHex }}
                                  />
                                  <span>{product.colorName}</span>
                                </div>
                                <div className="kp-hanger-badge">
                                  {formatPrice(product.pricePkr, settings.currency)}
                                  {product.comparePricePkr &&
                                    product.comparePricePkr > product.pricePkr && (
                                      <span className="kp-hanger-compare">
                                        {formatPrice(
                                          product.comparePricePkr,
                                          settings.currency
                                        )}
                                      </span>
                                    )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="kp-rack-floor-shadow" aria-hidden="true" />
                    </div>

                    <button
                      id={`rack-scroll-right-${group.key}`}
                      className="kp-circle-arrow is-right"
                      onClick={() => scrollCollectionRack(group.key, 1)}
                      aria-label={`Scroll ${group.title} right`}
                    >
                      <ChevronRight size={20} strokeWidth={1.6} />
                    </button>
                  </section>

                  {/* Mobile / Tablet Swipe Indicator Dots */}
                  <div
                    className="kp-rack-dots"
                    role="tablist"
                    aria-label={`${group.title} Colorways`}
                  >
                    {group.items.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-label={`Focus ${p.colorName}`}
                        className={`kp-rack-dot ${
                          idx === localActiveIdx ? "is-active" : ""
                        }`}
                        onClick={() => scrollCollectionToIndex(group.key, idx)}
                      />
                    ))}
                  </div>

                  {groupActiveItem && (
                    <div className="kp-rack-footer">
                      <div>
                        <div className="kp-rack-active-title">
                          {groupActiveItem.colorName} {groupActiveItem.name}
                        </div>
                        <div className="kp-rack-active-sub">
                          {formatPrice(groupActiveItem.pricePkr, settings.currency)}{" "}
                          &nbsp;·&nbsp; {groupActiveItem.fabricGsm} &nbsp;·&nbsp;{" "}
                          {groupActiveItem.composition}
                        </div>
                      </div>
                      <button
                        id={`inspect-selected-${group.key}`}
                        className="kp-btn-compact"
                        onClick={() => {
                          const gi = products.findIndex(
                            (p) => p.id === groupActiveItem.id
                          );
                          openFocusForIndex(gi >= 0 ? gi : 0);
                        }}
                      >
                        <span>Inspect garment</span>
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
            )}
          </div>
        ) : (
          /* MODE 2: Focused 3D Studio View — 1 Primary + 3 Clickable Gallery Images (Same Category Only) */
          <section
            className="kp-focus-stage"
            aria-label="3D Garment Inspection"
          >
            <div className="kp-focus-visual">
              <button
                id="focus-prev-btn"
                className="kp-circle-arrow is-left"
                onClick={() => stepGarment(-1)}
                aria-label="Previous colorway"
              >
                <ChevronLeft size={20} strokeWidth={1.6} />
              </button>

              {prevProduct && (
                <button
                  className="kp-dof-neighbor is-prev"
                  onClick={() => stepGarment(-1)}
                  aria-label={`View ${prevProduct.colorName}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={withV2(prevProduct.frontImage)}
                    alt={`${prevProduct.colorName} preview`}
                  />
                </button>
              )}

              {/* Interactive Drag-to-Turn Primary Image + 3 Gallery Thumbnails */}
              <div className="kp-3d-column">
                <div
                  id="garment-3d-stage"
                  className="kp-3d-wrap"
                  onPointerDown={handle3DPointerDown}
                  onPointerMove={handle3DPointerMove}
                  onPointerUp={handle3DPointerUp}
                  onPointerCancel={handle3DPointerUp}
                  onClick={() => {
                    if (!didDragMoveRef.current) setIsFlipped((prev) => !prev);
                  }}
                >
                  <div
                    className={`kp-3d-card ${isDragging3D ? "is-dragging" : ""} ${
                      isFlipped ? "is-flipped" : ""
                    }`}
                    style={{
                      transform: `rotateX(${dragTiltX}deg) rotateY(${currentRotationY}deg)`,
                    }}
                  >
                    {/* Active Primary Gallery View */}
                    <div className="kp-3d-face">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={primaryGalleryItem.src}
                        alt={`${activeProduct.name} ${activeProduct.colorName} — ${primaryGalleryItem.label}`}
                        className={`kp-3d-front-img ${
                          primaryGalleryItem.kind === "photo" ? "is-photo" : ""
                        }`}
                        draggable={false}
                      />
                    </div>

                    {/* Flipped Back Face: Real Back View Garment (No macro spec card) */}
                    <div className="kp-3d-face kp-3d-back">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          primaryGalleryItem.label === "Back"
                            ? withV2(activeProduct.frontImage)
                            : getBackImage(activeProduct) ||
                              withV2(activeProduct.frontImage)
                        }
                        alt={
                          primaryGalleryItem.label === "Back"
                            ? `${activeProduct.name} ${activeProduct.colorName} front view`
                            : `${activeProduct.name} ${activeProduct.colorName} back view`
                        }
                        className="kp-3d-front-img"
                        draggable={false}
                      />
                    </div>
                  </div>
                </div>

                {/* Fixed Gallery Angle Options (Front / Back / Side + Model when available) */}
                <div
                  className={`kp-gallery-thumbs ${
                    allGalleryThumbs.length === 4
                      ? "is-four"
                      : allGalleryThumbs.length === 2
                      ? "is-two"
                      : allGalleryThumbs.length === 1
                      ? "is-one"
                      : ""
                  }`}
                  role="group"
                  aria-label="Product gallery views"
                >
                  {allGalleryThumbs.map((item) => {
                    const isThumbActive = isFlipped
                      ? primaryGalleryItem.label === "Back"
                        ? item.label === "Front"
                        : item.label === "Back"
                      : item.idx === safeGalleryIdx;
                    return (
                      <button
                        key={`${activeProduct.id}-gal-${item.label}`}
                        type="button"
                        aria-pressed={isThumbActive}
                        className={`kp-gallery-thumb ${
                          item.kind === "photo" ? "is-photo" : ""
                        } ${isThumbActive ? "is-active" : ""}`}
                        onClick={() => {
                          setSelectedGalleryIdx(item.idx);
                          setIsFlipped(false);
                          setDragTiltX(0);
                          setDragTiltY(0);
                        }}
                        aria-label={`View ${item.label} angle`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.src}
                          alt={`${activeProduct.colorName} ${item.label} view`}
                        />
                        <span className="kp-gallery-thumb-label">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  id="toggle-3d-flip-btn"
                  type="button"
                  className="kp-turn-hint"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFlipped((prev) => !prev);
                  }}
                >
                  <Rotate3d size={14} />
                  <span>
                    {primaryGalleryItem.label === "Back"
                      ? isFlipped
                        ? "Front View · Tap for Back View"
                        : "Back · Drag or Tap for Front View"
                      : isFlipped
                      ? `Back View · Tap for ${primaryGalleryItem.label}`
                      : `${primaryGalleryItem.label} · Drag or Tap for Back View`}
                  </span>
                </button>
              </div>

              {nextProduct && (
                <button
                  className="kp-dof-neighbor is-next"
                  onClick={() => stepGarment(1)}
                  aria-label={`View ${nextProduct.colorName}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={withV2(nextProduct.frontImage)}
                    alt={`${nextProduct.colorName} preview`}
                  />
                </button>
              )}

              {/* Same-Category Vertical / Horizontal Color Swatch Rail */}
              <div
                className="kp-color-rail"
                role="group"
                aria-label="Colorway selector"
              >
                {focusProducts.map((p) => {
                  const globalIdx = products.findIndex((item) => item.id === p.id);
                  return (
                    <button
                      key={p.id}
                      id={`color-dot-${p.slug}`}
                      title={p.colorName}
                      aria-label={`Select color ${p.colorName}`}
                      className={`kp-color-rail-dot ${
                        p.id === activeProduct.id ? "is-active" : ""
                      }`}
                      onClick={() => {
                        if (globalIdx >= 0) openFocusForIndex(globalIdx);
                      }}
                    >
                      <span style={{ backgroundColor: p.colorHex }} />
                    </button>
                  );
                })}
              </div>

              <button
                id="focus-next-btn"
                className="kp-circle-arrow is-right"
                onClick={() => stepGarment(1)}
                aria-label="Next colorway"
              >
                <ChevronRight size={20} strokeWidth={1.6} />
              </button>
            </div>

            {/* Product Details & Quick Buy Panel */}
            <aside className="kp-detail-panel">
              <div className="kp-detail-top">
                <span>{activeProduct.colorName}</span>
                <span>{activeProduct.badge || "In Stock"}</span>
              </div>

              <h2 className="kp-detail-title">{activeProduct.name}</h2>
              <div className="kp-detail-subtitle">
                {activeProduct.fabricGsm} · {activeProduct.composition}
              </div>

              <div className="kp-price-row">
                <span className="kp-price-main">
                  {formatPrice(activeProduct.pricePkr, settings.currency)}
                </span>
                {activeProduct.comparePricePkr &&
                  activeProduct.comparePricePkr > activeProduct.pricePkr && (
                    <span className="kp-price-compare">
                      {formatPrice(activeProduct.comparePricePkr, settings.currency)}
                    </span>
                  )}
              </div>

              <p className="kp-detail-desc">{activeProduct.description}</p>

              <div className="kp-section-label-row">
                <span className="kp-section-label">Size — {selectedSize}</span>
                <button
                  type="button"
                  className="kp-text-link"
                  onClick={() => setSizeGuideOpen(true)}
                >
                  <Ruler
                    size={12}
                    style={{ display: "inline", marginRight: 4, verticalAlign: -1 }}
                  />
                  Size Guide
                </button>
              </div>

              <div className="kp-size-grid">
                {GARMENT_SIZES.map((sz) => {
                  const qty = activeProduct.stock[sz] || 0;
                  return (
                    <button
                      key={sz}
                      id={`size-pill-${sz}`}
                      className={`kp-size-pill ${
                        selectedSize === sz ? "is-active" : ""
                      }`}
                      disabled={qty <= 0}
                      onClick={() => {
                        setSelectedSize(sz);
                        setProductQty((prev) => Math.max(1, Math.min(qty, prev)));
                        if (isThermalProductId(activeProduct.id)) {
                          setBundleSlots((slots) =>
                            slots.map((slot, idx) =>
                              idx === 0 ? { ...slot, size: sz } : slot
                            )
                          );
                        }
                      }}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>

              <div className="kp-measure-line">
                Length {activeSizeRow.lengthIn}&quot; · Chest {activeSizeRow.chestIn}&quot;{" "}
                · Shoulder {activeSizeRow.shoulderIn}&quot; ·{" "}
                {activeStockForSize > 0 && activeStockForSize <= 5
                  ? `Only ${activeStockForSize} left`
                  : activeStockForSize > 0
                  ? `${activeStockForSize} available`
                  : "Out of stock"}
              </div>

              {isThermalProductId(activeProduct.id) ? (
                <>
                  {/* Psychological Mix & Match Bundle Selector (Single / 3 / 6-Pack) */}
                  <div className="kp-bundle-wrap">
                    <div className="kp-bundle-head">
                      <span className="kp-section-label">Choose Pack &amp; Save</span>
                      <span style={{ fontSize: 10.5, color: "var(--ink-muted)" }}>
                        Mix &amp; match colors
                      </span>
                    </div>

                    <div
                      className="kp-bundle-grid"
                      role="radiogroup"
                      aria-label="Thermal Henley bundle options"
                    >
                      {THERMAL_BUNDLES.map((b) => {
                        const isActive = selectedBundleQty === b.qty;
                        return (
                          <button
                            key={b.qty}
                            id={`bundle-pack-${b.qty}`}
                            type="button"
                            role="radio"
                            aria-checked={isActive}
                            className={`kp-bundle-card ${isActive ? "is-active" : ""}`}
                            onClick={() => setSelectedBundleQty(b.qty)}
                          >
                            <div className="kp-bundle-left">
                              <div className="kp-bundle-title-row">
                                <span className="kp-bundle-title">{b.title}</span>
                                {b.tag && (
                                  <span className="kp-bundle-tag">{b.tag}</span>
                                )}
                              </div>
                              {b.freeDelivery ? (
                                <span className="kp-bundle-free">
                                  Free Delivery · All Pakistan
                                </span>
                              ) : (
                                <span className="kp-bundle-ship-note">
                                  + Rs. {settings.shippingFlatPkr} delivery
                                </span>
                              )}
                            </div>

                            <div className="kp-bundle-right">
                              <div className="kp-bundle-price-row">
                                <span className="kp-bundle-old">
                                  {formatPrice(b.compareTotalPkr, settings.currency)}
                                </span>
                                <span className="kp-bundle-price">
                                  {formatPrice(b.totalPkr, settings.currency)}
                                </span>
                              </div>
                              <span className="kp-bundle-per">
                                {formatPrice(b.perPiecePkr, settings.currency)}/pc
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedBundleQty > 1 && bundleSlots.length > 0 && (
                      <div className="kp-bundle-slots" aria-label="Mix and match bundle items">
                        {bundleSlots.map((slot, idx) => {
                          const slotProd =
                            thermalProducts.find((p) => p.id === slot.productId) ||
                            activeProduct;
                          return (
                            <div className="kp-bundle-slot-row" key={`slot-${idx}`}>
                              <span className="kp-bundle-slot-num">#{idx + 1}</span>
                              <span
                                className="kp-bundle-dot"
                                style={{ backgroundColor: slotProd.colorHex }}
                              />
                              <select
                                className="kp-bundle-select"
                                aria-label={`Color for shirt ${idx + 1}`}
                                value={slot.productId}
                                onChange={(e) => {
                                  const nextId = e.target.value;
                                  setBundleSlots((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, productId: nextId } : item
                                    )
                                  );
                                }}
                              >
                                {thermalProducts.map((tp) => (
                                  <option key={tp.id} value={tp.id}>
                                    {tp.colorName}
                                  </option>
                                ))}
                              </select>
                              <select
                                className="kp-bundle-select"
                                aria-label={`Size for shirt ${idx + 1}`}
                                value={slot.size}
                                onChange={(e) => {
                                  const nextSz = e.target.value as GarmentSize;
                                  setBundleSlots((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, size: nextSz } : item
                                    )
                                  );
                                }}
                              >
                                {GARMENT_SIZES.map((sz) => (
                                  <option
                                    key={sz}
                                    value={sz}
                                    disabled={(slotProd.stock[sz] || 0) <= 0}
                                  >
                                    {sz}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {(() => {
                    const activeBundle =
                      THERMAL_BUNDLES.find((b) => b.qty === selectedBundleQty) ||
                      THERMAL_BUNDLES[0];
                    return (
                      <>
                        <button
                          id="add-to-bag-btn"
                          className="kp-btn-primary"
                          disabled={activeStockForSize <= 0 && selectedBundleQty === 1}
                          onClick={() => handleAddBundleToBag(false)}
                        >
                          <ShoppingBag size={16} />
                          <span>
                            {selectedBundleQty === 1
                              ? activeStockForSize > 0
                                ? `Add to bag — ${formatPrice(
                                    activeProduct.pricePkr,
                                    settings.currency
                                  )}`
                                : "Out of stock"
                              : `Add ${activeBundle.title} — ${formatPrice(
                                  activeBundle.totalPkr,
                                  settings.currency
                                )}`}
                          </span>
                        </button>

                        <button
                          id="buy-now-cod-btn"
                          className="kp-btn-secondary"
                          disabled={activeStockForSize <= 0 && selectedBundleQty === 1}
                          onClick={() => handleAddBundleToBag(true)}
                        >
                          <span>
                            {selectedBundleQty === 1
                              ? "Order Now · Cash on Delivery"
                              : activeBundle.freeDelivery
                              ? `Order ${activeBundle.title} · Free Delivery COD`
                              : `Order ${activeBundle.title} · Cash on Delivery`}
                          </span>
                        </button>
                      </>
                    );
                  })()}
                </>
              ) : (
                <>
                  {/* Quantity Selector (Irish Fabric Shirts) */}
                  <div className="kp-qty-row">
                    <span className="kp-section-label">Quantity</span>
                    <div className="kp-qty-picker" role="group" aria-label="Select quantity">
                      <button
                        id="detail-qty-minus"
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={productQty <= 1 || activeStockForSize <= 0}
                        onClick={() => setProductQty((q) => Math.max(1, q - 1))}
                      >
                        <Minus size={14} />
                      </button>
                      <span id="detail-qty-value" className="kp-qty-value">
                        {activeStockForSize > 0 ? productQty : 0}
                      </span>
                      <button
                        id="detail-qty-plus"
                        type="button"
                        aria-label="Increase quantity"
                        disabled={
                          activeStockForSize <= 0 || productQty >= activeStockForSize
                        }
                        onClick={() =>
                          setProductQty((q) => Math.min(activeStockForSize, q + 1))
                        }
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  <button
                    id="add-to-bag-btn"
                    className="kp-btn-primary"
                    disabled={activeStockForSize <= 0}
                    onClick={() => handleAddToBag(false)}
                  >
                    <ShoppingBag size={16} />
                    <span>
                      {activeStockForSize > 0
                        ? `Add to bag — ${formatPrice(
                            activeProduct.pricePkr * productQty,
                            settings.currency
                          )}`
                        : "Out of stock"}
                    </span>
                  </button>

                  <button
                    id="buy-now-cod-btn"
                    className="kp-btn-secondary"
                    disabled={activeStockForSize <= 0}
                    onClick={() => handleAddToBag(true)}
                  >
                    <span>Order Now · Cash on Delivery</span>
                  </button>
                </>
              )}

              <div className="kp-trust-mini">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Truck size={13} /> Delivery All Over Pakistan
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <ShieldCheck size={13} /> 7-day exchange
                </span>
              </div>

              <p className="kp-color-disclaimer">
                Disclaimer: Due to difference in lighting and environment, the
                color of the product may vary a bit.
              </p>
            </aside>
          </section>
        )}
      </main>

      {/* Bottom Signature Scrolling Marquee */}
      <div className="kp-ticker" aria-hidden="true">
        <div className="kp-ticker-track">
          {[...tickerPhrases, ...tickerPhrases, ...tickerPhrases, ...tickerPhrases].map(
            (phrase, i) => (
              <span className="kp-ticker-item" key={`${phrase}-${i}`}>
                <span className="kp-ticker-dot" />
                {phrase}
              </span>
            )
          )}
        </div>
      </div>

      {/* Concise Editorial Lookbook & Craft Section */}
      <section className="kp-editorial">
        <div className="kp-editorial-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withV2("/images/editorial-irish.jpg")}
            alt="KingPlus Irish Fabric Band-Collar Shirts lineup on hangers"
          />
        </div>
        <div className="kp-editorial-copy">
          <div className="kp-stage-eyebrow-label">KingPlus Craftsmanship</div>
          <h2>Tailored simplicity, delivered across Pakistan.</h2>
          <p>
            From our new pocket-free Irish Fabric Band-Collar Shirts to our
            signature heavyweight Thermal Henleys, every piece is crafted for
            clean drape, breathable comfort, and lasting everyday wear.
          </p>
          <div className="kp-spec-list">
            <div className="kp-spec-item">
              <strong>Band Collar · No Pocket</strong>
              <span>Minimal sleek front silhouette across all Irish shirts.</span>
            </div>
            <div className="kp-spec-item">
              <strong>Delivery All Over Pakistan</strong>
              <span>Fast Cash on Delivery straight to your doorstep.</span>
            </div>
            <div className="kp-spec-item">
              <strong>Free Delivery Over Rs. 5,000</strong>
              <span>Order two or more shirts and save on shipping.</span>
            </div>
            <div className="kp-spec-item">
              <strong>7-Day Easy Exchange</strong>
              <span>Wrong size? Quick hassle-free size swap.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Trustpilot / Judge.me-style Pakistan Customer Reviews */}
      <ReviewsSection />

      {/* Solid Black Editorial Footer (Zero Admin link exposed on frontend) */}
      <SiteFooter
        brandName={settings.brandName}
        tagline={settings.tagline}
        whatsappNumber={settings.whatsappNumber}
        supportEmail={settings.supportEmail}
        onOpenSizeGuide={() => setSizeGuideOpen(true)}
        onOpenTrackOrder={() => {
          setTrackError(null);
          setTrackedOrder(null);
          setTrackOpen(true);
        }}
      />

      {/* ==================== BAG & CHECKOUT DRAWER ==================== */}
      {bagOpen && (
        <div
          className="kp-overlay"
          onClick={() => setBagOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <div className="kp-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="kp-drawer-header">
              <div className="kp-drawer-title">
                {checkoutStep === "bag"
                  ? `Your Bag (${bagCount})`
                  : checkoutStep === "checkout"
                  ? "Cash on Delivery"
                  : "Order Confirmed"}
              </div>
              <button
                className="kp-icon-btn"
                onClick={() => setBagOpen(false)}
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            </div>

            {checkoutStep === "bag" && (
              <>
                <div className="kp-drawer-body">
                  {cart.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "60px 20px",
                        color: "var(--ink-secondary)",
                      }}
                    >
                      <ShoppingBag size={36} strokeWidth={1.3} style={{ margin: "0 auto 12px", opacity: 0.4 }} />
                      <p>Your bag is empty.</p>
                      <button
                        className="kp-btn-compact"
                        style={{ marginTop: 18 }}
                        onClick={() => {
                          setBagOpen(false);
                          setViewMode("rack");
                        }}
                      >
                        Explore the rack
                      </button>
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div
                        className="kp-cart-item"
                        key={`${item.productId}-${item.size}`}
                      >
                        <div className="kp-cart-thumb">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.frontImage} alt={item.name} />
                        </div>
                        <div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              gap: 8,
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>
                                {item.name}
                              </div>
                              <div
                                style={{
                                  fontSize: 12,
                                  color: "var(--ink-secondary)",
                                  marginTop: 2,
                                }}
                              >
                                {item.colorName} · Size {item.size}
                              </div>
                            </div>
                            <button
                              aria-label="Remove item"
                              onClick={() =>
                                updateQty(item.productId, item.size, -item.quantity)
                              }
                              style={{ color: "var(--ink-muted)" }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              marginTop: 12,
                            }}
                          >
                            <div className="kp-qty-bar">
                              <button
                                onClick={() =>
                                  updateQty(item.productId, item.size, -1)
                                }
                                aria-label="Decrease quantity"
                              >
                                <Minus size={12} />
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                onClick={() =>
                                  updateQty(item.productId, item.size, 1)
                                }
                                aria-label="Increase quantity"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                            <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                              {formatPrice(
                                item.unitPricePkr * item.quantity,
                                settings.currency
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="kp-drawer-footer">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 13,
                        color: "var(--ink-secondary)",
                        marginBottom: 6,
                      }}
                    >
                      <span>Subtotal</span>
                      <span>{formatPrice(rawSubtotal, settings.currency)}</span>
                    </div>
                    {bundleDiscount > 0 && (
                      <div className="kp-cart-savings-row">
                        <span>
                          Bundle Savings (
                          {cartThermalQty >= 6 ? "6-Pack" : "3-Pack"})
                        </span>
                        <span>
                          -{formatPrice(bundleDiscount, settings.currency)}
                        </span>
                      </div>
                    )}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 13,
                        color: "var(--ink-secondary)",
                        marginBottom: 10,
                      }}
                    >
                      <span>Delivery</span>
                      <span>
                        {shippingFee === 0
                          ? "FREE"
                          : formatPrice(shippingFee, settings.currency)}
                      </span>
                    </div>
                    {cartThermalQty > 0 && cartThermalQty < 3 ? (
                      <div className="kp-cart-upsell">
                        Add {3 - cartThermalQty} more Thermal Henley
                        {3 - cartThermalQty > 1 ? "s" : ""} for the 3-Pack
                        (Rs. 3,499) — save Rs. 251!
                      </div>
                    ) : cartThermalQty >= 3 && cartThermalQty < 6 && shippingFee > 0 ? (
                      <div className="kp-cart-upsell">
                        Add {6 - cartThermalQty} more Thermal Henley
                        {6 - cartThermalQty > 1 ? "s" : ""} for the 6-Pack
                        (Rs. 5,999) &amp; FREE delivery!
                      </div>
                    ) : (
                      shippingFee > 0 && (
                        <div className="kp-cart-upsell">
                          Add{" "}
                          {formatPrice(
                            settings.freeShippingThresholdPkr - subtotal,
                            settings.currency
                          )}{" "}
                          more for FREE delivery all over Pakistan.
                        </div>
                      )
                    )}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontWeight: 700,
                        fontSize: 16,
                        marginBottom: 12,
                      }}
                    >
                      <span>Total (COD)</span>
                      <span>{formatPrice(grandTotal, settings.currency)}</span>
                    </div>
                    <button
                      id="proceed-checkout-btn"
                      className="kp-btn-primary"
                      style={{ marginTop: 0 }}
                      onClick={goToCheckout}
                    >
                      Proceed to COD Checkout
                    </button>
                  </div>
                )}
              </>
            )}

            {checkoutStep === "checkout" && (
              <form
                onSubmit={handleCheckoutSubmit}
                style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
              >
                <div className="kp-drawer-body">
                  {checkoutError && (
                    <div className="kp-error-box">{checkoutError}</div>
                  )}
                  <div className="kp-field">
                    <label htmlFor="co-name">Full Name *</label>
                    <input
                      id="co-name"
                      className="kp-input"
                      required
                      placeholder="e.g. Bilal Ahmed"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                  </div>
                  <div className="kp-form-row">
                    <div className="kp-field">
                      <label htmlFor="co-phone">Mobile Number *</label>
                      <input
                        id="co-phone"
                        className="kp-input"
                        required
                        placeholder="0300-1234567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                    <div className="kp-field">
                      <label htmlFor="co-city">City *</label>
                      <input
                        id="co-city"
                        className="kp-input"
                        required
                        placeholder="Lahore / Karachi"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="kp-field">
                    <label htmlFor="co-address">Complete Delivery Address *</label>
                    <textarea
                      id="co-address"
                      className="kp-textarea"
                      rows={3}
                      required
                      placeholder="House/Street, Block/Sector, Landmark"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>
                  <div className="kp-field">
                    <label htmlFor="co-email">Email (For Order Receipt)</label>
                    <input
                      id="co-email"
                      type="email"
                      className="kp-input"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="kp-field">
                    <label htmlFor="co-notes">Order Note (Optional)</label>
                    <input
                      id="co-notes"
                      className="kp-input"
                      placeholder="Any delivery timing instruction"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>

                <div className="kp-drawer-footer">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 14,
                      fontWeight: 700,
                      marginBottom: 10,
                    }}
                  >
                    <span>Pay on Delivery</span>
                    <span>{formatPrice(grandTotal, settings.currency)}</span>
                  </div>
                  <button
                    id="place-order-btn"
                    type="submit"
                    className="kp-btn-primary"
                    style={{ marginTop: 0 }}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Placing Order..." : "Confirm COD Order"}
                  </button>
                  <button
                    type="button"
                    className="kp-btn-secondary"
                    onClick={() => setCheckoutStep("bag")}
                  >
                    ← Back to Bag
                  </button>
                </div>
              </form>
            )}

            {checkoutStep === "done" && placedOrder && (
              <div className="kp-drawer-body" style={{ textAlign: "center", paddingTop: 32 }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    background: "var(--status-delivered-bg)",
                    color: "var(--status-delivered)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 14,
                  }}
                >
                  <Check size={28} strokeWidth={2.2} />
                </div>
                <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 30 }}>
                  Thank you, {placedOrder.customerName.split(" ")[0]}!
                </h3>
                <p
                  style={{
                    marginTop: 8,
                    fontSize: 13.5,
                    color: "var(--ink-secondary)",
                    lineHeight: 1.5,
                  }}
                >
                  Your Cash on Delivery order has been received and reserved.
                </p>

                {/* Live Notification Status Feedback */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    marginTop: 14,
                    alignItems: "center",
                  }}
                >
                  {orderNotifyStatus?.whatsappSent && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "5px 12px",
                        borderRadius: "999px",
                        background: "var(--status-delivered-bg)",
                        color: "var(--status-delivered)",
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      <Check size={13} /> Thank-you message sent to your WhatsApp
                    </span>
                  )}
                  {orderNotifyStatus?.customerEmailSent && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "5px 12px",
                        borderRadius: "999px",
                        background: "var(--status-confirmed-bg)",
                        color: "var(--status-confirmed)",
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      <Check size={13} /> Order receipt sent to {placedOrder.email}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    marginTop: 18,
                    padding: 16,
                    borderRadius: "var(--radius-md)",
                    background: "var(--bg-studio)",
                    border: "1px solid var(--border-hairline)",
                    textAlign: "left",
                    fontSize: 13,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "var(--ink-muted)" }}>Order Code</span>
                    <strong>{placedOrder.orderCode}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "var(--ink-muted)" }}>Phone</span>
                    <span>{placedOrder.phone}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "var(--ink-muted)" }}>City</span>
                    <span>{placedOrder.city}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ color: "var(--ink-muted)" }}>Payment</span>
                    <span>Cash on Delivery</span>
                  </div>
                  <div
                    style={{
                      paddingTop: 8,
                      borderTop: "1px solid var(--border-hairline)",
                      marginBottom: 8,
                      fontSize: 12,
                      color: "var(--ink-secondary)",
                    }}
                  >
                    {placedOrder.items.map((it, i) => (
                      <div key={i} style={{ marginBottom: 3 }}>
                        • {it.colorName} {it.name} ({it.size}) × {it.quantity}
                      </div>
                    ))}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      paddingTop: 8,
                      borderTop: "1px solid var(--border-hairline)",
                      fontWeight: 700,
                    }}
                  >
                    <span>Total Payable</span>
                    <span>
                      {formatPrice(placedOrder.totalPkr, settings.currency)}
                    </span>
                  </div>
                </div>

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="kp-whatsapp-btn"
                  >
                    <MessageCircle size={17} />
                    Confirm Order on WhatsApp
                  </a>
                )}

                <button
                  type="button"
                  className="kp-btn-secondary"
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    setTrackCode(placedOrder.orderCode);
                    setTrackPhone(placedOrder.phone.replace(/\D/g, "").slice(-4));
                    setTrackError(null);
                    setTrackedOrder(null);
                    setBagOpen(false);
                    setTrackOpen(true);
                  }}
                >
                  <Package size={15} />
                  Track This Order
                </button>

                <button
                  className="kp-btn-secondary"
                  style={{ marginTop: 8 }}
                  onClick={() => setBagOpen(false)}
                >
                  Continue Browsing
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SIZE GUIDE MODAL ==================== */}
      {sizeGuideOpen && (
        <div
          className="kp-overlay is-center"
          onClick={() => setSizeGuideOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide"
        >
          <div className="kp-modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 28 }}>
                Size Guide
              </h3>
              <button
                className="kp-icon-btn"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
              >
                <X size={18} />
              </button>
            </div>
            <p
              style={{
                marginTop: 6,
                fontSize: 12.5,
                color: "var(--ink-secondary)",
              }}
            >
              All measurements are in inches taken flat. Between sizes? Size up
              for a relaxed layered look.
            </p>
            <div className="kp-size-chart-wrap">
              <table className="kp-size-chart" aria-label="KingPlus Size Chart">
                <thead>
                  <tr>
                    <th>DESCRIPTION</th>
                    {GARMENT_SIZES.map((sz) => (
                      <th key={sz}>{sz}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SIZE_CHART_METRICS.map((metric) => (
                    <tr key={metric.key}>
                      <td>{metric.label}</td>
                      {SIZE_GUIDE_ROWS.map((row) => (
                        <td key={`${metric.key}-${row.size}`}>
                          {row[metric.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="kp-size-chart-footer">
                <span className="kp-size-chart-url">kingplus.store</span>
                <span className="kp-size-chart-made">Made in Pakistan</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TRACK ORDER MODAL ==================== */}
      {trackOpen && (
        <div
          className="kp-overlay is-center"
          onClick={() => setTrackOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Track Order"
        >
          <div className="kp-modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 28 }}>
                Track Your Order
              </h3>
              <button
                className="kp-icon-btn"
                onClick={() => setTrackOpen(false)}
                aria-label="Close track modal"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleTrackLookup} style={{ marginTop: 14 }}>
              {trackError && <div className="kp-error-box">{trackError}</div>}
              <div className="kp-form-row">
                <div className="kp-field">
                  <label htmlFor="tk-code">Order Code</label>
                  <input
                    id="tk-code"
                    className="kp-input"
                    required
                    placeholder="KP-1001"
                    value={trackCode}
                    onChange={(e) => setTrackCode(e.target.value)}
                  />
                </div>
                <div className="kp-field">
                  <label htmlFor="tk-phone">Last 4 Phone Digits</label>
                  <input
                    id="tk-phone"
                    className="kp-input"
                    required
                    placeholder="4567"
                    value={trackPhone}
                    onChange={(e) => setTrackPhone(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="kp-btn-primary"
                style={{ marginTop: 4 }}
                disabled={trackLoading}
              >
                <Package size={16} />
                <span>{trackLoading ? "Checking..." : "Check Status"}</span>
              </button>
            </form>

            {trackedOrder && (
              <div
                style={{
                  marginTop: 18,
                  padding: 16,
                  borderRadius: "var(--radius-md)",
                  background: "var(--bg-studio)",
                  border: "1px solid var(--border-hairline)",
                  fontSize: 13,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 10,
                  }}
                >
                  <strong>{trackedOrder.orderCode}</strong>
                  <span
                    className={`kp-status-badge kp-status-${trackedOrder.status}`}
                  >
                    {ORDER_STATUS_LABELS[trackedOrder.status]}
                  </span>
                </div>
                <div>City: {trackedOrder.city}</div>
                <div>
                  Total: {formatPrice(trackedOrder.totalPkr, settings.currency)}
                </div>
                {trackedOrder.courierName && (
                  <div style={{ marginTop: 4 }}>
                    Courier: {trackedOrder.courierName}
                    {trackedOrder.trackingCode
                      ? ` · Tracking: ${trackedOrder.trackingCode}`
                      : ""}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
