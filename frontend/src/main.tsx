import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux'
import {store} from './store/store.ts'
import axios from 'axios'
import { handleUnauthorizedSession } from './utils/authToken'

const originalFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url
  const apiBase = import.meta.env.VITE_API_URL || ''
  const isApi = (apiBase && url.startsWith(apiBase)) || url.startsWith('/api')
  if (!isApi) return originalFetch(input, init)

  const token = localStorage.getItem('token')
  if (!token) return originalFetch(input, init)

  const headers = new Headers(
    init?.headers || (input instanceof Request ? input.headers : undefined)
  )
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const response = await originalFetch(input, { ...(init || {}), headers })
  if (response.status === 401 && !url.includes('/api/login')) {
    handleUnauthorizedSession()
  }
  return response
}

axios.interceptors.request.use((config) => {
  const url = String(config.url || '')
  const apiBase = import.meta.env.VITE_API_URL || ''
  const isApi =
    (apiBase && url.startsWith(apiBase)) ||
    url.startsWith('/api') ||
    url.includes('/api/')
  if (!isApi) return config

  const token = localStorage.getItem('token')
  if (!token) return config

  config.headers = config.headers || {}
  if (!config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url || '')
    if (error?.response?.status === 401 && !url.includes('/login')) {
      handleUnauthorizedSession()
    }
    return Promise.reject(error)
  }
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
    <App />
    </Provider>
  </StrictMode>,
)
