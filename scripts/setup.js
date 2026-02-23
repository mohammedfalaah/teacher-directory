#!/usr/bin/env node
/**
 * Run this script to set up the database and create the default admin user.
 * Usage: node scripts/setup.js
 */

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'teachers.db');
const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');

// Ensure directories exist
[DATA_DIR, UPLOADS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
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

// Create default admin user
const adminEmail = process.env.ADMIN_EMAIL || 'admin@school.edu';
const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
const adminName = process.env.ADMIN_NAME || 'Administrator';

const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
if (!existing) {
  const hash = bcrypt.hashSync(adminPassword, 12);
  db.prepare('INSERT INTO users (email, password, name) VALUES (?, ?, ?)').run(adminEmail, hash, adminName);
  console.log(`✅ Admin user created: ${adminEmail} / ${adminPassword}`);
} else {
  console.log(`ℹ️  Admin user already exists: ${adminEmail}`);
}

// Create placeholder image if it doesn't exist
const placeholderPath = path.join(UPLOADS_DIR, 'placeholder.png');
if (!fs.existsSync(placeholderPath)) {
  // Create a simple SVG as placeholder and convert info — write a basic PNG-like placeholder
  const svgContent = `<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
    <rect width="200" height="200" fill="#ede8df"/>
    <circle cx="100" cy="80" r="40" fill="#c9a84c" opacity="0.4"/>
    <ellipse cx="100" cy="160" rx="60" ry="40" fill="#c9a84c" opacity="0.4"/>
    <text x="100" y="195" font-family="sans-serif" font-size="11" fill="#5a5a72" text-anchor="middle">No Photo</text>
  </svg>`;
  fs.writeFileSync(placeholderPath.replace('.png', '.svg'), svgContent);
  // Copy as placeholder reference
  fs.writeFileSync(placeholderPath.replace('.png', '.txt'), 'Use an actual placeholder.png image here');
  console.log('ℹ️  Add a placeholder.png image to public/uploads/ for default profile photos');
}

db.close();
console.log('✅ Database setup complete!');
console.log(`📁 Database: ${DB_PATH}`);
console.log(`📁 Uploads: ${UPLOADS_DIR}`);
