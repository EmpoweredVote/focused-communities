import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { SeasonNotes, SeasonFallbackNotice } from './SeasonNotes'
import type { Chair, SeasonSummary, SeasonView } from '../types'

afterEach(cleanup)

function makeView(over: Partial<SeasonView> = {}): SeasonView {
  return {
    season: { number: 1, name: 'Test Season', status: 'open', openedAt: null, closedAt: null },
    questionText: 'Test question',
    changeClass: null,
    seasonNote: null,
    topicNote: null,
    rationale: null,
    isFallback: false,
    chairs: [],
    ...over,
  }
}

describe('SeasonNotes', () => {
  // The topic's own note comes first; the note shared by every topic follows it.
  it('renders the topic note above the season note', () => {
    render(<SeasonNotes view={makeView({ seasonNote: 'SEASON-NOTE-X', topicNote: 'TOPIC-NOTE-X' })} />)
    const season = screen.getByText('SEASON-NOTE-X')
    const topic = screen.getByText('TOPIC-NOTE-X')
    expect(topic.compareDocumentPosition(season) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders nothing when both notes are absent', () => {
    const { container } = render(<SeasonNotes view={makeView()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('labels a clarifying change differently from a substantive one', () => {
    const { container, rerender } = render(<SeasonNotes view={makeView({ changeClass: 'clarifying' })} />)
    const clarifying = container.textContent
    expect(clarifying).toMatch(/clarifying/i)
    rerender(<SeasonNotes view={makeView({ changeClass: 'substantive' })} />)
    const substantive = container.textContent
    expect(substantive).toMatch(/substantive/i)
    expect(substantive).not.toBe(clarifying)
  })

  it('labels all four change classes distinguishably', () => {
    const texts = (['editorial', 'clarifying', 'substantive'] as const).map((c) => {
      const { container, unmount } = render(<SeasonNotes view={makeView({ changeClass: c })} />)
      const t = container.textContent
      unmount()
      return t
    })
    expect(new Set(texts).size).toBe(3)
    const { container } = render(<SeasonNotes view={makeView({ changeClass: null, seasonNote: 'N' })} />)
    expect(container.textContent).not.toMatch(/editorial|clarifying|substantive/i)
  })

  it('shows the rationale only when present', () => {
    const { rerender } = render(<SeasonNotes view={makeView({ seasonNote: 'N' })} />)
    expect(screen.queryByText(/rationale/i)).not.toBeInTheDocument()
    rerender(<SeasonNotes view={makeView({ seasonNote: 'N', rationale: 'RATIONALE-X' })} />)
    expect(screen.getByText('RATIONALE-X')).toBeInTheDocument()
  })

  it('renders a rationale-only view', () => {
    render(<SeasonNotes view={makeView({ rationale: 'RATIONALE-ONLY' })} />)
    expect(screen.getByText('RATIONALE-ONLY')).toBeInTheDocument()
  })

  it('renders no block for empty or whitespace-only notes and rationale', () => {
    const { container } = render(
      <SeasonNotes view={makeView({ seasonNote: '', topicNote: '  ', rationale: '' })} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it.each(['seasonNote', 'topicNote', 'rationale'] as const)(
    'renders nothing for a whitespace-only %s on its own',
    (field) => {
      const { container } = render(<SeasonNotes view={makeView({ [field]: '  ' })} />)
      expect(container).toBeEmptyDOMElement()
    },
  )

  it('tells the reader when the shown season is a fallback', () => {
    const { container, rerender } = render(<SeasonFallbackNotice view={makeView()} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<SeasonFallbackNotice view={makeView({ isFallback: true })} />)
    expect(screen.getByTestId('season-fallback')).toHaveTextContent(/not available.*Test Season/)
  })

})

function season(number: number): SeasonSummary {
  return { number, name: `Season ${number}`, status: 'open', openedAt: null, closedAt: null }
}

function chair(changeSince: Chair['changeSince']): Chair {
  return { text: `chair-${Math.random()}`, description: null, supportingPoints: [], examplePerspectives: [], changeSince }
}

describe('SeasonNotes as a panel', () => {
  it('calls a topic new, not changed, in its first season', () => {
    render(
      <SeasonNotes
        view={makeView({ season: season(2), changeClass: 'substantive' })}
        seasons={[season(2)]}
      />,
    )
    expect(screen.getByText(/new this season/i)).toBeInTheDocument()
    expect(screen.queryByText(/substantive/i)).not.toBeInTheDocument()
  })

  it('keeps the change label when an earlier season exists', () => {
    render(
      <SeasonNotes
        view={makeView({ season: season(2), changeClass: 'substantive' })}
        seasons={[season(1), season(2)]}
      />,
    )
    expect(screen.getByText(/substantive change/i)).toBeInTheDocument()
    expect(screen.queryByText(/new this season/i)).not.toBeInTheDocument()
  })

  it('offers the nearest earlier season and switches to it', () => {
    const picked: number[] = []
    render(
      <SeasonNotes
        view={makeView({ season: season(3), changeClass: 'clarifying' })}
        seasons={[season(1), season(2), season(3)]}
        onSelectSeason={(n) => picked.push(n)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Read the Season 2 wording' }))
    expect(picked).toEqual([2])
  })

  it('summarises how the positions changed', () => {
    render(
      <SeasonNotes view={makeView({ chairs: [chair('reworded'), chair('carried'), chair('carried')] })} />,
    )
    expect(screen.getByText('1 reworded, 2 carried over unchanged.')).toBeInTheDocument()
  })

  it('collapses on small screens behind a toggle that says what it opens', () => {
    render(<SeasonNotes view={makeView({ seasonNote: 'N' })} />)
    const toggle = screen.getByRole('button', { name: /what changed in test season/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('keeps the way back without a disclosure or heading when there are no notes', () => {
    const picked: number[] = []
    render(
      <SeasonNotes view={makeView({ season: season(2) })} seasons={[season(1), season(2), season(3)]}
        defaultSeason={3} onSelectSeason={(n) => picked.push(n)} />,
    )
    expect(screen.queryByRole('button', { name: /what changed/i })).toBeNull()
    expect(screen.queryByRole('heading')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Back to Season 3' }))
    expect(picked).toEqual([3])
  })

  it('offers the way back to the default season while reading an earlier one', () => {
    const picked: number[] = []
    const seasons = [season(1), season(2)]
    const { rerender } = render(
      <SeasonNotes view={makeView({ season: season(1) })} seasons={seasons} defaultSeason={2} onSelectSeason={(n) => picked.push(n)} />,
    )
    // Visible without opening the collapsed notes, so mobile readers see it too.
    fireEvent.click(screen.getByRole('button', { name: 'Back to Season 2' }))
    expect(picked).toEqual([2])
    rerender(
      <SeasonNotes view={makeView({ season: season(2) })} seasons={seasons} defaultSeason={2} onSelectSeason={(n) => picked.push(n)} />,
    )
    expect(screen.queryByRole('button', { name: /back to/i })).not.toBeInTheDocument()
  })
})
