"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag } from "lucide-react";
import type { Vendor, Product } from "@/lib/types";
import { getInitials } from "@/lib/format";
import { KovaFooter } from "./KovaFooter";
import { ListingCard } from "./ListingCard";
import { RateVendorModal } from "./RateVendorModal";
import { UserProfileModal } from "./UserProfileModal";

export interface StorefrontProduct extends Product {
  effectiveAvailable: boolean;
  effectiveRemaining: number;
}

interface StorefrontClientProps {
  vendor: Vendor;
  products: StorefrontProduct[];
  basePath?: string;
}

function VerifiedSeal({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Verified"
    >
      <path
        d="M12 1.75l2.37 1.72 2.9-.31 1.18 2.68 2.68 1.18-.31 2.9L22.25 12l-1.72 2.37.31 2.9-2.68 1.18-1.18 2.68-2.9-.31L12 22.25l-2.37-1.72-2.9.31-1.18-2.68-2.68-1.18.31-2.9L1.75 12l1.72-2.37-.31-2.9 2.68-1.18 1.18-2.68 2.9.31L12 1.75z"
        fill="#1D9BF0"
        stroke="#FFFFFF"
        strokeWidth="1.5"
      />
      <path
        d="M8.6 12.2l2.2 2.2 4.6-4.8"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StorefrontClient({
  vendor,
  products,
  basePath,
}: StorefrontClientProps) {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);
  const [liveRating, setLiveRating] = useState(vendor.rating);
  const [liveRatingCount, setLiveRatingCount] = useState(
    vendor.ratingCount ?? 120
  );

  const isDefaultStore =
    basePath === "/" || vendor.username.toLowerCase() === "zarablue";
  const searchHref = isDefaultStore
    ? "/search"
    : `/search?store=${encodeURIComponent(vendor.username)}`;

  useEffect(() => {
    router.prefetch(searchHref);
  }, [router, searchHref]);

  return (
    <>
      <main id="main" className="ref-storefront">
        {/* Clean Minimal Profile Section (No Green Background / No Background Image) */}
        <section className="showroom-profile-minimal" aria-label="Business profile">
          <div className="container">
            {/* Icon-Only Search Action positioned top-right, immediately before the profile picture */}
            <div className="showroom-topbar-row">
              <Link
                href={searchHref}
                prefetch={true}
                className="showroom-search-icon-link"
                aria-label="Search listings"
                title="Search listings"
              >
                <Search size={21} strokeWidth={1.85} aria-hidden="true" />
              </Link>
            </div>

            <div className="showroom-profile__inner">
              <button
                type="button"
                className="showroom-profile__trigger"
                onClick={() => setProfileOpen(true)}
                title="View business profile details"
              >
                <div className="showroom-avatar showroom-avatar--minimal">
                  <div className="showroom-avatar__ring showroom-avatar__ring--minimal">
                    {vendor.avatarUrl ? (
                      <img src={vendor.avatarUrl} alt={vendor.fullName} />
                    ) : (
                      getInitials(vendor.fullName)
                    )}
                  </div>
                  {vendor.verificationStatus === "verified" && (
                    <span className="showroom-avatar__seal">
                      <VerifiedSeal size={20} />
                    </span>
                  )}
                </div>

                <h1 className="showroom-profile__name showroom-profile__name--minimal">
                  {vendor.fullName}
                </h1>
                <p className="showroom-profile__category showroom-profile__category--minimal">
                  {vendor.categoryBadge || vendor.role}
                </p>
              </button>
            </div>

            {/* Subtle Short Decorative Divider with Centered Ornament & Fading Edges */}
            <div className="showroom-divider" aria-hidden="true">
              <span className="showroom-divider__line showroom-divider__line--left" />
              <span className="showroom-divider__ornament">
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                  <path
                    d="M6 0.8L7.45 4.55L11.2 6L7.45 7.45L6 11.2L4.55 7.45L0.8 6L4.55 4.55L6 0.8Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <span className="showroom-divider__line showroom-divider__line--right" />
            </div>
          </div>
        </section>

        {/* Clean Borderless Product & Property Listing Grid */}
        <section className="container ref-listings-section ref-listings-section--minimal">
          {products.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={26} style={{ marginInline: "auto" }} />
              <h3>This Showroom has no listings yet.</h3>
              <p>Check back soon for new products and properties.</p>
            </div>
          ) : (
            <div className="ref-listing-grid">
              {products.map((product) => (
                <ListingCard
                  key={product.id}
                  product={product}
                  href={`/product/${product.id}`}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <KovaFooter vendor={vendor} />

      <UserProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        vendor={vendor}
        rating={liveRating}
        listingsCount={vendor.stats.posts}
        onRateUser={() => setRateOpen(true)}
      />

      <RateVendorModal
        open={rateOpen}
        onClose={() => setRateOpen(false)}
        vendor={vendor}
        currentRating={liveRating}
        currentRatingCount={liveRatingCount}
        onRated={(nextRating, nextCount) => {
          setLiveRating(nextRating);
          setLiveRatingCount(nextCount);
        }}
      />
    </>
  );
}
