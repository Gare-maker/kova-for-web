import { NextResponse } from "next/server";
import {
  getProductWithVendor,
  readDb,
  getEffectiveAvailability,
  updateProductVideoOrientation,
} from "@/lib/db";
import type { VideoOrientation } from "@/lib/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = getProductWithVendor(id);
  if (!result) {
    return NextResponse.json(
      { error: "The product you're looking for could not be found." },
      { status: 404 }
    );
  }

  const db = readDb();
  const avail = getEffectiveAvailability(db, result.product);

  return NextResponse.json({
    product: {
      ...result.product,
      effectiveAvailable: avail.available,
      effectiveRemaining: avail.remaining,
      unavailableReason: avail.reason ?? null,
    },
    vendor: result.vendor,
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const orientation = body?.videoOrientation;

    if (orientation !== "portrait" && orientation !== "landscape") {
      return NextResponse.json(
        { error: "videoOrientation must be 'portrait' or 'landscape'." },
        { status: 400 }
      );
    }

    const updated = updateProductVideoOrientation(
      id,
      orientation as VideoOrientation
    );
    if (!updated) {
      return NextResponse.json(
        { error: "The product you're looking for could not be found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ product: updated });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
