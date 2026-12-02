'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Nav from './sections/Nav'
import Ride from './sections/Ride'
import Planner from './sections/Planner'
import Specs from './sections/Specs'
import Prices from './sections/Prices'
import Faq from './sections/Faq'
import Footer from './sections/Footer'
import { initSmoothScroll } from '@/lib/smooth'
import { startSim } from '@/lib/sim'

const COLOURS = { light: '#e6ecef', dark: '#0d1122' }

export default function Experience() {
  const [theme, setTheme] = useState('light')
  const [mounted, setMounted] = useState(false)
  // riding mode and variant are shared by the 3D ride, its dashboard and the range planner
  const [mode, setMode] = useState('ride')
  const [variant, setVariant] = useState('pro')
  const live = useRef({ mode, variant })
  live.current = { mode, variant }

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
    setMounted(true)
    const stopScroll = initSmoothScroll()
    const stopSim = startSim(() => live.current)
    return () => {
      stopScroll()
      stopSim()
    }
  }, [])

  // dark theme = riding at night: street lamps, lit windows, the headlight on
  const toggleTheme = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('raahi-theme', next)
    } catch {
      /* private mode */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOURS[next])
    setTheme(next)
  }, [])

  const shared = { mode, setMode, variant, setVariant }
  return (
    <>
      <Nav onToggleTheme={toggleTheme} theme={mounted ? theme : null} />
      <main id="main">
        <Ride mounted={mounted} theme={theme} {...shared} />
        <Planner {...shared} />
        <Specs />
        <Prices variant={variant} setVariant={setVariant} />
        <Faq />
      </main>
      <Footer />
    </>
  )
}
