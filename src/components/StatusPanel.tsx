import { useGameStore } from '@/store/gameStore'
import { getGateMaterial } from '@/game/physics'
import { Shield, Zap, Target, Timer, TrendingUp, Activity } from 'lucide-react'

export default function StatusPanel() {
  const { durability, impactForce, maxImpactForce, cumulativeForce, totalHits, totalTime, phase, gateMaterialId, currentAmplitude } = useGameStore()
  const material = getGateMaterial(gateMaterialId)

  const durPct = durability / 100
  const durColor = durPct > 0.5 ? '#4a8c3f' : durPct > 0.25 ? '#c8a03f' : '#8B2500'

  const formatForce = (f: number) => {
    if (f >= 1000000) return `${(f / 1000000).toFixed(1)}MN`
    if (f >= 1000) return `${(f / 1000).toFixed(1)}kN`
    return `${Math.round(f)}N`
  }

  const ampDeg = Math.round(currentAmplitude * 180 / Math.PI)

  return (
    <div className="bg-[#1a1a1a] border border-[#C8956C]/20 rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-[#C8956C]/20 pb-3">
        <Shield className="w-5 h-5 text-[#C8956C]" />
        <h2 className="text-[#C8956C] font-bold text-lg tracking-wider">战场态势</h2>
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#6B6B6B]" />
              <span className="text-[#6B6B6B] text-xs">城门耐久 ({material.name})</span>
            </div>
            <span className="font-mono text-xs" style={{ color: durColor }}>
              {Math.ceil(durability)}%
            </span>
          </div>
          <div className="h-3 bg-[#2D2D2D] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${durability}%`,
                backgroundColor: durColor,
                boxShadow: `0 0 8px ${durColor}40`,
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between py-2 px-3 bg-[#2D2D2D]/60 rounded-lg">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#C8956C]" />
            <span className="text-[#6B6B6B] text-xs">当前冲击力</span>
          </div>
          <span className="text-[#C8956C] font-mono text-sm font-bold">
            {formatForce(impactForce)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#2D2D2D]/60 rounded-lg p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <TrendingUp className="w-3 h-3 text-[#8B2500]" />
              <span className="text-[#6B6B6B] text-xs">最大力</span>
            </div>
            <div className="text-[#8B2500] font-mono text-sm font-bold">{formatForce(maxImpactForce)}</div>
          </div>
          <div className="bg-[#2D2D2D]/60 rounded-lg p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Zap className="w-3 h-3 text-[#8B6914]" />
              <span className="text-[#6B6B6B] text-xs">累计力</span>
            </div>
            <div className="text-[#8B6914] font-mono text-sm font-bold">{formatForce(cumulativeForce)}</div>
          </div>
          <div className="bg-[#2D2D2D]/60 rounded-lg p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Activity className="w-3 h-3 text-[#C8956C]" />
              <span className="text-[#6B6B6B] text-xs">当前摆幅</span>
            </div>
            <div className="text-[#C8956C] font-mono text-sm font-bold">{ampDeg}°</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#2D2D2D]/60 rounded-lg p-3 text-center">
            <Target className="w-4 h-4 text-[#C8956C] mx-auto mb-1" />
            <div className="text-[#C8956C] font-mono text-xl font-bold">{totalHits}</div>
            <div className="text-[#6B6B6B] text-xs">撞击次数</div>
          </div>
          <div className="bg-[#2D2D2D]/60 rounded-lg p-3 text-center">
            <Timer className="w-4 h-4 text-[#C8956C] mx-auto mb-1" />
            <div className="text-[#C8956C] font-mono text-xl font-bold">{totalTime.toFixed(1)}</div>
            <div className="text-[#6B6B6B] text-xs">用时(秒)</div>
          </div>
        </div>
      </div>

      {phase === 'broken' && (
        <div className="bg-[#8B2500]/20 border border-[#8B2500]/40 rounded-lg p-3 text-center animate-pulse">
          <div className="text-[#8B2500] font-bold text-sm tracking-widest">城门已破</div>
        </div>
      )}
    </div>
  )
}
