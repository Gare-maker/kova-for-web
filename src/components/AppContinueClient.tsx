"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Smartphone,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Download,
} from "lucide-react";
import type { Product, Vendor } from "@/lib/types";
import { formatBusinessName, formatListingTitle, formatNaira } from "@/lib/format";
import {
  buildAppStoreDeferredUrl,
  buildInAppProductUrl,
  buildNativeDeepLink,
  buildPlayStoreDeferredUrl,
  buildProductCanonicalUrl,
  buildProductPath,
  clearPendingDeepLinkClient,
  readPendingDeepLinkClient,
  savePendingDeepLinkClient,
} from "@/lib/deepLink";
import { KovaFooter } from "./KovaFooter";

interface AppContinueClientProps {
  product: Product | null;
  vendor: Vendor | null;
}

export function AppContinueClient({ product, vendor }: AppContinueClientProps) {
  const router = useRouter();
  const [authTab, setAuthTab] = useState<"register" | "login">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvedProductId, setResolvedProductId] = useState<string>(
    product?.id ?? ""
  );

  // Preserve exact productId across reloads, app store download, and authentication
  useEffect(() => {
    if (product && vendor) {
      setResolvedProductId(product.id);
      savePendingDeepLinkClient({
        productId: product.id,
        vendorUsername: vendor.username,
        productUrl: buildProductCanonicalUrl(product.id),
        createdAt: new Date().toISOString(),
      });
      return;
    }

    const stored = readPendingDeepLinkClient();
    if (stored?.productId) {
      setResolvedProductId(stored.productId);
      router.replace(
        `/app/continue?productId=${encodeURIComponent(stored.productId)}${
          stored.vendorUsername
            ? `&vendor=${encodeURIComponent(stored.vendorUsername)}`
            : ""
        }`
      );
    }
  }, [product, vendor, router]);

  const displayTitle = product ? formatListingTitle(product) : "";
  const vendorHandle = vendor ? formatBusinessName(vendor.fullName) : "@NoviMart";
  const backHref = product ? buildProductPath(product.id) : "/";

  const playStoreUrl = product
    ? buildPlayStoreDeferredUrl(product.id, vendor?.username)
    : "https://play.google.com/store/apps/details?id=com.kovamarketplace.app";
  const appStoreUrl = product
    ? buildAppStoreDeferredUrl(product.id, vendor?.username)
    : "https://apps.apple.com/app/kova-marketplace/id6504000001";
  const nativeDeepLink = product
    ? buildNativeDeepLink(product.id, vendor?.username)
    : "kova://home";

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const targetProductId =
        resolvedProductId || readPendingDeepLinkClient()?.productId || "";

      const payload =
        authTab === "register"
          ? {
              mode: "register",
              name: name.trim(),
              email: email.trim(),
              phone: phone.trim(),
              password,
              productId: targetProductId,
            }
          : {
              mode: "login",
              identifier: identifier.trim(),
              password,
              productId: targetProductId,
            };

      const res = await fetch("/api/app/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to sign in. Please check your details.");
        return;
      }

      clearPendingDeepLinkClient();
      const destination =
        data.redirectTo ||
        (targetProductId ? buildInAppProductUrl(targetProductId) : "/");
      router.replace(destination);
    } catch {
      setError("Network error while connecting to Kova. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="kova-subbar">
        <div className="container kova-subbar__inner">
          <Link href={backHref} prefetch={true} className="kova-subbar__left">
            <ArrowLeft size={16} />
            <span>{product ? "Back to Product" : "Back to Showroom"}</span>
          </Link>
          <img
            src="/brand/kova-logo-main.svg"
            alt="Kova"
            height={18}
            style={{ height: 18, width: "auto" }}
          />
        </div>
      </div>

      <main id="main" className="app-handoff-page">
        <div className="container app-handoff-shell">
          {/* Preserved Exact Product Context */}
          {product && vendor && (
            <div className="app-handoff-product-card">
              <img
                src={product.images[0] || "/listings/flat-exterior.jpg"}
                alt={displayTitle}
                className="app-handoff-product-card__img"
              />
              <div className="app-handoff-product-card__body">
                <div className="app-handoff-product-card__eyebrow">
                  Selected Product · Saved for Your Kova Session
                </div>
                <h1 className="app-handoff-product-card__title">
                  {displayTitle}
                </h1>
                <div className="app-handoff-product-card__meta">
                  <strong>
                    {formatNaira(product.price)}
                    {product.pricePeriod
                      ? ` / ${product.pricePeriod.replace(/^Per\s+/i, "")}`
                      : ""}
                  </strong>
                  <span>·</span>
                  <span>{vendorHandle}</span>
                </div>
              </div>
            </div>
          )}

          <div className="app-handoff-grid">
            {/* Column 1: Download Kova App (Deferred Deep Links to Stores & Native Launch) */}
            <section className="surface-card app-handoff-card">
              <div className="app-handoff-step">Step 1 · Get the Kova App</div>
              <h2 className="app-handoff-card__title">
                Download Kova App to Continue
              </h2>
              <p className="app-handoff-card__desc">
                Install Kova on your phone to chat directly with {vendorHandle},
                confirm product details, and complete secure payment. Your
                selected item link is preserved automatically.
              </p>

              <div className="app-store-links">
                <a
                  href={playStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-store-btn"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>Download on Google Play</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>

                <a
                  href={appStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-store-btn"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>Download on App Store</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>

                <a
                  href={nativeDeepLink}
                  className="app-store-btn app-store-btn--subtle"
                >
                  <Smartphone size={16} aria-hidden="true" />
                  <span>Already installed? Open Directly in Kova App</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              </div>

              {product && (
                <div className="app-handoff-deeplink-note">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>
                    Deep link preserved for <strong>{product.id}</strong> — no
                    need to search again after installation.
                  </span>
                </div>
              )}
            </section>

            {/* Column 2: Sign Up or Log In -> Auto-Redirect Directly to Exact Product */}
            <section className="surface-card app-handoff-card">
              <div className="app-handoff-step">
                Step 2 · Sign Up or Log In to Open Product
              </div>

              <div
                className="app-auth-tabs"
                role="tablist"
                aria-label="Kova account options"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === "register"}
                  className={`app-auth-tab ${
                    authTab === "register" ? "app-auth-tab--active" : ""
                  }`}
                  onClick={() => {
                    setAuthTab("register");
                    setError(null);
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
                    setError(null);
                  }}
                >
                  Log In
                </button>
              </div>

              <p className="app-handoff-card__desc">
                {authTab === "register"
                  ? "Create your Kova account and you'll be taken straight to this exact product to chat with the vendor and pay."
                  : "Log in with your Kova account to open this exact product immediately."}
              </p>

              {error && (
                <div className="kova-sheet-error" role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleAuthSubmit}>
                {authTab === "register" ? (
                  <>
                    <div className="form-group">
                      <label className="form-label" htmlFor="app-reg-name">
                        Full Name
                      </label>
                      <input
                        id="app-reg-name"
                        type="text"
                        className="form-input"
                        placeholder="e.g. Chidinma Okafor"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="app-reg-email">
                        Email Address
                      </label>
                      <input
                        id="app-reg-email"
                        type="email"
                        className="form-input"
                        placeholder="e.g. chidinma@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="app-reg-phone">
                        Phone Number
                      </label>
                      <input
                        id="app-reg-phone"
                        type="tel"
                        className="form-input"
                        placeholder="e.g. 0803 123 4567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </div>
                  </>
                ) : (
                  <div className="form-group">
                    <label className="form-label" htmlFor="app-login-id">
                      Email Address or Phone Number
                    </label>
                    <input
                      id="app-login-id"
                      type="text"
                      className="form-input"
                      placeholder="e.g. chidinma@example.com"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="app-auth-password">
                    Password
                  </label>
                  <input
                    id="app-auth-password"
                    type="password"
                    className="form-input"
                    placeholder="Minimum 6 characters"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="ref-make-payment-btn ref-make-payment-btn--hero"
                  disabled={loading}
                >
                  <span>
                    {loading
                      ? "Opening Your Product..."
                      : authTab === "register"
                      ? "Create Account & Open Product"
                      : "Log In & Open Product"}
                  </span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>

      <KovaFooter vendor={vendor} />
    </>
  );
}
