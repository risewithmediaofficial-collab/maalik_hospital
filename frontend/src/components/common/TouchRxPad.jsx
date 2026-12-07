import { useRef, useState, useEffect, useCallback } from 'react'
import { Eraser, PenTool } from 'lucide-react'

export default function TouchRxPad({ value = '', onChange }) {
  const canvasRef = useRef(null)
  const isDrawingRef = useRef(false)
  const [inkColor, setInkColor] = useState('#173C4B')
  const [hasInk, setHasInk] = useState(Boolean(value))

  const drawGuideLines = useCallback((ctx, width, height) => {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = '#EEF4F5'
    ctx.lineWidth = 1
    for (let y = 36; y < height; y += 32) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    drawGuideLines(ctx, canvas.width, canvas.height)

    if (value) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      }
      img.src = value
      setHasInk(true)
    } else {
      setHasInk(false)
    }
  }, [value, drawGuideLines])

  const getCoords = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  const handlePointerDown = (e) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.setPointerCapture(e.pointerId)
    const ctx = canvas.getContext('2d')
    const { x, y } = getCoords(e)
    ctx.strokeStyle = inkColor
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
    isDrawingRef.current = true
    setHasInk(true)
  }

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return
    e.preventDefault()
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const { x, y } = getCoords(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const handlePointerUp = (e) => {
    if (!isDrawingRef.current) return
    isDrawingRef.current = false
    const canvas = canvasRef.current
    try {
      canvas.releasePointerCapture(e.pointerId)
    } catch {
      // ignore if already released
    }
    onChange?.(canvas.toDataURL('image/png'))
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    drawGuideLines(ctx, canvas.width, canvas.height)
    setHasInk(false)
    onChange?.('')
  }

  return (
    <div className="rounded-2xl border border-[#CBE7EA] bg-[#F9FBFC] p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173C4B]">
          <PenTool className="w-3.5 h-3.5 text-[#007C88]" />
          <span>Touch / Stylus Writing Pad (Medicines &amp; Notes)</span>
        </div>

        <div className="flex items-center gap-2">
          {[
            { color: '#173C4B', label: 'Navy' },
            { color: '#007C88', label: 'Teal' },
            { color: '#680858', label: 'Plum' },
          ].map((c) => (
            <button
              key={c.color}
              type="button"
              onClick={() => setInkColor(c.color)}
              aria-label={`Use ${c.label} ink`}
              className={`w-5 h-5 rounded-full border-2 transition-transform ${
                inkColor === c.color ? 'border-gray-900 scale-110' : 'border-white'
              }`}
              style={{ backgroundColor: c.color }}
            />
          ))}

          <button
            type="button"
            onClick={handleClear}
            disabled={!hasInk}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-gray-200 text-[0.7rem] font-bold text-red-600 hover:bg-red-50 disabled:opacity-40"
          >
            <Eraser className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={760}
        height={240}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full h-44 sm:h-52 rounded-xl border border-gray-200 bg-white touch-none cursor-crosshair"
      />
      <p className="text-[0.68rem] text-[#6B8A8D]">
        Write directly with finger, stylus, or mouse. Saved automatically with the prescription for printing.
      </p>
    </div>
  )
}
