import { ID } from '../../../../../_metronic/helpers'

export type Page<T> = {
  content: T[]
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


export type EqpMapInfo = {
  mapId?: ID
  companyId: number
  locationId: number
  mapName: string
  mapType: string
  imageFileId?: number
  insertDt?: string
  insertUser?: number
  updateDt?: string
  updateUser?: number
  positions?: EqpMapPosition[]
}

export type EqpMapPosition = {
  mapId: number;
  entityId: string;
  entityType: string;
  coordX: number;
  coordY: number;
  coordZ?: number;
  rotation?: number;
  scale?: number;
  width?: number;
  height?: number;
  iconId?: number;
  createdAt?: string;
}

export type EqpMapInfoQueryResponse = EqpMapInfo[]

export type EqpGateway = {
  gwId?: string
  gwSerial?: string
  companyId?: number
  locationId?: number
  gwName?: string
  gwIp?: string
  gwType?: string
  status?: string
  expired?: string
  deleted?: string
  expiredDt?: string
  insertDt?: string
  insertUser?: number
  updateDt?: string
  updateUser?: number
  nodes?: EqpNode[]
  position?: EqpMapPosition
}

export type EqpGatewayQueryResponse = Page<EqpGateway>

export type EqpNode = {
  nodeId?: string
  gwId?: string
  parentNodeId?: string
  nodeName?: string
  nodeType?: string
  manufacturerName?: string
  modelName?: string
  modelNo?: string
  pluginId?: number
  netType?: string
  subType?: string
  commTimeout?: number
  collectInterval?: number
  ipAddr?: string
  port?: number
  serialPort?: string
  baudRate?: number
  dataBits?: number
  parity?: string
  stopBits?: number
  slaveId?: number
  status?: string
  deleted?: string
  lastRecvDt?: string
  sensors?: EqpSensor[]
  controls?: EqpControl[]
  childNodes?: EqpNode[]
  position?: EqpMapPosition
}

export type EqpNodeQueryResponse = Page<EqpNode>

export type EqpSensor = {
  sensorId?: string
  nodeId?: string
  sensorName?: string
  sensorType?: string
  sensorCd?: string
  unit?: string
  dataReg?: string
  address?: string
  valueType?: string
  fpoint?: number
  dataExpression?: string
  isPower?: string
  isConnect?: string
  thresholdId?: number
  val?: EqpSensorVal
  controls?: EqpControl[]
  position?: EqpMapPosition
}

export type EqpSensorQueryResponse = Page<EqpSensor>

export type EqpControl = {
  controlId?: string
  controlName?: string
  nodeId?: string
  sensorId?: string
  controlType?: string
  controlCommand?: string
  address?: string
  setting?: string
  isActive?: string
  positionId?: string
  position?: EqpMapPosition
}

export type EqpControlQueryResponse = Page<EqpControl>

export type EqpSensorVal = {
  sensorId?: string
  valueType?: string
  fpoint?: number
  val?: string
  val2?: string
  val3?: string
  hasError?: string
  recvDt?: string
}

export type EqpSensorThreshold = {
  thresholdId?: number
  sensorId?: string
  sensorName?: string
  thresholdName?: string
  ruleType?: string
  valMin?: number
  valMax?: number
  changeRate?: number
  paramLevel?: string
  message?: string
  enable?: string
  insertDt?: string
  insertUser?: number
  updateDt?: string
  updateUser?: number
}

export type EqpSensorThresholdQueryResponse = Page<EqpSensorThreshold>