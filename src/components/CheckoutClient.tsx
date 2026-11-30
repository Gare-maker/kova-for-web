"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Lock,
  ShieldCheck,
  CreditCard,
  Building2,
  CheckCircle2,
  AlertCircle,
  Minus,
  Plus,
  Mail,
} from "lucide-react";
import type { Product, Vendor, Order, PaymentCategory } from "@/lib/types";
import { formatNaira, formatBusinessName, formatListingTitle } from "@/lib/format";
import { KovaFooter } from "./KovaFooter";

interface CheckoutClientProps {
  product: Product;
  vendor: Vendor;
  effectiveAvailable: boolean;
  effectiveRemaining: number;
}

export function CheckoutClient({
  product,
  vendor,
  effectiveAvailable,
  effectiveRemaining,
}: CheckoutClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const verifyRef = searchParams.get("verify");
  const displayName = formatBusinessName(vendor.fullName);
  const displayTitle = formatListingTitle(product);

  const isProperty =
    product.category.toLowerCase().includes("propert") ||
    product.category.toLowerCase().includes("apartment");

  const initialFee: "inspection" | "agent" =
    searchParams.get("feeType") === "agent" ? "agent" : "inspection";
  const initialQty = Math.min(
    Math.max(1, effectiveRemaining),
    Math.max(1, Number(searchParams.get("qty")) || 1)
  );

  // Mutually exclusive property payment option: Inspection Fee OR Agent Fee only
  const [propertyFeeType, setPropertyFeeType] = useState<"inspection" | "agent">(
    initialFee
  );
  const [quantity, setQuantity] = useState(initialQty);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [step, setStep] = useState<"form" | "review" | "paystack" | "verifying">(
    verifyRef ? "verifying" : "form"
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);
  const [paymentChannel, setPaymentChannel] = useState<
    "Paystack (Card)" | "Paystack (Bank Transfer)"
  >("Paystack (Card)");

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    router.prefetch(`/product/${product.id}`);
  }, [router, product.id]);

  useEffect(() => {
    if (!verifyRef) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference: verifyRef }),
        });
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.receiptUrl) {
          router.replace(data.receiptUrl);
        } else {
          setError(
            data.error ||
              "Your payment could not be completed. Please try again."
          );
          setStep("form");
        }
      } catch {
        if (active) {
          setError("We're confirming your payment. Please check back shortly.");
          setStep("form");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [verifyRef, router]);

  const inspectionAmount =
    product.inspectionFee && product.inspectionFee > 0
      ? product.inspectionFee
      : 10000;
  const agentAmount =
    product.agentFee && product.agentFee > 0 ? product.agentFee : 17000;

  const paymentCategory: PaymentCategory = isProperty
    ? propertyFeeType === "inspection"
      ? "property_inspection"
      : "property_agent"
    : "product";

  const activeQty = isProperty ? 1 : quantity;
  const selectedFeeAmount =
    propertyFeeType === "inspection" ? inspectionAmount : agentAmount;
  const totalPayable = isProperty
    ? selectedFeeAmount
    : product.price * activeQty;

  const paymentLabel = isProperty
    ? propertyFeeType === "inspection"
      ? "Inspection Fee"
      : "Agent Fee"
    : "Product Payment";

  const selectedPropertyDesc =
    propertyFeeType === "inspection"
      ? "One-time fee to schedule and confirm a physical inspection of this property."
      : "Property agent service fee for handling leasing and documentation.";

  const handleContinueToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !deliveryAddress.trim()
    ) {
      setError(
        "Please fill in your full name, email address, phone number, and delivery address."
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setStep("review");
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  };

  const handleProceedToPaystack = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          quantity: activeQty,
          paymentCategory,
          customer: {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
            deliveryAddress: deliveryAddress.trim(),
            deliveryNotes: deliveryNotes.trim() || undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to initialize payment.");
        return;
      }

      if (data.mode === "paystack_live" && data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }

      setPendingOrder(data.order);
      setStep("paystack");
    } catch {
      setError("Network error while initializing payment. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSimulatorPayment = async () => {
    if (!pendingOrder) return;
    setLoading(true);
    setError(null);
    setStep("verifying");
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: pendingOrder.transactionReference,
          paymentMethod: paymentChannel,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.receiptUrl) {
        setError(
          data.error || "Your payment could not be completed. Please try again."
        );
        setStep("paystack");
        return;
      }
      router.push(data.receiptUrl);
    } catch {
      setError("Your payment could not be completed. Please try again.");
      setStep("paystack");
    } finally {
      setLoading(false);
    }
  };

  const safeMax = Math.max(1, effectiveRemaining);

  const handleBack = () => {
    if (step === "paystack") {
      setStep("review");
      return;
    }
    if (step === "review") {
      setStep("form");
      return;
    }
    router.push(`/product/${product.id}`);
  };

  return (
    <>
      <main id="main" className="storefront-main">
        <div className="container">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.5rem",
              marginBottom: "0.25rem",
            }}
          >
            <h1
              className="display display--md"
              style={{ color: "var(--ink-strong)" }}
            >
              {step === "review" ? "Review Your Order" : "Checkout"}
            </h1>
            <button
              type="button"
              onClick={handleBack}
              className="btn btn--ghost btn--sm"
            >
              <ArrowLeft size={14} />
              {step === "form" ? "Back to Product" : "Back"}
            </button>
          </div>
          <p
            style={{
              color: "var(--muted)",
              fontSize: "0.82rem",
              marginTop: 0,
              marginBottom: "1.25rem",
            }}
          >
            {paymentLabel} · Sold by <strong>{displayName}</strong>
          </p>

          {!effectiveAvailable && !isProperty && step === "form" ? (
            <div className="empty-state">
              <AlertCircle
                size={32}
                color="var(--danger)"
                style={{ marginInline: "auto" }}
              />
              <h3>Sorry, this item is currently unavailable.</h3>
              <p>It may have just been purchased or reserved by another buyer.</p>
              <Link href="/" className="btn btn--brand btn--sm">
                Browse Other Listings
              </Link>
            </div>
          ) : (
            <div className="checkout-grid">
              <div className="surface-card">
                {error && (
                  <div className="kova-sheet-error" role="alert">
                    <AlertCircle size={14} />
                    <span>{error}</span>
                  </div>
                )}

                {step === "form" && (
                  <form onSubmit={handleContinueToReview}>
                    <h2
                      className="display display--sm"
                      style={{ marginBottom: "1.1rem" }}
                    >
                      1. {isProperty ? "Select Payment Option & Details" : "Delivery & Contact Details"}
                    </h2>

                    {isProperty ? (
                      <div className="kova-prop-options-wrap">
                        <div className="kova-prop-options-label">
                          Choose one payment option
                        </div>
                        <div
                          className="kova-prop-options-grid"
                          role="radiogroup"
                          aria-label="Property payment option"
                        >
                          <button
                            type="button"
                            role="radio"
                            aria-checked={propertyFeeType === "inspection"}
                            className={`kova-prop-option-card ${
                              propertyFeeType === "inspection"
                                ? "kova-prop-option-card--active"
                                : ""
                            }`}
                            onClick={() => setPropertyFeeType("inspection")}
                          >
                            <div className="kova-prop-option-card__top">
                              <span className="kova-prop-option-card__radio" aria-hidden="true" />
                              <span className="kova-prop-option-card__name">
                                Inspection Fee
                              </span>
                            </div>
                            <strong className="kova-prop-option-card__price">
                              {formatNaira(inspectionAmount)}
                            </strong>
                            <span className="kova-prop-option-card__hint">
                              Book a property visit
                            </span>
                          </button>

                          <button
                            type="button"
                            role="radio"
                            aria-checked={propertyFeeType === "agent"}
                            className={`kova-prop-option-card ${
                              propertyFeeType === "agent"
                                ? "kova-prop-option-card--active"
                                : ""
                            }`}
                            onClick={() => setPropertyFeeType("agent")}
                          >
                            <div className="kova-prop-option-card__top">
                              <span className="kova-prop-option-card__radio" aria-hidden="true" />
                              <span className="kova-prop-option-card__name">
                                Agent Fee
                              </span>
                            </div>
                            <strong className="kova-prop-option-card__price">
                              {formatNaira(agentAmount)}
                            </strong>
                            <span className="kova-prop-option-card__hint">
                              Agent service charge
                            </span>
                          </button>
                        </div>

                        <div className="kova-prop-breakdown">
                          <div className="kova-prop-breakdown__row kova-prop-breakdown__row--total" style={{ borderTop: "none", paddingTop: 0, marginTop: 0 }}>
                            <span>{paymentLabel}</span>
                            <strong>{formatNaira(selectedFeeAmount)}</strong>
                          </div>
                          <p className="kova-prop-breakdown__note">
                            {selectedPropertyDesc}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="kova-sheet-qty-row"
                        style={{ marginBottom: "1.1rem" }}
                      >
                        <div>
                          <div className="kova-sheet-qty-row__label">
                            Quantity
                          </div>
                          <div className="kova-sheet-qty-row__sub">
                            {formatNaira(product.price)} &times; {quantity} ={" "}
                            {formatNaira(totalPayable)}
                          </div>
                        </div>
                        <div className="kova-sheet-qty-ctrl">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity((q) => Math.max(1, q - 1))
                            }
                            disabled={quantity <= 1}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span>{quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity((q) => Math.min(safeMax, q + 1))
                            }
                            disabled={quantity >= safeMax}
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="form-group">
                      <label className="form-label" htmlFor="cust-name">
                        Full Name *
                      </label>
                      <input
                        id="cust-name"
                        className="form-input"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="cust-email">
                        Email Address *
                      </label>
                      <input
                        id="cust-email"
                        type="email"
                        className="form-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="cust-phone">
                        Phone Number *
                      </label>
                      <input
                        id="cust-phone"
                        type="tel"
                        className="form-input"
                        placeholder="0803 456 7890"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        autoComplete="tel"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="cust-address">
                        Delivery Address *
                      </label>
                      <input
                        id="cust-address"
                        className="form-input"
                        placeholder="Street address, area and city"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        autoComplete="street-address"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="cust-notes">
                        Delivery Notes (Optional)
                      </label>
                      <input
                        id="cust-notes"
                        className="form-input"
                        placeholder="Optional instructions or landmark"
                        value={deliveryNotes}
                        onChange={(e) => setDeliveryNotes(e.target.value)}
                      />
                    </div>

                    <div
                      className="kova-sheet-email-note"
                      style={{ marginBottom: "0.95rem" }}
                    >
                      <Mail size={13} aria-hidden="true" />
                      <span>
                        Review your details next before proceeding to Paystack.
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="ref-make-payment-btn"
                      style={{ marginTop: 0 }}
                    >
                      Pay {isProperty ? `${paymentLabel} · ` : ""}
                      {formatNaira(totalPayable)}
                    </button>
                  </form>
                )}

                {step === "review" && (
                  <div className="kova-review-panel">
                    <h2
                      className="display display--sm"
                      style={{ marginBottom: "0.2rem" }}
                    >
                      2. Confirm Your Details
                    </h2>
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "var(--muted)",
                        margin: "0 0 0.85rem",
                      }}
                    >
                      Please review your selected payment option and details
                      before proceeding to Paystack.
                    </p>

                    <div className="kova-review-section">
                      <div className="kova-review-heading">Payment Summary</div>
                      <div className="kova-review-rows">
                        <div className="kova-review-row">
                          <span>Listing</span>
                          <strong>{displayTitle}</strong>
                        </div>
                        {isProperty ? (
                          <div className="kova-review-row">
                            <span>Selected Option</span>
                            <strong>{paymentLabel}</strong>
                          </div>
                        ) : (
                          <>
                            <div className="kova-review-row">
                              <span>Unit Price</span>
                              <strong>{formatNaira(product.price)}</strong>
                            </div>
                            <div className="kova-review-row">
                              <span>Quantity</span>
                              <strong>{activeQty}</strong>
                            </div>
                          </>
                        )}
                        <div className="kova-review-row kova-review-row--total">
                          <span>Total Amount</span>
                          <strong>{formatNaira(totalPayable)}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="kova-review-section">
                      <div className="kova-review-heading">
                        Customer &amp; Delivery Details
                      </div>
                      <div className="kova-review-rows">
                        <div className="kova-review-row">
                          <span>Full Name</span>
                          <strong>{name.trim()}</strong>
                        </div>
                        <div className="kova-review-row">
                          <span>Phone Number</span>
                          <strong>{phone.trim()}</strong>
                        </div>
                        <div className="kova-review-row">
                          <span>Email Address</span>
                          <strong>{email.trim()}</strong>
                        </div>
                        <div className="kova-review-row">
                          <span>Delivery Address</span>
                          <strong>{deliveryAddress.trim()}</strong>
                        </div>
                        {deliveryNotes.trim() && (
                          <div className="kova-review-row">
                            <span>Delivery Notes</span>
                            <strong>{deliveryNotes.trim()}</strong>
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      className="kova-sheet__footer-row"
                      style={{ marginTop: "0.5rem" }}
                    >
                      <button
                        type="button"
                        className="btn btn--outline"
                        onClick={() => setStep("form")}
                        disabled={loading}
                      >
                        Edit Details
                      </button>
                      <button
                        type="button"
                        className="btn btn--brand"
                        style={{ flex: 1, minHeight: "2.8rem", borderRadius: 12 }}
                        onClick={handleProceedToPaystack}
                        disabled={loading}
                      >
                        <Lock size={15} />
                        {loading
                          ? "Connecting to Paystack..."
                          : "Proceed to Payment"}
                      </button>
                    </div>
                  </div>
                )}

                {step === "paystack" && pendingOrder && (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingBottom: "0.9rem",
                        borderBottom: "1px solid var(--line)",
                        marginBottom: "1.1rem",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: "0.75rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            color: "var(--muted)",
                            fontWeight: 600,
                          }}
                        >
                          {pendingOrder.paymentLabel}
                        </div>
                        <div
                          className="display display--sm"
                          style={{ color: "var(--brand-dark)" }}
                        >
                          {formatNaira(pendingOrder.totalPaid)}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          background: "var(--brand-soft)",
                          color: "var(--forest)",
                          padding: "0.3rem 0.65rem",
                          borderRadius: 999,
                          fontWeight: 600,
                        }}
                      >
                        Ref: {pendingOrder.transactionReference}
                      </span>
                    </div>

                    <p
                      style={{
                        fontSize: "0.86rem",
                        color: "var(--muted)",
                        marginTop: 0,
                      }}
                    >
                      Select a payment channel to complete your verified
                      Paystack transaction:
                    </p>

                    <div
                      className="kova-sheet-channels"
                      style={{ marginBottom: "1.1rem" }}
                    >
                      <button
                        type="button"
                        onClick={() => setPaymentChannel("Paystack (Card)")}
                        className={`kova-sheet-channel ${
                          paymentChannel === "Paystack (Card)"
                            ? "kova-sheet-channel--active"
                            : ""
                        }`}
                      >
                        <CreditCard size={16} />
                        <span>Debit Card</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPaymentChannel("Paystack (Bank Transfer)")
                        }
                        className={`kova-sheet-channel ${
                          paymentChannel === "Paystack (Bank Transfer)"
                            ? "kova-sheet-channel--active"
                            : ""
                        }`}
                      >
                        <Building2 size={16} />
                        <span>Bank Transfer</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn--brand"
                      style={{ width: "100%", minHeight: "2.8rem", borderRadius: 12 }}
                      onClick={handleConfirmSimulatorPayment}
                      disabled={loading}
                    >
                      <CheckCircle2 size={16} />
                      {loading
                        ? "Verifying with Paystack..."
                        : `Authorize & Pay ${formatNaira(
                            pendingOrder.totalPaid
                          )}`}
                    </button>
                  </div>
                )}

                {step === "verifying" && (
                  <div style={{ textAlign: "center", padding: "2rem 1rem" }}>
                    <h2 className="display display--sm">
                      Confirming your payment...
                    </h2>
                    <p style={{ color: "var(--muted)" }}>
                      We&apos;re verifying your transaction with Paystack and
                      sending your receipt.
                    </p>
                    <div
                      className="shimmer"
                      style={{
                        height: 6,
                        width: 200,
                        borderRadius: 999,
                        margin: "1.2rem auto 0",
                      }}
                    />
                  </div>
                )}
              </div>

              <aside className="surface-card">
                <h2
                  className="display display--sm"
                  style={{ marginBottom: "1rem" }}
                >
                  Order Summary
                </h2>

                <div
                  style={{
                    display: "flex",
                    gap: "0.85rem",
                    alignItems: "center",
                    paddingBottom: "0.9rem",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <img
                    src={product.images[0] || "/listings/smartphone.jpg"}
                    alt={displayTitle}
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 12,
                      objectFit: "cover",
                      background: "var(--paper-deep)",
                    }}
                  />
                  <div>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.86rem",
                        color: "var(--ink-strong)",
                        lineHeight: 1.32,
                      }}
                    >
                      {displayTitle}
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--brand-dark)",
                        fontWeight: 600,
                      }}
                    >
                      {paymentLabel}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--muted)" }}>
                      Sold by {displayName}
                    </div>
                    {!isProperty && (
                      <div style={{ fontSize: "0.76rem", fontWeight: 600 }}>
                        Qty: {activeQty}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.45rem",
                    paddingBlock: "0.85rem",
                    borderBottom: "1px solid var(--line)",
                    fontSize: "0.82rem",
                  }}
                >
                  {isProperty ? (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <span style={{ color: "var(--muted)" }}>
                        {paymentLabel}
                      </span>
                      <strong>{formatNaira(selectedFeeAmount)}</strong>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <span style={{ color: "var(--muted)" }}>
                        Unit Price ({activeQty} &times;{" "}
                        {formatNaira(product.price)})
                      </span>
                      <strong>{formatNaira(totalPayable)}</strong>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingTop: "0.85rem",
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>
                    Total Payable
                  </span>
                  <span
                    className="display display--sm"
                    style={{ color: "var(--brand-dark)" }}
                  >
                    {formatNaira(totalPayable)}
                  </span>
                </div>

                <p
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    fontSize: "0.74rem",
                    color: "var(--muted)",
                    marginTop: "0.9rem",
                    marginBottom: 0,
                  }}
                >
                  <ShieldCheck size={14} color="var(--brand)" />
                  Server-verified Paystack payment with instant PDF receipt.
                </p>
              </aside>
            </div>
          )}
        </div>
      </main>

      <KovaFooter vendor={vendor} />
    </>
  );
}
