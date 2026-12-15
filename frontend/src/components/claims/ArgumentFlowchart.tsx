import { useMemo } from 'react'
import type { ShapeNode } from '../../types'
import { describeNode } from '../../lib/claimLabel'
import { impactWord } from '../../lib/impact'
import { BOX_H, BOX_W, layoutFlowchart } from '../../lib/flowchart'

interface ArgumentFlowchartProps {
  shape: ShapeNode[]
  focusedId: string
  /** The argument pointed at here or on the sunburst; both views highlight it. */
  activeId: string | null
  onActive: (node: ShapeNode | null) => void
  onOpen: (id: string) => void
  /** How big to draw it: ArgumentMapView passes the size its context needs. */
  className?: string
}

// Dark mode: solid brand yellow and red fills with a black sign. Black beats
// white on both (14.4:1 vs 1.5:1 on the yellow, 6.7:1 vs 3.1:1 on the red).
// Impact shading is a light-mode cue; in dark mode low opacity turned the
// fills muddy.
const SIDE_FILL = {
  supports: 'fill-claim-supports',
  opposes: 'fill-claim-opposes',
} as const
// Stronger impact, stronger shade, as on the sunburst. Never a printed number.
const IMPACT_OPACITY = { low: 0.4, moderate: 0.65, high: 0.95 } as const


/**
 * The argument as a left-to-right flowchart: the main claim on the left, each
 * argument joined by a line to the one it answers. Drawn as one SVG that
 * scales to the width it is given, so the whole chart is always on screen.
 * Side is the box's colour (yellow supporting, coral opposing) plus a dashed
 * outline on opposing boxes (as on the cards) and a +/− mark, never colour
 * alone. Boxes carry no words:
 * pointing at one names it in the line under the map.
 */
export function ArgumentFlowchart({ shape, focusedId, activeId, onActive, onOpen, className = 'mx-auto block h-[17rem] w-auto max-w-full' }: ArgumentFlowchartProps) {
  const layout = useMemo(() => layoutFlowchart(shape), [shape])
  if (layout.boxes.length === 0) return null

  const pad = 4
  return (
    <svg
      data-testid="argument-flowchart"
      viewBox={`${-pad} ${-pad} ${layout.width + 2 * pad} ${layout.height + 2 * pad}`}
      // The same fixed height as the sunburst, so switching views keeps the
      // band one size; a larger argument scales down to fit.
      className={className}
      role="group"
      aria-label="Flowchart of this argument"
    >
      <g aria-hidden="true">
        {layout.edges.map((e) => (
          <path key={`${e.from}-${e.to}`} d={e.d} fill="none" className="stroke-border-medium" strokeWidth={1.25} />
        ))}
      </g>
      {layout.boxes.map(({ node, x, y }) => {
        const here = node.id === focusedId
        const active = node.id === activeId
        const removed = node.isHidden || node.excerpt === ''
        const sign = node.side === null ? '' : removed ? '×' : node.side === 'supports' ? '+' : '−'
        return (
          <g
            key={node.id}
            data-flow-node={node.id}
            role="button"
            tabIndex={0}
            aria-label={`${describeNode(node)}. Open it.`}
            aria-current={here ? 'true' : undefined}
            onClick={() => onOpen(node.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onOpen(node.id)
              }
            }}
            onMouseEnter={() => onActive(node)}
            onMouseLeave={() => onActive(null)}
            onFocus={() => onActive(node)}
            onBlur={() => onActive(null)}
            className="cursor-pointer outline-none"
          >
            <rect
              x={x}
              y={y}
              width={BOX_W}
              height={BOX_H}
              rx={3}
              className={
                node.side === null
                  ? 'fill-surface-hover'
                  : `${SIDE_FILL[node.side]} ${removed ? '' : 'dark:[fill-opacity:1]'}`
              }
              fillOpacity={node.side === null ? 1 : removed ? 0.15 : IMPACT_OPACITY[impactWord(node.impact)]}
            />
            {/* Outline: dashed for opposing (as on the cards), and the marker
                for the open argument or the one pointed at. */}
            <rect
              x={x}
              y={y}
              width={BOX_W}
              height={BOX_H}
              rx={3}
              fill="none"
              className={here ? 'stroke-text-primary' : active ? 'stroke-text-body' : 'stroke-border-medium'}
              strokeWidth={here ? 2.5 : active ? 2 : 0.75}
              strokeDasharray={!here && !active && node.side === 'opposes' ? '3 2' : undefined}
            />
            {sign && (
              <text
                x={x + BOX_W / 2}
                y={y + BOX_H / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11}
                className={`pointer-events-none select-none fill-text-body font-bold ${removed ? '' : 'dark:fill-black'}`}
              >
                {sign}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
