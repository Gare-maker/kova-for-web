"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, ShoppingBag } from "lucide-react";
import type { Vendor } from "@/lib/types";
import type { StorefrontProduct } from "./StorefrontClient";
import { formatBusinessName } from "@/lib/format";
import { ListingCard } from "./ListingCard";
import { KovaFooter } from "./KovaFooter";

interface CategoryPageClientProps {
  vendor: Vendor;
  categoryName: string;
  categorySlug: string;
  products: StorefrontProduct[];
  storeParam?: string | null;
}

export function CategoryPageClient({
  vendor,
  categoryName,
  categorySlug,
  products,
  storeParam,
}: CategoryPageClientProps) {
  const router = useRouter();
  const displayName = formatBusinessName(vendor.fullName);

  const isDefaultStore =
    !storeParam || storeParam.toLowerCase() === "novimart";
  const homeHref = isDefaultStore
    ? "/"
    : `/store/${encodeURIComponent(vendor.username)}`;
  const searchQuery = new URLSearchParams();
  searchQuery.set("category", categorySlug);
  if (!isDefaultStore) {
    searchQuery.set("store", vendor.username);
  }
  const searchHref = `/search?${searchQuery.toString()}`;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    router.prefetch(homeHref);
    router.prefetch(searchHref);
  }, [router, homeHref, searchHref, categorySlug]);

  const itemQuery = `?from=category&category=${encodeURIComponent(
    categorySlug
  )}${isDefaultStore ? "" : `&store=${encodeURIComponent(vendor.username)}`}`;

  return (
    <>
      <div className="category-page__bar">
        <div className="container category-page__bar-inner">
          <Link
            href={homeHref}
            prefetch={true}
            className="category-page__back"
            aria-label="Back to homepage"
          >
            <span className="category-page__back-icon" aria-hidden="true">
              <ArrowLeft size={18} strokeWidth={2} />
            </span>
            <span>Back</span>
          </Link>

          <div className="category-page__bar-right">
            <span className="kova-subbar__vendor">{displayName}</span>
            <Link
              href={searchHref}
              prefetch={true}
              className="category-page__search-link"
              aria-label={`Search in ${categoryName}`}
              title={`Search in ${categoryName}`}
            >
              <Search size={19} strokeWidth={1.85} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <main id="main" className="category-page">
        <section className="container category-page__content">
          <header className="category-page__header">
            <h1 className="category-page__title">{categoryName}</h1>
            <p className="category-page__subtitle">
              {products.length} {products.length === 1 ? "listing" : "listings"}{" "}
              in {categoryName}
            </p>
          </header>

          {products.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={26} style={{ marginInline: "auto" }} />
              <h3>No listings found in {categoryName}</h3>
              <p>
                This category currently has no available items. Browse all
                categories on the homepage.
              </p>
              <div style={{ marginTop: "1rem" }}>
                <Link href={homeHref} className="btn btn--brand btn--sm">
                  Back to Homepage
                </Link>
              </div>
            </div>
          ) : (
            <div className="ref-listing-grid">
              {products.map((product) => (
                <ListingCard
                  key={product.id}
                  product={product}
                  href={`/product/${product.id}${itemQuery}`}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <KovaFooter vendor={vendor} />
    </>
  );
}
