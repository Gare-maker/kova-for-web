"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plug,
  Droplet,
  DoorClosed,
  ShieldCheck,
  Sparkles,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Share2,
  Camera,
  Check,
  BadgeCheck,
  Star,
  LogOut,
} from "lucide-react";
import type { Vendor, Product } from "@/lib/types";
import {
  formatBusinessName,
  formatListingTitle,
  formatNaira,
  getInitials,
} from "@/lib/format";
import { getListingDisplayCategory, isAgentProfile } from "@/lib/categories";
import {
  buildProductCanonicalUrl,
  clearPendingDeepLinkClient,
} from "@/lib/deepLink";
import { captureProductSnapshot } from "@/lib/captureProductSnapshot";
import { AdaptiveMediaShowcase } from "./AdaptiveMediaShowcase";
import { ChatDrawer, type AuthenticatedChatUser } from "./ChatDrawer";
import { PaymentBottomSheet } from "./PaymentBottomSheet";
import { ShareProductModal } from "./ShareProductModal";
import { KovaFooter } from "./KovaFooter";

interface InAppProductClientProps {
  product: Product;
  vendor: Vendor;
  user: AuthenticatedChatUser & { email: string; firstName: string };
  effectiveAvailable: boolean;
  effectiveRemaining: number;
  unavailableReason: string | null;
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

export function InAppProductClient({
  product,
  vendor,
  user,
  effectiveAvailable,
  effectiveRemaining,
  unavailableReason,
}: InAppProductClientProps) {
  const router = useRouter();
  const [chatOpen, setChatOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [capturingQuick, setCapturingQuick] = useState(false);
  const [capturedQuick, setCapturedQuick] = useState(false);

  const displayName = formatBusinessName(vendor.fullName);
  const displayTitle = formatListingTitle(product);
  const displayCategory = getListingDisplayCategory(
    product,
    isAgentProfile(vendor)
  );
  const isProperty =
    product.category.toLowerCase().includes("propert") ||
    product.category.toLowerCase().includes("apartment");

  const showroomHref =
    vendor.username.toLowerCase() === "novimart"
      ? "/"
      : `/store/${encodeURIComponent(vendor.username)}`;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    clearPendingDeepLinkClient();
  }, [product.id]);

  const handleLogout = async () => {
    try {
      await fetch("/api/app/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "logout" }),
      });
    } finally {
      router.replace(`/product/${encodeURIComponent(product.id)}`);
    }
  };

  const handleQuickCapture = async () => {
    setCapturingQuick(true);
    try {
      const ok = await captureProductSnapshot({
        product,
        vendor,
        productUrl: buildProductCanonicalUrl(product.id),
      });
      if (ok) {
        setCapturedQuick(true);
        setTimeout(() => setCapturedQuick(false), 2400);
      }
    } finally {
      setCapturingQuick(false);
    }
  };

  return (
    <>
      <div className="kova-subbar">
        <div className="container kova-subbar__inner">
          <Link href={showroomHref} prefetch={true} className="kova-subbar__left">
            <ArrowLeft size={16} />
            <span>Back to {displayName}</span>
          </Link>

          <div className="kova-inapp-userbar">
            <span className="kova-inapp-badge">Kova App</span>
            <span className="kova-inapp-user">Hi, {user.firstName}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="kova-inapp-logout"
              aria-label="Sign out of Kova"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </div>

      <main id="main" className="ref-detail-page">
        <div className="ref-detail-shell">
          {/* 1. Auto-Adaptive Original Orientation Media */}
          <AdaptiveMediaShowcase
            product={product}
            displayTitle={displayTitle}
          />

          {/* 2. In-App Product Details, Direct Vendor Chat & Kova Payment */}
          <div className="ref-detail-sheet">
            <div className="ref-detail-sheet__inner">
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

              {/* Vendor Identity Strip */}
              <div className="kova-vendor-card kova-vendor-card--static">
                <div className="kova-vendor-card__avatar">
                  {vendor.avatarUrl ? (
                    <img src={vendor.avatarUrl} alt={displayName} />
                  ) : (
                    <span>{getInitials(displayName)}</span>
                  )}
                </div>
                <div className="kova-vendor-card__body">
                  <div className="kova-vendor-card__name-row">
                    <strong>{displayName}</strong>
                    {vendor.verificationStatus === "verified" && (
                      <BadgeCheck
                        size={15}
                        color="#1D9BF0"
                        aria-label="Verified vendor"
                      />
                    )}
                  </div>
                  <div className="kova-vendor-card__meta">
                    <span>{vendor.categoryBadge || vendor.role}</span>
                    <span>·</span>
                    <span className="kova-vendor-card__rating">
                      <Star
                        size={11}
                        fill="#facc15"
                        color="#facc15"
                        aria-hidden="true"
                      />
                      {vendor.rating.toFixed(1)} ({vendor.ratingCount})
                    </span>
                  </div>
                </div>
              </div>

              {/* In-App Primary Actions: Direct Vendor Chat + Make Payment */}
              <div className="kova-inapp-actions">
                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="kova-chat-vendor-btn"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>Chat with Vendor</span>
                </button>

                {effectiveAvailable ? (
                  <button
                    type="button"
                    onClick={() => setPaymentOpen(true)}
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
              </div>

              {/* Share & Capture Row */}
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
                  onClick={handleQuickCapture}
                  disabled={capturingQuick}
                >
                  {capturedQuick ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Camera size={15} aria-hidden="true" />
                  )}
                  <span>
                    {capturingQuick
                      ? "Capturing..."
                      : capturedQuick
                      ? "Snapshot Saved"
                      : "Capture Details"}
                  </span>
                </button>
              </div>

              <p className="ref-detail-trust-note">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>
                  Direct chat synced with {displayName} · Secure Paystack
                  payment & instant PDF receipt
                </span>
              </p>
            </div>
          </div>
        </div>
      </main>

      <KovaFooter vendor={vendor} />

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        vendor={vendor}
        product={product}
        authenticatedUser={user}
      />

      <PaymentBottomSheet
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        product={product}
        vendor={vendor}
        maxQuantity={effectiveRemaining}
        initialCustomer={{
          name: user.name,
          email: user.email,
          phone: user.phone,
        }}
      />

      <ShareProductModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        product={product}
        vendor={vendor}
      />
    </>
  );
}
