import { neon } from "@neondatabase/serverless";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const url = process.env.DATABASE_URL;
export const sql = url ? neon(url) : null;

export const ROOM_IDS = [1, 2, 3, 4];
export const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];
// เวลาที่ใช้ตัดสินว่า "ย้อนหลัง" คือเวลาประเทศไทย
const TZ_OFFSET = "+07:00";

export function send(res, status, data) {
  res.status(status).setHeader("Cache-Control", "no-store");
  res.json(data);
}

export function ensureDb(res) {
  if (!sql) {
    send(res, 500, { error: "ยังไม่ได้ตั้งค่า DATABASE_URL" });
    return false;
  }
  return true;
}

export function getBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(password, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function newToken() {
  return randomBytes(32).toString("hex");
}

export function newId() {
  return randomBytes(9).toString("base64url");
}

export async function currentUser(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const rows = await sql`SELECT username FROM sessions WHERE token = ${token}`;
  return rows[0]?.username ?? null;
}

export function isValidDate(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
}

export function isPastSlot(date, hour) {
  const start = new Date(`${date}T${String(hour).padStart(2, "0")}:00:00${TZ_OFFSET}`);
  return start.getTime() <= Date.now();
}
