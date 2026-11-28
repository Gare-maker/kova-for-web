import type { Metadata } from "next";
import { Suspense } from "react";
import {
  getVendorByUsername,
  getVendorProducts,
  readDb,
  getEffectiveAvailability,
} from "@/lib/db";
import { SearchPageClient } from "@/components/SearchPageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Listings",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ store?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const vendor =
    (sp.store ? getVendorByUsername(sp.store) : null) ??
    getVendorByUsername("ZaraBlue") ??
    getVendorByUsername("ZaraGlow") ??
    getVendorByUsername("MichealH");

  if (!vendor) {
    return null;
  }

  const db = readDb();
  const products = getVendorProducts(vendor.id).map((p) => {
    const avail = getEffectiveAvailability(db, p);
    return {
      ...p,
      effectiveAvailable: avail.available,
      effectiveRemaining: avail.remaining,
    };
  });

  return (
    <Suspense
      fallback={
        <div style={{ padding: "2.5rem", textAlign: "center", fontSize: "0.84rem" }}>
          Loading search...
        </div>
      }
    >
      <SearchPageClient
        vendor={vendor}
        products={products}
        storeParam={sp.store ?? null}
      />
    </Suspense>
  );
}

