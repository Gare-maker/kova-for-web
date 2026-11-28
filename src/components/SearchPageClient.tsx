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
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const displayName = formatBusinessName(vendor.fullName);

  const fallbackHref =
    storeParam && storeParam.toLowerCase() !== "zarablue"
      ? `/store/${encodeURIComponent(vendor.username)}`
      : "/";

  useEffect(() => {
    inputRef.current?.focus();
    router.prefetch(fallbackHref);
  }, [router, fallbackHref]);

  // Keep URL query synced smoothly without history stack clutter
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

  const categories = useMemo(() => {
    const unique = new Set<string>();
    for (const p of products) {
      if (p.category) unique.add(p.category);
    }
    return ["All", ...Array.from(unique)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const byQuery = filterShowroomProducts(products, query);
    if (selectedCategory === "All") return byQuery;
    return byQuery.filter((p) => p.category === selectedCategory);
  }, [products, query, selectedCategory]);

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

  const trimmedQuery = query.trim();
  const itemQueryString = trimmedQuery
    ? `?from=search&q=${encodeURIComponent(trimmedQuery)}`
    : "?from=search";

  return (
    <>
      <main id="main" className="search-page">
        {/* Prominent Sticky Top Search Header with Back Button */}
        <div className="search-page__bar">
          <div className="container search-page__bar-inner">
            <button
              type="button"
              onClick={handleBack}
              className="search-page__back"
              aria-label="Go back"
            >
              <ArrowLeft size={19} strokeWidth={2} />
            </button>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                inputRef.current?.blur();
              }}
              className="search-page__form"
            >
              <Search size={17} className="search-page__input-icon" aria-hidden="true" />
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
                placeholder={`Search ${displayName}...`}
                aria-label={`Search listings in ${displayName}`}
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

        {/* Category Filter Strip & Dynamic Results */}
        <section className="container search-page__content">
          {categories.length > 2 && (
            <div className="search-page__chips" role="tablist" aria-label="Filter by category">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  className={`search-page__chip ${
                    selectedCategory === cat ? "search-page__chip--active" : ""
                  }`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="search-page__meta" role="status" aria-live="polite">
            {trimmedQuery ? (
              <span>
                Showing <strong>{filteredProducts.length}</strong>{" "}
                {filteredProducts.length === 1 ? "result" : "results"} for &ldquo;
                {trimmedQuery}&rdquo;
              </span>
            ) : (
              <span>
                {selectedCategory === "All"
                  ? `All listings from ${displayName}`
                  : selectedCategory}{" "}
                · <strong>{filteredProducts.length}</strong>
              </span>
            )}
            {(trimmedQuery || selectedCategory !== "All") && (
              <button
                type="button"
                className="ref-search-status__clear"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("All");
                  inputRef.current?.focus();
                }}
              >
                Reset
              </button>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="empty-state">
              <Search size={26} style={{ marginInline: "auto" }} />
              <h3>
                No listings found
                {trimmedQuery ? ` matching “${trimmedQuery}”` : ""}.
              </h3>
              <p>
                Try another keyword or{" "}
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedCategory("All");
                    inputRef.current?.focus();
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--brand)",
                    fontWeight: 600,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  show all listings
                </button>
                .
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
        </section>
      </main>

      <KovaFooter vendor={vendor} />
    </>
  );
}

