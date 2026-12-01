import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getProductWithVendor } from "@/lib/db";
import {
  PENDING_DEEPLINK_COOKIE,
  buildProductCanonicalUrl,
  parsePendingCookieValue,
  type PendingDeepLink,
} from "@/lib/deepLink";

export async function GET() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(PENDING_DEEPLINK_COOKIE)?.value;
  const pending = parsePendingCookieValue(raw);
  return NextResponse.json({ pending });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const productId = String(body?.productId ?? "").trim();
    if (!productId) {
      return NextResponse.json(
        { error: "productId is required." },
        { status: 400 }
      );
    }

    const found = getProductWithVendor(productId);
    if (!found) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const reqOrigin = (() => {
      try {
        return new URL(req.url).origin;
      } catch {
        return undefined;
      }
    })();

    const pending: PendingDeepLink = {
      productId: found.product.id,
      vendorUsername: found.vendor.username,
      productUrl:
        typeof body?.productUrl === "string" && body.productUrl.trim()
          ? body.productUrl.trim()
          : buildProductCanonicalUrl(found.product.id, reqOrigin),
      createdAt: new Date().toISOString(),
    };

    const res = NextResponse.json({ ok: true, pending });
    res.cookies.set(
      PENDING_DEEPLINK_COOKIE,
      encodeURIComponent(JSON.stringify(pending)),
      {
        httpOnly: false,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,
      }
    );
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to preserve product deep link." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PENDING_DEEPLINK_COOKIE, "", {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
