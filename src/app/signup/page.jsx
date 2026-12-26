"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";

import { authClient } from "../lib/auth-client";
import Logo from "../components/brand/Logo";

const SignUpPage = () => {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // ============ ROLE STATE ============
  const [role, setRole] = useState("user");

  // ============ SIGNUP FUNCTION ============
  const handleSignUp = async (e) => {
    e.preventDefault();

    setLoading(true);
    setErrorMessage("");

    const form = e.currentTarget;

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;
    const image = form.imageUrl.value.trim();

    // Buy => role "user"; Sell => role "seller" (+ sellerStatus pending
    // enforced server-side). Never send an admin/arbitrary role.
    const selectedRole = role === "seller" ? "seller" : "user";

    if (image) {
      try {
        const parsed = new URL(image);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error("Invalid protocol");
        }
      } catch {
        setErrorMessage(
          "Please enter a valid image URL starting with http:// or https://.",
        );
        setLoading(false);
        return;
      }
    }

    // Password validation (mirrors server policy)
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z]).{6,128}$/;

    if (!passwordRegex.test(password)) {
      setErrorMessage(
        "Password must contain at least 6 characters, one uppercase and one lowercase letter.",
      );
      setLoading(false);
      return;
    }

    try {
      // ============ BETTER AUTH SIGNUP ============
      const { data, error } = await authClient.signUp.email({
        name,
        email,
        password,
        role: selectedRole,
        image: image || undefined,
      });

      if (error) {
        const errorCode = error.code || "";
        if (
          errorCode === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
          errorCode === "USER_ALREADY_EXISTS"
        ) {
          setErrorMessage(
            "An account with this email already exists. Please sign in instead.",
          );
        } else {
          setErrorMessage(error.message || "Could not create your account.");
        }
        return;
      }

      console.log("BechaKena.com Signup Successful:", data);

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Signup Error:", error);

      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ============ GOOGLE SIGN UP / SIGN IN ============
  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    setErrorMessage("");

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });

      if (error) {
        setErrorMessage(
          error.message || "Google sign-up failed. Please try again.",
        );
      }
    } catch (error) {
      console.error("Google Signup Error:", error);
      setErrorMessage("Google sign-up failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-paper px-4 py-10 text-ink">
      {/* Subtle dot-grid texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]"
        style={{
          backgroundImage:
            "radial-gradient(circle at center, rgba(21,73,58,0.14) 1px, transparent 1.2px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Flat geometric accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full border border-brand-200/70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-accent-100/60"
      />

      {/* ============ SIGNUP CARD ============ */}
      <div className="relative z-10 w-full max-w-[500px] overflow-hidden rounded-3xl border border-line bg-white shadow-lift">
        {/* Brand accent strip */}
        <div className="h-1.5 w-full bg-brand-700" />

        <div className="px-6 py-7 sm:px-8 sm:py-8">
          {/* ============ TOP BAR ============ */}
          <div className="mb-6 flex items-center justify-between">
            <Link
              href="/"
              aria-label="BechaKena.com — home"
              className="rounded-xl"
            >
              <Logo size="sm" />
            </Link>

            <Link
              href="/"
              aria-label="Close signup"
              className="rounded-full p-2 text-muted transition hover:bg-paper-deep hover:text-brand-700"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>

          {/* ============ HEADING ============ */}
          <div className="mb-6">
            <p className="eyebrow">Join the community</p>

            <h1 className="mt-3 text-[30px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[34px]">
              Create your account
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted">
              Buy smart, sell easy, love it twice — join BechaKena.com in under a
              minute.
            </p>
          </div>

          {/* ============ SIGNUP FORM ============ */}
          <form onSubmit={handleSignUp} className="space-y-4">
            {/* FULL NAME */}
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink/70"
              >
                Full name
              </label>

              <input
                id="name"
                type="text"
                name="name"
                placeholder="Your name"
                required
                autoComplete="name"
                className="field"
              />
            </div>

            {/* EMAIL */}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink/70"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="field"
              />
            </div>

            {/* ============ PROFILE IMAGE URL ============ */}
            <div>
              <label
                htmlFor="profileImage"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink/70"
              >
                Profile image URL
                <span className="ml-1 font-semibold normal-case tracking-normal text-subtle">
                  (optional)
                </span>
              </label>

              <input
                id="profileImage"
                type="url"
                name="imageUrl"
                placeholder="https://..."
                autoComplete="url"
                className="field"
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink/70"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="6+ characters, uppercase & lowercase"
                  minLength={6}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                  className="field pr-11"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted transition hover:text-brand-700"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Eye aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* ROLE SELECTION */}
            <fieldset>
              <legend className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink/70">
                I want to
              </legend>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { value: "user", title: "Buy", desc: "Find good deals" },
                  { value: "seller", title: "Sell", desc: "List items to sell" },
                ].map((option) => {
                  const selected = role === option.value;

                  return (
                    <label
                      key={option.value}
                      className={`relative flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-3 transition ${
                        selected
                          ? "border-brand-700 bg-brand-50 shadow-[0_0_0_2px_rgba(21,73,58,0.12)]"
                          : "border-line bg-white hover:border-brand-300 hover:bg-paper/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={selected}
                        onChange={() => setRole(option.value)}
                        className="h-4 w-4 shrink-0 accent-brand-700"
                      />
                      <span className="min-w-0">
                        <span
                          className={`block text-sm font-bold leading-5 ${
                            selected ? "text-brand-900" : "text-ink"
                          }`}
                        >
                          {option.title}
                        </span>
                        <span className="block truncate text-[11px] leading-4 text-subtle">
                          {option.desc}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>

              <p className="mt-2 text-[11px] leading-5 text-subtle">
                {role === "seller"
                  ? "Seller accounts are reviewed before listings go live."
                  : "Browse and buy from verified sellers."}
              </p>
            </fieldset>

            {/* ERROR MESSAGE */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-danger-soft px-4 py-2.5 text-xs font-medium leading-5 text-danger"
              >
                {errorMessage}
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary h-12 w-full text-sm"
            >
              {loading ? (
                <>
                  <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
                  Creating your account...
                </>
              ) : (
                <>
                  Create my account
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* ============ GOOGLE SIGN UP ============ */}
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[11px] font-bold uppercase tracking-wide text-subtle">
              or
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={googleLoading || loading}
            className="btn btn-secondary h-12 w-full text-sm"
          >
            <FcGoogle aria-hidden="true" className="h-5 w-5" />
            {googleLoading ? "Redirecting to Google..." : "Continue with Google"}
          </button>

          {/* ============ LOGIN LINK ============ */}
          <p className="mt-5 text-center text-[13px] text-muted">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-brand-700 transition hover:text-brand-900"
            >
              Sign in
            </Link>
          </p>

          {/* ============ ADMIN NOTICE ============ */}
          <p className="mt-4 flex items-start justify-center gap-1.5 border-t border-line-soft pt-4 text-center text-[11px] leading-5 text-subtle">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600"
            />
            Admin access is reserved and can&apos;t be created through public
            registration.
          </p>
        </div>
      </div>
    </main>
  );
};

export default SignUpPage;
