"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Copy,
  Check,
  Camera,
  Share2,
  MessageSquare,
  Link2,
} from "lucide-react";
import type { Product, Vendor } from "@/lib/types";
import { formatBusinessName, formatListingTitle, formatNaira } from "@/lib/format";
import { buildProductCanonicalUrl } from "@/lib/deepLink";
import {
  captureProductSnapshot,
  shareCapturedProductOnWhatsApp,
  WHATSAPP_SHARE_MESSAGE,
} from "@/lib/captureProductSnapshot";
import { getListingDisplayCategory, isAgentProfile } from "@/lib/categories";
import type { SavedCaptureState } from "./CaptureFeedbackModal";

interface ShareProductModalProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  vendor: Vendor;
  onCaptured?: (saved: SavedCaptureState) => void;
}

export function ShareProductModal({
  open,
  onClose,
  product,
  vendor,
  onCaptured,
}: ShareProductModalProps) {
  const [productUrl, setProductUrl] = useState(() =>
    buildProductCanonicalUrl(product.id)
  );
  const [copiedType, setCopiedType] = useState<"link" | "details" | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [sharingWhatsApp, setSharingWhatsApp] = useState(false);
  const [capturedDone, setCapturedDone] = useState(false);

  const displayTitle = formatListingTitle(product);
  const vendorHandle = formatBusinessName(vendor.fullName);
  const priceLabel = `${formatNaira(product.price)}${
    product.pricePeriod
      ? ` / ${product.pricePeriod.replace(/^Per\s+/i, "")}`
      : ""
  }`;

  useEffect(() => {
    if (!open) return;
    setProductUrl(buildProductCanonicalUrl(product.id));
    setCopiedType(null);
    setCapturedDone(false);
  }, [open, product.id]);

  if (!open) return null;

  const vendorShareSummary = [
    `Hello ${vendorHandle}, I'm interested in this listing on Kova:`,
    `• Item: ${displayTitle}`,
    `• Price: ${priceLabel}`,
    `• Link: ${productUrl}`,
  ].join("\n");

  const copyText = async (value: string, type: "link" | "details") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2200);
    }
  };

  const handleCaptureSnapshot = async () => {
    setCapturing(true);
    try {
      const result = await captureProductSnapshot({
        product,
        vendor,
        productUrl,
      });
      if (result.ok && result.dataUrl && result.fileName) {
        setCapturedDone(true);
        onCaptured?.({
          dataUrl: result.dataUrl,
          fileName: result.fileName,
          capturedMediaSrc: result.capturedMediaSrc,
          product,
          vendor,
          displayCategory: getListingDisplayCategory(
            product,
            isAgentProfile(vendor)
          ),
          productUrl,
        });
        setTimeout(() => setCapturedDone(false), 2600);
      }
    } finally {
      setCapturing(false);
    }
  };

  const handleShareWhatsApp = async () => {
    setSharingWhatsApp(true);
    try {
      const result = await captureProductSnapshot({
        product,
        vendor,
        productUrl,
      });
      if (result.ok && result.dataUrl && result.fileName) {
        await shareCapturedProductOnWhatsApp({
          dataUrl: result.dataUrl,
          fileName: result.fileName,
        });
      }
    } finally {
      setSharingWhatsApp(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${displayTitle} · ${vendorHandle}`,
          text: `${displayTitle} (${priceLabel}) from ${vendorHandle}`,
          url: productUrl,
        });
        return;
      } catch {
        // User dismissed native sheet
      }
    }
    await copyText(productUrl, "link");
  };

  return (
    <div
      className="kova-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Share or capture product details"
      onClick={onClose}
    >
      <div
        className="kova-share-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kova-share-modal__head">
          <div>
            <h2 className="kova-share-modal__title">Share Product Details</h2>
            <p className="kova-share-modal__sub">
              Send this exact product reference or snapshot to {vendorHandle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="kova-sheet__close"
            aria-label="Close share modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Exact Product Preview Card */}
        <div className="kova-share-preview">
          <img
            src={product.images[0] || "/listings/flat-exterior.jpg"}
            alt={displayTitle}
            className="kova-share-preview__img"
          />
          <div className="kova-share-preview__info">
            <div className="kova-share-preview__name">{displayTitle}</div>
            <div className="kova-share-preview__price">{priceLabel}</div>
            <div className="kova-share-preview__meta">
              {vendorHandle} · {product.location}
            </div>
          </div>
        </div>

        {/* Unique Product Link Box */}
        <div className="kova-share-link-box">
          <Link2 size={14} aria-hidden="true" />
          <input
            type="text"
            readOnly
            value={productUrl}
            aria-label="Unique product link"
            className="kova-share-link-input"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            className="kova-share-copy-pill"
            onClick={() => copyText(productUrl, "link")}
          >
            {copiedType === "link" ? (
              <>
                <Check size={13} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        {/* Share & Capture Action Grid */}
        <div className="kova-share-actions">
          <button
            type="button"
            className="kova-share-action-btn"
            onClick={handleCaptureSnapshot}
            disabled={capturing}
          >
            {capturedDone ? <Check size={16} /> : <Camera size={16} />}
            <span>
              {capturing
                ? "Capturing..."
                : capturedDone
                ? "Details Captured"
                : "Capture Details"}
            </span>
          </button>

          <button
            type="button"
            className="kova-share-action-btn"
            onClick={() => copyText(vendorShareSummary, "details")}
          >
            {copiedType === "details" ? <Check size={16} /> : <Copy size={16} />}
            <span>
              {copiedType === "details"
                ? "Product Reference Copied"
                : "Copy Product Details for Vendor"}
            </span>
          </button>

          <div className="kova-share-actions__row">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              disabled={sharingWhatsApp}
              className="kova-share-action-btn"
              data-whatsapp-message={WHATSAPP_SHARE_MESSAGE}
            >
              <MessageSquare size={15} />
              <span>
                {sharingWhatsApp ? "Opening WhatsApp..." : "Share via WhatsApp"}
              </span>
            </button>

            <button
              type="button"
              className="kova-share-action-btn"
              onClick={handleNativeShare}
            >
              <Share2 size={15} />
              <span>More Options</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
