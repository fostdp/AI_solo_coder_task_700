import { useGameStore } from '@/store/gameStore'
import { GATE_MATERIALS, getGateMaterial } from '@/game/physics'
import { Hammer, RotateCcw, Shield } from 'lucide-react'

export default function ControlPanel() {
  const { weight, amplitude, gateMaterialId, setWeight, setAmplitude, setGateMaterial, isPlaying, phase, resetGame, predictForce } = useGameStore()
  const material = getGateMaterial(gateMaterialId)

  const predictedForce = predictForce()
  const predictedDamage = (predictedForce / material.threshold) * 100

  return (
    <div className="bg-[#1a1a1a] border border-[#C8956C]/20 rounded-xl p-5 space-y-6">
      <div className="flex items-center gap-2 border-b border-[#C8956C]/20 pb-3">
        <Hammer className="w-5 h-5 text-[#C8956C]" />
        <h2 className="text-[#C8956C] font-bold text-lg tracking-wider">兵器参数</h2>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-[#C8956C]/80 text-sm">冲锤重量</label>
            <span className="text-[#C8956C] font-mono text-sm bg-[#2D2D2D] px-2 py-0.5 rounded">
              {weight} kg
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={500}
            step={10}
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
            disabled={isPlaying}
            className="w-full h-2 bg-[#2D2D2D] rounded-lg appearance-none cursor-pointer
                       [&::-webkit-slider-thumb]:appearance-none
                       [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                       [&::-webkit-slider-thumb]:bg-[#C8956C]
                       [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(200,149,108,0.5)]
                       [&::-webkit-slider-thumb]:cursor-pointer
                       disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-[#6B6B6B] text-xs mt-1">
            <span>50 kg</span>
            <span>500 kg</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-[#C8956C]/80 text-sm">摆动幅度</label>
            <span className="text-[#C8956C] font-mono text-sm bg-[#2D2D2D] px-2 py-0.5 rounded">
              {amplitude}°
            </span>
          </div>
          <input
            type="range"
            min={30}
            max={90}
            step={5}
            value={amplitude}
            onChange={(e) => setAmplitude(Number(e.target.value))}
            disabled={isPlaying}
            className="w-full h-2 bg-[#2D2D2D] rounded-lg appearance-none cursor-pointer
                       [&::-webkit-slider-thumb]:appearance-none
                       [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                       [&::-webkit-slider-thumb]:bg-[#C8956C]
                       [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(200,149,108,0.5)]
                       [&::-webkit-slider-thumb]:cursor-pointer
                       disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-[#6B6B6B] text-xs mt-1">
            <span>30°</span>
            <span>90°</span>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Shield className="w-3.5 h-3.5 text-[#C8956C]/80" />
            <label className="text-[#C8956C]/80 text-sm">城门材质</label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {GATE_MATERIALS.map((m) => (
              <button
                key={m.id}
                onClick={() => setGateMaterial(m.id)}
                disabled={isPlaying}
                className={`px-2 py-1.5 text-xs rounded border transition-all
                  ${m.id === gateMaterialId
                    ? 'border-[#C8956C] bg-[#C8956C]/15 text-[#C8956C]'
                    : 'border-[#3a3a3a] bg-[#2D2D2D]/60 text-[#6B6B6B] hover:border-[#C8956C]/40'
                  }
                  disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-2.5 h-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: m.color }}
                  />
                  <span>{m.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-[#C8956C]/10 space-y-3">
        <div className="bg-[#2D2D2D]/60 rounded-lg p-3 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-[#6B6B6B]">预计冲击力</span>
            <span className="text-[#C8956C] font-mono">
              {Math.round(predictedForce).toLocaleString()} N
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#6B6B6B]">预计单次损伤</span>
            <span className="text-[#8B2500] font-mono">
              {predictedDamage.toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#6B6B6B]">城门强度</span>
            <span className="text-[#8B6914] font-mono">
              {(material.threshold / 1000).toFixed(0)} kN
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#6B6B6B]">摆幅→力关联</span>
            <span className="text-[#C8956C]/70 font-mono text-xs">
              F ∝ √(1-cosθ)
            </span>
          </div>
        </div>

        {phase === 'broken' && (
          <button
            onClick={resetGame}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-[#C8956C] bg-[#2D2D2D] border border-[#C8956C]/40 rounded-lg
                       hover:bg-[#3a3a3a] hover:border-[#C8956C] transition-all duration-200 active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="tracking-wider">重新开始</span>
          </button>
        )}
      </div>
    </div>
  )
}
