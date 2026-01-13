import axios, { AxiosResponse } from 'axios'
import { User, UsersQueryResponse } from './_models'

const URL_BASE = import.meta.env.VITE_APP_API_URL
const API_URL = `${URL_BASE}/v1/info/user`

const getUsers = (query: string): Promise<UsersQueryResponse> => {
  return axios
    .get(`${API_URL}?${query}`)
    .then((d: AxiosResponse<UsersQueryResponse>) => d.data)
}

const getUserById = (id: number): Promise<User | undefined> => {
  return axios
    .get<User>(`${API_URL}/${id}`)
    .then((response: AxiosResponse<User>) => response.data)
}

const createUser = (user: User): Promise<User | undefined> => {
  return axios
    .post(API_URL, user)
    .then((response: AxiosResponse<User>) => response.data)
}

const updateUser = (user: User): Promise<User | undefined> => {
  return axios
    .put(`${API_URL}/${user.userId}`, user)
    .then((response: AxiosResponse<User>) => response.data)
}

const deleteUser = (userId: number): Promise<void> => {
  return axios.delete(`${API_URL}/${userId}`).then(() => {})
}

// Define the new function here
const requestTempPassword = (userId: number): Promise<void> => {
  return axios.put(`${API_URL}/passwordtemporary/${userId}`, {  });
}

// Add this new function
const changePassword = (userId: number, newPassword: string): Promise<void> => {
  return axios.put(`${API_URL}/passwordchange/${userId}`, { newPassword });
}

export {
  getUsers,
  deleteUser,
  getUserById,
  createUser,
  updateUser,
  requestTempPassword,
  changePassword, // Export the new function
}


