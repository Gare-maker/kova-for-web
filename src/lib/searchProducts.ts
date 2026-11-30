import type { Product } from "./types";
import { formatListingTitle, resolvePropertyListingType } from "./format";

export function filterShowroomProducts<T extends Product>(
  products: T[],
  query: string
): T[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return products;
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    const listingType = resolvePropertyListingType(p);
    const haystack = [
      p.name,
      formatListingTitle(p),
      p.description,
      p.category,
      p.bedrooms ? `${p.bedrooms} bedroom` : "",
      listingType === "rent" ? "for rent" : listingType === "sale" ? "for sale" : "",
      p.location,
      p.condition,
      String(p.price),
      p.pricePeriod ?? "",
      ...(p.options ?? []),
      ...(p.amenities ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });
}

