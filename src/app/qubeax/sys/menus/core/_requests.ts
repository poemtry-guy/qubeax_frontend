import axios, { AxiosResponse } from 'axios'
import {Menu} from './_models'

const URL_BASE = import.meta.env.VITE_APP_API_URL
const API_URL = `${URL_BASE}/v1/sys/menu`

export const getSysMenus = (): Promise<Menu[]> => {
  return axios.get(`${API_URL}/sysmenu`).then((response: AxiosResponse<Menu[]>) => response.data)
}

export const getCompMenus = (role: string): Promise<string[]> => {
  return axios.get(`${API_URL}/compmenu/${role}`).then((response: AxiosResponse<string[]>) => response.data)
}

export const createMenu = (menu: Menu): Promise<Menu> => {
  return axios.post(API_URL, menu).then((response: AxiosResponse<Menu>) => response.data)
}

export const updateMenu = (menu: Menu): Promise<Menu> => {
  return axios.put(`${API_URL}/${menu.menuId}`, menu).then((response: AxiosResponse<Menu>) => response.data)
}

export const deleteMenus = (menuIds: string[]): Promise<void> => {
  return axios.delete(API_URL, {data: {menuIds: menuIds}})
}

export const updateCompMenus = (role: string, menuIds: string[]): Promise<void> => {
  return axios.post(`${API_URL}/compmenu/${role}`, {menuIds})
}
