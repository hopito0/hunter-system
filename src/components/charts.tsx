// Small dependency-free SVG charts (works offline, light on mobile).
export interface Point {
  x: string
  y: number
}

export function LineChart({ data, height = 140, unit = '', color = '#2f8cff' }: { data: Point[]; height?: number; unit?: string; color?: string }) {
  if (data.length < 2) return <p className="py-6 text-center text-xs text-slate-500">تحتاج نقطتين على الأقل لرسم المنحنى</p>
  const w = 320
  const pad = { l: 34, r: 8, t: 10, b: 20 }
  const ys = data.map((d) => d.y)
  let min = Math.min(...ys)
  let max = Math.max(...ys)
  if (min === max) {
    min -= 1
    max += 1
  }
  const sx = (i: number) => pad.l + (i / (data.length - 1)) * (w - pad.l - pad.r)
  const sy = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (height - pad.t - pad.b)
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(d.y).toFixed(1)}`).join(' ')
  const area = `${path} L${sx(data.length - 1)},${height - pad.b} L${sx(0)},${height - pad.b} Z`
  const last = data[data.length - 1]
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="ltr w-full" role="img" aria-label={`آخر قيمة ${last.y}${unit}`}>
      <defs>
        <linearGradient id={`g-${color}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[min, (min + max) / 2, max].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={w - pad.r} y1={sy(v)} y2={sy(v)} stroke="#1d2a5c" strokeDasharray="3 4" />
          <text x={pad.l - 4} y={sy(v) + 3} textAnchor="end" fontSize="9" fill="#64748b">
            {Math.round(v * 10) / 10}
          </text>
        </g>
      ))}
      <path d={area} fill={`url(#g-${color})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      {data.map((d, i) => (
        <circle key={i} cx={sx(i)} cy={sy(d.y)} r={i === data.length - 1 ? 3.5 : 2} fill={color}>
          <title>{`${d.x}: ${d.y}${unit}`}</title>
        </circle>
      ))}
      <text x={sx(0)} y={height - 5} fontSize="9" fill="#64748b">
        {data[0].x.slice(5)}
      </text>
      <text x={sx(data.length - 1)} y={height - 5} fontSize="9" fill="#64748b" textAnchor="end">
        {last.x.slice(5)}
      </text>
    </svg>
  )
}

export function BarChart({ data, height = 120, target, color = '#8b5cf6' }: { data: Point[]; height?: number; target?: number; color?: string }) {
  if (!data.length) return null
  const w = 320
  const pad = { l: 30, r: 4, t: 8, b: 18 }
  const max = Math.max(1, target ?? 0, ...data.map((d) => d.y)) * 1.1
  const bw = (w - pad.l - pad.r) / data.length
  const sy = (v: number) => pad.t + (1 - v / max) * (height - pad.t - pad.b)
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="ltr w-full" role="img">
      {target ? (
        <g>
          <line x1={pad.l} x2={w - pad.r} y1={sy(target)} y2={sy(target)} stroke="#22c55e" strokeDasharray="4 3" />
          <text x={pad.l - 3} y={sy(target) + 3} fontSize="9" textAnchor="end" fill="#22c55e">
            {target}
          </text>
        </g>
      ) : null}
      {data.map((d, i) => (
        <g key={i}>
          <rect x={pad.l + i * bw + bw * 0.15} y={sy(d.y)} width={bw * 0.7} height={Math.max(0, height - pad.b - sy(d.y))} rx="2" fill={color} opacity={d.y ? 0.9 : 0.25}>
            <title>{`${d.x}: ${d.y}`}</title>
          </rect>
          {data.length <= 14 && (
            <text x={pad.l + i * bw + bw / 2} y={height - 5} fontSize="8" textAnchor="middle" fill="#64748b">
              {d.x.length > 5 ? d.x.slice(8) : d.x}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

/** Heptagon radar for the seven attributes. */
export function Radar({ values, labels, max }: { values: number[]; labels: string[]; max: number }) {
  const size = 220
  const c = size / 2
  const r = 80
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / values.length - Math.PI / 2
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v]
  }
  const poly = values.map((v, i) => pt(i, Math.min(1, v / max)).join(',')).join(' ')
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="ltr mx-auto w-full max-w-[260px]">
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon key={k} points={values.map((_, i) => pt(i, k).join(',')).join(' ')} fill="none" stroke="#1d2a5c" />
      ))}
      <polygon points={poly} fill="rgba(47,140,255,0.25)" stroke="#7cc4ff" strokeWidth="1.5" />
      {labels.map((l, i) => {
        const [x, y] = pt(i, 1.18)
        return (
          <text key={l} x={x} y={y + 3} fontSize="10" textAnchor="middle" fill="#a5b4fc" fontFamily="Orbitron, sans-serif">
            {l}
          </text>
        )
      })}
    </svg>
  )
}
