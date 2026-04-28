/**
 * @jest-environment jsdom
 */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { LoadingSpinner, LoadingState, ErrorState, EmptyState } from '@/app/cp/components/LoadingStates'

describe('LoadingStates Components', () => {
  describe('LoadingSpinner', () => {
    test('renders spinner', () => {
      render(<LoadingSpinner />)
      
      const spinner = screen.getByText('Wird geladen...')
      expect(spinner).toBeDefined()
    })

    test('applies correct size classes', () => {
      const { container } = render(<LoadingSpinner size="sm" />)
      expect(container.innerHTML).toContain('w-4 h-4')
    })
  })

  describe('LoadingState', () => {
    test('renders with default message', () => {
      render(<LoadingState />)
      
      expect(screen.getAllByText('Wird geladen...').length).toBeGreaterThan(0)
    })

    test('renders with custom message', () => {
      render(<LoadingState message="Fetching data..." />)
      
      expect(screen.getByText('Fetching data...')).toBeDefined()
    })
  })

  describe('ErrorState', () => {
    test('renders error message', () => {
      render(<ErrorState error="Something went wrong" />)
      
      expect(screen.getByText('Fehler')).toBeDefined()
      expect(screen.getByText('Something went wrong')).toBeDefined()
    })

    test('renders retry button when onRetry is provided', () => {
      const onRetry = jest.fn()
      render(<ErrorState error="Network error" onRetry={onRetry} />)
      
      const retryButton = screen.getByText('Erneut versuchen')
      expect(retryButton).toBeDefined()
      
      fireEvent.click(retryButton)
      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    test('shows retry attempt count', () => {
      render(
        <ErrorState 
          error="Network error" 
          retryCount={2} 
          maxRetries={3} 
        />
      )
      
      expect(screen.getByText(/Wiederholungsversuch 2 von 3/)).toBeDefined()
    })

    test('shows max retries reached message', () => {
      const onRetry = jest.fn()
      render(
        <ErrorState 
          error="Network error" 
          onRetry={onRetry}
          retryCount={3}
          maxRetries={3}
        />
      )
      
      expect(screen.getByText('Maximale Wiederholungsversuche erreicht')).toBeDefined()
      expect(screen.getByText('Manuell erneut versuchen')).toBeDefined()
    })
  })

  describe('EmptyState', () => {
    test('renders title and description', () => {
      render(
        <EmptyState 
          title="No items found" 
          description="There are no items to display"
        />
      )
      
      expect(screen.getByText('No items found')).toBeDefined()
      expect(screen.getByText('There are no items to display')).toBeDefined()
    })

    test('renders action button when provided', () => {
      const onAction = jest.fn()
      render(
        <EmptyState 
          title="No items found" 
          description="There are no items to display"
          actionText="Add Item"
          onAction={onAction}
        />
      )
      
      const actionButton = screen.getByText('Add Item')
      expect(actionButton).toBeDefined()
      
      fireEvent.click(actionButton)
      expect(onAction).toHaveBeenCalledTimes(1)
    })
  })
})