"use client";

// ============ BROWSE LISTINGS — BACKEND SEARCH + FILTERS + PAGINATION ============
// Every search term, category, price range, condition, location, sort and
// page change is sent to GET /listings/search and rendered from the response.
// No full-dataset filtering happens in the browser.
// URL query parameters stay shareable and drive the server-rendered page.

import React, { useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  PackageOpen,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import ListingCard from "../listings/ListingCard";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popular", label: "Most popular" },
  { value: "name_asc", label: "Name: A to Z" },
];

const CONDITION_OPTIONS = [
  { value: "", label: "Any condition" },
  { value: "new", label: "New" },
  { value: "like_new", label: "Like New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
];

const SORT_ALIASES = {
  "price-asc": "price_asc",
  price_asc: "price_asc",
  "price-desc": "price_desc",
  price_desc: "price_desc",
  popular: "popular",
  views: "popular",
  popularity: "popular",
  "name-asc": "name_asc",
  name_asc: "name_asc",
  "name-desc": "name_desc",
  name_desc: "name_desc",
  newest: "newest",
};

const normalizeSort = (value) =>
  SORT_ALIASES[String(value || "").trim().toLowerCase()] || "newest";

const sameLabel = (a, b) =>
  String(a || "")
    .trim()
    .toLowerCase() ===
  String(b || "")
    .trim()
    .toLowerCase();

const POSITIVE_NUMBER_PATTERN = /^\d+(\.\d+)?$/;

const pageNumbers = (current, total) => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  if (current <= 4) return [1, 2, 3, 4, 5, "ellipsis-end", total];
  if (current >= total - 3) {
    return [1, "ellipsis-start", total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, "ellipsis-start", current - 1, current, current + 1, "ellipsis-end", total];
};

const MenuGrid = ({ result }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const items = Array.isArray(result?.items) ? result.items : [];
  const pagination = result?.pagination || {
    page: 1,
    limit: 12,
    total: items.length,
    totalPages: items.length > 0 ? 1 : 0,
    hasNextPage: false,
    hasPrevPage: false,
  };
  const facets = result?.facets || {};
  const appliedSearch = result?.filters?.search ?? "";

  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "";
  const urlLocation = searchParams.get("location") || "";
  const urlCondition = (searchParams.get("condition") || "").toLowerCase();
  const urlSort = normalizeSort(searchParams.get("sort"));
  const urlMinPrice = searchParams.get("minPrice") || "";
  const urlMaxPrice = searchParams.get("maxPrice") || "";

  // ---------- SEARCH INPUT (debounced, then sent to backend) ----------
  const [query, setQuery] = useState(urlSearch);
  const [lastUrlSearch, setLastUrlSearch] = useState(urlSearch);

  if (urlSearch !== lastUrlSearch) {
    setLastUrlSearch(urlSearch);
    setQuery(urlSearch);
  }

  const buildParams = (updates = {}, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams.toString());

    // Carry an in-flight search term with filter/pagination clicks.
    const typed = query.trim();
    if (typed !== urlSearch) {
      if (typed) next.set("search", typed);
      else next.delete("search");
    }

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });

    if (resetPage) next.delete("page");
    return next;
  };

  const navigateWith = (params, { replace = false, scroll = false } = {}) => {
    const qs = params.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    startTransition(() => {
      if (replace) router.replace(url, { scroll });
      else router.push(url, { scroll });
    });
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === urlSearch) return undefined;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) next.set("search", trimmed);
      else next.delete("search");
      next.delete("page");
      const qs = next.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      startTransition(() => router.replace(url, { scroll: false }));
    }, 350);

    return () => clearTimeout(timer);
  }, [query, urlSearch, router, pathname, searchParams, startTransition]);

  const setFilter = (key, value) => {
    const updates = { [key]: value || null };
    if (key !== "sort" && key !== "page") updates.page = null;
    navigateWith(buildParams(updates));
  };

  // ---------- PRICE RANGE FORM ----------
  const [minPrice, setMinPrice] = useState(urlMinPrice);
  const [maxPrice, setMaxPrice] = useState(urlMaxPrice);
  const priceKey = `${urlMinPrice}|${urlMaxPrice}`;
  const [lastPriceKey, setLastPriceKey] = useState(priceKey);

  if (priceKey !== lastPriceKey) {
    setLastPriceKey(priceKey);
    setMinPrice(urlMinPrice);
    setMaxPrice(urlMaxPrice);
  }

  const applyPriceRange = (event) => {
    event.preventDefault();
    const min = minPrice.trim();
    const max = maxPrice.trim();
    const cleanMin = POSITIVE_NUMBER_PATTERN.test(min) ? String(Number(min)) : "";
    const cleanMax = POSITIVE_NUMBER_PATTERN.test(max) ? String(Number(max)) : "";
    setMinPrice(cleanMin);
    setMaxPrice(cleanMax);
    navigateWith(
      buildParams({
        minPrice: cleanMin || null,
        maxPrice: cleanMax || null,
        page: null,
      }),
    );
  };

  const clearPriceRange = () => {
    setMinPrice("");
    setMaxPrice("");
    navigateWith(buildParams({ minPrice: null, maxPrice: null, page: null }));
  };

  // ---------- CLEAR ALL ----------
  const clearFilters = () => {
    setQuery("");
    const next = new URLSearchParams();
    // Keep an explicit page size if it was in the URL.
    const limit = searchParams.get("limit");
    if (limit) next.set("limit", limit);
    navigateWith(next);
  };

  // ---------- CATEGORY TABS + FILTER OPTIONS (from backend facets) ----------
  const activeCategory =
    (facets.categories || []).find((name) => sameLabel(name, urlCategory)) ||
    urlCategory ||
    "";

  const tabs = useMemo(() => {
    const categories = Array.isArray(facets.categories)
      ? [...facets.categories]
      : [];
    if (
      activeCategory &&
      !categories.some((name) => sameLabel(name, activeCategory))
    ) {
      categories.unshift(activeCategory);
    }
    return categories;
  }, [facets.categories, activeCategory]);

  const locations = useMemo(() => {
    const list = Array.isArray(facets.locations) ? [...facets.locations] : [];
    if (urlLocation && !list.some((name) => sameLabel(name, urlLocation))) {
      list.unshift(urlLocation);
    }
    return list;
  }, [facets.locations, urlLocation]);

  const selectedLocation =
    locations.find((name) => sameLabel(name, urlLocation)) || urlLocation;
  const sortValue = SORT_OPTIONS.some((option) => option.value === urlSort)
    ? urlSort
    : "newest";
  const conditionValue = CONDITION_OPTIONS.some(
    (option) => option.value === urlCondition,
  )
    ? urlCondition
    : "";

  const hasFilters = Boolean(
    query.trim() ||
      urlSearch ||
      urlCategory ||
      urlLocation ||
      urlCondition ||
      urlMinPrice ||
      urlMaxPrice ||
      sortValue !== "newest",
  );

  const total = Number(pagination.total) || 0;
  const page = Number(pagination.page) || 1;
  const limit = Number(pagination.limit) || 12;
  const totalPages = Number(pagination.totalPages) || 0;
  const fromIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const toIndex = Math.min(total, (page - 1) * limit + items.length);

  const goToPage = (target) => {
    if (target < 1 || target > totalPages || target === page) return;
    const next = buildParams({ page: target === 1 ? null : target }, { resetPage: false });
    navigateWith(next, { scroll: true });
  };

  return (
    <div className="container-page">
      {/* ============ SEARCH + FILTER CONTROLS ============ */}
      <div className="rounded-3xl border border-line bg-white p-4 shadow-[0_1px_0_rgba(20,32,28,0.03)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* SEARCH */}
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
            />

            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search listings by title or description…"
              aria-label="Search listings"
              className="h-12 w-full rounded-full border border-line bg-paper/60 pl-11 pr-10 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            />

            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-subtle transition hover:bg-paper-deep hover:text-ink"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* CONDITION */}
          <div className="relative lg:w-44">
            <SlidersHorizontal
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
            />
            <select
              value={conditionValue}
              onChange={(event) => setFilter("condition", event.target.value)}
              aria-label="Filter by condition"
              className="h-12 w-full cursor-pointer appearance-none rounded-full border border-line bg-paper/60 pl-11 pr-4 text-sm font-bold text-ink outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            >
              {CONDITION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* LOCATION */}
          <div className="relative lg:w-48">
            <MapPin
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
            />
            <select
              value={selectedLocation}
              onChange={(event) => setFilter("location", event.target.value)}
              aria-label="Filter by location"
              className="h-12 w-full cursor-pointer appearance-none rounded-full border border-line bg-paper/60 pl-11 pr-4 text-sm font-bold text-ink outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            >
              <option value="">All locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* SORT */}
          <div className="relative lg:w-56">
            <ArrowUpDown
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
            />
            <select
              value={sortValue}
              onChange={(event) => setFilter("sort", event.target.value)}
              aria-label="Sort listings"
              className="h-12 w-full cursor-pointer appearance-none rounded-full border border-line bg-paper/60 pl-11 pr-4 text-sm font-bold text-ink outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* PRICE RANGE */}
        <form
          onSubmit={applyPriceRange}
          className="mt-3 flex flex-col gap-2.5 border-t border-line-soft pt-3 sm:flex-row sm:items-center"
        >
          <span className="text-xs font-extrabold uppercase tracking-[0.1em] text-muted">
            Price range (৳)
          </span>

          <div className="flex flex-1 flex-wrap items-center gap-2">
            <input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={minPrice}
              onChange={(event) => setMinPrice(event.target.value)}
              placeholder="Min"
              aria-label="Minimum price"
              className="h-10 w-28 rounded-full border border-line bg-paper/60 px-4 text-sm font-semibold text-ink outline-none transition placeholder:text-subtle focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            />
            <span aria-hidden="true" className="text-subtle">
              –
            </span>
            <input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="Max"
              aria-label="Maximum price"
              className="h-10 w-28 rounded-full border border-line bg-paper/60 px-4 text-sm font-semibold text-ink outline-none transition placeholder:text-subtle focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            />

            <button type="submit" className="btn btn-primary h-10 px-4 text-xs">
              Apply price
            </button>

            {(urlMinPrice || urlMaxPrice || minPrice || maxPrice) && (
              <button
                type="button"
                onClick={clearPriceRange}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-muted transition hover:bg-paper hover:text-brand-700"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ============ CATEGORY TABS ============ */}
      <div
        role="tablist"
        aria-label="Filter by category"
        className="mt-6 flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!urlCategory}
          onClick={() => setFilter("category", "")}
          className={`rounded-full px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] transition sm:text-[13px] ${
            !urlCategory
              ? "bg-brand-700 text-white shadow-[0_10px_22px_-14px_rgba(21,73,58,0.8)]"
              : "border border-line bg-white text-ink/70 hover:border-brand-300 hover:text-brand-700"
          }`}
        >
          All listings
        </button>

        {tabs.map((tab) => {
          const isActive = sameLabel(activeCategory, tab);
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilter("category", tab)}
              className={`rounded-full px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] transition sm:text-[13px] ${
                isActive
                  ? "bg-brand-700 text-white shadow-[0_10px_22px_-14px_rgba(21,73,58,0.8)]"
                  : "border border-line bg-white text-ink/70 hover:border-brand-300 hover:text-brand-700"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* ============ RESULT COUNT ============ */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-muted">
          <p>
            {total === 0 ? (
              <>No listings found</>
            ) : (
              <>
                Showing{" "}
                <span className="font-extrabold text-ink">
                  {fromIndex}–{toIndex}
                </span>{" "}
                of{" "}
                <span className="font-extrabold text-ink">{total}</span>{" "}
                {total === 1 ? "listing" : "listings"}
              </>
            )}
            {(appliedSearch || urlSearch) && (
              <>
                {" "}
                for{" "}
                <span className="font-extrabold text-brand-700">
                  &ldquo;{appliedSearch || urlSearch}&rdquo;
                </span>
              </>
            )}
          </p>

          {isPending && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700">
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              Updating…
            </span>
          )}
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-bold text-ink/75 transition hover:border-brand-300 hover:text-brand-700"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* ============ EMPTY STATE ============ */}
      {items.length === 0 && (
        <div className="mx-auto mt-8 max-w-md rounded-3xl border border-line bg-white p-9 text-center shadow-[0_1px_0_rgba(20,32,28,0.03)]">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <PackageOpen aria-hidden="true" className="h-6 w-6" />
          </span>

          <h3 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-ink">
            {hasFilters
              ? "No listings match your search"
              : "No listings here yet"}
          </h3>

          <p className="mt-2 text-sm leading-6 text-muted">
            {hasFilters
              ? "Try a wider price range, a different condition or another category or location."
              : "Nothing has been listed in this category yet — check back soon."}
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="btn btn-primary mt-5 h-11 px-5"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* ============ LISTING CARD GRID (backend page slice only) ============ */}
      {items.length > 0 && (
        <div
          className={`mt-6 grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-6 ${
            isPending ? "opacity-60" : "opacity-100"
          }`}
        >
          {items.map((item) => (
            <ListingCard key={item._id} item={item} />
          ))}
        </div>
      )}

      {/* ============ PAGINATION ============ */}
      {total > 0 && totalPages > 1 && (
        <nav
          aria-label="Listings pagination"
          className="mt-9 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            onClick={() => goToPage(page - 1)}
            disabled={!pagination.hasPrevPage || isPending}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-extrabold text-ink/75 transition hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            Previous
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {pageNumbers(page, totalPages).map((entry) =>
              typeof entry === "number" ? (
                <button
                  key={entry}
                  type="button"
                  onClick={() => goToPage(entry)}
                  disabled={isPending}
                  aria-current={entry === page ? "page" : undefined}
                  aria-label={`Go to page ${entry}`}
                  className={`grid h-10 w-10 place-items-center rounded-full text-xs font-extrabold transition ${
                    entry === page
                      ? "bg-brand-700 text-white shadow-[0_10px_22px_-14px_rgba(21,73,58,0.8)]"
                      : "border border-line bg-white text-ink/70 hover:border-brand-300 hover:text-brand-700"
                  }`}
                >
                  {entry}
                </button>
              ) : (
                <span
                  key={entry}
                  aria-hidden="true"
                  className="grid h-10 w-6 place-items-center text-sm font-extrabold text-subtle"
                >
                  …
                </span>
              ),
            )}
          </div>

          <button
            type="button"
            onClick={() => goToPage(page + 1)}
            disabled={!pagination.hasNextPage || isPending}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-extrabold text-ink/75 transition hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
};

export default MenuGrid;
