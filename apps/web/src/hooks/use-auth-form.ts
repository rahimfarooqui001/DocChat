"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import type { FormEvent } from "react";

import { login, signup } from "@/services/auth.service";
import type { AuthMode } from "@/types/auth";

export function useAuthForm(mode: AuthMode) {
  const router = useRouter();

  const isLogin = mode === "login";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!isLogin && password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const credentials = { email, password };

      if (isLogin) {
        await login(credentials);
      } else {
        await signup(credentials);
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.message === "UNAUTHORIZED"
            ? "Your session has expired. Please log in again."
            : err.response?.data?.error ??
                err.response?.data?.message ??
                "Something went wrong"
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong"
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return {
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
  };
}