import React from "react";
import type { Vendor } from "@/lib/types";

interface KovaFooterProps {
  vendor?: Pick<
    Vendor,
    "username" | "fullName" | "categoryBadge" | "bio" | "role"
  > | null;
}

function getFooterStoreName(
  vendor?: Pick<Vendor, "username" | "fullName"> | null
): string {
  const raw = (vendor?.fullName || vendor?.username || "Nova Mart")
    .trim()
    .replace(/^@+/, "");
  if (!raw || raw.toLowerCase() === "novimart") {
    return "Nova Mart";
  }
  return raw;
}

export function KovaFooter({ vendor }: KovaFooterProps = {}) {
  const storeName = getFooterStoreName(vendor);

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-simple-row">
          <p className="footer-brand-line">
            <strong>{storeName}</strong> by Kova
          </p>
        </div>
      </div>
    </footer>
  );
}
