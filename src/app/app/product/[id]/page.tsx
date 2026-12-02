import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  getEffectiveAvailability,
  getProductWithVendor,
  getUserById,
  readDb,
} from "@/lib/db";
import {
  formatBusinessName,
  formatListingTitle,
  formatNaira,
} from "@/lib/format";
import { APP_SESSION_COOKIE } from "@/lib/deepLink";
import { InAppProductClient } from "@/components/InAppProductClient";
import { KovaFooter } from "@/components/KovaFooter";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const result = getProductWithVendor(id);
  if (!result) return { title: "Product Not Found" };
  const title = formatListingTitle(result.product);
  const business = formatBusinessName(result.vendor.fullName);
  return {
    title: `${title} · ${formatNaira(result.product.price)} · Kova App (${business})`,
  };
}

export default async function InAppProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = getProductWithVendor(id);

  if (!result) {
    return (
      <>
        <main id="main" className="storefront-main">
          <div className="container">
            <div
              className="empty-state"
              style={{ maxWidth: 560, marginInline: "auto" }}
            >
              <h1 className="display display--sm">Product not found</h1>
              <p>The product you&apos;re looking for could not be found.</p>
              <Link href="/" className="btn btn--brand btn--sm">
                Back to Showroom
              </Link>
            </div>
          </div>
        </main>
        <KovaFooter />
      </>
    );
  }

  // Open directly on the selected product inside Kova. If authentication is needed
  // for chat or payment, it happens inline while keeping the exact product open.
  const cookieStore = await cookies();
  const userId = cookieStore.get(APP_SESSION_COOKIE)?.value;
  const user = userId ? getUserById(userId) : null;

  const db = readDb();
  const avail = getEffectiveAvailability(db, result.product);

  return (
    <InAppProductClient
      product={result.product}
      vendor={result.vendor}
      initialUser={
        user
          ? {
              id: user.id,
              name: user.name,
              firstName: user.firstName,
              email: user.email,
              phone: user.phone,
            }
          : null
      }
      effectiveAvailable={avail.available}
      effectiveRemaining={avail.remaining}
      unavailableReason={avail.reason ?? null}
    />
  );
}
