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
  title: "Download Kova App to Continue",
  description:
    "Install Kova, sign in or create an account, and automatically return to the exact product you were viewing to chat with the vendor and pay.",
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

  // If the visitor is already signed in to Kova, redirect automatically to the exact product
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
