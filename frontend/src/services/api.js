import axios from 'axios'

// Importing the client never sends a request or reads task data.
export const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || '/api',
  timeout: 10000,
  headers: { Accept: 'application/json', 'X-TaskFlow': '1' },
})

api.interceptors.request.use(config => {
  config.headers['X-Timezone-Offset'] = new Date().getTimezoneOffset()
  return config
})

export function message(error) {
  return error.response?.data?.detail || 'Cannot reach TaskFlow. Check the API and try again.'
}
