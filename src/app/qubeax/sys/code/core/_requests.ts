import axios, { AxiosResponse } from 'axios'
import { Code, CodesQueryResponse } from './_models'

const URL_BASE = import.meta.env.VITE_APP_API_URL
const API_URL = `${URL_BASE}/v1/sys/code`

// --- Unified Code functions ---
// The server automatically distinguishes between system and company codes based on user permissions.
// If companyId is provided, it's for a specific company (for admins).
// If not, it's for the current user's company (if manager) or system codes (if admin).

export const getCodes = (query?: string, companyId?: number): Promise<Code[]> => {
  const params = new URLSearchParams(query);
  if (companyId) {
    params.set('companyId', String(companyId));
  }
  const fullQuery = params.toString();
  return axios.get<Code[]>(`${API_URL}${fullQuery ? `?${fullQuery}` : ''}`).then((d) => d.data)
}

export const getCodeById = (grpCode: string, code: string, companyId?: number): Promise<Code | undefined> => {
  const config: { params?: { companyId: number } } = {};
  if (companyId) {
    config.params = { companyId };
  }
  return axios.get<Code>(`${API_URL}/${grpCode}/${code}`, config).then((response: AxiosResponse<Code>) => response.data);
}

export const createCode = (code: Code): Promise<Code | undefined> => {
  return axios.post(`${API_URL}`, code).then((response: AxiosResponse<Code>) => response.data)
}

export const updateCode = (code: Code): Promise<Code | undefined> => {
  return axios.put(`${API_URL}`, code).then((response: AxiosResponse<Code>) => response.data)
}

export const deleteCode = (grpCode: string, code: string, companyId?: number): Promise<void> => {
  const config: { params?: { companyId: number } } = {};
  if (companyId) {
    config.params = { companyId };
  }
  return axios.delete(`${API_URL}/${grpCode}/${code}`, config);
}
