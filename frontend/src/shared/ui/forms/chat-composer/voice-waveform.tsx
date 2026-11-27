import { useEffect, useRef } from "react"
import { useReducedMotion } from "../../../motion"
import { useTheme } from "../../../theme"
import styles from "./chat-composer.module.css"

const SAMPLE_INTERVAL_MS = 40
const BAR_STEP = 6
const BAR_WIDTH = 2
const NOISE_FLOOR = 0.008
const LEVEL_GAIN = 6

function readLevel(analyser: AnalyserNode, samples: Float32Array<ArrayBuffer>): number {
  analyser.getFloatTimeDomainData(samples)
  let power = 0
  for (const sample of samples) power += sample * sample
  const rms = Math.sqrt(power / samples.length)
  return Math.min(1, Math.max(0, (rms - NOISE_FLOOR) * LEVEL_GAIN))
}

interface VoiceWaveformProps {
  readonly analyser: AnalyserNode | null
}

export function VoiceWaveform({ analyser }: VoiceWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const instant = useReducedMotion()
  const { theme } = useTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    const pen = canvas?.getContext("2d")
    if (!canvas || !pen) return

    let bars = new Float32Array()
    let width = 0
    let height = 0
    let frame = 0
    let lastSample: number | undefined
    const samples = analyser && new Float32Array(analyser.fftSize)
    const ink = getComputedStyle(canvas)
      .getPropertyValue(theme === "dark" ? "--text-accent" : "--action-primary")
      .trim()

    const paint = (shift: number) => {
      pen.clearRect(0, 0, width, height)
      pen.beginPath()
      pen.globalAlpha = 0.25
      for (let index = 0; index < bars.length; index += 1) {
        const x = width - (bars.length - index - 0.5) * BAR_STEP - shift
        pen.moveTo(x, height / 2)
        pen.lineTo(x, height / 2 + 0.1)
      }
      pen.stroke()
      pen.beginPath()
      pen.globalAlpha = 0.85
      for (const [index, level] of bars.entries()) {
        if (level <= 0.02) continue
        const x = width - (bars.length - index - 0.5) * BAR_STEP - shift
        const half = (height / 3) * level
        pen.moveTo(x, height / 2 - half)
        pen.lineTo(x, height / 2 + half)
      }
      pen.stroke()
    }

    function animate(now: number) {
      if (!analyser || !samples) return
      if (lastSample === undefined || now - lastSample >= SAMPLE_INTERVAL_MS) {
        bars.copyWithin(0, 1)
        if (bars.length) bars[bars.length - 1] = readLevel(analyser, samples)
        lastSample = now
      }
      paint(((now - lastSample) / SAMPLE_INTERVAL_MS) * BAR_STEP)
      frame = requestAnimationFrame(animate)
    }

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      width = entry.contentRect.width
      height = entry.contentRect.height
      const scale = window.devicePixelRatio || 1
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      bars = new Float32Array(Math.ceil(width / BAR_STEP))
      pen.setTransform(scale, 0, 0, scale, 0, 0)
      pen.strokeStyle = ink
      pen.lineCap = "round"
      pen.lineWidth = BAR_WIDTH
      paint(0)
    })
    observer.observe(canvas)
    if (!instant && analyser) frame = requestAnimationFrame(animate)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [analyser, instant, theme])

  return <canvas ref={canvasRef} className={styles.waveform} inert />
}
