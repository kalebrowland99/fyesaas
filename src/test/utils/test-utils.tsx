import { ReactElement, ReactNode } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { vi } from 'vitest'

// Mock Supabase client for tests
export const mockSupabaseClient = {
  auth: {
    getSession: vi.fn(),
    getUser: vi.fn(),
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    onAuthStateChange: vi.fn()
  },
  from: vi.fn(() => ({
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn(),
    then: vi.fn()
  })),
  rpc: vi.fn()
}

// Mock user data
export const mockUser = {
  id: 'mock-user-id',
  email: 'test@example.com',
  user_metadata: {
    full_name: 'Test User'
  }
}

// Mock client data
export const mockClient = {
  id: 'mock-client-id',
  name: 'Test Client',
  email: 'client@example.com',
  phone: '123-456-7890',
  created_at: new Date().toISOString()
}

// Mock project data
export const mockProject = {
  id: 'mock-project-id',
  title: 'Test Project',
  description: 'A test project description',
  status: 'active',
  client_id: 'mock-client-id',
  created_at: new Date().toISOString()
}

// Mock form data
export const mockForm = {
  id: 'mock-form-id',
  title: 'Test Form',
  description: 'A test form',
  schema: {
    pages: [
      {
        elements: [
          {
            type: 'text',
            name: 'name',
            title: 'Name',
            isRequired: true
          }
        ]
      }
    ]
  },
  created_at: new Date().toISOString()
}

// Test wrapper component
interface TestWrapperProps {
  children: ReactNode
  initialRoute?: string
}

const TestWrapper = ({ children, initialRoute = '/' }: TestWrapperProps) => {
  // Mock the router with initial route
  if (initialRoute !== '/') {
    window.history.pushState({}, '', initialRoute)
  }

  return (
    <BrowserRouter>
      {children}
    </BrowserRouter>
  )
}

// Custom render function
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'> & {
    initialRoute?: string
  }
) => {
  const { initialRoute, ...renderOptions } = options || {}
  
  return render(ui, {
    wrapper: ({ children }) => (
      <TestWrapper initialRoute={initialRoute}>{children}</TestWrapper>
    ),
    ...renderOptions
  })
}

// Re-export everything
export * from '@testing-library/react'
export { customRender as render }

// Helper functions for common test patterns
export const waitForLoadingToFinish = async () => {
  const { waitForElementToBeRemoved } = await import('@testing-library/react')
  try {
    await waitForElementToBeRemoved(
      () => document.querySelector('[data-testid="loading"]'),
      { timeout: 3000 }
    )
  } catch {
    // Loading element might not exist, which is fine
  }
}

export const mockAuthenticatedUser = () => {
  mockSupabaseClient.auth.getSession.mockResolvedValue({
    data: {
      session: {
        user: mockUser,
        access_token: 'mock-token'
      }
    },
    error: null
  })

  mockSupabaseClient.auth.getUser.mockResolvedValue({
    data: { user: mockUser },
    error: null
  })
}

export const mockUnauthenticatedUser = () => {
  mockSupabaseClient.auth.getSession.mockResolvedValue({
    data: { session: null },
    error: null
  })

  mockSupabaseClient.auth.getUser.mockResolvedValue({
    data: { user: null },
    error: null
  })
}

export const mockDatabaseQuery = (tableName: string, data: any[] = []) => {
  const mockQuery = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: data[0] || null, error: null }),
    then: vi.fn().mockResolvedValue({ data, error: null })
  }

  mockSupabaseClient.from.mockReturnValue(mockQuery)
  return mockQuery
}

export const mockRpcCall = (functionName: string, data: any = []) => {
  mockSupabaseClient.rpc.mockImplementation((name: string) => {
    if (name === functionName) {
      return Promise.resolve({ data, error: null })
    }
    return Promise.resolve({ data: [], error: null })
  })
}

// Test data factories
export const createMockClient = (overrides = {}) => ({
  ...mockClient,
  ...overrides
})

export const createMockProject = (overrides = {}) => ({
  ...mockProject,
  ...overrides
})

export const createMockForm = (overrides = {}) => ({
  ...mockForm,
  ...overrides
})

export const createMockUser = (overrides = {}) => ({
  ...mockUser,
  ...overrides
}) 