// ============================================================
// BROWSE LISTINGS PAGE — BECHAKENA.COM
// Server-fetches the backend-filtered, sorted and paginated listing
// page from GET /listings/search. Search, filters and pagination are
// executed in MongoDB by the API — the browser never filters the full
// dataset locally.
// If the API server (localhost:8000) is offline, a friendly
// error state is shown instead of crashing.
// ============================================================

import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, RefreshCw, Search } from "lucide-react";

import MenuGrid from "../components/menu/MenuGrid";
import ListingGridSkeleton from "../components/listings/ListingCardSkeleton";
import { getPublicListingsSearch } from "../lib/marketplace";

export const metadata = {
  title: "Browse Listings",
  description:
    "Browse approved new and used product listings from local sellers on BechaKena.com — search, filter and find your next favourite thing.",
};

const QUERY_KEYS = [
  "search",
  "category",
  "condition",
  "location",
  "minPrice",
  "maxPrice",
  "sort",
  "page",
  "limit",
];

async function loadListings(query) {
  try {
    const result = await getPublicListingsSearch(query);
    return { result, error: "" };
  } catch (err) {
    // Re-throw Next's dynamic-render signal so the page is not cached at build.
    if (String(err?.message || "").includes("Dynamic server usage")) throw err;

    console.error("Listings Fetch Error:", err);
    return { result: null, error: err.message || "Could not reach the server" };
  }
}

export default async function MenuListingPage({ searchParams }) {
  const resolvedParams = (await searchParams) || {};
  const apiQuery = new URLSearchParams();

  QUERY_KEYS.forEach((key) => {
    const raw = resolvedParams[key];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value === "string" && value.trim()) {
      apiQuery.set(key, value.trim());
    }
  });

  const queryString = apiQuery.toString();
  const { result, error } = await loadListings(queryString);
  const total = result?.pagination?.total ?? 0;
  const hasQuery = queryString.length > 0;

  return (
    <div className="min-h-screen bg-paper py-10 text-ink sm:py-14">
      {/* ============ PAGE HEADER ============ */}
      <div className="container-page">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow justify-center">
            <Search aria-hidden="true" className="h-3.5 w-3.5" />
            Browse Listings
          </p>

          <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] text-ink sm:text-5xl">
            Find something good,{" "}
            <span className="text-brand-700">new or used.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted">
            {error
              ? "We couldn't load the listings right now."
              : total > 0
                ? `${total} ${
                    total === 1 ? "listing" : "listings"
                  } from local sellers — search, filter and find your next favourite thing.`
                : hasQuery
                  ? "No listings match the current search and filters."
                  : "Everything our sellers publish shows up right here."}
          </p>
        </div>
      </div>

      {/* ============ ERROR STATE ============ */}
      {error && (
        <div className="container-page mt-10">
          <div className="mx-auto max-w-md rounded-3xl border border-line bg-white p-8 text-center shadow-card">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-danger-soft text-danger">
              <AlertTriangle aria-hidden="true" className="h-6 w-6" />
            </span>

            <h2 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-ink">
              Can&apos;t reach the marketplace
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted">
              The listings API server is offline. Start the API server, then
              reload this page to see the latest listings.
            </p>

            <Link href="/alllisting" className="btn btn-primary mt-6 h-11 px-5">
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
              Try again
            </Link>
          </div>
        </div>
      )}

      {/* ============ CONTROLS + CARDS ============ */}
      {!error && (
        <div className="mt-9">
          <Suspense
            fallback={
              <div className="container-page">
                <ListingGridSkeleton
                  count={8}
                  gridClassName="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-6"
                />
              </div>
            }
          >
            <MenuGrid result={result} />
          </Suspense>
        </div>
      )}

      {/* SHORTCUT FOR SELLERS */}
      {!error && !hasQuery && total === 0 && (
        <p className="container-page mt-8 text-center text-sm text-muted">
          Have something to sell?{" "}
          <Link
            href="/signup"
            className="font-bold text-brand-700 underline-offset-4 hover:underline"
          >
            Start selling on BechaKena.com
          </Link>
        </p>
      )}
    </div>
  );
}
