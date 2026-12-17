import type { ReactNode } from 'react'

const strokes = {
  home: <><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/></>,
  globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  constellation: <><path d="m5 17 5-10 5 6 4-9"/><circle cx="5" cy="17" r="1.5" fill="var(--surface)"/><circle cx="10" cy="7" r="1.5" fill="var(--surface)"/><circle cx="15" cy="13" r="1.5" fill="var(--surface)"/><circle cx="19" cy="4" r="1.5" fill="var(--surface)"/></>,
  book: <><path d="M3 5.5h5a4 4 0 0 1 4 4v11a4 4 0 0 0-4-4H3zM21 5.5h-5a4 4 0 0 0-4 4v11a4 4 0 0 1 4-4h5z"/></>,
  settings: <><path d="m9.5 3-.6 2.2-1.7 1-2.2-.6-2.5 4.3 1.6 1.6v2l-1.6 1.6L5 19.4l2.2-.6 1.7 1 .6 2.2h5l.6-2.2 1.7-1 2.2.6 2.5-4.3-1.6-1.6v-2l1.6-1.6L19 5.6l-2.2.6-1.7-1-.6-2.2z" transform="translate(0 -.5) scale(1 .98)"/><circle cx="12" cy="12" r="3"/></>,
  camera: <><path d="M5 6.5h3l1.5-2h5l1.5 2h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.3"/></>,
  pin: <><path d="M20 10c0 5-8 10.5-8 10.5S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.4"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  back: <path d="M20 12H5m6-6-6 6 6 6"/>,
  up: <path d="M12 20V5m-6 6 6-6 6 6"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  spark: <><path d="M10 2c.8 5.1 2.9 7.2 8 8-5.1.8-7.2 2.9-8 8-.8-5.1-2.9-7.2-8-8 5.1-.8 7.2-2.9 8-8Z"/><path d="M19 13v7m-3.5-3.5h7"/></>,
  cloud: <><path d="M7 18h11a3.5 3.5 0 1 0-.7-6.9A5 5 0 0 0 8 12a3.1 3.1 0 1 0-1 6Z"/></>,
  moonCloud: <><path d="M11 3.3A6.5 6.5 0 0 0 5 13m6-9.7a6 6 0 0 0 5 7.4M7 20h11a3.5 3.5 0 1 0-.7-6.9 5 5 0 0 0-9.4.9 3.1 3.1 0 1 0-.9 6Z"/><path d="M18 4v4m-2-2h4"/></>,
  moon: <path d="M20.5 14.7A8.6 8.6 0 0 1 9.3 3.5 8.7 8.7 0 1 0 20.5 14.7Z"/>,
  wind: <><path d="M3 8h12a2.5 2.5 0 1 0-2.5-2.5M3 12h16a2 2 0 1 1-2 2M3 16h9a2.5 2.5 0 1 1-2.5 2.5"/></>,
  eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.4"/><path d="m16 16 4.5 4.5"/></>,
  zoomIn: <><circle cx="10.5" cy="10.5" r="6.4"/><path d="m16 16 4.5 4.5M10.5 7.5v6m-3-3h6"/></>,
  zoomOut: <><circle cx="10.5" cy="10.5" r="6.4"/><path d="m16 16 4.5 4.5m-13-9h6"/></>,
  star: <path d="m12 3 2.8 5.7 6.3.9-4.5 4.4 1.1 6.2-5.7-3-5.7 3 1.1-6.2-4.5-4.4 6.3-.9L12 3Z"/>,
  target: <><circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  check: <path d="m5 12 4 4 10-10"/>,
  bell: <><path d="M4 17h16l-2-3V9A6 6 0 0 0 6 9v5zM10 20a2.2 2.2 0 0 0 4 0"/></>,
  shield: <><path d="m12 3 8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
  refresh: <><path d="M20 10a8 8 0 1 0-1.4 7M20 4v6h-6"/></>,
  altitude: <><path d="M4 20h16M5 17l12-12m-7 0h7v7"/></>,
  layers: <><path d="M4 7h16M4 12h16M4 17h16"/><path d="M8 5v4m8 1v4m-5 1v4" strokeWidth="2.25"/></>,
  path: <><path d="M3 17c4 0 6-8 11-9 2.5-.5 4.5.2 7-2"/><circle cx="3" cy="17" r="1.6" fill="currentColor"/><circle cx="20" cy="7" r="1.6" fill="currentColor"/></>,
  orbit: <><circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="3.5" transform="rotate(-30 12 12)"/></>,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof strokes

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{strokes[name]}</svg>
}

export function BrandMark() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/></svg>
}
