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
  BadgeCheck,
  Star,
  LogOut,
  X,
  AlertCircle,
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
import {
  CaptureFeedback,
  type SavedCaptureState,
} from "./CaptureFeedbackModal";
import { KovaFooter } from "./KovaFooter";

type InAppUser = AuthenticatedChatUser & { email: string; firstName: string };

interface InAppProductClientProps {
  product: Product;
  vendor: Vendor;
  initialUser: InAppUser | null;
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
  initialUser,
  effectiveAvailable,
  effectiveRemaining,
  unavailableReason,
}: InAppProductClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<InAppUser | null>(initialUser);
  const [chatOpen, setChatOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [capturingQuick, setCapturingQuick] = useState(false);
  const [savedCapture, setSavedCapture] = useState<SavedCaptureState | null>(
    null
  );

  // Inline in-app auth modal (keeps the exact selected product open — never leaves product)
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<"chat" | "pay" | null>(
    null
  );
  const [authTab, setAuthTab] = useState<"register" | "login">("register");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authIdentifier, setAuthIdentifier] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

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

  const handleOpenChat = () => {
    if (!user) {
      setPendingAction("chat");
      setAuthError(null);
      setAuthModalOpen(true);
      return;
    }
    setChatOpen(true);
  };

  const handleOpenPayment = () => {
    if (!user) {
      setPendingAction("pay");
      setAuthError(null);
      setAuthModalOpen(true);
      return;
    }
    setPaymentOpen(true);
  };

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const payload =
        authTab === "register"
          ? {
              mode: "register",
              name: authName.trim(),
              email: authEmail.trim(),
              phone: authPhone.trim(),
              password: authPassword,
              productId: product.id,
            }
          : {
              mode: "login",
              identifier: authIdentifier.trim(),
              password: authPassword,
              productId: product.id,
            };

      const res = await fetch("/api/app/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setAuthError(data.error || "Unable to sign in. Please try again.");
        return;
      }

      setUser(data.user);
      setAuthModalOpen(false);
      if (pendingAction === "chat") {
        setChatOpen(true);
      } else if (pendingAction === "pay") {
        setPaymentOpen(true);
      }
      setPendingAction(null);
    } catch {
      setAuthError("Network error while signing in. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/app/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "logout" }),
      });
    } finally {
      setUser(null);
      router.replace(`/product/${encodeURIComponent(product.id)}`);
    }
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
          <Link href={showroomHref} prefetch={true} className="kova-subbar__left">
            <ArrowLeft size={16} />
            <span>Back to {displayName}</span>
          </Link>

          <div className="kova-inapp-userbar">
            <span className="kova-inapp-badge">Kova App</span>
            {user ? (
              <>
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
              </>
            ) : (
              <button
                type="button"
                className="kova-vendor-card__pill"
                onClick={() => {
                  setPendingAction(null);
                  setAuthError(null);
                  setAuthModalOpen(true);
                }}
              >
                Sign In
              </button>
            )}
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

          {/* 2. In-App Product Details, Vendor Identity, Direct Chat & Kova Payment */}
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

              {/* Vendor Identity inside Kova App */}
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
                  onClick={handleOpenChat}
                  className="kova-chat-vendor-btn"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>Chat with Vendor</span>
                </button>

                {effectiveAvailable ? (
                  <button
                    type="button"
                    onClick={handleOpenPayment}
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
                  onClick={handleCaptureDetails}
                  disabled={capturingQuick}
                >
                  <Camera size={15} aria-hidden="true" />
                  <span>
                    {capturingQuick ? "Capturing..." : "Capture Product Details"}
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
        initialCustomer={
          user
            ? {
                name: user.name,
                email: user.email,
                phone: user.phone,
              }
            : undefined
        }
      />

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

      {/* Inline In-App Authentication Modal (Preserves Exact Product Context) */}
      {authModalOpen && (
        <div
          className="kova-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to Kova"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="kova-share-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kova-share-modal__head">
              <div>
                <h2 className="kova-share-modal__title">Continue in Kova App</h2>
                <p className="kova-share-modal__sub">
                  Sign in to keep viewing {displayTitle} and{" "}
                  {pendingAction === "chat"
                    ? "chat with the vendor"
                    : "complete your payment"}
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="kova-sheet__close"
                aria-label="Close sign in dialog"
              >
                <X size={16} />
              </button>
            </div>

            <div className="app-auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authTab === "register"}
                className={`app-auth-tab ${
                  authTab === "register" ? "app-auth-tab--active" : ""
                }`}
                onClick={() => {
                  setAuthTab("register");
                  setAuthError(null);
                }}
              >
                Create Account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === "login"}
                className={`app-auth-tab ${
                  authTab === "login" ? "app-auth-tab--active" : ""
                }`}
                onClick={() => {
                  setAuthTab("login");
                  setAuthError(null);
                }}
              >
                Log In
              </button>
            </div>

            {authError && (
              <div className="kova-sheet-error" role="alert">
                <AlertCircle size={15} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleInlineAuth}>
              {authTab === "register" ? (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="inapp-reg-name">
                      Full Name
                    </label>
                    <input
                      id="inapp-reg-name"
                      type="text"
                      className="form-input"
                      placeholder="e.g. Chidinma Okafor"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="inapp-reg-email">
                      Email Address
                    </label>
                    <input
                      id="inapp-reg-email"
                      type="email"
                      className="form-input"
                      placeholder="e.g. chidinma@example.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="inapp-reg-phone">
                      Phone Number
                    </label>
                    <input
                      id="inapp-reg-phone"
                      type="tel"
                      className="form-input"
                      placeholder="e.g. 0803 123 4567"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      required
                    />
                  </div>
                </>
              ) : (
                <div className="form-group">
                  <label className="form-label" htmlFor="inapp-login-id">
                    Email Address or Phone Number
                  </label>
                  <input
                    id="inapp-login-id"
                    type="text"
                    className="form-input"
                    placeholder="e.g. chidinma@example.com"
                    value={authIdentifier}
                    onChange={(e) => setAuthIdentifier(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="inapp-auth-pass">
                  Password
                </label>
                <input
                  id="inapp-auth-pass"
                  type="password"
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="ref-make-payment-btn"
                disabled={authLoading}
              >
                {authLoading
                  ? "Signing in..."
                  : authTab === "register"
                  ? "Create Account & Continue"
                  : "Log In & Continue"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
