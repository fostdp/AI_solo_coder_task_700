import { create } from 'zustand'
import { GATE_MATERIALS, getGateMaterial, siegeFramework, type GateMaterial, type SiegeSnapshot, type SiegeHitRecord } from '@/game/physics'

interface LeaderboardEntry {
  id: number
  weapon: { weight: number; amplitude: number }
  totalHits: number
  totalTime: number
  totalForce: number
  maxImpactForce: number
  maxImpactAmplitude: number
  avgForce: number
  gateMaterialId: string
  score: number
  createdAt: string
}

interface SiegeWeapon {
  id: number
  type: string
  name: string
  description: string
  baseWeight: number
  baseAmplitude: number
  efficiency: number
  era: string
}

interface BreakthroughAnalysis {
  totalBreaches: number
  avgHits: number
  avgTime: number
  avgScore: number
  avgTotalForce: number
  avgMaxForce: number
  avgAvgForce: number
  materialStats: Record<string, { count: number; avgHits: number; avgTime: number; avgScore: number; avgMaxForce: number }>
  forceDecayRate: number
  topMaterial: string | null
  weaponEfficiency: Array<{ weight: number; amplitude: number; avgHits: number; avgScore: number; avgMaxForce: number }>
}

interface GameState {
  weight: number
  amplitude: number
  gateMaterialId: string
  durability: number
  impactForce: number
  maxImpactForce: number
  cumulativeForce: number
  totalHits: number
  totalTime: number
  currentAmplitude: number
  hitRecords: SiegeHitRecord[]
  phase: 'idle' | 'swinging' | 'impact' | 'broken'
  snapshot: SiegeSnapshot | null
  leaderboard: LeaderboardEntry[]
  siegeWeapons: SiegeWeapon[]
  analysis: BreakthroughAnalysis | null
  isPlaying: boolean
}

interface GameActions {
  setWeight: (weight: number) => void
  setAmplitude: (amplitude: number) => void
  setGateMaterial: (id: string) => void
  setGameState: (state: Partial<GameState>) => void
  setSnapshot: (snapshot: SiegeSnapshot) => void
  setLeaderboard: (entries: LeaderboardEntry[]) => void
  startGame: () => void
  resetGame: () => void
  fetchLeaderboard: () => Promise<void>
  fetchSiegeWeapons: () => Promise<void>
  fetchAnalysis: () => Promise<void>
  applySiegeWeapon: (weapon: SiegeWeapon) => void
  saveResult: (snapshot: SiegeSnapshot) => Promise<void>
  getGateMaterial: () => GateMaterial
  predictForce: () => number
}

const initialState: GameState = {
  weight: 200,
  amplitude: 60,
  gateMaterialId: 'iron',
  durability: 100,
  impactForce: 0,
  maxImpactForce: 0,
  cumulativeForce: 0,
  totalHits: 0,
  totalTime: 0,
  currentAmplitude: 0,
  hitRecords: [],
  phase: 'idle',
  snapshot: null,
  leaderboard: [],
  siegeWeapons: [],
  analysis: null,
  isPlaying: false,
}

export const useGameStore = create<GameState & GameActions>((set, get) => ({
  ...initialState,

  setWeight: (weight) => set({ weight }),
  setAmplitude: (amplitude) => set({ amplitude }),
  setGateMaterial: (gateMaterialId) => set({ gateMaterialId }),

  setGameState: (state) => set(state),

  setSnapshot: (snapshot) => set({ snapshot, phase: 'broken', isPlaying: false }),

  setLeaderboard: (leaderboard) => set({ leaderboard }),

  startGame: () => set({
    isPlaying: true,
    phase: 'swinging',
    durability: 100,
    impactForce: 0,
    maxImpactForce: 0,
    cumulativeForce: 0,
    totalHits: 0,
    totalTime: 0,
    currentAmplitude: (get().amplitude * Math.PI) / 180,
    hitRecords: [],
    snapshot: null,
  }),

  resetGame: () => set({
    ...initialState,
    leaderboard: get().leaderboard,
    siegeWeapons: get().siegeWeapons,
    analysis: get().analysis,
  }),

  getGateMaterial: () => getGateMaterial(get().gateMaterialId),

  predictForce: () => siegeFramework.predictForce(get().weight, get().amplitude),

  fetchLeaderboard: async () => {
    try {
      const res = await fetch('/api/leaderboard')
      const json = await res.json()
      if (json.success) {
        set({ leaderboard: json.data })
      }
    } catch {
      console.error('Failed to fetch leaderboard')
    }
  },

  fetchSiegeWeapons: async () => {
    try {
      const res = await fetch('/api/siege-weapons')
      const json = await res.json()
      if (json.success) {
        set({ siegeWeapons: json.data })
      }
    } catch {
      console.error('Failed to fetch siege weapons')
    }
  },

  fetchAnalysis: async () => {
    try {
      const res = await fetch('/api/analysis/breakthrough')
      const json = await res.json()
      if (json.success) {
        set({ analysis: json.data })
      }
    } catch {
      console.error('Failed to fetch analysis')
    }
  },

  applySiegeWeapon: (weapon) => set({
    weight: weapon.baseWeight,
    amplitude: weapon.baseAmplitude,
  }),

  saveResult: async (snapshot) => {
    try {
      const { weight, amplitude, gateMaterialId } = get()
      const weaponRes = await fetch('/api/weapons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weight, amplitude }),
      })
      const weaponJson = await weaponRes.json()
      if (!weaponJson.success) return

      const weaponId = weaponJson.data.id
      const snapshotRes = await fetch('/api/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weaponId,
          totalHits: snapshot.totalHits,
          totalTime: snapshot.totalTime,
          totalForce: snapshot.cumulativeForce,
          maxImpactForce: snapshot.maxImpactForce,
          maxImpactAmplitude: snapshot.maxImpactAmplitude,
          avgForce: snapshot.avgForce,
          gateDurability: 0,
          gateMaterialId: snapshot.gateMaterialId,
          score: snapshot.score,
        }),
      })
      const snapshotJson = await snapshotRes.json()
      if (snapshotJson.success) {
        set({ snapshot: { ...snapshot, weaponId, snapshotId: snapshotJson.data.id } as SiegeSnapshot & { weaponId?: number; snapshotId?: number } })
      }

      get().fetchLeaderboard()
      get().fetchAnalysis()
    } catch {
      console.error('Failed to save result')
    }
  },
}))
