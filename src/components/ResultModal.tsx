import { useEffect } from 'react'
import { useGameStore } from '@/store/gameStore'
import { getGateMaterial } from '@/game/physics'
import { Trophy, RotateCcw, Save } from 'lucide-react'

export default function ResultModal() {
  const { snapshot, saveResult, resetGame, phase } = useGameStore()

  useEffect(() => {
    if (snapshot && phase === 'broken' && !(snapshot as any).snapshotId) {
      saveResult(snapshot)
    }
  }, [snapshot, phase, saveResult])

  if (phase !== 'broken' || !snapshot) return null

  const formatForce = (f: number) => {
    if (f >= 1000000) return `${(f / 1000000).toFixed(1)} MN`
    if (f >= 1000) return `${(f / 1000).toFixed(1)} kN`
    return `${Math.round(f)} N`
  }

  const material = getGateMaterial(snapshot.gateMaterialId)
  const maxAmpDeg = Math.round(snapshot.maxImpactAmplitude * 180 / Math.PI)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border-2 border-[#C8956C]/40 rounded-2xl p-8 max-w-md w-full mx-4
                      shadow-[0_0_40px_rgba(200,149,108,0.15)] animate-in fade-in zoom-in-95 duration-300">
        <div className="text-center mb-6">
          <Trophy className="w-12 h-12 text-[#C8956C] mx-auto mb-3" />
          <h2 className="text-[#C8956C] text-2xl font-bold tracking-widest">城门已破</h2>
          <p className="text-[#6B6B6B] text-sm mt-1">攻城战役胜利结束 · {material.name}</p>
        </div>

        <div className="bg-[#2D2D2D]/60 rounded-xl p-5 mb-6">
          <div className="text-center mb-4">
            <div className="text-[#6B6B6B] text-xs mb-1">最终得分</div>
            <div className="text-[#C8956C] text-4xl font-bold font-mono">
              {snapshot.score}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-3">
            <div className="text-center">
              <div className="text-[#C8956C] font-mono text-lg font-bold">{snapshot.totalHits}</div>
              <div className="text-[#6B6B6B] text-xs">撞击次数</div>
            </div>
            <div className="text-center">
              <div className="text-[#C8956C] font-mono text-lg font-bold">{snapshot.totalTime.toFixed(1)}s</div>
              <div className="text-[#6B6B6B] text-xs">总用时</div>
            </div>
            <div className="text-center">
              <div className="text-[#C8956C] font-mono text-lg font-bold">{formatForce(snapshot.cumulativeForce)}</div>
              <div className="text-[#6B6B6B] text-xs">累计冲击力</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#3a3a3a]">
            <div className="text-center">
              <div className="text-[#8B2500] font-mono text-sm font-bold">{formatForce(snapshot.maxImpactForce)}</div>
              <div className="text-[#6B6B6B] text-xs">最大冲击力</div>
            </div>
            <div className="text-center">
              <div className="text-[#8B6914] font-mono text-sm font-bold">{formatForce(snapshot.avgForce)}</div>
              <div className="text-[#6B6B6B] text-xs">平均冲击力</div>
            </div>
            <div className="text-center">
              <div className="text-[#C8956C] font-mono text-sm font-bold">{maxAmpDeg}°</div>
              <div className="text-[#6B6B6B] text-xs">最大力摆幅</div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={resetGame}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-[#C8956C] bg-[#2D2D2D] border border-[#C8956C]/40 rounded-lg
                       hover:bg-[#3a3a3a] hover:border-[#C8956C] transition-all duration-200 active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>再战一次</span>
          </button>
          {(snapshot as any).snapshotId && (
            <button
              className="flex items-center justify-center gap-2 px-4 py-3 text-[#1a1a1a] bg-[#C8956C] rounded-lg
                         hover:bg-[#d4a57c] transition-all duration-200 active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>已保存</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
