"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Plug,
  Droplet,
  DoorClosed,
  ShieldCheck,
  Sparkles,
  Play,
  MapPin,
  ShoppingBag,
} from "lucide-react";
import type { Vendor, Product, VendorRating } from "@/lib/types";
import { formatNaira, formatBusinessName, formatListingTitle } from "@/lib/format";
import {
  formatCategoryNameFromSlug,
  getListingDisplayCategory,
  isAgentProfile,
  slugifyCategory,
} from "@/lib/categories";
import { KovaFooter } from "./KovaFooter";
import { PaymentBottomSheet } from "./PaymentBottomSheet";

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
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const heroImgRef = useRef<HTMLImageElement>(null);
  const [heroImgLoaded, setHeroImgLoaded] = useState(false);

  const displayName = formatBusinessName(vendor.fullName);
  const displayTitle = formatListingTitle(product);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    setVideoPlaying(false);
    if (
      heroImgRef.current &&
      heroImgRef.current.complete &&
      heroImgRef.current.naturalWidth > 0
    ) {
      setHeroImgLoaded(true);
    } else {
      setHeroImgLoaded(false);
    }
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
  const backHref = hasCategoryContext && categoryParam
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

  useEffect(() => {
    router.prefetch(backHref);
  }, [router, backHref]);

  const isProperty =
    product.category.toLowerCase().includes("propert") ||
    product.category.toLowerCase().includes("apartment");

  return (
    <>
      <div className="kova-subbar">
        <div className="container kova-subbar__inner">
          <Link
            href={backHref}
            prefetch={true}
            className="kova-subbar__left"
          >
            <ArrowLeft size={16} />
            <span>{backLabel}</span>
          </Link>

          <span className="kova-subbar__vendor">{displayName}</span>
        </div>
      </div>

      <main id="main" className="ref-detail-page">
        <div className="ref-detail-shell">
          {/* 1. Polished Product / Property Media Showcase */}
          <div
            className={`ref-detail-hero ${
              !videoPlaying && !heroImgLoaded ? "shimmer" : ""
            }`}
          >
            {product.isVideo && product.videoUrl ? (
              videoPlaying ? (
                <video
                  src={product.videoUrl}
                  poster={product.images[0] || "/listings/flat-exterior.jpg"}
                  controls
                  autoPlay
                  playsInline
                  preload="auto"
                  aria-label={`${displayTitle} product video`}
                />
              ) : (
                <button
                  type="button"
                  className="kova-detail-video-trigger"
                  onClick={() => setVideoPlaying(true)}
                  aria-label={`Play ${displayTitle} video`}
                >
                  <img
                    ref={heroImgRef}
                    src={product.images[0] || "/listings/flat-exterior.jpg"}
                    alt={displayTitle}
                    decoding="async"
                    onLoad={() => setHeroImgLoaded(true)}
                    onError={() => setHeroImgLoaded(true)}
                    className={heroImgLoaded ? "kova-img-ready" : "kova-img-loading"}
                  />
                  <span className="kova-detail-video-scrim" aria-hidden="true" />
                  <span className="kova-detail-video-play" aria-hidden="true">
                    <Play size={24} fill="#ffffff" color="#ffffff" />
                  </span>
                  <span className="ref-video-pill" aria-hidden="true">
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="#fff">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Tap to Play Video
                  </span>
                </button>
              )
            ) : (
              <img
                ref={heroImgRef}
                src={product.images[0] || "/listings/flat-exterior.jpg"}
                alt={displayTitle}
                decoding="async"
                onLoad={() => setHeroImgLoaded(true)}
                onError={() => setHeroImgLoaded(true)}
                className={heroImgLoaded ? "kova-img-ready" : "kova-img-loading"}
              />
            )}
          </div>

          {/* 2. Elevated, Well-Spaced Product Details Sheet */}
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
                <div className="kova-sheet-error" style={{ marginTop: "0.9rem", marginBottom: 0 }}>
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
                    <div className="ref-fee-label">Seller</div>
                    <div className="ref-fee-val">{displayName}</div>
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

              {/* Prominent Purchase CTA */}
              <div className="ref-detail-cta-wrap">
                {effectiveAvailable ? (
                  <button
                    type="button"
                    onClick={() => setPaymentSheetOpen(true)}
                    className="ref-make-payment-btn ref-make-payment-btn--hero"
                  >
                    <ShoppingBag size={17} aria-hidden="true" />
                    <span>Make Payment</span>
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
                    Secure Paystack checkout · No account needed · Instant PDF
                    receipt
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <KovaFooter vendor={vendor} />

      <PaymentBottomSheet
        open={paymentSheetOpen}
        onClose={() => setPaymentSheetOpen(false)}
        product={product}
        vendor={vendor}
        maxQuantity={effectiveRemaining}
      />
    </>
  );
}
