import { Router, type Request, type Response } from 'express'
import { getDb, saveDb } from '../db.js'

const router = Router()

function run(sql: string, params: any[] = []): number {
  const db = getDb()
  const stmt = db.prepare(sql)
  stmt.bind(params)
  stmt.step()
  stmt.free()
  const row = db.exec('SELECT last_insert_rowid() as id')
  const id = row.length ? row[0].values[0][0] as number : 0
  return id
}

function queryOne(sql: string, params: any[] = []): any | null {
  const db = getDb()
  const stmt = db.prepare(sql)
  stmt.bind(params)
  let result: any = null
  if (stmt.step()) {
    result = stmt.getAsObject()
  }
  stmt.free()
  return result
}

function queryAll(sql: string, params: any[] = []): any[] {
  const db = getDb()
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const results: any[] = []
  while (stmt.step()) {
    results.push(stmt.getAsObject())
  }
  stmt.free()
  return results
}

const SNAPSHOT_SELECT = `s.id, s.weaponId, s.totalHits, s.totalTime, s.totalForce, s.maxImpactForce, s.maxImpactAmplitude, s.avgForce, s.gateDurability, s.gateMaterialId, s.score, s.createdAt, w.weight, w.amplitude`;

function formatSnapshotRow(row: any): any {
  const { weight, amplitude, ...snapshot } = row
  return { ...snapshot, weapon: { weight, amplitude } }
}

router.post('/weapons', async (req: Request, res: Response): Promise<void> => {
  try {
    const { weight, amplitude } = req.body
    if (weight == null || amplitude == null) {
      res.status(400).json({ success: false, error: 'weight and amplitude are required' })
      return
    }
    const id = run('INSERT INTO weapons (weight, amplitude) VALUES (?, ?)', [weight, amplitude])
    saveDb()
    const weapon = queryOne('SELECT * FROM weapons WHERE id = ?', [id])
    res.status(201).json({ success: true, data: weapon })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/weapons/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const weapon = queryOne('SELECT * FROM weapons WHERE id = ?', [Number(req.params.id)])
    if (!weapon) {
      res.status(404).json({ success: false, error: 'Weapon not found' })
      return
    }
    res.json({ success: true, data: weapon })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/snapshots', async (req: Request, res: Response): Promise<void> => {
  try {
    const { weaponId, totalHits, totalTime, totalForce, maxImpactForce, maxImpactAmplitude, avgForce, gateDurability, gateMaterialId, score } = req.body
    if (weaponId == null || totalHits == null || totalTime == null || totalForce == null || score == null) {
      res.status(400).json({ success: false, error: 'weaponId, totalHits, totalTime, totalForce, and score are required' })
      return
    }
    const id = run(
      'INSERT INTO snapshots (weaponId, totalHits, totalTime, totalForce, maxImpactForce, maxImpactAmplitude, avgForce, gateDurability, gateMaterialId, score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [weaponId, totalHits, totalTime, totalForce, maxImpactForce || 0, maxImpactAmplitude || 0, avgForce || 0, gateDurability ?? 0, gateMaterialId || 'iron', score]
    )
    saveDb()
    const snapshot = queryOne('SELECT * FROM snapshots WHERE id = ?', [id])
    res.status(201).json({ success: true, data: snapshot })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/snapshots/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const row = queryOne(
      `SELECT ${SNAPSHOT_SELECT} FROM snapshots s JOIN weapons w ON s.weaponId = w.id WHERE s.id = ?`,
      [Number(req.params.id)]
    )
    if (!row) {
      res.status(404).json({ success: false, error: 'Snapshot not found' })
      return
    }
    res.json({ success: true, data: formatSnapshotRow(row) })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/leaderboard', async (_req: Request, res: Response): Promise<void> => {
  try {
    const rows = queryAll(
      `SELECT ${SNAPSHOT_SELECT} FROM snapshots s JOIN weapons w ON s.weaponId = w.id ORDER BY s.score DESC LIMIT 10`
    )
    const leaderboard = rows.map(formatSnapshotRow)
    res.json({ success: true, data: leaderboard })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/siege-weapons', async (_req: Request, res: Response): Promise<void> => {
  try {
    const weapons = queryAll('SELECT * FROM siege_weapons ORDER BY era, baseWeight ASC')
    res.json({ success: true, data: weapons })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/siege-weapons/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const weapon = queryOne('SELECT * FROM siege_weapons WHERE id = ?', [Number(req.params.id)])
    if (!weapon) {
      res.status(404).json({ success: false, error: 'Siege weapon not found' })
      return
    }
    res.json({ success: true, data: weapon })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/analysis/breakthrough', async (_req: Request, res: Response): Promise<void> => {
  try {
    const totalSnapshots = queryAll('SELECT COUNT(*) as count FROM snapshots')
    const total = totalSnapshots.length ? (totalSnapshots[0] as any).count || (totalSnapshots[0] as any).COUNT : 0

    if (total === 0) {
      res.json({
        success: true,
        data: {
          totalBreaches: 0,
          avgHits: 0,
          avgTime: 0,
          avgScore: 0,
          materialStats: {},
          forceDecayRate: 0,
          topMaterial: null,
          weaponEfficiency: [],
        },
      })
      return
    }

    const stats = queryAll(`
      SELECT
        AVG(totalHits) as avgHits,
        AVG(totalTime) as avgTime,
        AVG(score) as avgScore,
        AVG(totalForce) as avgTotalForce,
        AVG(maxImpactForce) as avgMaxForce,
        AVG(avgForce) as avgAvgForce
      FROM snapshots
    `)
    const s = stats[0] || {}

    const materialRows = queryAll(`
      SELECT
        gateMaterialId,
        COUNT(*) as count,
        AVG(totalHits) as avgHits,
        AVG(totalTime) as avgTime,
        AVG(score) as avgScore,
        AVG(maxImpactForce) as avgMaxForce
      FROM snapshots
      GROUP BY gateMaterialId
      ORDER BY avgScore DESC
    `)

    const materialStats: Record<string, any> = {}
    let topMaterial: string | null = null
    let topScore = -1
    for (const row of materialRows) {
      const mid = (row as any).gateMaterialId
      materialStats[mid] = {
        count: (row as any).count,
        avgHits: (row as any).avgHits,
        avgTime: (row as any).avgTime,
        avgScore: (row as any).avgScore,
        avgMaxForce: (row as any).avgMaxForce,
      }
      if ((row as any).avgScore > topScore) {
        topScore = (row as any).avgScore
        topMaterial = mid
      }
    }

    const weaponRows = queryAll(`
      SELECT
        w.weight,
        w.amplitude,
        AVG(s.totalHits) as avgHits,
        AVG(s.score) as avgScore,
        AVG(s.maxImpactForce) as avgMaxForce
      FROM snapshots s
      JOIN weapons w ON s.weaponId = w.id
      GROUP BY w.weight, w.amplitude
      ORDER BY avgScore DESC
      LIMIT 5
    `)

    const forceDecayRate = 0.92

    res.json({
      success: true,
      data: {
        totalBreaches: total,
        avgHits: (s as any).avgHits || 0,
        avgTime: (s as any).avgTime || 0,
        avgScore: (s as any).avgScore || 0,
        avgTotalForce: (s as any).avgTotalForce || 0,
        avgMaxForce: (s as any).avgMaxForce || 0,
        avgAvgForce: (s as any).avgAvgForce || 0,
        materialStats,
        forceDecayRate,
        topMaterial,
        weaponEfficiency: weaponRows,
      },
    })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
