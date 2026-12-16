import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { ArgumentMapView } from './ArgumentMapView'
import { buildStewardshipShape } from '../../lib/stewardshipShape'
import { stewardshipClaims, STEWARDSHIP_PROPOSITION_ID } from '../../content/stewardshipArgument'

afterEach(cleanup)

const { nodes } = buildStewardshipShape(stewardshipClaims)

function renderView(props: Partial<Parameters<typeof ArgumentMapView>[0]> = {}) {
  return render(
    <ArgumentMapView
      nodes={nodes}
      focusedId={STEWARDSHIP_PROPOSITION_ID}
      onOpen={() => {}}
      {...props}
    />,
  )
}

describe('ArgumentMapView', () => {
  it('draws the flowchart first, with every claim in it', () => {
    renderView()
    const chart = screen.getByTestId('argument-flowchart')
    expect(chart).toBeInTheDocument()
    expect(chart.querySelectorAll('[data-flow-node]')).toHaveLength(nodes.length)
  })

  it('switches to the sunburst and back', () => {
    renderView()
    fireEvent.click(screen.getByRole('tab', { name: 'Sunburst' }))
    expect(screen.queryByTestId('argument-flowchart')).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Sunburst' })).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(screen.getByRole('tab', { name: 'Flowchart' }))
    expect(screen.getByTestId('argument-flowchart')).toBeInTheDocument()
  })

  it('names the open claim, and then whatever is pointed at', () => {
    renderView()
    const root = stewardshipClaims.find((c) => c.id === STEWARDSHIP_PROPOSITION_ID)!
    expect(screen.getByText(`Main claim: ${root.body}`)).toBeInTheDocument()

    const first = stewardshipClaims.find((c) => c.side === 'supports')!
    const box = document.querySelector(`[data-flow-node="${first.id}"]`)!
    fireEvent.mouseEnter(box)
    expect(screen.getByText(`Supporting argument: ${first.body}`)).toBeInTheDocument()
  })

  it('tells the caller which claim was picked', () => {
    const onOpen = vi.fn()
    renderView({ onOpen })
    const target = stewardshipClaims.find((c) => c.side === 'opposes')!
    fireEvent.click(document.querySelector(`[data-flow-node="${target.id}"]`)!)
    expect(onOpen).toHaveBeenCalledWith(target.id)
  })

  it('draws a band at a fixed height and a page at the full width', () => {
    // The whole reason the size prop exists: the flowchart is one column per
    // level across and one row per leaf down, so a 72-claim argument squeezed
    // into the band's 17rem becomes a sliver. A page lets the height follow.
    const band = renderView({ size: 'band' })
    expect(screen.getByTestId('argument-flowchart').getAttribute('class')).toContain('h-[17rem]')
    band.unmount()

    renderView({ size: 'page' })
    const cls = screen.getByTestId('argument-flowchart').getAttribute('class')!
    expect(cls).toContain('w-full')
    expect(cls).not.toContain('h-[17rem]')
  })

  it('says how many arguments are not drawn, rather than drawing a smaller argument silently', () => {
    renderView({ unplaced: 2 })
    expect(screen.getByText(/2 arguments are not drawn/)).toBeInTheDocument()
  })

  it('counts extra roots only in the single-root sunburst', () => {
    const extra = { ...nodes[0], id: 'extra-root', parentId: null, depth: 0 }
    renderView({ nodes: [...nodes, extra] })
    expect(screen.queryByText(/not drawn/)).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Sunburst' }))
    expect(screen.getByText(/1 argument is not drawn/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Flowchart' }))
    expect(screen.queryByText(/not drawn/)).toBeNull()
  })

  it('says when the shape it was given is cut off', () => {
    renderView({ cut: true, completeThroughDepth: 3 })
    expect(screen.getByText(/cut off below level 3/)).toBeInTheDocument()
  })

  it('does not claim an empty argument is a drawn one', () => {
    render(<ArgumentMapView nodes={[]} focusedId="" onOpen={() => {}} />)
    expect(screen.getByText('Nobody has argued about this yet.')).toBeInTheDocument()
    expect(screen.queryByTestId('argument-flowchart')).not.toBeInTheDocument()
  })
})
