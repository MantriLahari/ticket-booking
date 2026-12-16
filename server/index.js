require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();
// const db = new Pool(); // reads the settings from .env
const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 20 });
app.use(cors());
app.use(express.json());

app.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)',
      [name, email, hash]
    );
    res.status(201).json({ message: 'Registered' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already used' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  res.json({ token });
});
function auth(req, res, next) {
  const token = (req.headers.authorization || '').split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}

app.post('/shows', auth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admins only' });
  }
  const { title, startsAt, price } = req.body;
  const show = await db.query(
    'INSERT INTO shows (title, starts_at, price) VALUES ($1, $2, $3) RETURNING id',
    [title, startsAt, price]
  );
  const id = show.rows[0].id;
  await db.query(
    "INSERT INTO seats (show_id, seat_no) SELECT $1, 'A' || n FROM generate_series(1, 20) n",
    [id]
  );
  res.status(201).json({ showId: id });
});

app.get('/shows', async (req, res) => {
  const result = await db.query('SELECT * FROM shows ORDER BY starts_at');
  res.json(result.rows);
});

app.get('/shows/:id/seats', async (req, res) => {
  const result = await db.query(
    // 'SELECT id, seat_no, status FROM seats WHERE show_id = $1 ORDER BY id',
        `SELECT id, seat_no,
       CASE WHEN status = 'held' AND held_until < now()
            THEN 'available' ELSE status END AS status
     FROM seats WHERE show_id = $1 ORDER BY id`,
    [req.params.id]
  );
  res.json(result.rows);
});
app.post('/seats/:id/hold', auth, async (req, res) => {
  const result = await db.query(
    `UPDATE seats
     SET status = 'held', held_by = $1,
         held_until = now() + interval '5 minutes'
     WHERE id = $2
       AND (status = 'available'
            OR (status = 'held' AND held_until < now()))
     RETURNING id`,
    [req.user.id, req.params.id]
  );
  if (result.rows.length === 0) {
    return res.status(409).json({ error: 'Seat is not available' });
  }
  res.json({ message: 'Seat held for 5 minutes' });
});
app.post('/bookings', auth, async (req, res) => {
  const { seatId } = req.body || {};
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const seat = await client.query(
      `UPDATE seats
       SET status = 'booked', held_by = NULL, held_until = NULL
       WHERE id = $1 AND status = 'held'
         AND held_by = $2 AND held_until > now()
       RETURNING id`,
      [seatId, req.user.id]
    );
    if (seat.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Hold this seat first' });
    }

    const booking = await client.query(
      'INSERT INTO bookings (user_id) VALUES ($1) RETURNING id',
      [req.user.id]
    );
    await client.query(
      'INSERT INTO booking_seats (booking_id, seat_id) VALUES ($1, $2)',
      [booking.rows[0].id, seatId]
    );

    await client.query('COMMIT');
    res.status(201).json({ bookingId: booking.rows[0].id });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// app.listen(5000, () => console.log('Server running on port 5000'));
app.listen(process.env.PORT || 5000, () => console.log('Server running'));

