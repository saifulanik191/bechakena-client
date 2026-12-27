/** @type {import('next').NextConfig} */

const nextConfig = {
  reactCompiler: true,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // The public browse + details routes were renamed from /menu to /alllisting.
  // Keep old links/bookmarks working with permanent redirects.
  async redirects() {
    return [
      { source: "/menu", destination: "/alllisting", permanent: true },
      { source: "/menu/:id", destination: "/alllisting/:id", permanent: true },
      // Phase 07: the buyer dashboard moved to /dashboard/user. Keep old
      // bookmarks and shared links working with permanent redirects.
      // Phase 10: the AI chat moved into the global floating "AI Seller"
      // widget. Keep old /assistant bookmarks working by opening it on home.
      {
        source: "/assistant",
        destination: "/?chat=open",
        permanent: true,
      },
      {
        source: "/dashboard/customer",
        destination: "/dashboard/user",
        permanent: true,
      },
      {
        source: "/dashboard/customer/:path*",
        destination: "/dashboard/user/:path*",
        permanent: true,
      },
      // BechaKena rename: legacy PizzaHub-era dashboard paths keep working.
      // Sub-routes are mapped explicitly because the new structure groups
      // them under /dashboard/seller/listings and /dashboard/seller/sales.
      {
        source: "/dashboard/vendor",
        destination: "/dashboard/seller",
        permanent: true,
      },
      {
        source: "/dashboard/vendor/add-menu-item",
        destination: "/dashboard/seller/listings/create",
        permanent: true,
      },
      {
        source: "/dashboard/vendor/menu-items",
        destination: "/dashboard/seller/listings",
        permanent: true,
      },
      {
        source: "/dashboard/vendor/orders",
        destination: "/dashboard/seller/sales",
        permanent: true,
      },
      {
        source: "/dashboard/admin/menu-items",
        destination: "/dashboard/admin/listings",
        permanent: true,
      },
      {
        source: "/dashboard/user/menu",
        destination: "/dashboard/user/browse",
        permanent: true,
      },
    ];
  },

  // Allow external images
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
