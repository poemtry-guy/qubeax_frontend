import axios, { AxiosResponse } from 'axios'
import { ID, Response } from '../../../../../_metronic/helpers'
import {
    EqpMapInfo,
    EqpMapInfoQueryResponse,
    EqpGateway,
    EqpGatewayQueryResponse,
    EqpNode,
    EqpNodeQueryResponse,
    EqpSensor,
    EqpSensorQueryResponse,
    EqpControl,
    EqpControlQueryResponse,
    EqpMapPosition,
    EqpSensorThreshold,
    EqpSensorThresholdQueryResponse,
} from './_models'

const API_URL = import.meta.env.VITE_APP_API_URL
const MAP_URL = `${API_URL}/v1/eqp/map`
const MAP_POSITION_URL = `${API_URL}/v1/eqp/map_position`
const GATEWAY_URL = `${API_URL}/v1/eqp/gateway`
const NODE_URL = `${API_URL}/v1/eqp/node`
const SENSOR_URL = `${API_URL}/v1/eqp/sensor`
const CONTROL_URL = `${API_URL}/v1/eqp/control`
const THRESHOLD_URL = `${API_URL}/v1/eqp/sensor/threshold`

// Map
const getMaps = (companyId?: number, locationId?: number): Promise<EqpMapInfo[]> => {
    return axios
        .get(`${MAP_URL}`, {
            params: {
                companyId,
                locationId,
            },
        })
        .then((d: AxiosResponse<EqpMapInfo[]>) => d.data)
}

const getMapById = (id: ID): Promise<EqpMapInfo> => {
    return axios
        .get(`${MAP_URL}/${id}`)
        .then((response: AxiosResponse<EqpMapInfo>) => response.data)
}

const createMap = (map: EqpMapInfo): Promise<EqpMapInfo> => {
    return axios
        .post(MAP_URL, map)
        .then((response: AxiosResponse<EqpMapInfo>) => response.data)
}

const updateMap = (map: EqpMapInfo): Promise<EqpMapInfo> => {
    return axios
        .put(`${MAP_URL}/${map.mapId}`, map)
        .then((response: AxiosResponse<EqpMapInfo>) => response.data)
}

const deleteMap = (mapId: ID): Promise<void> => {
    return axios.delete(`${MAP_URL}/${mapId}`).then(() => { })
}

// Map Position
const createMapPosition = (position: EqpMapPosition): Promise<EqpMapPosition> => {
    return axios
        .post(MAP_POSITION_URL, position)
        .then((response: AxiosResponse<EqpMapPosition>) => response.data)
}

const updateMapPosition = (position: EqpMapPosition): Promise<EqpMapPosition> => {
    return axios
        .put(MAP_POSITION_URL, position)
        .then((response: AxiosResponse<EqpMapPosition>) => response.data)
}


// Gateway
const getGateways = (query: string): Promise<EqpGatewayQueryResponse> => {
    return axios
        .get(`${GATEWAY_URL}?${query}`)
        .then((d: AxiosResponse<EqpGatewayQueryResponse>) => d.data)
}

const getGatewayById = (id: ID): Promise<EqpGateway> => {
    return axios
        .get(`${GATEWAY_URL}/${id}`)
        .then((response: AxiosResponse<EqpGateway>) => response.data)
}

const createGateway = (gateway: EqpGateway): Promise<EqpGateway> => {
    return axios
        .post(GATEWAY_URL, gateway)
        .then((response: AxiosResponse<EqpGateway>) => response.data)
}

const updateGateway = (gateway: EqpGateway): Promise<EqpGateway> => {
    return axios
        .put(`${GATEWAY_URL}/${gateway.gwId}`, gateway)
        .then((response: AxiosResponse<EqpGateway>) => response.data)
}

const deleteGateway = (gwId: ID): Promise<void> => {
    return axios.delete(`${GATEWAY_URL}/${gwId}`).then(() => { })
}

// Node
const getNodes = (query: string): Promise<EqpNodeQueryResponse> => {
    return axios
        .get(`${NODE_URL}?${query}`)
        .then((d: AxiosResponse<EqpNodeQueryResponse>) => d.data)
}

const getNodeById = (id: ID): Promise<EqpNode> => {
    return axios
        .get(`${NODE_URL}/${id}`)
        .then((response: AxiosResponse<EqpNode>) => response.data)
}

const createNode = (node: EqpNode | FormData): Promise<EqpNode> => {
    return axios
        .post(NODE_URL, node)
        .then((response: AxiosResponse<EqpNode>) => response.data)
}

const updateNode = (node: EqpNode | FormData): Promise<EqpNode> => {
    const nodeId = node instanceof FormData ? node.get('nodeId') : node.nodeId;
    return axios
        .put(`${NODE_URL}/${nodeId}`, node)
        .then((response: AxiosResponse<EqpNode>) => response.data)
}

const deleteNode = (nodeId: ID): Promise<void> => {
    return axios.delete(`${NODE_URL}/${nodeId}`).then(() => { })
}

// Sensor
const getSensors = (query: string): Promise<EqpSensorQueryResponse> => {
    return axios
        .get(`${SENSOR_URL}?${query}`)
        .then((d: AxiosResponse<EqpSensorQueryResponse>) => d.data)
}

const getSensorById = (id: ID): Promise<EqpSensor> => {
    return axios
        .get(`${SENSOR_URL}/${id}`)
        .then((response: AxiosResponse<EqpSensor>) => response.data)
}

const createSensor = (sensor: EqpSensor): Promise<EqpSensor> => {
    return axios
        .post(SENSOR_URL, sensor)
        .then((response: AxiosResponse<EqpSensor>) => response.data)
}

const updateSensor = (sensor: EqpSensor): Promise<EqpSensor> => {
    return axios
        .put(`${SENSOR_URL}/${sensor.sensorId}`, sensor)
        .then((response: AxiosResponse<EqpSensor>) => response.data)
}

const deleteSensor = (sensorId: ID): Promise<void> => {
    return axios.delete(`${SENSOR_URL}/${sensorId}`).then(() => { })
}

// Thresholds
const getThresholds = (queryParams: string): Promise<EqpSensorThresholdQueryResponse> => {
    return axios.get<EqpSensorThresholdQueryResponse>(`${THRESHOLD_URL}/list?${queryParams}`)
        .then((d: AxiosResponse<EqpSensorThresholdQueryResponse>) => d.data)
}

const getThreshold = (thresholdId: number): Promise<EqpSensorThreshold> => {
    return axios.get<EqpSensorThreshold>(`${THRESHOLD_URL}/${thresholdId}`)
        .then((response: AxiosResponse<EqpSensorThreshold>) => response.data)
}

const createThreshold = (threshold: EqpSensorThreshold): Promise<EqpSensorThreshold> => {
    return axios.post<EqpSensorThreshold>(`${THRESHOLD_URL}`, threshold)
        .then((response: AxiosResponse<EqpSensorThreshold>) => response.data)
}

const updateThreshold = (threshold: EqpSensorThreshold): Promise<EqpSensorThreshold> => {
    return axios.put<EqpSensorThreshold>(`${THRESHOLD_URL}/${threshold.thresholdId}`, threshold)
        .then((response: AxiosResponse<EqpSensorThreshold>) => response.data)
}

const deleteThreshold = (thresholdId: number): Promise<void> => {
    return axios.delete<void>(`${THRESHOLD_URL}/${thresholdId}`)
        .then(() => { })
}

// Control
const getControls = (query: string): Promise<EqpControlQueryResponse> => {
    return axios
        .get(`${CONTROL_URL}?${query}`)
        .then((d: AxiosResponse<EqpControlQueryResponse>) => d.data)
}

const getControlById = (id: ID): Promise<EqpControl> => {
    return axios
        .get(`${CONTROL_URL}/${id}`)
        .then((response: AxiosResponse<EqpControl>) => response.data)
}

const createControl = (control: EqpControl): Promise<EqpControl> => {
    return axios
        .post(CONTROL_URL, control)
        .then((response: AxiosResponse<EqpControl>) => response.data)
}

const updateControl = (control: EqpControl): Promise<EqpControl> => {
    return axios
        .put(`${CONTROL_URL}/${control.controlId}`, control)
        .then((response: AxiosResponse<EqpControl>) => response.data)
}

const deleteControl = (controlId: ID): Promise<void> => {
    return axios.delete(`${CONTROL_URL}/${controlId}`).then(() => { })
}

// Log
const getSensorLog = (sensorId: string, dis: string, duration: number, interval: number): Promise<any[]> => {
    return axios
        .get(`${API_URL}/v1/log/sensor/logday/${sensorId}`, {
            params: {
                dis,
                duration,
                interval
            },
        })
        .then((d: AxiosResponse<any[]>) => d.data)
}

export {
    getMaps, getMapById, createMap, updateMap, deleteMap,
    createMapPosition, updateMapPosition,
    getGateways, getGatewayById, createGateway, updateGateway, deleteGateway,
    getNodes, getNodeById, createNode, updateNode, deleteNode,
    getSensors, getSensorById, createSensor, updateSensor, deleteSensor,
    getControls, getControlById, createControl, updateControl, deleteControl,
    getSensorLog,
    getThresholds, getThreshold, createThreshold, updateThreshold, deleteThreshold
}
