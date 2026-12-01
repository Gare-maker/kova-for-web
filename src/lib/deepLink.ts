import { KOVA_PLAY_STORE_URL } from "./format";

export const KOVA_IOS_APP_STORE_URL =
  process.env.NEXT_PUBLIC_KOVA_IOS_APP_URL ||
  "https://apps.apple.com/app/kova-marketplace/id6504000001";

export const PENDING_DEEPLINK_STORAGE_KEY = "kova_pending_deeplink_v1";
export const PENDING_DEEPLINK_COOKIE = "kova_pending_product";
export const APP_SESSION_COOKIE = "kova_app_session";

export interface PendingDeepLink {
  productId: string;
  vendorUsername?: string;
  productUrl: string;
  createdAt: string;
}

export function buildProductPath(productId: string): string {
  return `/product/${encodeURIComponent(productId)}`;
}

export function buildProductCanonicalUrl(
  productId: string,
  origin?: string
): string {
  const path = buildProductPath(productId);
  if (origin) {
    return `${origin.replace(/\/+$/, "")}${path}`;
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  const envBase = (
    process.env.NEXT_PUBLIC_APP_URL || "https://kova.com"
  ).replace(/\/+$/, "");
  return `${envBase}${path}`;
}

export function buildNativeDeepLink(
  productId: string,
  vendorUsername?: string
): string {
  const params = new URLSearchParams();
  params.set("source", "showroom");
  if (vendorUsername) params.set("vendor", vendorUsername);
  return `kova://product/${encodeURIComponent(productId)}?${params.toString()}`;
}

export function buildPlayStoreDeferredUrl(
  productId: string,
  vendorUsername?: string
): string {
  const referrerParams = new URLSearchParams();
  referrerParams.set("productId", productId);
  if (vendorUsername) referrerParams.set("vendor", vendorUsername);
  referrerParams.set("returnPath", buildProductPath(productId));

  const url = new URL(KOVA_PLAY_STORE_URL);
  url.searchParams.set("referrer", referrerParams.toString());
  return url.toString();
}

export function buildAppStoreDeferredUrl(
  productId: string,
  vendorUsername?: string
): string {
  const url = new URL(KOVA_IOS_APP_STORE_URL);
  url.searchParams.set("ct", `product_${productId}`);
  if (vendorUsername) {
    url.searchParams.set("vendor", vendorUsername);
  }
  return url.toString();
}

export function buildAndroidIntentUrl(
  productId: string,
  vendorUsername?: string
): string {
  const params = new URLSearchParams();
  params.set("source", "showroom");
  if (vendorUsername) params.set("vendor", vendorUsername);
  const fallback = encodeURIComponent(
    buildPlayStoreDeferredUrl(productId, vendorUsername)
  );
  return `intent://product/${encodeURIComponent(
    productId
  )}?${params.toString()}#Intent;scheme=kova;package=com.kovamarketplace.app;S.browser_fallback_url=${fallback};end`;
}

export function buildAppContinueUrl(
  productId: string,
  vendorUsername?: string
): string {
  const params = new URLSearchParams();
  params.set("productId", productId);
  if (vendorUsername) params.set("vendor", vendorUsername);
  return `/app/continue?${params.toString()}`;
}

export function buildInAppProductUrl(productId: string): string {
  return `/app/product/${encodeURIComponent(productId)}`;
}

export function savePendingDeepLinkClient(payload: PendingDeepLink): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PENDING_DEEPLINK_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
  try {
    const encoded = encodeURIComponent(JSON.stringify(payload));
    document.cookie = `${PENDING_DEEPLINK_COOKIE}=${encoded}; Path=/; Max-Age=86400; SameSite=Lax`;
  } catch {
    // ignore cookie errors
  }
}

export function readPendingDeepLinkClient(): PendingDeepLink | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PENDING_DEEPLINK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PendingDeepLink;
      if (parsed && typeof parsed.productId === "string" && parsed.productId) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function clearPendingDeepLinkClient(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PENDING_DEEPLINK_STORAGE_KEY);
    document.cookie = `${PENDING_DEEPLINK_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  } catch {
    // ignore
  }
}

export function parsePendingCookieValue(
  rawValue?: string | null
): PendingDeepLink | null {
  if (!rawValue) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(rawValue)) as PendingDeepLink;
    if (parsed && typeof parsed.productId === "string" && parsed.productId) {
      return parsed;
    }
  } catch {
    try {
      const parsed = JSON.parse(rawValue) as PendingDeepLink;
      if (parsed && typeof parsed.productId === "string" && parsed.productId) {
        return parsed;
      }
    } catch {
      return null;
    }
  }
  return null;
}
