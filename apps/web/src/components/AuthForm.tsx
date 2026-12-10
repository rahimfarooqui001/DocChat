"use client";

import Link from "next/link";
import { useAuthForm } from "@/hooks/use-auth-form";
import type { AuthMode } from "@/types/auth";
import { Eye, EyeClosed } from "lucide-react";

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const isLogin = mode === "login";

  const {
    email,
    setEmail,
    password,
    setPassword,
    confirm,
    setConfirm,
    showPassword,
    setShowPassword,
    error,
    loading,
    handleSubmit,
  } = useAuthForm(mode);

  const inputClass =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black focus:ring-1 focus:ring-black";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-white p-8 shadow-sm">
        <Link href="/" className="text-lg font-semibold">
          DocChat
        </Link>

        <h1 className="mt-6 text-2xl font-bold">
          {isLogin ? "Welcome back" : "Create your account"}
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          {isLogin
            ? "Log in to chat with your documents."
            : "Upload documents and ask questions about them."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-medium"
            >
              Email
            </label>

            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-sm font-medium"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={72}
                autoComplete={
                  isLogin ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} pr-16`}
              />

              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-3 text-xs text-gray-500 hover:text-black"
              >
                {showPassword ? <EyeClosed/> : <Eye/>}
              </button>
            </div>

            {!isLogin && (
              <p className="mt-1 text-xs text-gray-500">
                At least 8 characters.
              </p>
            )}
          </div>

          {!isLogin && (
            <div>
              <label
                htmlFor="confirm"
                className="mb-1 block text-sm font-medium"
              >
                Confirm password
              </label>

              <input
                id="confirm"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClass}
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-black px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Log in"
                : "Sign up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          {isLogin
            ? "Don't have an account? "
            : "Already have an account? "}

          <Link
            href={isLogin ? "/signup" : "/login"}
            className="font-medium text-black underline"
          >
            {isLogin ? "Sign up" : "Log in"}
          </Link>
        </p>
      </div>
    </main>
  );
}