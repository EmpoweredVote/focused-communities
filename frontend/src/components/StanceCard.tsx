import { useRef, useEffect, useState } from 'react'
import type { Chair } from '../types'

interface StanceCardProps {
  // Chair.description is null for most chairs.
  stance: Pick<Chair, 'text' | 'description' | 'supportingPoints' | 'examplePerspectives' | 'changeSince'>
  /** This is the reader's own position (from their compass). */
  isHighlighted: boolean
  /** Lets the reader make this their position. Absent when there is no reader answer to change. */
  onChoose?: () => void
}

// Some ladders are stored starting lowercase ("allow same-sex marriage…").
// Each position is shown as a sentence, so it starts with a capital.
function asSentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function StanceCard({ stance, isHighlighted, onChoose }: StanceCardProps) {
  const [expanded, setExpanded] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  // A chair with no description, supporting points or examples has nothing to expand into,
  // so it stays a plain, non-interactive card rather than opening an empty panel.
  const examples = (stance.examplePerspectives ?? []).filter((e) => e.trim())
  const points = (stance.supportingPoints ?? []).filter((p) => p.trim())
  const hasExamples = examples.length > 0
  const hasPoints = points.length > 0
  const hasDescription = !!stance.description?.trim()
  const hasDetail = hasDescription || hasPoints || hasExamples

  useEffect(() => {
    if (expanded && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [expanded])

  return (
    <div
      ref={cardRef}
      onClick={hasDetail ? () => setExpanded(prev => !prev) : undefined}
      {...(hasDetail
        ? {
            role: 'button',
            tabIndex: 0,
            'aria-expanded': expanded,
            onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setExpanded(prev => !prev)
              }
            },
          }
        : {})}
      className={[
        'border rounded-lg p-4 transition-all shadow-sm',
        hasDetail
          ? 'cursor-pointer hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring'
          : '',
        isHighlighted
          ? 'bg-text-primary/10 border-text-primary'
          : 'bg-surface-card border-border-light border-l-4 border-l-transparent',
        !isHighlighted && hasDetail ? 'hover:border-border-medium hover:border-l-ev-teal-light' : '',
      ].join(' ')}
    >
      {/* Headline — always visible */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          {isHighlighted && (
            <span className="inline-block mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-primary">
              Your position
            </span>
          )}
          <p className="font-medium text-text-body leading-snug">{asSentence(stance.text)}</p>
          {stance.changeSince === 'carried' && (
            <p className="text-xs text-text-muted mt-1">Carried from the previous season</p>
          )}
          {stance.changeSince === 'reworded' && (
            <p className="text-xs text-text-muted mt-1">Reworded since the previous season</p>
          )}
        </div>
        {hasDetail && (
          <span className="text-text-muted text-sm flex-shrink-0 mt-0.5" aria-hidden="true">
            {expanded ? '▲' : '▼'}
          </span>
        )}
      </div>

      {/* Expanded content */}
      {expanded && hasDetail && (
        <div className="mt-3">
          {hasDescription && (
            <p className="text-text-secondary text-sm leading-relaxed mb-3">
              {stance.description}
            </p>
          )}
          {hasPoints && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-text-primary uppercase tracking-wide mb-2">
                Supporting Points
              </p>
              {/* Unordered on purpose: nothing here may read as a rung number. */}
              <ul className="list-disc pl-5 space-y-1">
                {points.map((point, i) => (
                  <li key={i} className="text-sm text-text-secondary">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {hasExamples && (
            <div>
              <p className="text-xs font-semibold text-text-primary uppercase tracking-wide mb-2">
                Who might hold this
              </p>
              <ul className="space-y-2">
                {examples.map((perspective, i) => (
                  <li key={i} className="text-sm text-text-secondary italic">
                    &ldquo;{perspective}&rdquo;
                  </li>
                ))}
              </ul>
            </div>
          )}
          {onChoose && !isHighlighted && (
            <button
              type="button"
              onClick={(e) => {
                // The card itself toggles on click; choosing must not also close it.
                e.stopPropagation()
                onChoose()
              }}
              onKeyDown={(e) => e.stopPropagation()}
              className="mt-4 px-3 py-1.5 text-sm font-medium border border-ev-teal dark:border-ev-teal-light text-ev-teal dark:text-ev-teal-light rounded-lg hover:bg-surface-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              Select position
            </button>
          )}
        </div>
      )}
    </div>
  )
}
