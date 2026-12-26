"use client";

// ============================================================
// Seller overview page — stats are dynamic:
// counts come from the seller's listings and buyer orders API:
//   Total Listings / Active Listings / Pending Orders / Accepted Orders
// ============================================================

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Tag,
  CheckCircle2,
  Clock,
  CheckCheck,
  Crown,
  PlusCircle,
  ShoppingBag,
  ArrowRight,
  Loader2,
} from "lucide-react";

import StatCard from "../StatCard";
import { StatusDonut, CountBars } from "../Charts";
import { authClient } from "@/app/lib/auth-client";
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

  // ============ DYNAMIC DATA STATE ============
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // ============ LISTINGS + ORDERS + PLAN FETCH ============
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: tokenData, error: tokenError } = await authClient.token();

        if (tokenError || !tokenData?.token) {
          throw new Error("Authentication required. Please login again.");
        }

        const headers = { Authorization: `Bearer ${tokenData.token}` };

        const [itemsRes, ordersRes] = await Promise.all([
          fetch(`${SERVER_URL}/menu-items/vendor/${user.email}`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${SERVER_URL}/orders/vendor/${user.email}`, {
            headers,
            cache: "no-store",
          }),
        ]);

        const itemsData = await itemsRes.json();
        const ordersData = await ordersRes.json();

        setItems(itemsRes.ok && Array.isArray(itemsData) ? itemsData : []);
        setOrders(ordersRes.ok && Array.isArray(ordersData) ? ordersData : []);
      } catch (err) {
        // Server off hole overview tobeo thik thakbe (shob 0 dekhabe)
        console.error("Vendor Overview Fetch Error:", err);
        setItems([]);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    if (isPending) return;
    if (!user) return;

    // Pending / rejected sellers cannot call seller-only APIs. The dashboard
    // layout shows their application status instead of the seller stats.
    if (!sellerApproved) return;

    fetchData();
  }, [user, isPending, sellerApproved]);

  // ============ DYNAMIC COUNTS ============
  const stats = useMemo(
    () => ({
      totalItems: items.length,
      // approved (ba legacy item jekhane status nei) = active
      activeItems: items.filter((i) => (i.status || "approved") === "approved")
        .length,
      pendingOrders: orders.filter((o) => o.status === "pending").length,
      acceptedOrders: orders.filter((o) => o.status === "accepted").length,
    }),
    [items, orders],
  );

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
          value={loading ? "—" : stats.totalItems}
          hint="Items in your listings"
        />
        <StatCard
          icon={CheckCircle2}
          label="Active Listings"
          value={loading ? "—" : stats.activeItems}
          hint="Approved and visible to buyers"
          tone="green"
        />
        <StatCard
          icon={Clock}
          label="Pending Orders"
          value={loading ? "—" : stats.pendingOrders}
          hint="Awaiting your response"
          tone="amber"
        />
        <StatCard
          icon={CheckCheck}
          label="Accepted Orders"
          value={loading ? "—" : stats.acceptedOrders}
          hint="Orders you have confirmed"
          tone="green"
        />
      </div>

      {/* CHARTS — doc: "Statistics cards, plus charts and graphs" */}
      {!loading && (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <StatusDonut
            title="Orders by status"
            data={[
              { name: "pending", value: stats.pendingOrders },
              { name: "accepted", value: stats.acceptedOrders },
              {
                name: "rejected",
                value: orders.filter((o) => o.status === "rejected").length,
              },
              {
                name: "cancelled",
                value: orders.filter((o) => o.status === "cancelled").length,
              },
            ]}
          />

          <CountBars
            title="Listings by status"
            data={[
              {
                name: "Approved",
                color: "#1D7A4C",
                value: items.filter(
                  (i) => (i.status || "approved") === "approved",
                ).length,
              },
              {
                name: "Pending",
                color: "#F59E0B",
                value: items.filter((i) => i.status === "pending").length,
              },
              {
                name: "Rejected",
                color: "#15493A",
                value: items.filter((i) => i.status === "rejected").length,
              },
              {
                name: "Inactive",
                color: "#94A3B8",
                value: items.filter((i) => i.status === "inactive").length,
              },
            ]}
          />
        </div>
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
          href="/dashboard/vendor/add-menu-item"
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
          href="/dashboard/vendor/orders"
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
