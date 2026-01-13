import axios, { AxiosResponse } from 'axios'
import { ID } from '../../../../../_metronic/helpers'
import { EqpServer, EqpServerQueryResponse } from './_models'

const API_URL = import.meta.env.VITE_APP_API_URL
const SERVER_URL = `${API_URL}/v1/eqp/server`

const getServers = (query: string): Promise<EqpServerQueryResponse> => {
    return axios
        .get(`${SERVER_URL}?${query}`)
        .then((d: AxiosResponse<EqpServerQueryResponse>) => d.data)
}

const getServerById = (id: ID): Promise<EqpServer> => {
    return axios
        .get(`${SERVER_URL}/${id}`)
        .then((response: AxiosResponse<EqpServer>) => response.data)
}

const createServer = (formData: FormData): Promise<EqpServer> => {
    return axios
        .post(SERVER_URL, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        })
        .then((response: AxiosResponse<EqpServer>) => response.data)
}

const updateServer = (serverId: ID, formData: FormData): Promise<EqpServer> => {
    return axios
        .put(`${SERVER_URL}/${serverId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        })
        .then((response: AxiosResponse<EqpServer>) => response.data)
}

const deleteServer = (serverId: ID): Promise<void> => {
    return axios.delete(`${SERVER_URL}/${serverId}`).then(() => { })
}

export {
    getServers, getServerById, createServer, updateServer, deleteServer
}
