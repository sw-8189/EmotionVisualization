import { useEffect, useRef } from 'react'
import { usePlayerStore } from './store/playerStore'
import { ComplexPlane } from './components/ComplexPlane'
import { FooterControls } from './components/FooterControls'
import { PoemAnalysisWorkbench } from './components/PoemAnalysisWorkbench'

function App() {
  const isPlaying = usePlayerStore(s => s.isPlaying)
  const speed = usePlayerStore(s => s.speed)
  const tick = usePlayerStore(s => s.tick)

  const rafRef = useRef<number>(0)
  const lastTimeRef = useRef<number>(0)
  const isPlayingRef = useRef(isPlaying)
  const speedRef = useRef(speed)

  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])
  useEffect(() => { speedRef.current = speed }, [speed])

  useEffect(() => {
    function loop(now: number) {
      if (lastTimeRef.current === 0) lastTimeRef.current = now
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.1)
      lastTimeRef.current = now
      if (isPlayingRef.current) tick(dt * speedRef.current)
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [tick])

  return (
    <div className="min-h-screen w-full flex flex-col">
      {/* AI 分析工作台 */}
      <PoemAnalysisWorkbench />

      {/* 卷轴播放器 */}
      <div className="flex flex-col" style={{ height: '100vh' }}>
        <div className="flex-1 min-h-0 overflow-hidden">
          <ComplexPlane />
        </div>
        <FooterControls />
      </div>
    </div>
  )
}

export default App
