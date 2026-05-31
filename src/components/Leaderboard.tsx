import { useEffect } from 'react'
import { useGameStore } from '@/store/gameStore'
import { getGateMaterial } from '@/game/physics'
import { Trophy } from 'lucide-react'

export default function Leaderboard() {
  const { leaderboard, fetchLeaderboard } = useGameStore()

  useEffect(() => {
    fetchLeaderboard()
  }, [fetchLeaderboard])

  const formatForce = (f: number) => {
    if (f >= 1000000) return `${(f / 1000000).toFixed(1)}MN`
    if (f >= 1000) return `${(f / 1000).toFixed(1)}kN`
    return `${Math.round(f)}N`
  }

  return (
    <div className="bg-[#1a1a1a] border border-[#C8956C]/20 rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-[#C8956C]/20 pb-3">
        <Trophy className="w-5 h-5 text-[#C8956C]" />
        <h2 className="text-[#C8956C] font-bold text-lg tracking-wider">攻城榜</h2>
      </div>

      {leaderboard.length === 0 ? (
        <div className="text-center py-6">
          <Trophy className="w-8 h-8 text-[#6B6B6B] mx-auto mb-2 opacity-30" />
          <p className="text-[#6B6B6B] text-sm">尚无记录</p>
          <p className="text-[#6B6B6B]/60 text-xs mt-1">成为第一个攻破城门的人</p>
        </div>
      ) : (
        <div className="space-y-2">
          {leaderboard.map((entry, i) => {
            const material = getGateMaterial(entry.gateMaterialId)
            const maxAmpDeg = entry.maxImpactAmplitude
              ? Math.round(entry.maxImpactAmplitude * 180 / Math.PI)
              : null
            return (
              <div
                key={entry.id}
                className={`flex items-center gap-3 p-2.5 rounded-lg transition-colors
                  ${i < 3
                    ? 'bg-[#C8956C]/10 border border-[#C8956C]/20'
                    : 'bg-[#2D2D2D]/40 border border-transparent'
                  }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                    ${i === 0 ? 'bg-[#C8956C] text-[#1a1a1a]'
                      : i === 1 ? 'bg-[#8B6914] text-[#1a1a1a]'
                      : i === 2 ? 'bg-[#8B4513] text-[#1a1a1a]'
                      : 'bg-[#3a3a3a] text-[#6B6B6B]'
                    }`}
                >
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[#C8956C] font-mono text-sm font-bold">
                      {entry.score}
                    </span>
                    <span className="text-[#6B6B6B] text-xs">
                      {entry.totalHits}击 · {entry.totalTime.toFixed(1)}s
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[#6B6B6B]/60 text-xs">
                      {entry.weapon.weight}kg / {entry.weapon.amplitude}°
                    </span>
                    <div
                      className="w-2 h-2 rounded-full border border-white/10 flex-shrink-0"
                      style={{ backgroundColor: material.color }}
                      title={material.name}
                    />
                    <span className="text-[#6B6B6B]/40 text-xs">{material.name}</span>
                    {maxAmpDeg != null && (
                      <span className="text-[#C8956C]/50 text-xs">峰值{maxAmpDeg}°</span>
                    )}
                    {entry.avgForce > 0 && (
                      <span className="text-[#8B6913]/50 text-xs">均{formatForce(entry.avgForce)}</span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
