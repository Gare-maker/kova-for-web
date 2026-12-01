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
  Smartphone,
  Monitor,
  Upload,
  RotateCcw,
  Check,
} from "lucide-react";
import type {
  Vendor,
  Product,
  VendorRating,
  VideoOrientation,
} from "@/lib/types";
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [heroImgLoaded, setHeroImgLoaded] = useState(false);

  // Portrait (9:16) & Landscape (16:9) video orientation + local upload state
  const [videoOrientation, setVideoOrientation] = useState<VideoOrientation>(
    product.videoOrientation ?? "landscape"
  );
  const [manualOrientationSet, setManualOrientationSet] = useState<boolean>(
    Boolean(product.videoOrientation)
  );
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [detectedDims, setDetectedDims] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [savingOrientation, setSavingOrientation] = useState(false);
  const [orientationSaved, setOrientationSaved] = useState(false);

  const displayName = formatBusinessName(vendor.fullName);
  const displayTitle = formatListingTitle(product);

  const activeVideoUrl = customVideoUrl || product.videoUrl || null;
  const hasVideo = Boolean((product.isVideo && activeVideoUrl) || customVideoUrl);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    setVideoPlaying(false);
    setVideoOrientation(product.videoOrientation ?? "landscape");
    setManualOrientationSet(Boolean(product.videoOrientation));
    setUploadedFileName(null);
    setDetectedDims(null);
    setOrientationSaved(false);
    setCustomVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (
      heroImgRef.current &&
      heroImgRef.current.complete &&
      heroImgRef.current.naturalWidth > 0
    ) {
      setHeroImgLoaded(true);
    } else {
      setHeroImgLoaded(false);
    }
  }, [product.id, product.videoOrientation]);

  useEffect(() => {
    return () => {
      if (customVideoUrl) {
        URL.revokeObjectURL(customVideoUrl);
      }
    };
  }, [customVideoUrl]);

  const persistOrientation = async (next: VideoOrientation) => {
    setSavingOrientation(true);
    setOrientationSaved(false);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoOrientation: next }),
      });
      if (res.ok) {
        setOrientationSaved(true);
      }
    } catch {
      // Keep local selection even if offline
    } finally {
      setSavingOrientation(false);
    }
  };

  const handleSelectOrientation = (next: VideoOrientation) => {
    setVideoOrientation(next);
    setManualOrientationSet(true);
    void persistOrientation(next);
  };

  const handleVideoLoadedMetadata = (
    e: React.SyntheticEvent<HTMLVideoElement>
  ) => {
    const el = e.currentTarget;
    if (el.videoWidth > 0 && el.videoHeight > 0) {
      setDetectedDims({ width: el.videoWidth, height: el.videoHeight });
      if (!manualOrientationSet) {
        const natural: VideoOrientation =
          el.videoHeight > el.videoWidth ? "portrait" : "landscape";
        setVideoOrientation(natural);
      }
    }
  };

  const handleVideoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("video/")) return;

    const objectUrl = URL.createObjectURL(file);
    setCustomVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });
    setUploadedFileName(file.name);
    setManualOrientationSet(false);
    setDetectedDims(null);
    setOrientationSaved(false);
    setVideoPlaying(true);

    // Probe natural video dimensions immediately so orientation matches uploaded file
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.src = objectUrl;
    probe.onloadedmetadata = () => {
      if (probe.videoWidth > 0 && probe.videoHeight > 0) {
        const natural: VideoOrientation =
          probe.videoHeight > probe.videoWidth ? "portrait" : "landscape";
        setDetectedDims({ width: probe.videoWidth, height: probe.videoHeight });
        setVideoOrientation(natural);
      }
    };
    e.target.value = "";
  };

  const handleResetUploadedVideo = () => {
    setCustomVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setUploadedFileName(null);
    setDetectedDims(null);
    setVideoOrientation(product.videoOrientation ?? "landscape");
    setManualOrientationSet(Boolean(product.videoOrientation));
    setVideoPlaying(false);
  };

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
          {/* 1. Polished Product / Property Media Showcase (Portrait 9:16 & Landscape 16:9 Video Support) */}
          <div className="ref-detail-media-col">
            {hasVideo && activeVideoUrl ? (
              <div
                className={`ref-detail-stage ${
                  videoOrientation === "portrait"
                    ? "ref-detail-stage--portrait"
                    : "ref-detail-stage--landscape"
                }`}
                data-video-orientation={videoOrientation}
              >
                <div
                  className={`ref-detail-hero ${
                    videoOrientation === "portrait"
                      ? "ref-detail-hero--portrait"
                      : "ref-detail-hero--landscape"
                  } ${!videoPlaying && !heroImgLoaded ? "shimmer" : ""}`}
                >
                  {videoPlaying ? (
                    <video
                      key={activeVideoUrl}
                      src={activeVideoUrl}
                      poster={
                        customVideoUrl
                          ? undefined
                          : product.images[0] || "/listings/flat-exterior.jpg"
                      }
                      controls
                      autoPlay
                      playsInline
                      preload="metadata"
                      onLoadedMetadata={handleVideoLoadedMetadata}
                      className="kova-video-element"
                      aria-label={`${displayTitle} ${videoOrientation} video`}
                    />
                  ) : (
                    <button
                      type="button"
                      className="kova-detail-video-trigger"
                      onClick={() => setVideoPlaying(true)}
                      aria-label={`Play ${displayTitle} ${videoOrientation} video`}
                    >
                      <img
                        ref={heroImgRef}
                        src={product.images[0] || "/listings/flat-exterior.jpg"}
                        alt={displayTitle}
                        decoding="async"
                        onLoad={() => setHeroImgLoaded(true)}
                        onError={() => setHeroImgLoaded(true)}
                        className={
                          heroImgLoaded ? "kova-img-ready" : "kova-img-loading"
                        }
                      />
                      <span
                        className="kova-detail-video-scrim"
                        aria-hidden="true"
                      />
                      <span
                        className="kova-detail-video-play"
                        aria-hidden="true"
                      >
                        <Play size={24} fill="#ffffff" color="#ffffff" />
                      </span>
                      <span className="kova-video-format-badge" aria-hidden="true">
                        {videoOrientation === "portrait"
                          ? "9:16 Portrait"
                          : "16:9 Landscape"}
                      </span>
                      <span className="ref-video-pill" aria-hidden="true">
                        <svg width="9" height="9" viewBox="0 0 24 24" fill="#fff">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Tap to Play Video
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={`ref-detail-hero ${
                  !heroImgLoaded ? "shimmer" : ""
                }`}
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
              </div>
            )}

            {/* Video Orientation Selector (Portrait 9:16 / Landscape 16:9) & Video Upload Control */}
            {hasVideo && (
              <div className="kova-video-toolbar" aria-label="Video display controls">
                <div className="kova-video-toolbar__row">
                  <div
                    className="kova-orient-group"
                    role="radiogroup"
                    aria-label="Select video orientation"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={videoOrientation === "portrait"}
                      onClick={() => handleSelectOrientation("portrait")}
                      disabled={savingOrientation}
                      className={`kova-orient-btn ${
                        videoOrientation === "portrait"
                          ? "kova-orient-btn--active"
                          : ""
                      }`}
                    >
                      <Smartphone size={14} aria-hidden="true" />
                      <span>Portrait (9:16)</span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={videoOrientation === "landscape"}
                      onClick={() => handleSelectOrientation("landscape")}
                      disabled={savingOrientation}
                      className={`kova-orient-btn ${
                        videoOrientation === "landscape"
                          ? "kova-orient-btn--active"
                          : ""
                      }`}
                    >
                      <Monitor size={14} aria-hidden="true" />
                      <span>Landscape (16:9)</span>
                    </button>
                  </div>

                  <div className="kova-video-toolbar__actions">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/*"
                      onChange={handleVideoFileUpload}
                      className="kova-sr-file-input"
                      aria-label="Upload portrait or landscape video"
                    />
                    <button
                      type="button"
                      className="kova-video-upload-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={13} aria-hidden="true" />
                      <span>Upload Video</span>
                    </button>

                    {customVideoUrl && (
                      <button
                        type="button"
                        className="kova-video-reset-btn"
                        onClick={handleResetUploadedVideo}
                        aria-label="Reset uploaded video"
                        title="Restore original video"
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {(uploadedFileName || detectedDims || orientationSaved) && (
                  <div className="kova-video-toolbar__meta">
                    {uploadedFileName && (
                      <span className="kova-video-meta-chip">
                        {uploadedFileName}
                      </span>
                    )}
                    {detectedDims && (
                      <span className="kova-video-meta-chip">
                        {detectedDims.width}×{detectedDims.height} ·{" "}
                        {detectedDims.height > detectedDims.width
                          ? "Natural Portrait"
                          : "Natural Landscape"}
                      </span>
                    )}
                    {orientationSaved && (
                      <span className="kova-video-meta-saved">
                        <Check size={12} aria-hidden="true" />
                        <span>Orientation saved</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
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
