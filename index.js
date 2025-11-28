// index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const app = express();
app.use(cors());
app.use(express.json());

// --- PostgreSQL connection ---
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false
});

// --- Test route to check server is alive ---
app.get('/api/ping', (req, res) => {
  res.json({ message: 'pong' });
});

// --- Test route to check DB connection ---
app.get('/api/db-test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ now: result.rows[0].now });
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ error: 'DB error' });
  }
});

// Auth middleware
function auth(requiredRoles = []) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'No token provided' });

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (requiredRoles.length && !requiredRoles.includes(payload.role)) {
        return res.status(403).json({ message: 'Forbidden' });
      }
      req.user = payload;
      next();
    } catch (err) {
      return res.status(401).json({ message: 'Invalid token' });
    }
  };
}

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, role: user.role, full_name: user.full_name },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({ token, role: user.role, full_name: user.full_name });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/students/my   (for parent)
app.get('/api/students/my', auth(['parent']), async (req, res) => {
  try {
    const parentId = req.user.id;
    const { rows } = await pool.query(
      `SELECT s.*
       FROM students s
       JOIN parent_students ps ON ps.student_id = s.id
       WHERE ps.parent_id = $1`,
      [parentId]
    );
    res.json(rows);
  } catch (err) {
    console.error('students/my error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/pickups   (parent "I'm here")
app.post('/api/pickups', auth(['parent']), async (req, res) => {
  const parentId = req.user.id;
  const { student_id } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO pickup_requests (parent_id, student_id, status)
       VALUES ($1, $2, 'pending')
       RETURNING *`,
      [parentId, student_id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('pickup create error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/pickups/open  (for school dashboard)
app.get('/api/pickups/open', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT pr.*, u.full_name AS parent_name, s.full_name AS student_name, s.classroom
       FROM pickup_requests pr
       JOIN users u ON pr.parent_id = u.id
       JOIN students s ON pr.student_id = s.id
       WHERE pr.status IN ('pending', 'sent_to_gate')
       ORDER BY pr.created_at ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('pickups/open error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
