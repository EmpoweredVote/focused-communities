import { useMemo } from 'react'
import type { ShapeNode } from '../../types'
import { describeNode } from '../../lib/claimLabel'
import { BOX_H, BOX_W, layoutFlowchart, type FlowDirection } from '../../lib/flowchart'

interface ArgumentFlowchartProps {
  shape: ShapeNode[]
  focusedId: string
  /** The argument pointed at here or on the sunburst; both views highlight it. */
  activeId: string | null
  onActive: (node: ShapeNode | null) => void
  onOpen: (id: string) => void
  /** How big to draw it: ArgumentMapView passes the size its context needs. */
  className?: string
  /** Main claim at the top (vertical, the default) or on the left. */
  direction?: FlowDirection
}

// Solid bright brand yellow and green in both modes, with a black sign. Black
// beats white on both (14.4:1 vs 1.5:1 on the yellow, 12.1:1 vs 1.7:1 on the
// green). Impact is not shaded here: faded fills went flat in light mode and
// muddy in dark, and weight is on each argument's own bar.
const SIDE_FILL = {
  supports: 'fill-claim-supports',
  opposes: 'fill-claim-opposes',
} as const
// Every box is outlined in its side's deeper colour. In light mode a bright
// fill is under 3:1 against the white card, so the outline is what holds the
// box (supports 3.82:1, opposes 5.02:1, the main claim 6.01:1).
const SIDE_STROKE = {
  supports: 'stroke-claim-supports-edge',
  opposes: 'stroke-claim-opposes-edge',
} as const


/**
 * The argument as a flowchart, top to bottom or left to right: the main claim
 * at the top (or on the left), each argument joined by a line to the one it
 * answers. Drawn as one SVG that
 * scales to the width it is given, so the whole chart is always on screen.
 * Side is the box's colour (yellow supporting, green opposing) plus a +/− mark,
 * never colour alone. Boxes carry no words:
 * pointing at one names it in the line under the map.
 */
export function ArgumentFlowchart({ shape, focusedId, activeId, onActive, onOpen, direction = 'vertical', className = 'mx-auto block h-[20rem] w-full sm:h-[26rem]' }: ArgumentFlowchartProps) {
  const layout = useMemo(() => layoutFlowchart(shape, direction), [shape, direction])
  if (layout.boxes.length === 0) return null

  const pad = 4
  return (
    <svg
      data-testid="argument-flowchart"
      data-direction={direction}
      viewBox={`${-pad} ${-pad} ${layout.width + 2 * pad} ${layout.height + 2 * pad}`}
      // The same box as the sunburst, so switching views keeps the band one
      // size; the chart scales to fit it and sits centred.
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
                  : SIDE_FILL[node.side]
              }
              fillOpacity={node.side !== null && removed ? 0.15 : 1}
            />
            {/* Outline, and the marker for the open argument or the one
                pointed at. */}
            <rect
              x={x}
              y={y}
              width={BOX_W}
              height={BOX_H}
              rx={3}
              fill="none"
              className={
                here
                  ? 'stroke-text-primary'
                  : active
                    ? 'stroke-text-body'
                    : node.side === null || removed
                      ? 'stroke-claim-neutral'
                      : SIDE_STROKE[node.side]
              }
              strokeWidth={here ? 2.5 : active ? 2 : 1}
            />
            {sign && (
              <text
                x={x + BOX_W / 2}
                y={y + BOX_H / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11}
                className={`pointer-events-none select-none font-bold ${removed ? 'fill-text-body' : 'fill-black'}`}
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
