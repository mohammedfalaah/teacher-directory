import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'data', 'teachers.db');

// Prevent multiple connections in dev (Next.js hot reload)
const globalForDb = global as typeof global & {
  _teacherDb?: Database.Database;
};

export function getDb(): Database.Database {
  if (globalForDb._teacherDb) {
    return globalForDb._teacherDb;
  }

  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const db = new Database(DB_PATH);

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initializeDatabase(db);

  globalForDb._teacherDb = db;
  return db;
}

function initializeDatabase(db: Database.Database) {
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

  // ✅ Create default admin if not exists
  const adminExists = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('admin@school.edu');

  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);

    db.prepare(`
      INSERT INTO users (email, password, name)
      VALUES (?, ?, ?)
    `).run('admin@school.edu', hashedPassword, 'Admin User');

    console.log('✅ Default admin created: admin@school.edu / admin123');
  }
}

//
// ─── TEACHER TYPES ─────────────────────────────────────────────
//

export interface Teacher {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  room_number: string;
  profile_image: string;
  subjects?: string[];
}

export interface Subject {
  id: number;
  name: string;
}

//
// ─── TEACHER CRUD ───────────────────────────────────────────────
//

export function getAllTeachers(letter?: string): Teacher[] {
  const db = getDb();

  let query = `
    SELECT t.*, GROUP_CONCAT(s.name, ',') as subjects_str
    FROM teachers t
    LEFT JOIN teacher_subjects ts ON t.id = ts.teacher_id
    LEFT JOIN subjects s ON ts.subject_id = s.id
  `;

  const params: string[] = [];

  if (letter) {
    query += ` WHERE UPPER(t.last_name) LIKE UPPER(?)`;
    params.push(`${letter}%`);
  }

  query += ` GROUP BY t.id ORDER BY t.last_name, t.first_name`;

  const rows = db.prepare(query).all(...params) as any[];

  return rows.map((r) => ({
    ...r,
    subjects: r.subjects_str ? r.subjects_str.split(',') : [],
  }));
}

export function getTeacherById(id: number): Teacher | null {
  const db = getDb();

  const row = db.prepare(`
    SELECT t.*, GROUP_CONCAT(s.name, ',') as subjects_str
    FROM teachers t
    LEFT JOIN teacher_subjects ts ON t.id = ts.teacher_id
    LEFT JOIN subjects s ON ts.subject_id = s.id
    WHERE t.id = ?
    GROUP BY t.id
  `).get(id) as any;

  if (!row) return null;

  return {
    ...row,
    subjects: row.subjects_str ? row.subjects_str.split(',') : [],
  };
}

export function createTeacher(data: Omit<Teacher, 'id'> & { subjects: string[] }) {
  const db = getDb();

  if (data.subjects.length > 5) {
    throw new Error('Teacher can teach maximum 5 subjects');
  }

  const result = db.prepare(`
    INSERT INTO teachers (first_name, last_name, email, phone, room_number, profile_image)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    data.first_name,
    data.last_name,
    data.email,
    data.phone,
    data.room_number,
    data.profile_image || 'placeholder.png'
  );

  const teacherId = result.lastInsertRowid as number;

  setTeacherSubjects(db, teacherId, data.subjects);

  return getTeacherById(teacherId);
}

export function deleteTeacher(id: number) {
  const db = getDb();
  const result = db.prepare(`DELETE FROM teachers WHERE id = ?`).run(id);
  return result.changes > 0;
}

function setTeacherSubjects(db: Database.Database, teacherId: number, subjects: string[]) {
  db.prepare('DELETE FROM teacher_subjects WHERE teacher_id = ?').run(teacherId);

  for (const name of subjects) {
    const trimmed = name.trim();
    if (!trimmed) continue;

    let subject = db
      .prepare('SELECT id FROM subjects WHERE LOWER(name) = LOWER(?)')
      .get(trimmed) as Subject | undefined;

    if (!subject) {
      const res = db.prepare('INSERT INTO subjects (name) VALUES (?)').run(trimmed);
      subject = { id: res.lastInsertRowid as number, name: trimmed };
    }

    db.prepare(`
      INSERT OR IGNORE INTO teacher_subjects (teacher_id, subject_id)
      VALUES (?, ?)
    `).run(teacherId, subject.id);
  }
}

export function getAllSubjects(): Subject[] {
  const db = getDb();
  return db.prepare('SELECT * FROM subjects ORDER BY name').all() as Subject[];
}

//
// ─── USERS ─────────────────────────────────────────────────────
//

export function getUserByEmail(email: string) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email) as
    | { id: number; email: string; password: string; name: string }
    | undefined;
}

export function createUser(email: string, password: string, name: string) {
  const db = getDb();
  const hashedPassword = bcrypt.hashSync(password, 10);

  return db.prepare(`
    INSERT INTO users (email, password, name)
    VALUES (?, ?, ?)
  `).run(email, hashedPassword, name);
}