import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  authenticateBuyer,
  getProductWithVendor,
  getUserById,
  normalizePhone,
  readDb,
  registerBuyerAccount,
  verifyUserEmailToken,
} from "@/lib/db";
import {
  APP_SESSION_COOKIE,
  PENDING_DEEPLINK_COOKIE,
  buildInAppProductUrl,
  parsePendingCookieValue,
} from "@/lib/deepLink";

function sanitizeUser(user: NonNullable<ReturnType<typeof getUserById>>) {
  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
  };
}

export async function GET() {
  const cookieStore = await cookies();
  const userId = cookieStore.get(APP_SESSION_COOKIE)?.value;
  if (!userId) {
    return NextResponse.json({ user: null });
  }
  const user = getUserById(userId);
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({ user: sanitizeUser(user) });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const mode = String(body?.mode ?? "").trim();

    if (mode === "logout") {
      const res = NextResponse.json({ ok: true, user: null });
      res.cookies.set(APP_SESSION_COOKIE, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    const cookieStore = await cookies();
    const pendingCookie = parsePendingCookieValue(
      cookieStore.get(PENDING_DEEPLINK_COOKIE)?.value
    );
    const requestedProductId =
      String(body?.productId ?? "").trim() || pendingCookie?.productId || "";
    const validProduct = requestedProductId
      ? getProductWithVendor(requestedProductId)
      : null;

    if (mode === "register") {
      const fullName = String(body?.name ?? "").trim();
      const email = String(body?.email ?? "").trim();
      const phone = String(body?.phone ?? "").trim();
      const password = String(body?.password ?? "");

      if (!fullName || !email || !phone || password.length < 6) {
        return NextResponse.json(
          {
            error:
              "Please enter your full name, email, phone number, and a password (at least 6 characters).",
          },
          { status: 400 }
        );
      }

      const parts = fullName.split(/\s+/).filter(Boolean);
      const firstName = parts[0] || fullName;
      const lastName = parts.slice(1).join(" ") || "Member";

      const reg = registerBuyerAccount({
        firstName,
        lastName,
        phone,
        email,
        password,
      });

      if (reg.error || !reg.user) {
        return NextResponse.json(
          { error: reg.error || "Unable to create Kova account." },
          { status: 409 }
        );
      }

      if (reg.verificationToken) {
        verifyUserEmailToken(reg.verificationToken);
      }

      const redirectTo = validProduct
        ? buildInAppProductUrl(validProduct.product.id)
        : "/";

      const res = NextResponse.json({
        user: sanitizeUser(reg.user),
        redirectTo,
        preservedProductId: validProduct?.product.id ?? null,
      });
      res.cookies.set(APP_SESSION_COOKIE, reg.user.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    if (mode === "login") {
      const identifier = String(body?.identifier ?? body?.email ?? "").trim();
      const password = String(body?.password ?? "");

      if (!identifier || !password) {
        return NextResponse.json(
          { error: "Please enter your email or phone number and password." },
          { status: 400 }
        );
      }

      // Allow signing in with either email or phone number
      let emailToAuth = identifier;
      if (!identifier.includes("@")) {
        const db = readDb();
        const normPhone = normalizePhone(identifier);
        const byPhone = db.users.find(
          (u) => normalizePhone(u.phone) === normPhone
        );
        if (byPhone) {
          emailToAuth = byPhone.email;
        }
      }

      const authResult = authenticateBuyer(emailToAuth, password);
      if (authResult.error || !authResult.user) {
        return NextResponse.json(
          {
            error:
              authResult.error ||
              "Invalid email/phone or password. Please try again.",
          },
          { status: 401 }
        );
      }

      const redirectTo = validProduct
        ? buildInAppProductUrl(validProduct.product.id)
        : "/";

      const res = NextResponse.json({
        user: sanitizeUser(authResult.user),
        redirectTo,
        preservedProductId: validProduct?.product.id ?? null,
      });
      res.cookies.set(APP_SESSION_COOKIE, authResult.user.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    return NextResponse.json(
      { error: "Unsupported authentication mode." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to complete authentication." },
      { status: 400 }
    );
  }
}
