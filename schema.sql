-- โครงสร้างฐานข้อมูล (Neon Postgres)
CREATE TABLE IF NOT EXISTS users (
  username      text PRIMARY KEY CHECK (length(trim(username)) > 0),
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token      text PRIMARY KEY,
  username   text NOT NULL REFERENCES users(username) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id         text PRIMARY KEY,
  room_id    int  NOT NULL CHECK (room_id BETWEEN 1 AND 4),
  date       date NOT NULL,
  hour       int  NOT NULL CHECK (hour BETWEEN 8 AND 16),
  title      text NOT NULL CHECK (length(trim(title)) > 0),
  username   text NOT NULL REFERENCES users(username) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, date, hour)
);

CREATE INDEX IF NOT EXISTS bookings_date_idx ON bookings(date);
