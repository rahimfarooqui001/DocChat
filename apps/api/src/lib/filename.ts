import path from "node:path";

export function sanitizeFileName(original: string): string {
  // Some clients send UTF-8 names that arrive decoded as latin1; repair when safe
  let name = original;
  if (![...original].some((c) => c.charCodeAt(0) > 255)) {
    const decoded = Buffer.from(original, "latin1").toString("utf8");
    if (!decoded.includes("\uFFFD")) name = decoded;
  }
  const base = path.basename(name.replace(/\\/g, "/"));
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "").trim();
  return cleaned.slice(0, 200) || "document";
}