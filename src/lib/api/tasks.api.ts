import { createApiClient } from './client'
import type { ApiResponse, Task } from '@/types'

export interface CreateTaskPayload {
  title: string
  description?: string
  department_id?: string
  assigned_to?: string
  due_date?: string
}

export const tasksApi = {
  getAll: async (token: string, status?: string): Promise<Task[]> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Task[]>>('/tasks/', {
      params: status ? { status } : {},
    })
    return res.data.data
  },

  getOne: async (token: string, taskId: string): Promise<Task> => {
    const client = createApiClient(token)
    const res = await client.get<ApiResponse<Task>>(`/tasks/${taskId}`)
    return res.data.data
  },

  create: async (token: string, payload: CreateTaskPayload): Promise<Task> => {
    const client = createApiClient(token)
    const res = await client.post<ApiResponse<Task>>('/tasks/', payload)
    return res.data.data
  },

  update: async (token: string, taskId: string, data: { status?: string; title?: string; assigned_to?: string; due_date?: string }): Promise<Task> => {
    const client = createApiClient(token)
    const res = await client.patch<ApiResponse<Task>>(`/tasks/${taskId}`, data)
    return res.data.data
  },
}
