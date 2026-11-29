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
  const businessName = formatBusinessName(vendor?.fullName || "NoviMart");

  return (
    <footer className="site-footer">
      <div className="container">
        {/* Top Row: Business username on far left, Empowered by Kova on far right */}
        <div className="footer-top-row">
          <h2 className="footer-brand-name">{businessName}</h2>

          <div className="footer-powered" aria-label="Empowered by Kova">
            <span>Empowered by</span>
            <img
              src="/brand/kova-logo-main.svg"
              alt="Kova"
              width={40}
              height={10}
              loading="lazy"
            />
          </div>
        </div>

        {/* Below Divider Line */}
        <div className="footer-bottom">
          <p className="footer-copyright">
            Kova Digital Market Limited. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
