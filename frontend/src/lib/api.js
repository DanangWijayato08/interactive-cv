import axios from 'axios'

const TOKEN_STORAGE_KEY = 'web_porto_admin_token'

let unauthorizedHandler = null

export function getAdminToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setAdminToken(token) {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function clearAdminToken() {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

const api = axios.create({
  baseURL: '',
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = getAdminToken()
  if (token && !config.headers['x-admin-token']) {
    config.headers['x-admin-token'] = token
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    if ((status === 401 || status === 403) && !error?.config?._skipAuthRedirect) {
      clearAdminToken()
      if (unauthorizedHandler) {
        unauthorizedHandler(error)
      }
    }
    return Promise.reject(error)
  }
)

export async function verifyAdminToken(token) {
  const response = await api.post(
    '/api/auth/verify',
    {},
    {
      headers: { 'x-admin-token': token },
      _skipAuthRedirect: true,
    }
  )
  return response.data
}

export default api
