import type { Metadata } from "next";
import { Suspense } from "react";
import {
  getVendorByUsername,
  getVendorProducts,
  readDb,
  getEffectiveAvailability,
} from "@/lib/db";
import { findCategoryBySlug } from "@/lib/categories";
import { formatBusinessName } from "@/lib/format";
import { CategoryPageClient } from "@/components/CategoryPageClient";
import { CategoryShimmerSkeleton } from "@/components/ShimmerSkeletons";

export const dynamic = "force-dynamic";

function resolveVendor(storeParam?: string) {
  return (
    (storeParam ? getVendorByUsername(storeParam) : undefined) ??
    getVendorByUsername("NoviMart") ??
    getVendorByUsername("MichealH")
  );
}

function formatFallbackCategoryName(slug: string): string {
  return decodeURIComponent(slug || "")
    .replace(/-and-/gi, " & ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim() || "Category";
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ store?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { store } = await searchParams;
  const vendor = resolveVendor(store);
  if (!vendor) {
    return { title: "Category" };
  }

  const allProducts = getVendorProducts(vendor.id);
  const matched = findCategoryBySlug(allProducts, slug);
  const categoryName = matched?.name ?? formatFallbackCategoryName(slug);
  const businessName = formatBusinessName(vendor.fullName);

  return {
    title: `${categoryName} · ${businessName}`,
    description: `Explore ${categoryName} listings from ${businessName} on Kova Showroom.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ store?: string }>;
}) {
  const { slug } = await params;
  const { store } = await searchParams;
  const vendor = resolveVendor(store);
  if (!vendor) {
    return null;
  }

  const db = readDb();
  const vendorProducts = getVendorProducts(vendor.id).map((p) => {
    const avail = getEffectiveAvailability(db, p);
    return {
      ...p,
      effectiveAvailable: avail.available,
      effectiveRemaining: avail.remaining,
    };
  });

  const matched = findCategoryBySlug(vendorProducts, slug);
  const categoryName = matched?.name ?? formatFallbackCategoryName(slug);
  const categorySlug = matched?.slug ?? slug;
  const categoryProducts = matched?.products ?? [];

  return (
    <Suspense fallback={<CategoryShimmerSkeleton />}>
      <CategoryPageClient
        vendor={vendor}
        categoryName={categoryName}
        categorySlug={categorySlug}
        products={categoryProducts}
        storeParam={store ?? null}
      />
    </Suspense>
  );
}
