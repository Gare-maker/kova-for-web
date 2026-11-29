"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Search, X } from "lucide-react";
import type { Vendor } from "@/lib/types";
import type { StorefrontProduct } from "./StorefrontClient";
import { filterShowroomProducts } from "@/lib/searchProducts";
import { formatBusinessName } from "@/lib/format";
import { ListingCard } from "./ListingCard";
import { KovaFooter } from "./KovaFooter";

interface SearchPageClientProps {
  vendor: Vendor;
  products: StorefrontProduct[];
  storeParam?: string | null;
}

export function SearchPageClient({
  vendor,
  products,
  storeParam,
}: SearchPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const didMountRef = useRef(false);

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const displayName = formatBusinessName(vendor.fullName);

  const fallbackHref =
    storeParam && storeParam.toLowerCase() !== "novimart"
      ? `/store/${encodeURIComponent(vendor.username)}`
      : "/";

  useEffect(() => {
    inputRef.current?.focus();
    router.prefetch(fallbackHref);
  }, [router, fallbackHref]);

  // Keep URL query synced cleanly
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (storeParam) params.set("store", storeParam);
      if (query.trim()) params.set("q", query.trim());
      const qs = params.toString();
      const nextUrl = qs ? `/search?${qs}` : "/search";
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.replaceState(window.history.state, "", nextUrl);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, storeParam]);

  const trimmedQuery = query.trim();

  const filteredProducts = useMemo(() => {
    if (!trimmedQuery) return [];
    return filterShowroomProducts(products, trimmedQuery);
  }, [products, trimmedQuery]);

  const handleBack = () => {
    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      document.referrer &&
      new URL(document.referrer).origin === window.location.origin
    ) {
      router.back();
      return;
    }
    router.push(fallbackHref);
  };

  const itemQueryString = trimmedQuery
    ? `?from=search&q=${encodeURIComponent(trimmedQuery)}`
    : "?from=search";

  return (
    <>
      <main id="main" className="search-page">
        {/* Clean Minimal Sticky Search Header with Back Button */}
        <div className="search-page__bar">
          <div className="container search-page__bar-inner">
            <button
              type="button"
              onClick={handleBack}
              className="search-page__back"
              aria-label="Go back"
            >
              <ArrowLeft size={20} strokeWidth={1.9} />
            </button>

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
                      handleBack();
                    }
                  }
                }}
                placeholder={`Search products in ${displayName}...`}
                aria-label={`Search products in ${displayName}`}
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

        {/* Minimal Search Results Area (No Category Lists or Category Browsing) */}
        <section className="container search-page__content">
          {!trimmedQuery ? (
            <div className="search-page__prompt">
              <div className="search-page__prompt-icon" aria-hidden="true">
                <Search size={22} strokeWidth={1.8} />
              </div>
              <h1 className="search-page__prompt-title">Search {displayName}</h1>
              <p className="search-page__prompt-desc">
                Type a product name or keyword above to find matching items.
              </p>
            </div>
          ) : (
            <>
              <div className="search-page__meta" role="status" aria-live="polite">
                <span>
                  Showing <strong>{filteredProducts.length}</strong>{" "}
                  {filteredProducts.length === 1 ? "result" : "results"} for
                  &ldquo;{trimmedQuery}&rdquo;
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
                  <h3>No products found for &ldquo;{trimmedQuery}&rdquo;</h3>
                  <p>Try a different keyword or check your spelling.</p>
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
