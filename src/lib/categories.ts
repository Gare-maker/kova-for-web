import type { Product } from "./types";

export interface CategoryGroup<T extends Pick<Product, "category">> {
  name: string;
  slug: string;
  products: T[];
}

export function slugifyCategory(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function groupProductsByCategory<T extends Pick<Product, "category">>(
  products: T[]
): CategoryGroup<T>[] {
  const map = new Map<string, CategoryGroup<T>>();

  for (const product of products) {
    const rawName = (product.category || "Other").trim() || "Other";
    const slug = slugifyCategory(rawName) || "other";
    const existing = map.get(slug);
    if (existing) {
      existing.products.push(product);
    } else {
      map.set(slug, {
        name: rawName,
        slug,
        products: [product],
      });
    }
  }

  return Array.from(map.values());
}

export function findCategoryBySlug<T extends Pick<Product, "category">>(
  products: T[],
  slugParam: string
): CategoryGroup<T> | null {
  const normalizedTarget = slugifyCategory(decodeURIComponent(slugParam || ""));
  if (!normalizedTarget) return null;

  const groups = groupProductsByCategory(products);
  return groups.find((g) => g.slug === normalizedTarget) ?? null;
}
