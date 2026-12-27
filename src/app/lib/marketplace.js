// Shared helpers for the public BechaKena.com marketplace pages.
// API responses keep legacy aliases (`name`, `imageUrl`, `vendorName`, ...),
// so every public component reads fields through these helpers.

export const SERVER_URL = (
  process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export const CONDITION_LABELS = {
  new: "New",
  like_new: "Like New",
  used: "Used",
  refurbished: "Refurbished",
};

export function formatCondition(value) {
  const key = String(value || "used")
    .trim()
    .toLowerCase();
  if (CONDITION_LABELS[key]) return CONDITION_LABELS[key];
  if (!key) return "Used";
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function getListingId(item) {
  return item?._id ? String(item._id) : "";
}

export function getListingTitle(item) {
  return item?.title || item?.name || "Untitled listing";
}

export function getListingDescription(item) {
  return typeof item?.description === "string" ? item.description.trim() : "";
}

export function getListingImages(item) {
  const images = Array.isArray(item?.images)
    ? item.images.filter((image) => typeof image === "string" && image.trim())
    : [];
  if (images.length > 0) return images;
  return item?.imageUrl ? [item.imageUrl] : [];
}

export function getListingImage(item) {
  return getListingImages(item)[0] || "";
}

export function getListingCategory(item) {
  return item?.categoryName || item?.category || "Others";
}

export function getListingLocation(item) {
  return item?.location || "";
}

export function getListingSellerName(item) {
  return item?.sellerName || item?.vendorName || "BechaKena seller";
}

export function getListingSellerEmail(item) {
  return item?.sellerEmail || item?.vendorEmail || "";
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// GET /listings (approved + active listings only, enforced by the API).
export async function getPublicListings(query = "") {
  const suffix = query ? `?${query}` : "";
  const res = await fetch(`${SERVER_URL}/listings${suffix}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    const data = await readJson(res);
    throw new Error(data?.message || "Failed to load listings.");
  }

  const data = await readJson(res);
  return Array.isArray(data) ? data : [];
}

// GET /listings/search — backend-driven advanced search with filters,
// sorting and pagination. Returns items + pagination + facets.
export async function getPublicListingsSearch(query = "") {
  const suffix = query ? `?${query}` : "";
  const res = await fetch(`${SERVER_URL}/listings/search${suffix}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  const data = await readJson(res);

  if (!res.ok) {
    throw new Error(data?.message || "Failed to load listings.");
  }

  const items = Array.isArray(data?.items) ? data.items : [];
  const total = Number(data?.pagination?.total) || items.length;
  const limit = Number(data?.pagination?.limit) || 12;
  const page = Number(data?.pagination?.page) || 1;
  const totalPages =
    Number(data?.pagination?.totalPages) || Math.ceil(total / limit);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage:
        typeof data?.pagination?.hasNextPage === "boolean"
          ? data.pagination.hasNextPage
          : page < totalPages,
      hasPrevPage:
        typeof data?.pagination?.hasPrevPage === "boolean"
          ? data.pagination.hasPrevPage
          : page > 1 && total > 0,
    },
    filters: data?.filters || {},
    facets: {
      categories: Array.isArray(data?.facets?.categories)
        ? data.facets.categories
        : [],
      locations: Array.isArray(data?.facets?.locations)
        ? data.facets.locations
        : [],
      categoryCounts: Array.isArray(data?.facets?.categoryCounts)
        ? data.facets.categoryCounts
        : [],
      locationCounts: Array.isArray(data?.facets?.locationCounts)
        ? data.facets.locationCounts
        : [],
      conditions: Array.isArray(data?.facets?.conditions)
        ? data.facets.conditions
        : [],
    },
  };
}

// GET /listings/:id — the API only returns approved listings to the public.
export async function getPublicListing(id) {
  const res = await fetch(
    `${SERVER_URL}/listings/${encodeURIComponent(String(id || ""))}`,
    {
      cache: "no-store",
      headers: { Accept: "application/json" },
    },
  );

  const data = await readJson(res);

  if (!res.ok) {
    const error = new Error(data?.message || "Listing not found.");
    error.status = res.status;
    throw error;
  }

  return data;
}

// GET /categories/full with a fallback to the lightweight /categories route.
export async function getPublicCategories() {
  const res = await fetch(`${SERVER_URL}/categories/full`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    const data = await readJson(res);
    throw new Error(data?.message || "Failed to load categories.");
  }

  const data = await readJson(res);
  let docs = Array.isArray(data)
    ? data.filter(
        (category) =>
          category &&
          typeof category.name === "string" &&
          category.name.trim() &&
          category.isActive !== false,
      )
    : [];

  if (docs.length === 0) {
    const fallbackRes = await fetch(`${SERVER_URL}/categories`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    if (fallbackRes.ok) {
      const names = await readJson(fallbackRes);
      if (Array.isArray(names)) {
        docs = names
          .filter((name) => typeof name === "string" && name.trim())
          .map((name) => ({ name: name.trim() }));
      }
    }
  }

  return docs;
}

// GET /listings/:id/reviews — public reviews (no private buyer fields).
export async function getPublicListingReviews(id) {
  const res = await fetch(
    `${SERVER_URL}/listings/${encodeURIComponent(String(id || ""))}/reviews`,
    {
      cache: "no-store",
      headers: { Accept: "application/json" },
    },
  );

  if (!res.ok) throw new Error("Failed to load reviews.");

  const data = await readJson(res);
  return {
    reviews: Array.isArray(data?.reviews) ? data.reviews : [],
    count: Number(data?.count) || 0,
    averageRating: Number(data?.averageRating) || 0,
  };
}

export function formatListingDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
