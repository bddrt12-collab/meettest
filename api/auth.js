import { sql, send, ensureDb, getBody, hashPassword, verifyPassword, newToken, currentUser } from "../lib/db.js";

// GET  /api/auth                      -> { username } ของ session ปัจจุบัน
// POST /api/auth { action, username, password }
//      action = "register" | "login" | "logout"
export default async function handler(req, res) {
  if (!ensureDb(res)) return;
  try {
    if (req.method === "GET") {
      const username = await currentUser(req);
      if (!username) return send(res, 401, { error: "ยังไม่ได้เข้าสู่ระบบ" });
      return send(res, 200, { username });
    }
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });

    const { action, username: rawUser, password } = getBody(req);

    if (action === "logout") {
      const auth = req.headers.authorization || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (token) await sql`DELETE FROM sessions WHERE token = ${token}`;
      return send(res, 200, { ok: true });
    }

    const username = typeof rawUser === "string" ? rawUser.trim() : "";
    if (!username || typeof password !== "string" || !password) {
      return send(res, 400, { error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" });
    }
    if (username.length > 50) return send(res, 400, { error: "ชื่อผู้ใช้ยาวเกินไป" });

    if (action === "register") {
      const rows = await sql`
        INSERT INTO users (username, password_hash)
        VALUES (${username}, ${hashPassword(password)})
        ON CONFLICT (username) DO NOTHING
        RETURNING username`;
      if (!rows.length) return send(res, 409, { error: "ชื่อผู้ใช้นี้ถูกใช้แล้ว" });
      return send(res, 201, { ok: true });
    }

    if (action === "login") {
      const rows = await sql`SELECT password_hash FROM users WHERE username = ${username}`;
      if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
        return send(res, 401, { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
      }
      const token = newToken();
      await sql`INSERT INTO sessions (token, username) VALUES (${token}, ${username})`;
      return send(res, 200, { token, username });
    }

    return send(res, 400, { error: "action ไม่ถูกต้อง" });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: "เกิดข้อผิดพลาดของระบบ" });
  }
}
