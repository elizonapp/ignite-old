import '@testing-library/jest-dom'

// Polyfill TextEncoder and TextDecoder for Node.js environments
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util')
  global.TextEncoder = TextEncoder
  global.TextDecoder = TextDecoder
}

// Polyfill ReadableStream for Node.js environments (needed for undici/proxmox-api)
if (typeof global.ReadableStream === 'undefined') {
  // Use stream/web ReadableStream if available (Node.js 18+)
  try {
    const { ReadableStream } = require('stream/web')
    global.ReadableStream = ReadableStream
  } catch (e) {
    // Fallback: Simple ReadableStream polyfill
    global.ReadableStream = class ReadableStream {
      constructor(underlyingSource = {}, strategy = {}) {
        this.locked = false
        this.cancel = jest.fn()
        this.getReader = jest.fn()
        this.pipeTo = jest.fn()
        this.pipeThrough = jest.fn()
        this.tee = jest.fn()
      }
    }
  }
}

// Mock environment variables for testing
process.env.NODE_ENV = 'test'
process.env.DATABASE_URL = 'file:./test.db'
process.env.JWT_SECRET = 'test-jwt-secret-key'
process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000'

// Mock Prisma Client for testing
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    service: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    product: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    invoice: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    ticket: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    iPv4Block: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    iPv4Assignment: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    vXLANConfig: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    mACBinding: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    accountUpgradeRequest: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    notification: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    verificationDocument: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    businessDetails: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    discount: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    setting: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $disconnect: jest.fn(),
  }))
}))

// Mock fetch for API testing
global.fetch = jest.fn()

// Mock Web APIs for testing
// Note: We need to be careful with Request mock to avoid conflicts with NextRequest
// NextRequest extends Request, so we need to make sure our mock is compatible
if (typeof global.Request === 'undefined') {
  global.Request = class Request {
    constructor(input, init = {}) {
      let urlValue = typeof input === 'string' ? input : input.url || input.href || ''
      
      // Use Object.defineProperty to create both getter and setter for url
      // NextRequest may try to set url internally, so we need a setter
      Object.defineProperty(this, 'url', {
        get: () => urlValue,
        set: (value) => { urlValue = value },
        configurable: true,
        enumerable: true
      })
      
      this.method = init.method || 'GET'
      
      // Create a proper Headers instance that works with NextRequest
      const headersObj = init.headers || {}
      let headersInstance
      
      if (headersObj instanceof Headers) {
        headersInstance = headersObj
      } else if (headersObj instanceof Map) {
        headersInstance = new Headers()
        headersObj.forEach((value, key) => {
          headersInstance.set(key, value)
        })
      } else {
        headersInstance = new Headers(headersObj)
      }
      
      Object.defineProperty(this, 'headers', {
        get: () => headersInstance,
        configurable: true,
        enumerable: true
      })
      
      // Create cookies mock for NextRequest
      const cookiesMap = new Map()
      if (init.headers && typeof init.headers.get === 'function') {
        const cookieHeader = init.headers.get('cookie')
        if (cookieHeader) {
          cookieHeader.split(';').forEach(cookie => {
            const [key, value] = cookie.trim().split('=')
            if (key) cookiesMap.set(key, value || '')
          })
        }
      }
      
      Object.defineProperty(this, 'cookies', {
        get: () => ({
          get: (name) => {
            const value = cookiesMap.get(name)
            return value ? { name, value } : undefined
          },
          has: (name) => cookiesMap.has(name),
          set: (name, value) => cookiesMap.set(name, value),
          delete: (name) => cookiesMap.delete(name),
          getAll: () => Array.from(cookiesMap.entries()).map(([name, value]) => ({ name, value }))
        }),
        configurable: true,
        enumerable: true
      })
      
      // Store body for json() method
      this._body = init.body
    }
    
    async json() {
      if (typeof this._body === 'string') {
        return JSON.parse(this._body)
      }
      return this._body || {}
    }
    
    async text() {
      return typeof this._body === 'string' ? this._body : JSON.stringify(this._body || {})
    }
  }
}

global.Response = class Response {
  constructor(body, init = {}) {
    this._body = body
    this.status = init.status || 200
    this.statusText = init.statusText || 'OK'
    this.headers = new Headers(init.headers || {})
    this.ok = this.status >= 200 && this.status < 300
  }
  
  async json() {
    if (typeof this._body === 'string') {
      return JSON.parse(this._body)
    }
    return this._body || {}
  }
  
  async text() {
    return typeof this._body === 'string' ? this._body : JSON.stringify(this._body || {})
  }
  
  clone() {
    return new Response(this._body, {
      status: this.status,
      statusText: this.statusText,
      headers: this.headers
    })
  }
}

// Mock NextResponse with static json method
jest.mock('next/server', () => {
  const actual = jest.requireActual('next/server')
  return {
    ...actual,
    NextRequest: class NextRequest extends global.Request {
      constructor(input, init = {}) {
        super(input, init)
      }
    },
    NextResponse: class NextResponse extends global.Response {
      constructor(body, init = {}) {
        super(body, init)
      }
      
      static json(body, init = {}) {
        return new NextResponse(JSON.stringify(body), {
          ...init,
          headers: {
            'Content-Type': 'application/json',
            ...init.headers,
          },
        })
      }
      
      static redirect(url, init = {}) {
        return new NextResponse(null, {
          ...init,
          status: init.status || 307,
          headers: {
            Location: url,
            ...init.headers,
          },
        })
      }
      
      static next(init = {}) {
        return new NextResponse(null, {
          ...init,
          status: init.status || 200,
        })
      }
    },
  }
})

// Mock URL for testing
if (typeof global.URL === 'undefined') {
  global.URL = class URL {
    constructor(input, base) {
      const url = base ? new (require('url').URL)(input, base) : new (require('url').URL)(input)
      this.href = url.href
      this.origin = url.origin
      this.protocol = url.protocol
      this.host = url.host
      this.hostname = url.hostname
      this.port = url.port
      this.pathname = url.pathname
      this.search = url.search
      this.searchParams = new URLSearchParams(url.search)
      this.hash = url.hash
    }
  }
}

// Mock Headers if not available
if (typeof global.Headers === 'undefined') {
  global.Headers = class Headers {
    constructor(init = {}) {
      this._headers = new Map()
      
      if (init instanceof Headers) {
        init.forEach((value, key) => {
          this._headers.set(key.toLowerCase(), value)
        })
      } else if (init instanceof Map) {
        init.forEach((value, key) => {
          this._headers.set(key.toLowerCase(), value)
        })
      } else if (Array.isArray(init)) {
        init.forEach(([key, value]) => {
          this._headers.set(key.toLowerCase(), value)
        })
      } else {
        Object.entries(init).forEach(([key, value]) => {
          this._headers.set(key.toLowerCase(), value)
        })
      }
    }
    
    get(name) {
      return this._headers.get(name?.toLowerCase()) || null
    }
    
    has(name) {
      return this._headers.has(name?.toLowerCase())
    }
    
    set(name, value) {
      this._headers.set(name?.toLowerCase(), value)
    }
    
    append(name, value) {
      const existing = this._headers.get(name?.toLowerCase())
      this._headers.set(name?.toLowerCase(), existing ? `${existing}, ${value}` : value)
    }
    
    delete(name) {
      this._headers.delete(name?.toLowerCase())
    }
    
    forEach(callback) {
      this._headers.forEach((value, key) => {
        callback(value, key, this)
      })
    }
    
    entries() {
      return this._headers.entries()
    }
    
    keys() {
      return this._headers.keys()
    }
    
    values() {
      return this._headers.values()
    }
  }
}

// Mock URLSearchParams if not available
if (typeof global.URLSearchParams === 'undefined') {
  global.URLSearchParams = class URLSearchParams {
    constructor(init = '') {
      this._params = new Map()
      const queryString = typeof init === 'string' ? init : init.toString()
      if (queryString.startsWith('?')) {
        queryString.slice(1).split('&').forEach(param => {
          const [key, value] = param.split('=')
          if (key) {
            this._params.set(decodeURIComponent(key), decodeURIComponent(value || ''))
          }
        })
      } else if (queryString) {
        queryString.split('&').forEach(param => {
          const [key, value] = param.split('=')
          if (key) {
            this._params.set(decodeURIComponent(key), decodeURIComponent(value || ''))
          }
        })
      }
    }
    
    get(name) {
      return this._params.get(name) || null
    }
    
    getAll(name) {
      return Array.from(this._params.entries())
        .filter(([key]) => key === name)
        .map(([, value]) => value)
    }
    
    has(name) {
      return this._params.has(name)
    }
    
    set(name, value) {
      this._params.set(name, value)
    }
    
    append(name, value) {
      this._params.set(name, value)
    }
    
    delete(name) {
      this._params.delete(name)
    }
    
    toString() {
      return Array.from(this._params.entries())
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&')
    }
  }
}

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    }
  },
  useSearchParams() {
    return new URLSearchParams()
  },
  usePathname() {
    return '/'
  },
}))

// Suppress console warnings during tests
const originalWarn = console.warn
console.warn = (...args) => {
  if (args[0]?.includes('Prisma client not available')) {
    return
  }
  originalWarn(...args)
}

// Suppress console.error during tests (these are expected errors in error-handling tests)
const originalError = console.error
console.error = (...args) => {
  // Don't suppress if running in debug mode (NODE_ENV !== 'test' or VERBOSE env var is set)
  if (process.env.NODE_ENV !== 'test' || process.env.VERBOSE === 'true') {
    originalError(...args)
    return
  }
  // Suppress all console.error during tests to keep output clean
  // Test failures will still be reported by Jest
}