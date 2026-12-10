import axiosInstance from "@/lib/axios";
import type { AuthCredentials, AuthResponse } from "@/types/auth";

export async function login(
  credentials: AuthCredentials
): Promise<AuthResponse> {
  const { data } = await axiosInstance.post<AuthResponse>(
    "/auth/login",
    credentials
  );

  return data;
}

export async function signup(
  credentials: AuthCredentials
): Promise<AuthResponse> {
  const { data } = await axiosInstance.post<AuthResponse>(
    "/auth/signup",
    credentials
  );

  return data;
}

export async function logout(): Promise<AuthResponse> {
  const { data } = await axiosInstance.post<AuthResponse>(
    "/auth/logout"
  );

  return data;
}