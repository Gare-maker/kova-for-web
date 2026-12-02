import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getProductWithVendor } from "@/lib/db";
import {
  PENDING_DEEPLINK_COOKIE,
  parsePendingCookieValue,
} from "@/lib/deepLink";
import { AppContinueClient } from "@/components/AppContinueClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Download Kova to Chat and Make Payments",
  description:
    "Download Kova on Google Play or the Apple App Store, or open the Kova app directly to this product to chat with the vendor and make payments.",
};

export default async function AppContinuePage({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string; vendor?: string }>;
}) {
  const sp = await searchParams;
  const cookieStore = await cookies();

  const pendingCookie = parsePendingCookieValue(
    cookieStore.get(PENDING_DEEPLINK_COOKIE)?.value
  );
  const targetProductId =
    (sp.productId ?? "").trim() || pendingCookie?.productId || "";

  const found = targetProductId ? getProductWithVendor(targetProductId) : null;

  return (
    <AppContinueClient
      product={found?.product ?? null}
      vendor={found?.vendor ?? null}
    />
  );
}
