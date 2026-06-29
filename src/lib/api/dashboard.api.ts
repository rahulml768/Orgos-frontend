import { createApiClient } from './client'
import type { ApiResponse, DashboardData } from '@/types'

export const dashboardApi = {
  get: async (token: string): Promise<DashboardData> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<DashboardData>>('/dashboard/')
    return res.data.data
  },
}
