import { ImageResponse } from 'next/og'

export const alt = 'Raahi E1 electric scooter, Indore'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// A flat side view of the scooter on a dusk street, drawn with boxes and circles.
export default function OpengraphImage() {
  const tower = (x, w, h, c) => <div style={{ position: 'absolute', left: x, bottom: 150, width: w, height: h, background: c, display: 'flex' }} />
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: 'linear-gradient(180deg, #1a2147 0%, #3a3f74 55%, #e88a6a 100%)', fontFamily: 'Arial, sans-serif', color: '#fff' }}>
        {tower(560, 120, 260, '#2a2f55')}
        {tower(690, 90, 340, '#323865')}
        {tower(790, 150, 220, '#272c4f')}
        {tower(950, 110, 300, '#30365f')}
        {tower(1070, 130, 190, '#262b4d')}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, background: '#22242c', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 150, height: 14, background: 'repeating-linear-gradient(90deg, #f2c230 0 40px, #1c1c1f 40px 80px)', display: 'flex' }} />
        {/* scooter */}
        <div style={{ position: 'absolute', left: 700, bottom: 96, width: 110, height: 110, borderRadius: 55, border: '22px solid #111', background: '#9aa0a8', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 1000, bottom: 96, width: 110, height: 110, borderRadius: 55, border: '22px solid #111', background: '#9aa0a8', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 690, bottom: 190, width: 210, height: 90, background: '#d6336c', borderRadius: '70px 20px 10px 40px', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 700, bottom: 272, width: 190, height: 24, background: '#25222a', borderRadius: 14, display: 'flex' }} />
        <div style={{ position: 'absolute', left: 880, bottom: 170, width: 150, height: 28, background: '#1d1d24', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 1010, bottom: 180, width: 60, height: 230, background: '#d6336c', borderRadius: '10px 40px 10px 10px', transform: 'rotate(14deg)', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 72, top: 72, display: 'flex', flexDirection: 'column', width: 560 }}>
          <div style={{ fontSize: 34, color: '#ffb547', display: 'flex' }}>Electric scooter from Indore</div>
          <div style={{ fontSize: 112, fontWeight: 800, lineHeight: 1, marginTop: 16, display: 'flex' }}>Raahi E1</div>
          <div style={{ fontSize: 34, marginTop: 24, lineHeight: 1.3, display: 'flex' }}>Up to 151 km claimed range, 95 km/h. From ₹99,999.</div>
        </div>
      </div>
    ),
    size
  )
}
