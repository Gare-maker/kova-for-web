"use client";

import React from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import type { StorefrontProduct } from "./StorefrontClient";
import { formatNaira } from "@/lib/format";

interface ListingCardProps {
  product: StorefrontProduct;
  href: string;
}

export function ListingCard({ product, href }: ListingCardProps) {
  const isProp =
    product.category.toLowerCase().includes("propert") ||
    product.category.toLowerCase().includes("apartment");

  return (
    <Link href={href} className="ref-listing-card">
      <div className="ref-listing-card__media">
        <img
          src={product.images[0] || "/listings/smartphone.jpg"}
          alt={product.name}
          loading="lazy"
          decoding="async"
        />
        {isProp ? (
          <span className="kova-prop-badge">Property</span>
        ) : (
          <span className="kova-cond-badge">{product.condition}</span>
        )}
        {product.isVideo && (
          <>
            <span className="ref-video-play-dot" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="ref-video-pill" aria-label="Video listing">
              <svg
                width="9"
                height="9"
                viewBox="0 0 24 24"
                fill="#fff"
                aria-hidden="true"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
              Video
            </span>
          </>
        )}
        {!product.effectiveAvailable && (
          <span className="ref-sold-tag">Unavailable</span>
        )}
      </div>

      <div className="ref-listing-card__meta">
        <h2 className="ref-listing-card__title" title={product.name}>
          {product.name}
        </h2>
        <div className="ref-listing-card__price">
          {formatNaira(product.price)}
          {product.pricePeriod ? (
            <span className="ref-listing-card__period">
              {" "}
              / {product.pricePeriod.replace(/^Per\s+/i, "")}
            </span>
          ) : null}
        </div>
        {isProp ? (
          <div className="ref-listing-card__prop-loc">
            <MapPin size={11} aria-hidden="true" />
            <span>{product.location}</span>
          </div>
        ) : (
          <p className="ref-listing-card__desc">{product.description}</p>
        )}
      </div>
    </Link>
  );
}

