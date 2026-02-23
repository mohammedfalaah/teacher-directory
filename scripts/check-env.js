#!/usr/bin/env node
/**
 * check-env.js
 * Diagnoses common setup problems.
 * Run: node scripts/check-env.js
 */

const path = require('path');
const fs = require('fs');

console.log('\n🔍 Teacher Directory — Environment Check\n');

let allGood = true;

function ok(msg) { console.log(`  ✅ ${msg}`); }
function fail(msg) { console.log(`  ❌ ${msg}`); allGood = false; }
function warn(msg) { console.log(`  ⚠️  ${msg}`); }

// 1. Check .env.local
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  ok('.env.local exists');
  const envContent = fs.readFileSync(envPath, 'utf8');

  if (envContent.includes('NEXTAUTH_SECRET=') && !envContent.includes('NEXTAUTH_SECRET=SACpmAc9iJBNxH6hfEImZ22K7HG4+mic0ZSdimMprDY=')) {
    const match = envContent.match(/NEXTAUTH_SECRET=(.+)/);
    const secret = match?.[1]?.trim() || '';
    if (secret.length >= 32) {
      ok(`NEXTAUTH_SECRET is set (${secret.length} chars)`);
    } else {
      fail(`NEXTAUTH_SECRET is too short (${secret.length} chars, need ≥32). Generate with: openssl rand -base64 32`);
    }
  } else {
    fail('NEXTAUTH_SECRET is not set or still has placeholder value');
    console.log('       → Add this to .env.local:');
    console.log('         NEXTAUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'));
  }

  if (envContent.includes('NEXTAUTH_URL=')) {
    ok('NEXTAUTH_URL is set');
  } else {
    fail('NEXTAUTH_URL is not set. Add: NEXTAUTH_URL=http://localhost:3000');
  }
} else {
  fail('.env.local not found');
  console.log('       → Run: cp .env.local.example .env.local  then edit it');
}

// 2. Check database
const dbPath = path.join(__dirname, '..', 'data', 'teachers.db');
if (fs.existsSync(dbPath)) {
  ok(`Database exists: ${dbPath}`);

  try {
    const Database = require('better-sqlite3');
    const bcrypt = require('bcryptjs');
    const db = new Database(dbPath);

    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name);
    const requiredTables = ['users', 'teachers', 'subjects', 'teacher_subjects'];
    const missingTables = requiredTables.filter(t => !tables.includes(t));

    if (missingTables.length === 0) {
      ok(`All tables exist: ${tables.join(', ')}`);
    } else {
      fail(`Missing tables: ${missingTables.join(', ')} — run: node scripts/reset-admin.js`);
    }

    const users = db.prepare('SELECT * FROM users').all();
    if (users.length === 0) {
      fail('No users in database — run: node scripts/reset-admin.js');
    } else {
      ok(`${users.length} user(s) in database`);
      const admin = users.find(u => u.email === 'admin@school.edu');
      if (admin) {
        const valid = bcrypt.compareSync('admin123', admin.password);
        if (valid) {
          ok('Admin password hash is valid for "admin123"');
        } else {
          fail('Admin password hash does NOT match "admin123" — run: node scripts/reset-admin.js');
        }
      } else {
        warn('No admin@school.edu user found. Existing users: ' + users.map(u => u.email).join(', '));
      }
    }

    db.close();
  } catch (e) {
    fail(`Could not read database: ${e.message}`);
    console.log('       → Try: node scripts/reset-admin.js');
  }
} else {
  fail('Database not found — run: node scripts/reset-admin.js');
}

// 3. Check uploads dir
const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
if (fs.existsSync(uploadsDir)) {
  ok('public/uploads/ exists');
} else {
  warn('public/uploads/ does not exist (will be auto-created on first upload)');
}

// 4. Check node_modules
const nmPath = path.join(__dirname, '..', 'node_modules');
if (fs.existsSync(nmPath)) {
  ok('node_modules exists');
} else {
  fail('node_modules not found — run: npm install');
}

console.log('\n' + (allGood ? '🎉 Everything looks good! Try logging in now.' : '⚠️  Fix the issues above then restart the dev server.') + '\n');
