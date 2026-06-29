import { useQuery } from '@tanstack/react-query'
import { useAuthToken } from '@/hooks/useAuthToken'
import { dashboardApi } from '@/lib/api'
import { QUERY_KEYS } from '@/lib/constants'

export const useDashboard = () => {
  const { getToken } = useAuthToken()

  return useQuery({
    queryKey: QUERY_KEYS.DASHBOARD,
    queryFn: async () => {
      const token = await getToken()
      return dashboardApi.get(token!)
    },
  })
}
