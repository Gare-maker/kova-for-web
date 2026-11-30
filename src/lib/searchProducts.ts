import type { Product } from "./types";

export function filterShowroomProducts<T extends Product>(
  products: T[],
  query: string
): T[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return products;
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    const haystack = [
      p.name,
      p.description,
      p.category,
      p.bedrooms ? `${p.bedrooms} bedroom` : "",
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

