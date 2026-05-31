import { useEffect } from 'react'
import GameCanvas from '@/components/GameCanvas'
import ControlPanel from '@/components/ControlPanel'
import StatusPanel from '@/components/StatusPanel'
import Leaderboard from '@/components/Leaderboard'
import ResultModal from '@/components/ResultModal'
import ImpactCurve from '@/components/ImpactCurve'
import { useGameStore } from '@/store/gameStore'
import { getGateMaterial, GATE_MATERIALS } from '@/game/physics'
import { Shield, Swords, BarChart3, Scroll } from 'lucide-react'

export default function Home() {
  const { siegeWeapons, analysis, fetchSiegeWeapons, fetchAnalysis, applySiegeWeapon, weight, amplitude, isPlaying } = useGameStore()

  useEffect(() => {
    fetchSiegeWeapons()
    fetchAnalysis()
  }, [fetchSiegeWeapons, fetchAnalysis])

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white">
      <header className="border-b border-[#C8956C]/20 bg-[#1a1a1a]/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-7 h-7 text-[#C8956C]" />
            <div>
              <h1 className="text-[#C8956C] text-xl font-bold tracking-widest">冲车攻城</h1>
              <p className="text-[#6B6B6B] text-xs">Ancient Siege Ram Simulator</p>
            </div>
          </div>
          <div className="text-[#6B6B6B] text-xs font-mono hidden sm:flex items-center gap-2">
            <Swords className="w-3.5 h-3.5" />
            <span>摆动 · 撞击 · 攻城</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex gap-4 h-[calc(100vh-80px)]">
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <div className="flex-1 min-h-0">
              <GameCanvas />
            </div>
            <div className="flex-shrink-0">
              <ImpactCurve />
            </div>
          </div>

          <div className="w-72 flex-shrink-0 space-y-4 overflow-y-auto custom-scrollbar">
            <ControlPanel />

            {!isPlaying && siegeWeapons.length > 0 && (
              <div className="bg-[#1a1a1a] border border-[#C8956C]/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 border-b border-[#C8956C]/20 pb-2">
                  <Scroll className="w-4 h-4 text-[#C8956C]" />
                  <h2 className="text-[#C8956C] font-bold text-sm tracking-wider">古代兵器库</h2>
                </div>
                <div className="space-y-1.5">
                  {siegeWeapons.filter(w => w.type === 'ram').map((w) => (
                    <button
                      key={w.id}
                      onClick={() => applySiegeWeapon(w)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-all text-xs
                        ${w.baseWeight === weight && w.baseAmplitude === amplitude
                          ? 'border-[#C8956C] bg-[#C8956C]/10 text-[#C8956C]'
                          : 'border-[#3a3a3a] bg-[#2D2D2D]/40 text-[#6B6B6B] hover:border-[#C8956C]/30'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{w.name}</span>
                        <span className="text-[10px] opacity-60">{w.era}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 opacity-70">
                        <span>{w.baseWeight}kg</span>
                        <span>·</span>
                        <span>{w.baseAmplitude}°</span>
                        <span>·</span>
                        <span>×{w.efficiency}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <StatusPanel />

            {analysis && analysis.totalBreaches > 0 && (
              <div className="bg-[#1a1a1a] border border-[#C8956C]/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 border-b border-[#C8956C]/20 pb-2">
                  <BarChart3 className="w-4 h-4 text-[#C8956C]" />
                  <h2 className="text-[#C8956C] font-bold text-sm tracking-wider">破门分析</h2>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#2D2D2D]/60 rounded-lg p-2 text-center">
                    <div className="text-[#C8956C] font-mono text-sm font-bold">{analysis.totalBreaches}</div>
                    <div className="text-[#6B6B6B] text-[10px]">总破门</div>
                  </div>
                  <div className="bg-[#2D2D2D]/60 rounded-lg p-2 text-center">
                    <div className="text-[#C8956C] font-mono text-sm font-bold">{analysis.avgHits.toFixed(1)}</div>
                    <div className="text-[#6B6B6B] text-[10px]">平均击数</div>
                  </div>
                  <div className="bg-[#2D2D2D]/60 rounded-lg p-2 text-center">
                    <div className="text-[#C8956C] font-mono text-sm font-bold">{analysis.avgScore.toFixed(0)}</div>
                    <div className="text-[#6B6B6B] text-[10px]">平均得分</div>
                  </div>
                  <div className="bg-[#2D2D2D]/60 rounded-lg p-2 text-center">
                    <div className="text-[#8B2500] font-mono text-sm font-bold">{(analysis.forceDecayRate * 100).toFixed(0)}%</div>
                    <div className="text-[#6B6B6B] text-[10px]">力衰减率</div>
                  </div>
                </div>
                {analysis.topMaterial && (
                  <div className="flex items-center justify-between text-xs px-1">
                    <span className="text-[#6B6B6B]">最佳材质</span>
                    <div className="flex items-center gap-1">
                      <div
                        className="w-2 h-2 rounded-full border border-white/20"
                        style={{ backgroundColor: getGateMaterial(analysis.topMaterial).color }}
                      />
                      <span className="text-[#C8956C]">{getGateMaterial(analysis.topMaterial).name}</span>
                    </div>
                  </div>
                )}
                {Object.entries(analysis.materialStats).length > 0 && (
                  <div className="space-y-1">
                    {Object.entries(analysis.materialStats).map(([mid, stat]) => {
                      const mat = getGateMaterial(mid)
                      return (
                        <div key={mid} className="flex items-center justify-between text-[10px] px-1">
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: mat.color }} />
                            <span className="text-[#6B6B6B]">{mat.name}</span>
                          </div>
                          <span className="text-[#6B6B6B]/60">{stat.count}次 · 均分{stat.avgScore.toFixed(0)}</span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <Leaderboard />
          </div>
        </div>
      </main>

      <ResultModal />
    </div>
  )
}
