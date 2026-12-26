"use client";

import Link from "next/link";

import { LogOut, X } from "lucide-react";

import Logo from "../components/brand/Logo";

const SidebarContent = ({
  pathname,
  currentNavItems,
  setMobileOpen,
  handleLogout,
  loggingOut,
  showBrand = false,
}) => {
  return (
    <div className="flex h-full flex-col">
      {/* MOBILE HEADER */}
      {showBrand && (
        <div className="mb-2 flex h-16 items-center justify-between border-b border-line px-2">
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            aria-label="BechaKena.com dashboard"
            className="rounded-xl"
          >
            <Logo size="sm" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-full p-2 text-muted transition hover:bg-paper-deep hover:text-brand-700 lg:hidden"
            aria-label="Close dashboard menu"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* NAVIGATION */}
      <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Dashboard">
        {currentNavItems.map((item) => {
          const Icon = item.icon;
          const isRootLink = item.href.split("/").filter(Boolean).length <= 2;
          const isActive =
            pathname === item.href ||
            (!isRootLink && pathname?.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-brand-50 text-brand-800"
                  : "text-ink/75 hover:bg-brand-50/60 hover:text-brand-800"
              }`}
            >
              <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* LOGOUT */}
      <div className="mt-4 border-t border-line-soft pt-3">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger-soft disabled:opacity-50"
        >
          <LogOut aria-hidden="true" className="h-[18px] w-[18px]" />
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </div>
  );
};

export default SidebarContent;
