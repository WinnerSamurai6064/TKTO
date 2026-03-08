import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";
import pg from "pg";

const { Client } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database Initialization
// On Netlify, SQLite will be read-only and ephemeral.
// We use PostgreSQL (Supabase) if DATABASE_URL is provided.
const db = new Database("knights.db");

// Initialize SQLite with similar schema for local dev
db.exec(`
  CREATE TABLE IF NOT EXISTS organizations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    real_name TEXT NOT NULL,
    knight_title TEXT,
    gender TEXT,
    current_rank_id INTEGER DEFAULT 1,
    organization_id INTEGER,
    role TEXT DEFAULT 'member',
    is_verified INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ranks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    level INTEGER NOT NULL,
    gender TEXT,
    branch TEXT,
    requirement_days INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS rank_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    old_rank_id INTEGER,
    new_rank_id INTEGER,
    changed_by INTEGER,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    serial_number TEXT UNIQUE NOT NULL,
    user_id INTEGER,
    rank_id INTEGER,
    issue_date TEXT,
    is_revoked INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS missions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT DEFAULT 'global', -- 'global' or 'personal'
    user_id INTEGER, -- NULL for global
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    author_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed Ranks if empty
const rankCount = db.prepare("SELECT COUNT(*) as count FROM ranks").get().count;
if (rankCount === 0) {
  const maleRanks: any[] = [
    { name: 'Seeker', level: 1, gender: 'male' },
    { name: 'Knight', level: 2, gender: 'male' },
    { name: 'Guard Knight', level: 3, gender: 'male' },
    { name: 'Knight of the Watch', level: 4, gender: 'male' },
    { name: 'Knight of the Guild', level: 5, gender: 'male' },
    { name: 'Knight of Golden Order', level: 6, gender: 'male' },
    { name: 'Knight of the Shining Light', level: 7, gender: 'male' },
    { name: 'Royal Knight', level: 8, gender: 'male' },
    { name: 'Noble Man', level: 9, gender: 'male' },
    { name: 'General', level: 10, gender: 'male' },
    { name: 'Bourgeoisie Choice', level: 11, gender: 'male', branch: 'bourgeoisie' },
    { name: 'High Knight Council Choice', level: 11, gender: 'male', branch: 'high_knight_council' },
    { name: 'Excellence', level: 12, gender: 'male', branch: 'bourgeoisie' },
    { name: 'Lord', level: 12, gender: 'male', branch: 'high_knight_council' },
    { name: 'Member of High Society', level: 13, gender: 'male' }
  ];

  const femaleRanks: any[] = [
    { name: 'Seeker Maiden', level: 1, gender: 'female' },
    { name: 'Valor Maiden', level: 2, gender: 'female' },
    { name: 'Prestigious Lady', level: 3, gender: 'female' },
    { name: 'Woman of Substance', level: 4, gender: 'female' },
    { name: 'Maiden of the Sword', level: 5, gender: 'female' },
    { name: 'Knight of the Guild', level: 6, gender: 'female' },
    { name: 'Knight of the Golden Order', level: 7, gender: 'female' },
    { name: 'Grand Knighted Maiden', level: 8, gender: 'female' },
    { name: 'Prize of the Season', level: 9, gender: 'female' },
    { name: 'Member of High Society', level: 10, gender: 'female' }
  ];

  const insertRank = db.prepare("INSERT INTO ranks (name, level, gender, branch) VALUES (?, ?, ?, ?)");
  maleRanks.forEach(r => insertRank.run(r.name, r.level, r.gender, r.branch || null));
  femaleRanks.forEach(r => insertRank.run(r.name, r.level, r.gender, r.branch || null));
}

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || "medieval_secret_key_123";

app.use(express.json());
app.use(cookieParser());

// --- SUPABASE CONNECTION CHECK ---
if (process.env.DATABASE_URL) {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  client.connect()
    .then(() => console.log("✅ SUPABASE CONNECTION: SUCCESSFUL"))
    .catch((err) => console.error("❌ SUPABASE CONNECTION: FAILED", err.message))
    .finally(() => client.end());
}

// --- ADMIN SEEDING ---
const seedAdmin = async () => {
  const adminUser = process.env.ADMIN_USERNAME || "theking@admin.com";
  const adminPass = process.env.ADMIN_PASSWORD || "adminpassword123";

  const existingAdmin = db.prepare("SELECT * FROM users WHERE email = ?").get(adminUser);
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPass, 10);
    db.prepare(`
      INSERT INTO users (email, password_hash, real_name, knight_title, gender, role, is_verified, current_rank_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(adminUser, hashedPassword, "The King", "The King of the Order", "male", "admin", 1, 1);
    console.log(`Admin user seeded: ${adminUser}`);
  }
};
seedAdmin();

// --- AUTH ROUTES ---
app.post("/api/auth/signup", async (req, res) => {
  const { email, password, realName, gender, organizationId } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const knightTitle = `Seeker ${realName.split(' ')[0]}`;
    
    const result = db.prepare(`
      INSERT INTO users (email, password_hash, real_name, knight_title, gender, organization_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(email, hashedPassword, realName, knightTitle, gender, organizationId || null);

    res.status(201).json({ message: "User created", userId: result.lastInsertRowid });
  } catch (err) {
    res.status(400).json({ error: "Email already exists or invalid data" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: "24h" });
  
  res.cookie("token", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/"
  });

  res.json({ 
    token,
    user: { id: user.id, email: user.email, realName: user.real_name, role: user.role, rankId: user.current_rank_id } 
  });
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out" });
});

// --- AUTH MIDDLEWARE ---
const authenticate = (req: any, res: any, next: any) => {
  let token = req.cookies.token;
  if (!token && req.headers.authorization) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
};

const isAdmin = (req: any, res: any, next: any) => {
  let token = req.cookies.token;
  if (!token && req.headers.authorization) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (decoded.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
    req.adminId = decoded.userId;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
};

// --- USER DATA ---
app.get("/api/user/me", authenticate, (req, res) => {
  try {
    const user = db.prepare(`
      SELECT u.*, r.name as rank_name, r.level as rank_level 
      FROM users u 
      JOIN ranks r ON u.current_rank_id = r.id 
      WHERE u.id = ?
    `).get((req as any).userId);
    
    res.json({ ...user, whatsapp_link: process.env.WHATSAPP_LINK || "https://chat.whatsapp.com/invite/example" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/user/missions", authenticate, (req, res) => {
  try {
    const missions = db.prepare(`
      SELECT * FROM missions 
      WHERE type = 'global' OR (type = 'personal' AND user_id = ?)
      ORDER BY created_at DESC
    `).all((req as any).userId);
    res.json(missions);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/admin/members", isAdmin, (req, res) => {
  const members = db.prepare(`
    SELECT u.id, u.email, u.real_name, u.knight_title, u.gender, u.role, r.name as rank_name, r.level as rank_level
    FROM users u
    JOIN ranks r ON u.current_rank_id = r.id
    WHERE u.role != 'admin'
  `).all();
  res.json(members);
});

app.post("/api/admin/promote/:userId", isAdmin, (req, res) => {
  const { userId } = req.params;
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const currentRank = db.prepare("SELECT * FROM ranks WHERE id = ?").get(user.current_rank_id);
  const nextRank = db.prepare("SELECT * FROM ranks WHERE level = ? AND gender = ? AND (branch IS NULL OR branch = ?) LIMIT 1")
    .get(currentRank.level + 1, user.gender, currentRank.branch || null);

  if (nextRank) {
    db.prepare("UPDATE users SET current_rank_id = ? WHERE id = ?").run(nextRank.id, userId);
    db.prepare("INSERT INTO rank_history (user_id, old_rank_id, new_rank_id, changed_by, reason) VALUES (?, ?, ?, ?, ?)")
      .run(userId, currentRank.id, nextRank.id, (req as any).adminId, "Manual promotion by King");
    res.json({ message: "User promoted", nextRank: nextRank.name });
  } else {
    res.status(400).json({ error: "No further ranks available" });
  }
});

app.post("/api/admin/demote/:userId", isAdmin, (req, res) => {
  const { userId } = req.params;
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const currentRank = db.prepare("SELECT * FROM ranks WHERE id = ?").get(user.current_rank_id);
  if (currentRank.level <= 1) return res.status(400).json({ error: "Already at lowest rank" });

  const prevRank = db.prepare("SELECT * FROM ranks WHERE level = ? AND gender = ? AND (branch IS NULL OR branch = ?) LIMIT 1")
    .get(currentRank.level - 1, user.gender, currentRank.branch || null);

  if (prevRank) {
    db.prepare("UPDATE users SET current_rank_id = ? WHERE id = ?").run(prevRank.id, userId);
    db.prepare("INSERT INTO rank_history (user_id, old_rank_id, new_rank_id, changed_by, reason) VALUES (?, ?, ?, ?, ?)")
      .run(userId, currentRank.id, prevRank.id, (req as any).adminId, "Manual demotion by King");
    res.json({ message: "User demoted", prevRank: prevRank.name });
  } else {
    res.status(400).json({ error: "No previous rank available" });
  }
});

app.get("/api/admin/missions", isAdmin, (req, res) => {
  const missions = db.prepare("SELECT * FROM missions ORDER BY created_at DESC").all();
  res.json(missions);
});

app.post("/api/admin/missions", isAdmin, (req, res) => {
  const { title, description, type, userId } = req.body;
  const result = db.prepare(`
    INSERT INTO missions (title, description, type, user_id)
    VALUES (?, ?, ?, ?)
  `).run(title, description, type || 'global', userId || null);
  res.json({ message: "Mission created", id: result.lastInsertRowid });
});

app.delete("/api/admin/missions/:id", isAdmin, (req, res) => {
  db.prepare("DELETE FROM missions WHERE id = ?").run(req.params.id);
  res.json({ message: "Mission removed" });
});

app.post("/api/admin/self-promote", isAdmin, (req, res) => {
  const adminId = (req as any).adminId;
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(adminId);
  const currentRank = db.prepare("SELECT * FROM ranks WHERE id = ?").get(user.current_rank_id);
  const nextRank = db.prepare("SELECT * FROM ranks WHERE level = ? AND gender = ? LIMIT 1")
    .get(currentRank.level + 1, user.gender);

  if (nextRank) {
    db.prepare("UPDATE users SET current_rank_id = ? WHERE id = ?").run(nextRank.id, adminId);
    db.prepare("INSERT INTO rank_history (user_id, old_rank_id, new_rank_id, changed_by, reason) VALUES (?, ?, ?, ?, ?)")
      .run(adminId, currentRank.id, nextRank.id, adminId, "Self-promotion");
    res.json({ message: "You have ascended!", nextRank: nextRank.name });
  } else {
    res.status(400).json({ error: "No further ranks available" });
  }
});

app.get("/api/posts", (req, res) => {
  const posts = db.prepare(`
    SELECT p.*, u.real_name as author_name 
    FROM posts p 
    JOIN users u ON p.author_id = u.id 
    ORDER BY p.created_at DESC
  `).all();
  res.json(posts);
});

app.post("/api/admin/posts", isAdmin, (req, res) => {
  const { title, content } = req.body;
  const authorId = (req as any).adminId;
  db.prepare("INSERT INTO posts (title, content, author_id) VALUES (?, ?, ?)").run(title, content, authorId);
  res.json({ message: "Post created" });
});

app.get("/api/admin/db-status", isAdmin, async (req, res) => {
  const status: any = { sqlite: "Active", supabase: "Inactive", error: null };
  if (process.env.DATABASE_URL) {
    const client = new Client({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });
    try {
      await client.connect();
      status.supabase = "Active";
    } catch (err: any) {
      status.supabase = "Failed";
      status.error = err.message;
    } finally {
      await client.end();
    }
  }
  res.json(status);
});

app.get("/api/certificates/download/:userId", authenticate, async (req, res) => {
  const { userId } = req.params;
  if ((req as any).userId !== parseInt(userId) && (req as any).userRole !== 'admin') {
    return res.status(403).json({ error: "Forbidden" });
  }

  const user = db.prepare(`
    SELECT u.*, r.name as rank_name 
    FROM users u 
    JOIN ranks r ON u.current_rank_id = r.id 
    WHERE u.id = ?
  `).get(userId);

  if (!user) return res.status(404).json({ error: "User not found" });

  const doc = new PDFDocument({ size: "A4", layout: "landscape" });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=certificate_${user.id}.pdf`);
  doc.pipe(res);
  doc.rect(0, 0, doc.page.width, doc.page.height).fill("#f5f2ed");
  doc.fillColor("#1e3a8a").fontSize(40).font("Helvetica-Bold").text("DIPLOMA OF HONOR", 0, 100, { align: "center" });
  doc.fillColor("#1a1a1a").fontSize(20).font("Helvetica-Oblique").text("By the Grace of the King and the High Council", 0, 160, { align: "center" });
  doc.fontSize(36).font("Helvetica-Bold").text(user.real_name.toUpperCase(), 0, 260, { align: "center" });
  doc.fillColor("#d4af37").fontSize(30).font("Helvetica-Bold").text(user.rank_name, 0, 360, { align: "center" });
  doc.end();
});

export { app };
