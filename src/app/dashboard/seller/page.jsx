"use client";

// ============================================================
// Seller overview â€” stats and charts come from the Phase 11
// MongoDB aggregation endpoint GET /seller/analytics (approved
// seller JWT required): listings, orders, revenue, monthly revenue
// trends, listing status distribution and top listings.
// ============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CheckCheck,
  CheckCircle2,
  Clock,
  Loader2,
  PlusCircle,
  ShoppingBag,
  Tag,
} from "lucide-react";

import StatCard from "../StatCard";
import { CountBars, StatusDonut, TrendLines } from "../Charts";
import { authClient } from "@/app/lib/auth-client";
import { formatTaka } from "@/app/lib/currency";
import {
  isApprovedSeller,
  normalizeRole,
  normalizeSellerStatus,
} from "@/app/lib/roles";

const SERVER_URL =
  process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:8000";

const VendorDashboard = () => {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const sellerApproved = isApprovedSeller(user);
  const isPendingSeller =
    normalizeRole(user?.role) === "seller" && !sellerApproved;
  const sellerStatus = normalizeSellerStatus(user);

  // ============ BACKEND AGGREGATION DATA ============
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (isPending || !user || !sellerApproved) return undefined;

    let cancelled = false;

    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setLoadError("");

        const { data: tokenData, error: tokenError } = await authClient.token();

        if (tokenError || !tokenData?.token) {
          throw new Error("Authentication required. Please login again.");
        }

        const res = await fetch(`${SERVER_URL}/seller/analytics`, {
          headers: { Authorization: `Bearer ${tokenData.token}` },
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(
            data.message || data.msg || "Could not load seller analytics.",
          );
        }

        if (!cancelled) setAnalytics(data);
      } catch (err) {
        console.error("Vendor Analytics Fetch Error:", err);
        if (!cancelled) {
          setAnalytics(null);
          setLoadError(err.message || "Could not load seller analytics.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAnalytics();

    return () => {
      cancelled = true;
    };
  }, [user, isPending, sellerApproved]);

  const summary = analytics?.summary || {};
  const summaryValue = (key) => (loading ? "â€”" : Number(summary[key] || 0));

  const listingStatusData = (analytics?.listingStatusDistribution || []).map(
    (row) => ({
      name: row.status || "approved",
      value: Number(row.count ?? row.value ?? 0),
    }),
  );

  const orderStatusColors = {
    pending: "#F59E0B",
    confirmed: "#0EA5E9",
    accepted: "#1D7A4C",
    shipped: "#0F766E",
    delivered: "#0F766E",
    rejected: "#B42318",
    cancelled: "#94A3B8",
  };

  const orderStatusData = (analytics?.orderStatusDistribution || []).map(
    (row) => ({
      name: row.status || "pending",
      value: Number(row.count ?? row.value ?? 0),
      color: orderStatusColors[row.status] || "#15493A",
    }),
  );

  const topListingsData = (analytics?.topListings || []).map((row) => ({
    name:
      String(row.title || "Untitled").length > 14
        ? `${String(row.title).slice(0, 13)}â€¦`
        : String(row.title || "Untitled"),
    value: Number(row.views || 0),
    color: "#15493A",
  }));

  // ============ PENDING / REJECTED SELLER VIEW ============
  // Pending sellers can log in, but seller-only data and tools stay locked
  // until an admin approves the application.
  if (!isPending && user && isPendingSeller) {
    const rejected = sellerStatus === "rejected";

    return (
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <p className="text-sm font-medium text-[#15493A]">Seller Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold text-[#14201C]">
            {rejected
              ? "Seller Application Not Approved"
              : "Seller Application Pending"}
          </h1>
          <p className="mt-2 max-w-2xl text-[#5C6B65]">
            {rejected
              ? "Your seller application was reviewed and not approved. You can update and re-apply from the application page."
              : "Your application is waiting for admin approval. Listing tools and orders unlock once you are approved."}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-6 ${
            rejected
              ? "border-rose-200 bg-rose-50"
              : "border-[#E39A3B] bg-[#FFF9E8]"
          }`}
        >
          <div className="flex items-start gap-4">
            <span
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${
                rejected
                  ? "bg-white text-rose-600 ring-1 ring-rose-200"
                  : "bg-[#E39A3B] text-[#15493A]"
              }`}
            >
              <Clock className="h-6 w-6" />
            </span>

            <div>
              <h2 className="text-lg font-bold text-[#14201C]">
                {rejected
                  ? "Seller tools are locked"
                  : "Application under review"}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-[#5C6B65]">
                {rejected
                  ? "As a buyer you can still browse listings. Re-submit your application if you would like another review."
                  : "An admin will approve or reject your application. You can log in and browse BechaKena.com in the meantime."}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/become-seller"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#15493A] px-5 text-sm font-bold text-white transition hover:bg-[#103A2F]"
            >
              {rejected ? "Re-apply as seller" : "View application status"}
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/alllisting"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#E3DCD0] bg-white px-5 text-sm font-bold text-[#14201C] transition hover:border-[#15493A]"
            >
              Browse listings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      {/* PAGE HEADER */}
      <div className="mb-8">
        <p className="text-sm font-medium text-[#15493A]">Seller Dashboard</p>

        <h1 className="mt-2 text-3xl font-bold text-[#14201C]">
          Seller Overview
        </h1>

        <p className="mt-2 max-w-2xl text-[#5C6B65]">
          Keep track of your listings and incoming orders.
        </p>
      </div>

      {/* STATS (loading hole skeleton text) */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={Tag}
          label="Total Listings"
          value={summaryValue("totalListings")}
          hint={`${Number(summary.pendingListings || 0)} pending review Â· ${Number(summary.totalViews || 0)} total views`}
        />
        <StatCard
          icon={CheckCircle2}
          label="Active Listings"
          value={summaryValue("activeListings")}
          hint="Approved and visible to buyers"
          tone="green"
        />
        <StatCard
          icon={ShoppingBag}
          label="Total Orders"
          value={summaryValue("totalOrders")}
          hint={`${Number(summary.deliveredOrders || 0)} delivered Â· ${Number(summary.pendingOrders || 0)} pending`}
          tone="dark"
        />
        <StatCard
          icon={Clock}
          label="Pending Orders"
          value={summaryValue("pendingOrders")}
          hint="Awaiting your response"
          tone="amber"
        />
        <StatCard
          icon={CheckCheck}
          label="Accepted Orders"
          value={summaryValue("acceptedOrders")}
          hint="Orders you have confirmed"
          tone="green"
        />
        <StatCard
          icon={Banknote}
          label="Total Revenue"
          value={loading ? "â€”" : formatTaka(summary.revenue || 0)}
          hint={`${Number(summary.revenueOrders || 0)} confirmed order${
            Number(summary.revenueOrders || 0) === 1 ? "" : "s"
          } (excl. refunded/cancelled)`}
          tone="green"
        />
      </div>

      {!loading && loadError && (
        <p className="mt-4 rounded-2xl border border-[#F0E0BC] bg-[#FFF9E8] px-4 py-3 text-sm font-semibold text-[#7A4B12]">
          {loadError}
        </p>
      )}

      {/* BACKEND AGGREGATION CHARTS */}
      {!loading && analytics && (
        <>
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <TrendLines
                title="Monthly revenue â€” last 12 months"
                data={analytics.monthlyRevenueTrends || []}
                series={[
                  { key: "revenue", name: "Revenue (à§³)", color: "#1D7A4C" },
                ]}
                height={260}
              />
            </div>

            <StatusDonut
              title="Listings by status"
              data={listingStatusData}
              height={260}
            />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <CountBars
              title="Orders by status"
              data={orderStatusData}
              height={230}
            />
            <CountBars
              title="Top listings by views"
              data={topListingsData}
              height={230}
            />
          </div>
        </>
      )}

      {/* ============ LOADING NOTE ============ */}
      {loading && (
        <p className="mt-4 flex items-center gap-2 text-sm text-[#8A9691]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading your latest numbers...
        </p>
      )}

      {/* QUICK ACTIONS */}
      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <Link
          href="/dashboard/seller/listings/create"
          className="group rounded-2xl border border-[#E3DCD0] bg-white p-6 transition hover:-translate-y-1 hover:border-[#15493A] hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF5F2] text-[#15493A]">
            <PlusCircle className="h-6 w-6" />
          </div>

          <h3 className="mt-5 font-bold text-[#14201C]">Add Listing</h3>

          <p className="mt-2 text-sm leading-6 text-[#5C6B65]">
            Create a new listing with name, category, price, location, and image.
          </p>

          <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#15493A]">
            Add Listing
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </span>
        </Link>

        <Link
          href="/dashboard/seller/sales"
          className="group rounded-2xl border border-[#E3DCD0] bg-white p-6 transition hover:-translate-y-1 hover:border-[#15493A] hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F4EE] text-[#14201C]">
            <ShoppingBag className="h-6 w-6" />
          </div>

          <h3 className="mt-5 font-bold text-[#14201C]">Buyer Orders</h3>

          <p className="mt-2 text-sm leading-6 text-[#5C6B65]">
            Review incoming orders and accept or reject them in time.
          </p>

          <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#15493A]">
            View Orders
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </span>
        </Link>
      </div>

    </div>
  );
};

export default VendorDashboard;
