import { useMemo } from 'react'
import type { ShapeNode } from '../../types'
import { describeNode } from '../../lib/claimLabel'
import { layoutSunburst } from '../../lib/sunburst'

interface ArgumentSunburstProps {
  shape: ShapeNode[]
  focusedId: string
  /** The argument pointed at here or on the flowchart; both views highlight it. */
  activeId: string | null
  onActive: (node: ShapeNode | null) => void
  onOpen: (id: string) => void
  /** How big to draw it: ArgumentMapView passes the size its context needs. */
  className?: string
}

const R = 100
const CORE = 24

// Solid bright brand yellow and green in both modes, with a black sign. Black
// beats white on both (14.4:1 vs 1.5:1 on the yellow, 12.1:1 vs 1.7:1 on the
// green). Impact is not shaded here: faded fills went flat in light mode and
// muddy in dark, and weight is on each argument's own bar.
const SIDE_FILL = {
  supports: 'fill-claim-supports',
  opposes: 'fill-claim-opposes',
} as const
const SIDE_STROKE = {
  supports: 'stroke-claim-supports-edge',
  opposes: 'stroke-claim-opposes-edge',
} as const

function point(r: number, a: number): string {
  return `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`
}

/** An annular slice from radius r0 to r1, angle a0 to a1 (clockwise). */
function slicePath(r0: number, r1: number, a0: number, a1: number): string {
  // A full turn cannot be drawn as one arc; stop just short of it.
  const end = a1 - a0 >= 2 * Math.PI - 1e-6 ? a0 + 2 * Math.PI - 1e-4 : a1
  const large = end - a0 > Math.PI ? 1 : 0
  return [
    `M ${point(r1, a0)}`,
    `A ${r1} ${r1} 0 ${large} 1 ${point(r1, end)}`,
    `L ${point(r0, end)}`,
    `A ${r0} ${r0} 0 ${large} 0 ${point(r0, a0)}`,
    'Z',
  ].join(' ')
}


/**
 * The whole argument as a sunburst: the main claim in the centre, one ring per
 * level, each argument's slice directly outside the argument it answers. Side
 * is colour AND sign (+ / −) on every slice big enough to hold one, and the
 * description below names it, so colour is never the only cue.
 */
export function ArgumentSunburst({ shape, focusedId, activeId, onActive, onOpen, className = 'mx-auto block h-[17rem] w-auto max-w-full' }: ArgumentSunburstProps) {
  const layout = useMemo(() => layoutSunburst(shape), [shape])

  if (!layout.root) {
    return <p className="text-sm text-text-muted">Nobody has argued about this yet.</p>
  }

  const band = layout.rings > 0 ? (R - CORE) / layout.rings : 0
  const handlers = (node: ShapeNode) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `${describeNode(node)}. Open it.`,
    'aria-current': node.id === focusedId ? ('true' as const) : undefined,
    onClick: () => onOpen(node.id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onOpen(node.id)
      }
    },
    onMouseEnter: () => onActive(node),
    onMouseLeave: () => onActive(null),
    onFocus: () => onActive(node),
    onBlur: () => onActive(null),
    className: 'cursor-pointer outline-none',
  })

  const rootHere = layout.root.id === focusedId || activeId === layout.root.id

  return (
    <div data-testid="argument-sunburst">
      <svg
        viewBox={`${-R - 4} ${-R - 4} ${2 * R + 8} ${2 * R + 8}`}
        className={className}
        role="group"
        aria-label="Sunburst map of this argument"
      >
        {/* One faint guide per level, so depth reads even where a branch stops early. */}
        <g aria-hidden="true">
          {Array.from({ length: layout.rings }, (_, i) => (
            <circle
              key={i}
              r={CORE + (i + 1) * band}
              fill="none"
              className="stroke-border-light"
              strokeWidth={0.75}
              strokeDasharray="2 2"
            />
          ))}
        </g>
        {layout.arcs.map(({ node, ring, a0, a1 }) => {
          const r0 = CORE + (ring - 1) * band
          const r1 = r0 + band
          const here = node.id === focusedId || activeId === node.id
          const removed = node.isHidden || node.excerpt === ''
          const mid = (a0 + a1) / 2
          const rm = (r0 + r1) / 2
          const roomy = rm * (a1 - a0) > 12 && band > 10
          const side = node.side ?? 'supports'
          return (
            <g key={node.id} data-arc={node.id} data-side={node.side ?? 'none'} {...handlers(node)}>
              <path
                d={slicePath(r0, r1, a0, a1)}
                className={`${SIDE_FILL[side]} stroke-surface-card`}
                fillOpacity={removed ? 0.12 : 1}
                strokeWidth={1}
              />
              {/* The slice's edge in its side's full colour, set just inside
                  the card-coloured gap so neighbours stay apart. In light mode
                  a low- or moderate-impact fill is under 3:1 against the card
                  (1.6-2.7:1); this outline is what keeps the slice visible. */}
              {/* A sliver too thin to inset is left to its fill. */}
              {a1 - a0 > 2 / rm && (
                <path
                  d={slicePath(r0 + 0.75, r1 - 0.75, a0 + 0.75 / rm, a1 - 0.75 / rm)}
                  fill="none"
                  className={removed ? 'stroke-claim-neutral' : SIDE_STROKE[side]}
                  strokeWidth={1}
                />
              )}
              {here && (
                <path d={slicePath(r0, r1, a0, a1)} fill="none" className="stroke-text-body" strokeWidth={2} />
              )}
              {roomy && (
                <text
                  x={rm * Math.cos(mid)}
                  y={rm * Math.sin(mid)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.min(11, band * 0.6)}
                  className={`pointer-events-none select-none font-bold ${removed ? 'fill-text-body' : 'fill-black'}`}
                >
                  {removed ? '×' : node.side === 'opposes' ? '−' : '+'}
                </text>
              )}
            </g>
          )
        })}

        <g data-arc={layout.root.id} data-side="none" {...handlers(layout.root)}>
          <circle r={CORE - 1} className="fill-surface-hover stroke-claim-neutral" strokeWidth={rootHere ? 2.5 : 1} />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={8}
            className="pointer-events-none select-none fill-text-body font-bold"
          >
            MAIN
          </text>
        </g>
      </svg>


    </div>
  )
}
