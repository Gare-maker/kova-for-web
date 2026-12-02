"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Plug,
  Droplet,
  DoorClosed,
  ShieldCheck,
  Sparkles,
  MapPin,
  Share2,
  Camera,
  Smartphone,
} from "lucide-react";
import type { Vendor, Product, VendorRating } from "@/lib/types";
import {
  formatNaira,
  formatBusinessName,
  formatListingTitle,
} from "@/lib/format";
import {
  formatCategoryNameFromSlug,
  getListingDisplayCategory,
  isAgentProfile,
  slugifyCategory,
} from "@/lib/categories";
import {
  buildAppContinueUrl,
  buildNativeDeepLink,
  buildProductCanonicalUrl,
  savePendingDeepLinkClient,
} from "@/lib/deepLink";
import { captureProductSnapshot } from "@/lib/captureProductSnapshot";
import { AdaptiveMediaShowcase } from "./AdaptiveMediaShowcase";
import { ShareProductModal } from "./ShareProductModal";
import {
  CaptureFeedback,
  type SavedCaptureState,
} from "./CaptureFeedbackModal";
import { KovaFooter } from "./KovaFooter";

interface ProductDetailClientProps {
  product: Product;
  vendor: Vendor;
  effectiveAvailable: boolean;
  effectiveRemaining: number;
  unavailableReason: string | null;
  initialReviews?: VendorRating[];
}

function AmenityIcon({ label }: { label: string }) {
  const lower = label.toLowerCase();
  if (lower.includes("electric") || lower.includes("power")) {
    return <Plug size={14} strokeWidth={1.7} color="var(--ink-soft)" />;
  }
  if (lower.includes("water")) {
    return <Droplet size={14} strokeWidth={1.7} color="var(--ink-soft)" />;
  }
  if (lower.includes("wardrobe")) {
    return <DoorClosed size={14} strokeWidth={1.7} color="var(--ink-soft)" />;
  }
  if (lower.includes("security")) {
    return <ShieldCheck size={14} strokeWidth={1.7} color="var(--ink-soft)" />;
  }
  return <Sparkles size={14} strokeWidth={1.7} color="var(--ink-soft)" />;
}

export function ProductDetailClient({
  product,
  vendor,
  effectiveAvailable,
  effectiveRemaining,
  unavailableReason,
}: ProductDetailClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [shareOpen, setShareOpen] = useState(false);
  const [capturingQuick, setCapturingQuick] = useState(false);
  const [savedCapture, setSavedCapture] = useState<SavedCaptureState | null>(
    null
  );
  const [continuingToApp, setContinuingToApp] = useState(false);

  const displayName = formatBusinessName(vendor.fullName);
  const displayTitle = formatListingTitle(product);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [product.id]);

  const q = searchParams.get("q");
  const fromParam = searchParams.get("from");
  const categoryParam = searchParams.get("category");
  const hasCategoryContext = Boolean(categoryParam && categoryParam.trim());
  const fromSearch = !hasCategoryContext && fromParam === "search";
  const vendorBasePath =
    vendor.username.toLowerCase() === "novimart"
      ? "/"
      : `/store/${encodeURIComponent(vendor.username)}`;
  const backHref =
    hasCategoryContext && categoryParam
      ? `/category/${encodeURIComponent(categoryParam)}${
          vendorBasePath !== "/"
            ? `?store=${encodeURIComponent(vendor.username)}`
            : ""
        }`
      : fromSearch
      ? `/search${
          q
            ? `?q=${encodeURIComponent(q)}${
                vendorBasePath !== "/"
                  ? `&store=${encodeURIComponent(vendor.username)}`
                  : ""
              }`
            : vendorBasePath !== "/"
            ? `?store=${encodeURIComponent(vendor.username)}`
            : ""
        }`
      : vendorBasePath;

  const displayCategory = getListingDisplayCategory(
    product,
    isAgentProfile(vendor)
  );
  const backCategoryName =
    categoryParam &&
    slugifyCategory(displayCategory) === slugifyCategory(categoryParam)
      ? displayCategory
      : categoryParam
      ? formatCategoryNameFromSlug(categoryParam)
      : displayCategory;

  const backLabel = hasCategoryContext
    ? `Back to ${backCategoryName}`
    : fromSearch
    ? "Back to Search"
    : "Back to Showroom";

  const appContinueHref = buildAppContinueUrl(product.id, vendor.username);

  useEffect(() => {
    router.prefetch(backHref);
    router.prefetch(appContinueHref);
  }, [router, backHref, appContinueHref]);

  const isProperty =
    product.category.toLowerCase().includes("propert") ||
    product.category.toLowerCase().includes("apartment");

  const handleDownloadAppToContinue = async () => {
    setContinuingToApp(true);
    const productUrl = buildProductCanonicalUrl(product.id);
    const payload = {
      productId: product.id,
      vendorUsername: vendor.username,
      productUrl,
      createdAt: new Date().toISOString(),
    };

    // Persist deferred deep-link context on client & server cookie so the exact
    // product ID survives download, installation, and opening Kova.
    savePendingDeepLinkClient(payload);
    try {
      await fetch("/api/deeplink/pending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      // Client localStorage + cookie already preserve the deferred deep link
    }

    // Attempt non-blocking native deep link on mobile devices before navigating
    if (
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    ) {
      try {
        const iframe = document.createElement("iframe");
        iframe.style.display = "none";
        iframe.src = buildNativeDeepLink(product.id, vendor.username);
        document.body.appendChild(iframe);
        setTimeout(() => {
          iframe.remove();
        }, 650);
      } catch {
        // Fallback immediately to clean app download handoff
      }
    }

    router.push(appContinueHref);
  };

  const handleCaptureDetails = async () => {
    setCapturingQuick(true);
    try {
      const result = await captureProductSnapshot({
        product,
        vendor,
        productUrl: buildProductCanonicalUrl(product.id),
      });
      if (result.ok && result.dataUrl && result.fileName) {
        setSavedCapture({
          dataUrl: result.dataUrl,
          fileName: result.fileName,
          title: displayTitle,
        });
      }
    } finally {
      setCapturingQuick(false);
    }
  };

  return (
    <>
      <div className="kova-subbar">
        <div className="container kova-subbar__inner">
          <Link href={backHref} prefetch={true} className="kova-subbar__left">
            <ArrowLeft size={16} />
            <span>{backLabel}</span>
          </Link>

          <span className="kova-subbar__vendor">{displayName}</span>
        </div>
      </div>

      <main id="main" className="ref-detail-page">
        <div className="ref-detail-shell">
          {/* 1. Auto-Adaptive Media Showcase (Honors Uploaded Video & Image Dimensions) */}
          <AdaptiveMediaShowcase
            product={product}
            displayTitle={displayTitle}
          />

          {/* 2. Product-Focused Details Sheet (No Duplicate Vendor Profile Section) */}
          <div className="ref-detail-sheet">
            <div className="ref-detail-sheet__inner">
              {/* Category & Availability Eyebrow */}
              <div className="ref-detail-eyebrow">
                <span className="ref-detail-cat-pill">{displayCategory}</span>
                {!isProperty && effectiveAvailable && (
                  <span className="kova-stock-pill">
                    {effectiveRemaining} available
                  </span>
                )}
                {isProperty && (
                  <span className="kova-stock-pill">Verified Listing</span>
                )}
              </div>

              <h1 className="ref-detail-title">{displayTitle}</h1>

              <hr className="ref-detail-title-divider" />

              <div className="ref-detail-price">
                <span>
                  {formatNaira(product.price)}
                  {product.pricePeriod ? (
                    <span className="ref-detail-price__period">
                      {" "}
                      / {product.pricePeriod.replace(/^Per\s+/i, "")}
                    </span>
                  ) : null}
                </span>
              </div>

              <div className="ref-detail-loc">
                <MapPin size={13} aria-hidden="true" />
                <span>{product.location}</span>
              </div>

              {!effectiveAvailable && (
                <div
                  className="kova-sheet-error"
                  style={{ marginTop: "0.9rem", marginBottom: 0 }}
                >
                  <span>
                    {unavailableReason ||
                      "Sorry, this item is currently unavailable."}
                  </span>
                </div>
              )}

              <div className="ref-desc-block">
                <h2 className="ref-desc-heading">About this listing</h2>
                <p className="ref-desc-text">{product.description}</p>
              </div>

              {isProperty ? (
                <div className="kova-info-grid kova-info-grid--three">
                  <div className="kova-info-tile">
                    <div className="ref-fee-label">Inspection</div>
                    <div className="ref-fee-val">
                      {formatNaira(
                        product.inspectionFee && product.inspectionFee > 0
                          ? product.inspectionFee
                          : 10000
                      )}
                    </div>
                  </div>
                  <div className="kova-info-tile">
                    <div className="ref-fee-label">Caution fee</div>
                    <div className="ref-fee-val">
                      {formatNaira(product.cautionFee ?? 0)}
                    </div>
                  </div>
                  <div className="kova-info-tile">
                    <div className="ref-fee-label">Agent fee</div>
                    <div className="ref-fee-val">
                      {formatNaira(product.agentFee ?? 17000)}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="kova-info-grid">
                  <div className="kova-info-tile">
                    <div className="ref-fee-label">Condition</div>
                    <div className="ref-fee-val">{product.condition}</div>
                  </div>
                  <div className="kova-info-tile">
                    <div className="ref-fee-label">Product ID</div>
                    <div className="ref-fee-val">{product.id}</div>
                  </div>
                </div>
              )}

              {product.amenities && product.amenities.length > 0 && (
                <div className="kova-amenities-block">
                  <h2 className="ref-desc-heading">Amenities</h2>
                  <div className="kova-amenities-list">
                    {product.amenities.map((item) => (
                      <div key={item} className="kova-amenity-row">
                        <AmenityIcon label={item} />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Share & Capture Product Details Row */}
              <div className="kova-share-bar">
                <button
                  type="button"
                  className="kova-secondary-action"
                  onClick={() => setShareOpen(true)}
                >
                  <Share2 size={15} aria-hidden="true" />
                  <span>Share Product</span>
                </button>
                <button
                  type="button"
                  className="kova-secondary-action"
                  onClick={handleCaptureDetails}
                  disabled={capturingQuick}
                >
                  <Camera size={15} aria-hidden="true" />
                  <span>
                    {capturingQuick ? "Capturing..." : "Capture Product Details"}
                  </span>
                </button>
              </div>

              {/* Primary Solid-Green CTA: Download Kova App to Continue Your Purchase */}
              <div className="ref-detail-cta-wrap">
                {effectiveAvailable ? (
                  <button
                    type="button"
                    onClick={handleDownloadAppToContinue}
                    disabled={continuingToApp}
                    className="ref-make-payment-btn ref-make-payment-btn--hero"
                  >
                    <Smartphone size={18} aria-hidden="true" />
                    <span>
                      {continuingToApp
                        ? "Opening Kova..."
                        : "Download Kova App to Continue Your Purchase"}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ref-make-payment-btn ref-make-payment-btn--hero"
                    disabled
                  >
                    Currently Unavailable
                  </button>
                )}

                <p className="ref-detail-trust-note">
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>
                    Install the Kova app to chat with the vendor and complete
                    your payment.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <KovaFooter vendor={vendor} />

      <ShareProductModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        product={product}
        vendor={vendor}
        onCaptured={(saved) => {
          setShareOpen(false);
          setSavedCapture(saved);
        }}
      />

      <CaptureFeedback
        capture={savedCapture}
        onDismiss={() => setSavedCapture(null)}
      />
    </>
  );
}
