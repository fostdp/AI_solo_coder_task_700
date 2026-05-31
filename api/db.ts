import initSqlJs, { type Database } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_PATH = path.join(__dirname, '..', 'data', 'siege.db')

let db: Database | null = null

async function initDb(): Promise<Database> {
  if (db) return db

  const SQL = await initSqlJs()

  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS weapons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      weight REAL NOT NULL,
      amplitude REAL NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      weaponId INTEGER NOT NULL,
      totalHits INTEGER NOT NULL,
      totalTime REAL NOT NULL,
      totalForce REAL NOT NULL,
      maxImpactForce REAL NOT NULL DEFAULT 0,
      maxImpactAmplitude REAL NOT NULL DEFAULT 0,
      avgForce REAL NOT NULL DEFAULT 0,
      gateDurability REAL NOT NULL DEFAULT 0,
      gateMaterialId TEXT NOT NULL DEFAULT 'iron',
      score REAL NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (weaponId) REFERENCES weapons(id)
    );
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS siege_weapons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL DEFAULT 'ram',
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      baseWeight REAL NOT NULL DEFAULT 200,
      baseAmplitude REAL NOT NULL DEFAULT 60,
      efficiency REAL NOT NULL DEFAULT 1.0,
      era TEXT NOT NULL DEFAULT '春秋',
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `)

  try { db.run(`ALTER TABLE snapshots ADD COLUMN maxImpactForce REAL NOT NULL DEFAULT 0;`) } catch {}
  try { db.run(`ALTER TABLE snapshots ADD COLUMN gateMaterialId TEXT NOT NULL DEFAULT 'iron';`) } catch {}
  try { db.run(`ALTER TABLE snapshots ADD COLUMN maxImpactAmplitude REAL NOT NULL DEFAULT 0;`) } catch {}
  try { db.run(`ALTER TABLE snapshots ADD COLUMN avgForce REAL NOT NULL DEFAULT 0;`) } catch {}

  db.run(`CREATE INDEX IF NOT EXISTS idx_snapshots_score ON snapshots(score DESC);`)
  db.run(`CREATE INDEX IF NOT EXISTS idx_snapshots_weaponId ON snapshots(weaponId);`)
  db.run(`CREATE INDEX IF NOT EXISTS idx_snapshots_material ON snapshots(gateMaterialId);`)

  const count = db.exec('SELECT COUNT(*) as c FROM siege_weapons')
  const rowCount = count.length ? (count[0].values[0][0] as number) : 0
  if (rowCount === 0) {
    db.run(`INSERT INTO siege_weapons (type, name, description, baseWeight, baseAmplitude, efficiency, era) VALUES
      ('ram', '简易冲车', '最基础的攻城冲车，木质结构', 150, 50, 0.85, '春秋'),
      ('ram', '铁头冲车', '加装铁质撞头的改良冲车', 250, 55, 1.0, '战国'),
      ('ram', '重型冲车', '覆盖铁甲的重型攻城器械', 400, 65, 1.15, '秦汉'),
      ('ram', '霹雳车', '配重增强的巨型攻城锤', 500, 75, 1.3, '三国'),
      ('tower', '攻城塔', '居高临下的多功能攻城塔', 300, 40, 0.7, '战国'),
      ('catapult', '投石车', '远程抛射攻城器械', 350, 80, 0.9, '春秋')
    ;`)
  }

  saveDb()

  return db
}

function getDb(): Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.')
  }
  return db
}

function saveDb(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

export { initDb, getDb, saveDb }
