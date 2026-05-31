import { useRef, useEffect } from 'react'
import { useGameStore } from '@/store/gameStore'
import { siegeFramework, GATE_MATERIALS } from '@/game/physics'

export default function ImpactCurve() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { hitRecords, weight, amplitude, gateMaterialId, isPlaying, phase } = useGameStore()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const container = canvas.parentElement
    if (!container) return
    const rect = container.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    canvas.style.width = `${rect.width}px`
    canvas.style.height = `${rect.height}px`

    const ctx = canvas.getContext('2d')!
    ctx.scale(dpr, dpr)
    const w = rect.width
    const h = rect.height

    ctx.clearRect(0, 0, w, h)

    const padL = 45
    const padR = 15
    const padT = 25
    const padB = 30
    const chartW = w - padL - padR
    const chartH = h - padT - padB

    ctx.fillStyle = '#111'
    ctx.fillRect(padL, padT, chartW, chartH)

    const ampMin = 0
    const ampMax = 90
    const forceMax = siegeFramework.predictForce(500, 90) * 1.1

    ctx.strokeStyle = '#2a2a2a'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= 5; i++) {
      const y = padT + (chartH * i) / 5
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(padL + chartW, y)
      ctx.stroke()

      const forceVal = forceMax * (1 - i / 5)
      ctx.fillStyle = '#6B6B6B'
      ctx.font = '9px monospace'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      if (forceVal >= 1000) {
        ctx.fillText(`${(forceVal / 1000).toFixed(0)}k`, padL - 4, y)
      } else {
        ctx.fillText(`${Math.round(forceVal)}`, padL - 4, y)
      }
    }

    for (let i = 0; i <= 3; i++) {
      const x = padL + (chartW * i) / 3
      ctx.beginPath()
      ctx.strokeStyle = '#2a2a2a'
      ctx.moveTo(x, padT)
      ctx.lineTo(x, padT + chartH)
      ctx.stroke()

      ctx.fillStyle = '#6B6B6B'
      ctx.font = '9px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(`${ampMin + (ampMax - ampMin) * i / 3}°`, x, padT + chartH + 4)
    }

    for (const mat of GATE_MATERIALS) {
      if (!isPlaying && mat.id !== gateMaterialId) continue

      const points: [number, number][] = []
      for (let a = ampMin; a <= ampMax; a += 2) {
        const f = siegeFramework.predictForce(weight, a)
        const x = padL + ((a - ampMin) / (ampMax - ampMin)) * chartW
        const y = padT + (1 - f / forceMax) * chartH
        points.push([x, y])
      }

      ctx.beginPath()
      ctx.strokeStyle = mat.id === gateMaterialId ? '#C8956C' : `${mat.color}80`
      ctx.lineWidth = mat.id === gateMaterialId ? 2 : 1
      if (mat.id !== gateMaterialId) {
        ctx.setLineDash([4, 4])
      }
      for (let i = 0; i < points.length; i++) {
        if (i === 0) ctx.moveTo(points[i][0], points[i][1])
        else ctx.lineTo(points[i][0], points[i][1])
      }
      ctx.stroke()
      ctx.setLineDash([])

      if (mat.id === gateMaterialId) {
        const threshForce = mat.threshold
        const threshY = padT + (1 - threshForce / forceMax) * chartH
        if (threshY > padT && threshY < padT + chartH) {
          ctx.beginPath()
          ctx.strokeStyle = '#8B2500'
          ctx.lineWidth = 1
          ctx.setLineDash([6, 3])
          ctx.moveTo(padL, threshY)
          ctx.lineTo(padL + chartW, threshY)
          ctx.stroke()
          ctx.setLineDash([])

          ctx.fillStyle = '#8B2500'
          ctx.font = '8px monospace'
          ctx.textAlign = 'left'
          ctx.fillText(`${mat.name}阈值`, padL + 4, threshY - 3)
        }
      }
    }

    if (hitRecords.length > 0) {
      for (let i = 0; i < hitRecords.length; i++) {
        const rec = hitRecords[i]
        const ampDeg = rec.amplitude * 180 / Math.PI
        const x = padL + ((ampDeg - ampMin) / (ampMax - ampMin)) * chartW
        const y = padT + (1 - rec.force / forceMax) * chartH

        ctx.beginPath()
        ctx.arc(x, y, 4, 0, Math.PI * 2)
        ctx.fillStyle = i === hitRecords.length - 1 ? '#ff6b35' : '#C8956C'
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 1
        ctx.stroke()

        if (i === hitRecords.length - 1) {
          ctx.fillStyle = '#fff'
          ctx.font = '8px monospace'
          ctx.textAlign = 'left'
          ctx.fillText(`#${rec.hitIndex} ${Math.round(rec.force / 1000)}kN`, x + 6, y - 2)
        }
      }

      if (hitRecords.length > 1) {
        ctx.beginPath()
        ctx.strokeStyle = '#C8956C40'
        ctx.lineWidth = 1
        for (let i = 0; i < hitRecords.length; i++) {
          const rec = hitRecords[i]
          const ampDeg = rec.amplitude * 180 / Math.PI
          const x = padL + ((ampDeg - ampMin) / (ampMax - ampMin)) * chartW
          const y = padT + (1 - rec.force / forceMax) * chartH
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    }

    ctx.fillStyle = '#C8956C'
    ctx.font = '11px monospace'
    ctx.textAlign = 'left'
    ctx.fillText('冲击力曲线', padL, padT - 10)

    ctx.fillStyle = '#6B6B6B'
    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('摆幅 (°)', padL + chartW / 2, h - 4)

    ctx.save()
    ctx.translate(10, padT + chartH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = '#6B6B6B'
    ctx.font = '9px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('力 (N)', 0, 0)
    ctx.restore()
  }, [hitRecords, weight, amplitude, gateMaterialId, isPlaying, phase])

  return (
    <div className="bg-[#1a1a1a] border border-[#C8956C]/20 rounded-xl p-4">
      <div className="relative w-full" style={{ height: '200px' }}>
        <canvas
          ref={canvasRef}
          className="w-full h-full"
        />
      </div>
    </div>
  )
}
