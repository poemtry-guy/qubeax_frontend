export type LogControlHistory = {
    id: number
    controlId: string
    autoId: string
    controlValue: string
    status: string
    resMsg: string
    insertUser: number
    sentDt: string
    controlDt: string
    controlName?: string
    nodeName?: string
    gwName?: string
    setting?: string
    autoName?: string
    controlType?: string
}

export type LogControlHistoryQueryResponse = {
    content: LogControlHistory[]
    totalPages: number
    totalElements: number
    size: number
    number: number
}


export type LogSensorItem = {
    sensorName: string
    value: number
    unit: string
}

export type LogSensorGroup = {
    logId: string
    ts: string
    gwName: string
    nodeName: string
    items: LogSensorItem[]
}

export type LogSensorDataQueryResponse = {
    content: LogSensorGroup[]
    totalPages: number
    totalElements: number
}

export type LogThresholdEvent = {
    id: number
    eventDt: string
    gwName: string
    nodeName: string
    sensorName: string
    thresholdName: string
    ruleType: string
    level: string
    valMin?: number
    valMax?: number
    recvVal: number
    message: string
}

export type LogThresholdEventQueryResponse = {
    content: LogThresholdEvent[]
    totalPages: number
    totalElements: number
}
