
export interface TimeSeriesStatSearchDto {
    companyId?: number;
    nodeId?: string[];
    sensorId?: string[];
    dtStart: string;
    dtEnd: string;
    avg_time?: number;
    trend?: string;
}

export interface TimeSeriesStatThreshold {
    thresholdId: number;
    thresholdName: string;
    ruleType: string;
    valMin: number;
    valMax: number;
    changeRate: number;
    paramLevel: string;
}

export interface TimeSeriesStatSensor {
    gwId: string;
    nodeId: string;
    sensorId: string;
    nodeName: string;
    sensorName: string;
    unit: string;
    thresholds: TimeSeriesStatThreshold[];
}

export interface TimeSeriesPoint {
    gwId: string;
    nodeId: string;
    sensorId: string;
    nodeName: string;
    sensorName: string;
    ts: string;
    val: number;
    type: 'data' | 'trend';
}

export interface TimeSeriesStatResponse {
    sensors: TimeSeriesStatSensor[];
    data: TimeSeriesPoint[];
}

export interface TimeSeriesTrend {
    gwId: string;
    nodeId: string;
    sensorId: string;
    nodeName: string;
    sensorName: string;
    unit: string;
    average: number;
    changeRate: number;
    trendData: TimeSeriesPoint[];
}

export interface TimeSeriesTrendResponse {
    trends: TimeSeriesTrend[];
}

export interface TimeSeriesCompareSearchDto {
    companyId?: number;
    nodeId?: string[];
    sensorId?: string[];
    dtTarget: string;
    dtCompare: string;
    avg_time?: number;
}

export interface TimeSeriesCompareDto {
    gwId: string;
    nodeId: string;
    sensorId: string;
    gwName: string;
    nodeName: string;
    sensorName: string;
    unit: string;
    targetData: TimeSeriesPoint[];
    compareData: TimeSeriesPoint[];
}

export interface TimeSeriesCompareResponse {
    comparisons: TimeSeriesCompareDto[];
}
