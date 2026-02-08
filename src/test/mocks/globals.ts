import { vi } from 'vitest'

// Mock Supabase client
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: {
          session: {
            user: {
              id: 'mock-user-id',
              email: 'test@example.com'
            }
          }
        },
        error: null
      }),
      getUser: vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'mock-user-id',
            email: 'test@example.com'
          }
        },
        error: null
      }),
      signUp: vi.fn().mockResolvedValue({
        data: { user: null, session: null },
        error: null
      }),
      signInWithPassword: vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'mock-user-id',
            email: 'test@example.com'
          },
          session: {}
        },
        error: null
      }),
      signOut: vi.fn().mockResolvedValue({
        error: null
      }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } }
      })
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {},
        error: null
      }),
      then: vi.fn().mockResolvedValue({
        data: [],
        error: null
      })
    }),
    rpc: vi.fn().mockResolvedValue({
      data: [],
      error: null
    })
  }
}))

// Mock Stripe
vi.mock('@stripe/stripe-js', () => ({
  loadStripe: vi.fn().mockResolvedValue({
    redirectToCheckout: vi.fn().mockResolvedValue({ error: null }),
    confirmCardPayment: vi.fn().mockResolvedValue({
      paymentIntent: { status: 'succeeded' },
      error: null
    })
  })
}))

// Mock React Router
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: vi.fn().mockReturnValue(vi.fn()),
    useLocation: vi.fn().mockReturnValue({
      pathname: '/',
      search: '',
      hash: '',
      state: null
    }),
    useParams: vi.fn().mockReturnValue({}),
    useSearchParams: vi.fn().mockReturnValue([new URLSearchParams(), vi.fn()])
  }
})

// Mock Framer Motion
vi.mock('framer-motion', () => ({
  motion: {
    div: 'div',
    button: 'button',
    span: 'span',
    img: 'img',
    h1: 'h1',
    h2: 'h2',
    h3: 'h3',
    p: 'p',
    section: 'section',
    article: 'article'
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  useAnimation: vi.fn(() => ({
    start: vi.fn(),
    stop: vi.fn(),
    set: vi.fn()
  })),
  useInView: vi.fn(() => [vi.fn(), true])
}))

// Mock React Hot Toast
vi.mock('react-hot-toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn()
  },
  Toaster: () => null
}))

// Mock PDF libraries
vi.mock('@react-pdf/renderer', () => ({
  Document: 'div',
  Page: 'div',
  Text: 'span',
  View: 'div',
  StyleSheet: {
    create: vi.fn((styles) => styles)
  },
  PDFDownloadLink: ({ children }: { children: React.ReactNode }) => children
}))

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => ({
    text: vi.fn(),
    save: vi.fn(),
    addPage: vi.fn(),
    setFontSize: vi.fn(),
    setTextColor: vi.fn()
  }))
}))

// Mock Canvas Confetti
vi.mock('canvas-confetti', () => ({
  default: vi.fn()
}))

// Mock Survey.js
vi.mock('survey-core', () => ({
  Model: vi.fn().mockImplementation(() => ({
    render: vi.fn(),
    data: {},
    onComplete: {
      add: vi.fn()
    }
  })),
  StylesManager: {
    applyTheme: vi.fn()
  }
}))

// Mock Recharts
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => children,
  LineChart: 'div',
  Line: 'div',
  XAxis: 'div',
  YAxis: 'div',
  CartesianGrid: 'div',
  Tooltip: 'div',
  Legend: 'div',
  BarChart: 'div',
  Bar: 'div',
  PieChart: 'div',
  Pie: 'div',
  Cell: 'div'
}))

// Mock Google APIs
vi.mock('@/lib/googleApi', () => ({
  initializeGoogleApi: vi.fn().mockResolvedValue(true),
  createCalendarEvent: vi.fn().mockResolvedValue({
    id: 'mock-event-id'
  }),
  listCalendars: vi.fn().mockResolvedValue([
    { id: 'primary', summary: 'Primary Calendar' }
  ])
}))

// Mock File API
global.File = class MockFile {
  name: string
  size: number
  type: string
  lastModified: number

  constructor(parts: BlobPart[], filename: string, properties?: FilePropertyBag) {
    this.name = filename
    this.size = parts.reduce((acc, part) => acc + (typeof part === 'string' ? part.length : part.size || 0), 0)
    this.type = properties?.type || ''
    this.lastModified = properties?.lastModified || Date.now()
  }
} as any

// Mock FormData
global.FormData = class MockFormData {
  private data = new Map()

  append(key: string, value: any) {
    this.data.set(key, value)
  }

  get(key: string) {
    return this.data.get(key)
  }

  has(key: string) {
    return this.data.has(key)
  }
} as any 