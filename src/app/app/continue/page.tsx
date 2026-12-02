import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getProductWithVendor, getUserById } from "@/lib/db";
import {
  APP_SESSION_COOKIE,
  PENDING_DEEPLINK_COOKIE,
  buildInAppProductUrl,
  parsePendingCookieValue,
} from "@/lib/deepLink";
import { AppContinueClient } from "@/components/AppContinueClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Download Kova App to Continue Your Purchase",
  description:
    "Install the Kova app to chat with the vendor and complete your payment. Opens directly to your selected product.",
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

  // If the visitor is already signed in inside Kova, open the exact product immediately
  const sessionUserId = cookieStore.get(APP_SESSION_COOKIE)?.value;
  const existingUser = sessionUserId ? getUserById(sessionUserId) : null;
  if (existingUser && found) {
    redirect(buildInAppProductUrl(found.product.id));
  }

  return (
    <AppContinueClient
      product={found?.product ?? null}
      vendor={found?.vendor ?? null}
    />
  );
}
