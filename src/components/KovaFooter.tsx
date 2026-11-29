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
        <div className="footer-minimal-about">
          <h2 className="footer-brand-name">{businessName}</h2>
        </div>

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
