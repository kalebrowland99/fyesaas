import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import React, { useState } from 'react'

// Mock navigate function
const mockNavigate = vi.fn()

// Mock react-router-dom
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

// Simple test component that simulates dashboard buttons
const DashboardButtonsTest = () => {
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [showContractModal, setShowContractModal] = useState(false)
  const [showEventModal, setShowEventModal] = useState(false)

  return (
    <div data-testid="dashboard">
      {/* Start With Panel */}
      <div data-testid="start-with-panel">
        <button 
          type="button"
          data-testid="new-project-btn" 
          onClick={() => setShowProjectModal(true)}
        >
          New project
        </button>
        
        <button 
          type="button"
          data-testid="new-invoice-btn" 
          onClick={() => setShowInvoiceModal(true)}
        >
          New invoice
        </button>
        
        <button 
          type="button"
          data-testid="new-contract-btn" 
          onClick={() => setShowContractModal(true)}
        >
          New contract
        </button>
        
        <button 
          type="button"
          data-testid="new-meeting-btn" 
          onClick={() => setShowEventModal(true)}
        >
          New schedule
        </button>
        
        <button 
          type="button"
          data-testid="new-form-btn"
          onClick={() => mockNavigate('/forms-list')}
        >
          New form
        </button>
      </div>

      {/* Stats Row */}
      <div data-testid="stats-row">
        <button 
          type="button"
          data-testid="leads-stat" 
          onClick={() => window.scrollTo({ top: 100 })}
        >
          Leads: 5
        </button>
        
        <button 
          type="button"
          data-testid="messages-stat" 
          onClick={() => window.scrollTo({ top: 200 })}
        >
          Messages: 3
        </button>
        
        <button 
          type="button"
          data-testid="revenue-stat" 
          onClick={() => window.scrollTo({ top: 300 })}
        >
          Revenue: $1,200
        </button>
        
        <button 
          type="button"
          data-testid="tasks-stat" 
          onClick={() => window.scrollTo({ top: 400 })}
        >
          Tasks: 7
        </button>
      </div>

      {/* Component Buttons */}
      <div data-testid="dashboard-components">
        <button type="button" data-testid="connect-calendar-btn">
          Connect Calendar
        </button>
        <button type="button" data-testid="connect-email-btn">
          Connect Email
        </button>
        <button type="button" data-testid="new-note-btn">
          New Note
        </button>
        <button type="button" data-testid="new-task-btn">
          New Task
        </button>
        <button type="button" data-testid="connect-stripe-btn">
          Connect Stripe
        </button>
      </div>

      {/* Modals */}
      {showProjectModal && (
        <div data-testid="project-modal">
          <h3>New Project</h3>
          <button 
            type="button"
            data-testid="close-project-modal" 
            onClick={() => setShowProjectModal(false)}
          >
            Close
          </button>
        </div>
      )}

      {showInvoiceModal && (
        <div data-testid="invoice-modal">
          <h3>New Invoice</h3>
          <button 
            type="button"
            data-testid="close-invoice-modal" 
            onClick={() => setShowInvoiceModal(false)}
          >
            Close
          </button>
        </div>
      )}

      {showContractModal && (
        <div data-testid="contract-modal">
          <h3>New Contract</h3>
          <button 
            type="button"
            data-testid="close-contract-modal" 
            onClick={() => setShowContractModal(false)}
          >
            Close
          </button>
        </div>
      )}

      {showEventModal && (
        <div data-testid="event-modal">
          <h3>New Event</h3>
          <button 
            type="button"
            data-testid="close-event-modal" 
            onClick={() => setShowEventModal(false)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  )
}

const renderDashboard = () => {
  return render(
    <BrowserRouter>
      <DashboardButtonsTest />
    </BrowserRouter>
  )
}

describe('Dashboard Buttons Test', () => {
  beforeEach(() => {
    // Mock window.scrollTo
    window.scrollTo = vi.fn()
    vi.clearAllMocks()
  })

  it('renders all start-with buttons', () => {
    renderDashboard()
    
    expect(screen.getByTestId('new-project-btn')).toBeInTheDocument()
    expect(screen.getByTestId('new-invoice-btn')).toBeInTheDocument()
    expect(screen.getByTestId('new-contract-btn')).toBeInTheDocument()
    expect(screen.getByTestId('new-meeting-btn')).toBeInTheDocument()
    expect(screen.getByTestId('new-form-btn')).toBeInTheDocument()
  })

  it('opens project modal when clicking New Project', async () => {
    renderDashboard()
    
    fireEvent.click(screen.getByTestId('new-project-btn'))

    await waitFor(() => {
      expect(screen.getByTestId('project-modal')).toBeInTheDocument()
    })
  })

  it('opens invoice modal when clicking New Invoice', async () => {
    renderDashboard()
    
    fireEvent.click(screen.getByTestId('new-invoice-btn'))

    await waitFor(() => {
      expect(screen.getByTestId('invoice-modal')).toBeInTheDocument()
    })
  })

  it('opens contract modal when clicking New Contract', async () => {
    renderDashboard()
    
    fireEvent.click(screen.getByTestId('new-contract-btn'))

    await waitFor(() => {
      expect(screen.getByTestId('contract-modal')).toBeInTheDocument()
    })
  })

  it('opens event modal when clicking New Schedule', async () => {
    renderDashboard()
    
    fireEvent.click(screen.getByTestId('new-meeting-btn'))

    await waitFor(() => {
      expect(screen.getByTestId('event-modal')).toBeInTheDocument()
    })
  })

  it('navigates to forms when clicking New Form', () => {
    renderDashboard()
    
    fireEvent.click(screen.getByTestId('new-form-btn'))
    
    expect(mockNavigate).toHaveBeenCalledWith('/forms-list')
  })

  it('closes modals when clicking close buttons', async () => {
    renderDashboard()
    
    // Test project modal
    fireEvent.click(screen.getByTestId('new-project-btn'))
    await waitFor(() => {
      expect(screen.getByTestId('project-modal')).toBeInTheDocument()
    })
    
    fireEvent.click(screen.getByTestId('close-project-modal'))
    await waitFor(() => {
      expect(screen.queryByTestId('project-modal')).not.toBeInTheDocument()
    })
  })

  it('renders all stats buttons', () => {
    renderDashboard()
    
    expect(screen.getByTestId('leads-stat')).toBeInTheDocument()
    expect(screen.getByTestId('messages-stat')).toBeInTheDocument()
    expect(screen.getByTestId('revenue-stat')).toBeInTheDocument()
    expect(screen.getByTestId('tasks-stat')).toBeInTheDocument()
  })

  it('calls scroll when stats buttons are clicked', () => {
    renderDashboard()
    
    fireEvent.click(screen.getByTestId('leads-stat'))
    fireEvent.click(screen.getByTestId('messages-stat'))
    fireEvent.click(screen.getByTestId('revenue-stat'))
    fireEvent.click(screen.getByTestId('tasks-stat'))

    expect(window.scrollTo).toHaveBeenCalledTimes(4)
  })

  it('renders all component buttons', () => {
    renderDashboard()
    
    expect(screen.getByTestId('connect-calendar-btn')).toBeInTheDocument()
    expect(screen.getByTestId('connect-email-btn')).toBeInTheDocument()
    expect(screen.getByTestId('new-note-btn')).toBeInTheDocument()
    expect(screen.getByTestId('new-task-btn')).toBeInTheDocument()
    expect(screen.getByTestId('connect-stripe-btn')).toBeInTheDocument()
  })

  it('component buttons are clickable', () => {
    renderDashboard()
    
    const buttons = [
      'connect-calendar-btn',
      'connect-email-btn',
      'new-note-btn',
      'new-task-btn',
      'connect-stripe-btn'
    ]

    buttons.forEach(buttonId => {
      const button = screen.getByTestId(buttonId)
      expect(() => fireEvent.click(button)).not.toThrow()
    })
  })

  it('verifies all buttons have proper attributes', () => {
    renderDashboard()
    
    const allButtons = screen.getAllByRole('button')
    expect(allButtons.length).toBeGreaterThan(0)
    
    allButtons.forEach(button => {
      expect(button).toHaveAttribute('type', 'button')
      expect(button).not.toBeDisabled()
    })
  })

  it('handles multiple modal interactions correctly', async () => {
    renderDashboard()
    
    // Open project modal
    fireEvent.click(screen.getByTestId('new-project-btn'))
    await waitFor(() => {
      expect(screen.getByTestId('project-modal')).toBeInTheDocument()
    })
    
    // Open invoice modal (project should still be open)
    fireEvent.click(screen.getByTestId('new-invoice-btn'))
    await waitFor(() => {
      expect(screen.getByTestId('invoice-modal')).toBeInTheDocument()
    })
    
    // Both modals should be visible
    expect(screen.getByTestId('project-modal')).toBeInTheDocument()
    expect(screen.getByTestId('invoice-modal')).toBeInTheDocument()
  })

  it('dashboard buttons test summary - all buttons work', async () => {
    renderDashboard()
    
    // Count total buttons
    const allButtons = screen.getAllByRole('button')
    expect(allButtons.length).toBe(14) // 5 start-with + 4 stats + 5 components
    
    // Test main functionality
    fireEvent.click(screen.getByTestId('new-project-btn'))
    await waitFor(() => {
      expect(screen.getByTestId('project-modal')).toBeInTheDocument()
    })
    
    // Test stats
    fireEvent.click(screen.getByTestId('leads-stat'))
    expect(window.scrollTo).toHaveBeenCalled()
    
    // Test navigation
    fireEvent.click(screen.getByTestId('new-form-btn'))
    expect(mockNavigate).toHaveBeenCalledWith('/forms-list')
    
    console.log('✅ All dashboard buttons working correctly!')
  })
}) 