"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Search, X } from "lucide-react";
import type { Vendor } from "@/lib/types";
import type { StorefrontProduct } from "./StorefrontClient";
import { filterShowroomProducts } from "@/lib/searchProducts";
import {
  formatCategoryNameFromSlug,
  getListingDisplayCategory,
  isAgentProfile,
  slugifyCategory,
} from "@/lib/categories";
import { formatBusinessName } from "@/lib/format";
import { ListingCard } from "./ListingCard";
import { KovaFooter } from "./KovaFooter";

interface SearchPageClientProps {
  vendor: Vendor;
  products: StorefrontProduct[];
  storeParam?: string | null;
  activeCategorySlug?: string | null;
  activeCategoryName?: string | null;
}

export function SearchPageClient({
  vendor,
  products,
  storeParam,
  activeCategorySlug,
  activeCategoryName,
}: SearchPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const didMountRef = useRef(false);

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const displayName = formatBusinessName(vendor.fullName);

  const urlCategoryParam = searchParams.get("category");
  const categorySlug =
    activeCategorySlug ??
    (urlCategoryParam ? slugifyCategory(urlCategoryParam) : null);
  const categoryName =
    activeCategoryName ??
    (categorySlug ? formatCategoryNameFromSlug(categorySlug) : null);

  const isDefaultStore =
    !storeParam || storeParam.toLowerCase() === "novimart";
  const homeHref = isDefaultStore
    ? "/"
    : `/store/${encodeURIComponent(vendor.username)}`;
  const backHref = categorySlug
    ? `/category/${encodeURIComponent(categorySlug)}${
        isDefaultStore ? "" : `?store=${encodeURIComponent(vendor.username)}`
      }`
    : homeHref;

  useEffect(() => {
    inputRef.current?.focus();
    router.prefetch(backHref);
  }, [router, backHref]);

  // Keep URL query synced cleanly while ALWAYS preserving active category context
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (storeParam) params.set("store", storeParam);
      if (categorySlug) params.set("category", categorySlug);
      if (query.trim()) params.set("q", query.trim());
      const qs = params.toString();
      const nextUrl = qs ? `/search?${qs}` : "/search";
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.replaceState(window.history.state, "", nextUrl);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, storeParam, categorySlug]);

  const trimmedQuery = query.trim();

  // Strictly restrict searchable items to the active category (product or bedroom category)
  const agentProfile = useMemo(
    () => isAgentProfile(vendor, products),
    [vendor, products]
  );

  const categoryScopedProducts = useMemo(() => {
    if (!categorySlug) return products;
    return products.filter(
      (product) =>
        slugifyCategory(getListingDisplayCategory(product, agentProfile)) ===
        categorySlug
    );
  }, [products, categorySlug, agentProfile]);

  const filteredProducts = useMemo(() => {
    if (!trimmedQuery) return [];
    return filterShowroomProducts(categoryScopedProducts, trimmedQuery);
  }, [categoryScopedProducts, trimmedQuery]);

  const itemQueryString = useMemo(() => {
    const params = new URLSearchParams();
    if (categorySlug) {
      params.set("from", "category");
      params.set("category", categorySlug);
    } else {
      params.set("from", "search");
    }
    if (trimmedQuery) params.set("q", trimmedQuery);
    if (!isDefaultStore) params.set("store", vendor.username);
    return `?${params.toString()}`;
  }, [categorySlug, trimmedQuery, isDefaultStore, vendor.username]);

  const searchPlaceholder = categoryName
    ? `Search in ${categoryName}...`
    : `Search products in ${displayName}...`;

  return (
    <>
      <main id="main" className="search-page">
        {/* Clean Minimal Sticky Search Header with Context-Preserving Back Button */}
        <div className="search-page__bar">
          <div className="container search-page__bar-inner">
            <Link
              href={backHref}
              prefetch={true}
              className="search-page__back"
              aria-label={
                categoryName ? `Back to ${categoryName}` : "Back to homepage"
              }
            >
              <ArrowLeft size={20} strokeWidth={1.9} />
            </Link>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                inputRef.current?.blur();
              }}
              className="search-page__form"
            >
              <Search
                size={17}
                className="search-page__input-icon"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    if (query) {
                      setQuery("");
                    } else {
                      router.push(backHref);
                    }
                  }
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                autoComplete="off"
                enterKeyHint="search"
                className="search-page__input"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="search-page__clear"
                  aria-label="Clear search query"
                >
                  <X size={15} />
                </button>
              )}
            </form>
          </div>
        </div>

        {/* Minimal Search Results Area (Scoped Strictly to Active Category when Set) */}
        <section className="container search-page__content">
          {!trimmedQuery ? (
            <div className="search-page__prompt">
              <div className="search-page__prompt-icon" aria-hidden="true">
                <Search size={22} strokeWidth={1.8} />
              </div>
              <h1 className="search-page__prompt-title">
                {categoryName ? `Search ${categoryName}` : `Search ${displayName}`}
              </h1>
              <p className="search-page__prompt-desc">
                {categoryName
                  ? `Type a product name or keyword above to search within ${categoryName}.`
                  : "Type a product name or keyword above to find matching items."}
              </p>
            </div>
          ) : (
            <>
              <div className="search-page__meta" role="status" aria-live="polite">
                <span>
                  Showing <strong>{filteredProducts.length}</strong>{" "}
                  {filteredProducts.length === 1 ? "result" : "results"}
                  {categoryName ? (
                    <>
                      {" "}
                      in <strong>{categoryName}</strong>
                    </>
                  ) : null}{" "}
                  for &ldquo;{trimmedQuery}&rdquo;
                </span>
                <button
                  type="button"
                  className="ref-search-status__clear"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                >
                  Clear
                </button>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <Search size={24} style={{ marginInline: "auto" }} />
                  <h3>
                    No products found for &ldquo;{trimmedQuery}&rdquo;
                    {categoryName ? ` in ${categoryName}` : ""}
                  </h3>
                  <p>
                    {categoryName
                      ? `Try a different keyword within ${categoryName}.`
                      : "Try a different keyword or check your spelling."}
                  </p>
                </div>
              ) : (
                <div className="ref-listing-grid">
                  {filteredProducts.map((product) => (
                    <ListingCard
                      key={product.id}
                      product={product}
                      href={`/product/${product.id}${itemQueryString}`}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <KovaFooter vendor={vendor} />
    </>
  );
}
