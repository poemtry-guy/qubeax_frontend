import axios from 'axios'
import { LogControlHistoryQueryResponse, LogSensorDataQueryResponse, LogThresholdEventQueryResponse } from './_models'

const API_URL = import.meta.env.VITE_APP_API_URL
const LOG_URL = `${API_URL}/v1/log/controls`
const LOG_DATA_URL = `${API_URL}/v1/log/sensor`
const LOG_EVENT_URL = `${API_URL}/v1/log/event`

export const getLogControlHistories = (query: string) => {
    return axios
        .get<LogControlHistoryQueryResponse>(`${LOG_URL}?${query}`)
        .then((d: any) => d.data as LogControlHistoryQueryResponse)
}

export const getLogSensorData = (query: string) => {
    return axios
        .get(`${LOG_DATA_URL}/data?${query}`)
        .then((d: any) => d.data as LogSensorDataQueryResponse)
}

export const downloadLogSensorDataExcel = (query: string) => {
    return axios({
        url: `${LOG_DATA_URL}/data/excel_download?${query}`,
        method: 'GET',
        responseType: 'blob', // Important
    })
}

export const getLogThresholdEvents = (query: string) => {
    return axios
        .get<LogThresholdEventQueryResponse>(`${LOG_EVENT_URL}?${query}`)
        .then((d: any) => d.data as LogThresholdEventQueryResponse)
}
