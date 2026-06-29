import { useAuthToken } from '@/hooks/useAuthToken'
import { useMemo } from 'react'
import axios from 'axios'

export const useApi = () => {
  const { getToken } = useAuthToken()

  const api = useMemo(() => {
    const instance = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL,
    })

    instance.interceptors.request.use(async (config) => {
      const token = await getToken()
      if (token) config.headers.Authorization = `Bearer ${token}`
      return config
    })

    return instance
  }, [getToken])

  return api
}
