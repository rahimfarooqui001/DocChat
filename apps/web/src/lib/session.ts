import { cookies } from "next/headers";

export type User = { id: string; email: string };

export async function getCurrentUser(): Promise<User | null> {
  const sid = (await cookies()).get("sid")?.value;
  if (!sid) return null;

  try {
    const res = await fetch(
      `${process.env.API_URL ?? "http://localhost:4000"}/auth/me`,
      { headers: { cookie: `sid=${sid}` }, cache: "no-store" }
    );
    if (!res.ok) return null;
    return (await res.json()).user as User;
  } catch {
    return null;
  }
}