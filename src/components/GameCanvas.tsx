import { useEffect, useRef, useCallback } from 'react'
import { GameEngine, type SiegeSnapshot } from '@/game/engine'
import { useGameStore } from '@/store/gameStore'

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const animFrameRef = useRef<number>(0)
  const { weight, amplitude, gateMaterialId, isPlaying, setSnapshot, setGameState } = useGameStore()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resizeCanvas = () => {
      const container = canvas.parentElement
      if (!container) return
      const rect = container.getBoundingClientRect()
      canvas.width = rect.width
      canvas.height = rect.height
      if (engineRef.current) {
        engineRef.current.reset()
      }
    }

    const engine = new GameEngine(canvas)
    engineRef.current = engine
    resizeCanvas()

    window.addEventListener('resize', resizeCanvas)
    return () => {
      window.removeEventListener('resize', resizeCanvas)
      engine.stop()
    }
  }, [])

  useEffect(() => {
    if (!engineRef.current) return
    const engine = engineRef.current

    if (isPlaying) {
      const amplitudeRad = (amplitude * Math.PI) / 180
      engine.start(weight, amplitudeRad, gateMaterialId)

      engine.onBreakthrough((snapshot: SiegeSnapshot) => {
        setSnapshot(snapshot)
      })

      let running = true
      const syncState = () => {
        if (!running) return
        const state = engine.getState()
        setGameState({
          durability: state.durability,
          impactForce: state.impactForce,
          maxImpactForce: state.maxImpactForce,
          cumulativeForce: state.cumulativeForce,
          totalHits: state.totalHits,
          totalTime: state.totalTime,
          phase: state.phase,
          currentAmplitude: state.currentAmplitude,
          hitRecords: state.hitRecords,
        })

        if (state.phase === 'broken') {
          running = false
          return
        }
        animFrameRef.current = requestAnimationFrame(syncState)
      }
      animFrameRef.current = requestAnimationFrame(syncState)

      return () => {
        running = false
        if (animFrameRef.current) {
          cancelAnimationFrame(animFrameRef.current)
        }
      }
    }
  }, [isPlaying])

  const handleStart = useCallback(() => {
    useGameStore.getState().startGame()
  }, [])

  return (
    <div className="relative w-full h-full bg-[#0a0a1a] rounded-lg overflow-hidden border border-[#C8956C]/30">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
      />
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <button
            onClick={handleStart}
            className="px-8 py-4 text-xl font-bold text-[#C8956C] bg-[#2D2D2D] border-2 border-[#C8956C] rounded-lg
                       shadow-[0_0_20px_rgba(200,149,108,0.3),inset_0_1px_0_rgba(255,255,255,0.1)]
                       hover:bg-[#3a3a3a] hover:shadow-[0_0_30px_rgba(200,149,108,0.5)]
                       active:scale-95 transition-all duration-200
                       tracking-widest uppercase"
          >
            发动攻击
          </button>
        </div>
      )}
    </div>
  )
}
