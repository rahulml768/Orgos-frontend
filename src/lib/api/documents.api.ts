import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface CompanyDocument {
  id: string
  company_id: string
  department_id?: string | null
  name: string
  file_type: string
  file_url: string
  file_size?: number | null
  category?: string | null
  summary?: string | null
  status: string
  created_at: string
}

export const documentsApi = {
  list: async (token: string, category?: string): Promise<CompanyDocument[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<CompanyDocument[]>>('/documents/', {
      params: category ? { category } : {},
    })
    return res.data.data
  },
}
