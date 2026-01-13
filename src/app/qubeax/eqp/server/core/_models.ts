import { ID, Response } from '../../../../../_metronic/helpers'

export type EqpServer = {
    serverId?: number
    companyId?: number
    companyName?: string
    serverName?: string
    serverType?: string
    endpointUrl?: string
    port?: number
    protocolVersion?: string
    topicName?: string
    authType?: string
    authId?: string
    authSecret?: string
    timeoutMs?: number
    isActive?: boolean
    insertDt?: string
    updateDt?: string
}

export type EqpServerQueryResponse = {
    content: EqpServer[]
    pageable: {
        pageNumber: number
        pageSize: number
        sort: {
            empty: boolean
            sorted: boolean
            unsorted: boolean
        }
        offset: number
        paged: boolean
        unpaged: boolean
    }
    last: boolean
    totalPages: number
    totalElements: number
    first: boolean
    numberOfElements: number
    size: number
    number: number
    sort: {
        empty: boolean
        sorted: boolean
        unsorted: boolean
    }
    empty: boolean
}

export const initialEqpServer: EqpServer = {
    companyId: 0,
    serverName: '',
    serverType: 'MQTT',
    endpointUrl: '',
    port: 1883,
    isActive: true,
    timeoutMs: 5000
}
