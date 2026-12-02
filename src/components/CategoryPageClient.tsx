"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, ShoppingBag, X } from "lucide-react";
import type { Vendor } from "@/lib/types";
import type { StorefrontProduct } from "./StorefrontClient";
import { formatBusinessName } from "@/lib/format";
import { filterShowroomProducts } from "@/lib/searchProducts";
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
  const [query, setQuery] = useState("");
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
    setQuery("");
    router.prefetch(homeHref);
    router.prefetch(searchHref);
  }, [router, homeHref, searchHref, categorySlug]);

  const trimmedQuery = query.trim();
  const visibleProducts = useMemo(() => {
    if (!trimmedQuery) return products;
    return filterShowroomProducts(products, trimmedQuery);
  }, [products, trimmedQuery]);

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
              {visibleProducts.length}{" "}
              {visibleProducts.length === 1 ? "listing" : "listings"} in{" "}
              {categoryName}
            </p>

            {/* Inline Category-Scoped Search */}
            {products.length > 0 && (
              <form
                role="search"
                onSubmit={(e) => e.preventDefault()}
                className="search-page__form category-inline-search"
              >
                <Search
                  size={16}
                  className="search-page__input-icon"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search in ${categoryName}...`}
                  aria-label={`Search in ${categoryName}`}
                  autoComplete="off"
                  className="search-page__input"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="search-page__clear"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </form>
            )}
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
          ) : visibleProducts.length === 0 ? (
            <div className="empty-state">
              <Search size={24} style={{ marginInline: "auto" }} />
              <h3>
                No products found for &ldquo;{trimmedQuery}&rdquo; in{" "}
                {categoryName}
              </h3>
              <p>Try a different keyword within {categoryName}.</p>
              <div style={{ marginTop: "0.85rem" }}>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => setQuery("")}
                >
                  Clear Search
                </button>
              </div>
            </div>
          ) : (
            <div className="ref-listing-grid">
              {visibleProducts.map((product) => (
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
