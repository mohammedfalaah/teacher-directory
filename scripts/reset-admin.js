#!/usr/bin/env node
/**
 * reset-admin.js
 * 
 * Resets (or creates) the admin user with a known password.
 * Run this if you can't log in:
 *   node scripts/reset-admin.js
 */

const path = require('path');
const fs = require('fs');

// Check dependencies
let Database, bcrypt;
try {
  Database = require('better-sqlite3');
  bcrypt = require('bcryptjs');
} catch (e) {
  console.error('❌ Missing dependencies. Run: npm install');
  process.exit(1);
}

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'teachers.db');

// Create data dir if missing
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  console.log('📁 Created data/ directory');
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Ensure users table exists
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    room_number TEXT,
    profile_image TEXT DEFAULT 'placeholder.png',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
  );

  CREATE TABLE IF NOT EXISTS teacher_subjects (
    teacher_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    PRIMARY KEY (teacher_id, subject_id),
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
  );
`);

const email = 'admin@school.edu';
const password = 'admin123';
const name = 'Administrator';

const hash = bcrypt.hashSync(password, 10);

// Delete existing and re-insert
db.prepare('DELETE FROM users WHERE email = ?').run(email);
db.prepare('INSERT INTO users (email, password, name) VALUES (?, ?, ?)').run(email, hash, name);

// Verify it works
const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
const passwordCheck = bcrypt.compareSync(password, user.password);

db.close();

console.log('\n✅ Admin user reset successfully!');
console.log('─────────────────────────────────');
console.log(`  Email    : ${email}`);
console.log(`  Password : ${password}`);
console.log(`  DB Path  : ${DB_PATH}`);
console.log(`  Password hash valid: ${passwordCheck}`);
console.log('─────────────────────────────────');
console.log('\nNow restart your Next.js server and try logging in again.\n');
