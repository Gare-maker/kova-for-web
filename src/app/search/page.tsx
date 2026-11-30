import type { Metadata } from "next";
import { Suspense } from "react";
import {
  getVendorByUsername,
  getVendorProducts,
  readDb,
  getEffectiveAvailability,
} from "@/lib/db";
import {
  findCategoryBySlug,
  formatCategoryNameFromSlug,
  slugifyCategory,
} from "@/lib/categories";
import { formatBusinessName } from "@/lib/format";
import { SearchPageClient } from "@/components/SearchPageClient";
import { SearchShimmerSkeleton } from "@/components/ShimmerSkeletons";

export const dynamic = "force-dynamic";

function resolveVendor(storeParam?: string) {
  return (
    (storeParam ? getVendorByUsername(storeParam) : null) ??
    getVendorByUsername("NoviMart") ??
    getVendorByUsername("MichealH")
  );
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ store?: string; q?: string; category?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const vendor = resolveVendor(sp.store);
  if (!vendor || !sp.category) {
    return { title: "Search Listings" };
  }

  const allProducts = getVendorProducts(vendor.id);
  const matched = findCategoryBySlug(allProducts, sp.category, vendor);
  const categoryName = matched?.name ?? formatCategoryNameFromSlug(sp.category);
  const businessName = formatBusinessName(vendor.fullName);

  return {
    title: `Search ${categoryName} · ${businessName}`,
  };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ store?: string; q?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const vendor = resolveVendor(sp.store);

  if (!vendor) {
    return null;
  }

  const db = readDb();
  const allProducts = getVendorProducts(vendor.id).map((p) => {
    const avail = getEffectiveAvailability(db, p);
    return {
      ...p,
      effectiveAvailable: avail.available,
      effectiveRemaining: avail.remaining,
    };
  });

  const rawCategory = sp.category?.trim() || null;
  const matchedCategory = rawCategory
    ? findCategoryBySlug(allProducts, rawCategory, vendor)
    : null;

  const activeCategorySlug = rawCategory
    ? matchedCategory?.slug ?? slugifyCategory(rawCategory)
    : null;
  const activeCategoryName = rawCategory
    ? matchedCategory?.name ?? formatCategoryNameFromSlug(rawCategory)
    : null;

  // Strictly restrict searchable products to the selected category when active
  const scopedProducts = rawCategory
    ? matchedCategory?.products ?? []
    : allProducts;

  return (
    <Suspense fallback={<SearchShimmerSkeleton />}>
      <SearchPageClient
        vendor={vendor}
        products={scopedProducts}
        storeParam={sp.store ?? null}
        activeCategorySlug={activeCategorySlug}
        activeCategoryName={activeCategoryName}
      />
    </Suspense>
  );
}
