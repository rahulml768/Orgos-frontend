import { createApiClient } from './client'
import type { ApiResponse } from '@/types'

export interface CompanyDocument {
  id: string
  company_id: string
  department_id?: string | null
  folder_id?: string | null
  name: string
  file_type: string
  file_url: string
  file_size?: number | null
  category?: string | null
  summary?: string | null
  status: string
  created_at: string
}

export interface DocumentFolder {
  id: string
  name: string
  /** The folder this one sits in; null at the top level. */
  parent_id?: string | null
  /** Files directly inside it. */
  count: number
  created_at?: string
}

export const documentsApi = {
  list: async (token: string, category?: string): Promise<CompanyDocument[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<CompanyDocument[]>>('/documents/', {
      params: category ? { category } : {},
    })
    return res.data.data
  },

  folders: async (token: string): Promise<DocumentFolder[]> => {
    const res = await createApiClient(token).get<ApiResponse<DocumentFolder[]>>('/documents/folders')
    return res.data.data
  },
  createFolder: async (token: string, name: string, parentId?: string | null): Promise<DocumentFolder> => {
    const res = await createApiClient(token).post<ApiResponse<DocumentFolder>>('/documents/folders', { name, parent_id: parentId ?? null })
    return res.data.data
  },
  renameFolder: async (token: string, id: string, name: string): Promise<DocumentFolder> => {
    const res = await createApiClient(token).patch<ApiResponse<DocumentFolder>>(`/documents/folders/${id}`, { name })
    return res.data.data
  },
  deleteFolder: async (token: string, id: string): Promise<void> => {
    await createApiClient(token).delete(`/documents/folders/${id}`)
  },
  /** Put a file in a folder, or back at the top level with null. */
  move: async (token: string, docId: string, folderId: string | null): Promise<void> => {
    await createApiClient(token).patch(`/documents/${docId}/folder`, { folder_id: folderId })
  },
}
