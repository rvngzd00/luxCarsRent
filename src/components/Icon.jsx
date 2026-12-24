import React from 'react'

const paths = {
  lamps: 'M20 6c-7-4-10 0-10 6s3 10 10 6c3-2 3-10 0-12zM2 10l5-2m-5 6 5-2m-5 6 5-2',
  front: 'M3 16v3h3v-2h12v2h3v-6l-2-3-2-5H7l-2 5-2 3z M5 10h14M2 9h3m14 0h3M5 13l3 1m11-1-3 1m-6 1h4',
  profile:
    'M5 16H2v-3l1-2 5-1 4-3h5l4 4 1 1v4h-2M9 16h6 M9 15.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M19 15.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M14 8v3h6',
  wheel:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M12 5v7l-4 5m-2.5-7 6.5 2 6.5-2M12 12l4 5',
  door: 'M3 11l8-7h9v16H3z M4 11h16m-6 3h3',
  cabin:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M3 11q9-4 18 0M3 13q7-1 8 8m2 0q1-9 8-8M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  orbit: 'M7 8c-3 1-5 2-5 4 0 2 4 4 10 4s10-2 10-4c0-2-2-3-5-4M9 13l3 3-3 3M12 4v6',
  mouse: 'M6 8a6 6 0 0 1 12 0v8a6 6 0 0 1-12 0zM12 6v4',
  heart: 'M12 20 3.5 12C-2 5 7 .3 12 7c5-6.7 14-2 8.5 5z',
  pin: 'M19 10q0 4-7 12Q5 14 5 10a7 7 0 1 1 14 0 M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  calendar: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 5h4',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
  expand: 'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  check: 'm4 12 5 5L20 6',
}
export default function Icon({ name, size = 21, filled = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
