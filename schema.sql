CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('parent', 'teacher', 'admin')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  grade VARCHAR(20),
  classroom VARCHAR(20),
  active BOOLEAN DEFAULT TRUE
);

CREATE TABLE parent_students (
  id SERIAL PRIMARY KEY,
  parent_id INT NOT NULL REFERENCES users(id),
  student_id INT NOT NULL REFERENCES students(id),
  UNIQUE(parent_id, student_id)
);

CREATE TABLE pickup_requests (
  id SERIAL PRIMARY KEY,
  parent_id INT NOT NULL REFERENCES users(id),
  student_id INT NOT NULL REFERENCES students(id),
  status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'sent_to_gate', 'picked_up', 'cancelled')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Test data
INSERT INTO users (full_name, email, password_hash, role)
VALUES (
  'Test Parent',
  'parent@example.com',
  '$2b$10$TKFC0DP8S6DaGf6LmLnSKOeayUGO0Mj0Gs/msijKLB6xtq5X7k2gi', -- password: 123456
  'parent'
);

INSERT INTO students (full_name, grade, classroom)
VALUES ('Student One', '3', '3A');

INSERT INTO parent_students (parent_id, student_id)
VALUES (1, 1);
