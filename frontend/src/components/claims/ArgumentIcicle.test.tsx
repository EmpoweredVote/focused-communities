import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { ArgumentIcicle } from './ArgumentIcicle'
import type { StewardshipClaim } from '../../types'

afterEach(cleanup)

function claim(
  id: string,
  parentId: string | null,
  side: StewardshipClaim['side'],
  body: string,
): StewardshipClaim {
  return { id, parentId, side, body }
}

const TREE: StewardshipClaim[] = [
  claim('root', null, null, 'The proposition under argument.'),
  claim('a', 'root', 'supports', 'The first case for it.'),
  claim('b', 'root', 'opposes', 'The first case against it.'),
  claim('a1', 'a', 'opposes', 'An objection to the case for.'),
  claim('a2', 'a', 'supports', 'A second reason for.'),
]

function bands(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll('[role="group"] button')] as HTMLButtonElement[]
}

describe('ArgumentIcicle', () => {
  it('draws one band per claim, with the side in the accessible name', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    expect(bands(container)).toHaveLength(5)
    expect(screen.getByLabelText('Supporting: The first case for it.')).toBeInTheDocument()
    expect(screen.getByLabelText('Opposing: The first case against it.')).toBeInTheDocument()
    expect(screen.getByLabelText('The proposition: The proposition under argument.')).toBeInTheDocument()
  })

  it('reports the side without relying on colour: solid left edge for, dashed against', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    const forBand = screen.getByLabelText('Supporting: The first case for it.')
    const againstBand = screen.getByLabelText('Opposing: The first case against it.')
    expect(within(forBand).getByText(/first case for/).parentElement!.className).toContain(
      '[border-left-style:solid]',
    )
    expect(within(againstBand).getByText(/first case against/).parentElement!.className).toContain(
      '[border-left-style:dashed]',
    )
    // And the tints are distinct, so colour is a second signal rather than the only one.
    const classes = bands(container).map((b) => b.innerHTML)
    expect(classes.join(' ')).toContain('bg-claim-supports/20')
    expect(classes.join(' ')).toContain('bg-claim-opposes/20')
  })

  it('zooms into a claim that has answers, and the trail says where you are', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    fireEvent.click(screen.getByLabelText('Supporting: The first case for it.'))

    // Only `a` and its two answers are drawn now.
    expect(bands(container)).toHaveLength(3)
    expect(screen.queryByLabelText('Opposing: The first case against it.')).toBeNull()

    const trail = screen.getByRole('navigation', { name: /where you are/i })
    expect(within(trail).getByText('The proposition')).toBeInTheDocument()
    expect(within(trail).getByText(/The first case for it/)).toBeInTheDocument()
  })

  it('does not zoom into a leaf: there is nothing under it to open', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    fireEvent.click(screen.getByLabelText('Opposing: The first case against it.'))
    expect(bands(container)).toHaveLength(5)
  })

  it('reports every claim the reader lands on, leaf or not', () => {
    const onSelect = vi.fn()
    render(<ArgumentIcicle claims={TREE} label="Test argument" onSelect={onSelect} />)

    fireEvent.click(screen.getByLabelText('Opposing: The first case against it.'))
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }))

    fireEvent.click(screen.getByLabelText('Supporting: The first case for it.'))
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }))
  })

  it('walks back out with Escape', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    fireEvent.click(screen.getByLabelText('Supporting: The first case for it.'))
    expect(bands(container)).toHaveLength(3)

    fireEvent.keyDown(container.querySelector('[role="group"]')!, { key: 'Escape' })
    expect(bands(container)).toHaveLength(5)
  })

  it('walks back out from the trail', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    fireEvent.click(screen.getByLabelText('Supporting: The first case for it.'))
    const trail = screen.getByRole('navigation', { name: /where you are/i })
    fireEvent.click(within(trail).getByText('The proposition'))
    expect(bands(container)).toHaveLength(5)
  })

  it('gives every band a share of the height that adds up to the whole', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    const leaves = ['a1', 'a2', 'b']
    const heights = bands(container)
      .filter((b) => leaves.some((id) => b.getAttribute('aria-label')!.includes(claimBody(id))))
      .map((b) => parseFloat(b.style.height))
    expect(heights).toHaveLength(3)
    // CSS serialises a percentage to four decimals, so three thirds sum to
    // 99.9999. A band that failed to tile would be out by tens, not thousandths.
    expect(heights.reduce((s, h) => s + h, 0)).toBeCloseTo(100, 3)
  })

  it('never puts a band outside the frame, so nothing needs scrolling to reach', () => {
    const { container } = render(<ArgumentIcicle claims={TREE} label="Test argument" />)
    for (const band of bands(container)) {
      const top = parseFloat(band.style.top)
      const left = parseFloat(band.style.left)
      expect(top + parseFloat(band.style.height)).toBeLessThanOrEqual(100.0001)
      expect(left + parseFloat(band.style.width)).toBeLessThanOrEqual(100.0001)
    }
    const frame = container.querySelector('[role="group"]')!
    expect(frame.className).toContain('overflow-hidden')
  })

  it('says so rather than drawing nothing when there is no proposition', () => {
    render(<ArgumentIcicle claims={[claim('x', 'gone', 'supports', 'orphan')]} label="Test" />)
    expect(screen.getByText(/no proposition to draw/i)).toBeInTheDocument()
  })

  it('counts claims it could not place instead of hiding them', () => {
    render(
      <ArgumentIcicle
        claims={[...TREE, claim('lost', 'nowhere', 'supports', 'detached')]}
        label="Test argument"
      />,
    )
    expect(screen.getByText(/1 claim could not be placed/i)).toBeInTheDocument()
  })
})

function claimBody(id: string): string {
  return TREE.find((c) => c.id === id)!.body
}
