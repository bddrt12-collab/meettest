import { sql, send, ensureDb, getBody, currentUser, newId, isValidDate, isPastSlot, ROOM_IDS, HOURS } from "../lib/db.js";

// GET    /api/bookings?date=YYYY-MM-DD
// POST   /api/bookings { roomId, date, hour, title }
// DELETE /api/bookings?id=...
export default async function handler(req, res) {
  if (!ensureDb(res)) return;
  try {
    const username = await currentUser(req);
    if (!username) return send(res, 401, { error: "กรุณาเข้าสู่ระบบ" });

    if (req.method === "GET") {
      const date = req.query?.date;
      if (!isValidDate(date)) return send(res, 400, { error: "วันที่ไม่ถูกต้อง" });
      const rows = await sql`
        SELECT id, room_id AS "roomId", to_char(date, 'YYYY-MM-DD') AS date, hour, title, username
        FROM bookings WHERE date = ${date} ORDER BY hour, room_id`;
      return send(res, 200, { bookings: rows });
    }

    if (req.method === "POST") {
      const body = getBody(req);
      const roomId = Number(body.roomId);
      const hour = Number(body.hour);
      const date = body.date;
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!ROOM_IDS.includes(roomId) || !HOURS.includes(hour) || !isValidDate(date)) {
        return send(res, 400, { error: "ข้อมูลการจองไม่ถูกต้อง" });
      }
      if (!title) return send(res, 400, { error: "กรุณากรอกหัวข้อการประชุม" });
      if (title.length > 200) return send(res, 400, { error: "หัวข้อยาวเกินไป" });
      if (isPastSlot(date, hour)) return send(res, 400, { error: "ไม่สามารถจองย้อนหลังได้" });

      const rows = await sql`
        INSERT INTO bookings (id, room_id, date, hour, title, username)
        VALUES (${newId()}, ${roomId}, ${date}, ${hour}, ${title}, ${username})
        ON CONFLICT (room_id, date, hour) DO NOTHING
        RETURNING id, room_id AS "roomId", to_char(date, 'YYYY-MM-DD') AS date, hour, title, username`;
      if (!rows.length) return send(res, 409, { error: "ช่องนี้ถูกจองแล้ว" });
      return send(res, 201, { booking: rows[0] });
    }

    if (req.method === "DELETE") {
      const id = req.query?.id;
      if (!id) return send(res, 400, { error: "ไม่พบรหัสการจอง" });
      const rows = await sql`SELECT username FROM bookings WHERE id = ${id}`;
      if (!rows.length) return send(res, 404, { error: "ไม่พบการจองนี้" });
      if (rows[0].username !== username) {
        return send(res, 403, { error: "ยกเลิกได้เฉพาะการจองของตัวเอง" });
      }
      await sql`DELETE FROM bookings WHERE id = ${id} AND username = ${username}`;
      return send(res, 200, { ok: true });
    }

    return send(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: "เกิดข้อผิดพลาดของระบบ" });
  }
}
