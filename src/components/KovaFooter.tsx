import React from "react";
import type { Vendor } from "@/lib/types";
import { formatBusinessName } from "@/lib/format";

interface KovaFooterProps {
  vendor?: Pick<
    Vendor,
    "username" | "fullName" | "categoryBadge" | "bio" | "role"
  > | null;
}

export function KovaFooter({ vendor }: KovaFooterProps = {}) {
  const businessName = formatBusinessName(vendor?.fullName || "Zara Blue");
  const businessCategory =
    vendor?.categoryBadge?.trim() || vendor?.role?.trim() || null;
  const businessDescription = vendor?.bio?.trim() || null;

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-minimal-about">
          <h2 className="footer-brand-name">{businessName}</h2>
          {businessCategory && (
            <p className="footer-category-sub">{businessCategory}</p>
          )}
          {businessDescription && (
            <p className="footer-about-text">{businessDescription}</p>
          )}
        </div>

        {/* Bottom Legal & Subtle Powered by Kova */}
        <div className="footer-bottom">
          <div className="footer-powered" aria-label="Powered by Kova">
            <span>Powered by</span>
            <img
              src="/brand/kova-logo-main.svg"
              alt="Kova"
              width={38}
              height={9}
              loading="lazy"
            />
          </div>

          <p className="footer-copyright">
            &copy; Kova Digital Market Limited. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
