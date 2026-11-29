// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import App from '../App'

afterEach(cleanup)

it('puts the game UI inside exactly one main landmark', () => {
  render(<App />)
  const mains = screen.getAllByRole('main')
  expect(mains).toHaveLength(1)
  expect(mains[0].querySelector('h1')?.textContent).toBe('FlySim')
})
