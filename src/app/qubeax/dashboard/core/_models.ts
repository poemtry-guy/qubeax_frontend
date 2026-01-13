export interface PowerStatDto {
    peakDemand: number;
    peakTime: string;
    usageYear: number;
    usageMonth: number;
    usagePrevMonth: number;
    todayUsage0816: number;
    todayAvg0816: number;
    todayMax0816: number;
}

export interface PowerChartDto {
    timestamp: string;
    val: number;
}

export interface PowerMeteringDto {
    nodeId: string;
    nodeName: string;
    activePower: number;
    voltage: number;
    powerFactor: number;
    cumulativeEnergy: number;
}

export interface NodePowerUsageDto {
    nodeId: string;
    nodeName: string;
    status: string;
    cumulativeUsage: number;
    dailyUsage: number;
    monthlyUsage: number;
}

export interface DashboardPowerUsageDto {
    companyId: number;
    locationId: number;
    locationName: string;
    contractType: string;
    supplyVoltage: string;
    calcMethod: string;
    contractPower: number;
    pricePlan: string;
    nodeUsages: NodePowerUsageDto[];
    totalDailyUsage: number;
    totalMonthlyUsage: number;
    todayPeakDemand?: PeakDemandResultDto;
    monthPeakDemand?: PeakDemandResultDto;
    dailyPeakDemands?: PeakDemandResultDto[];
    usageToday0818?: number;
    avgUsagePrevWeek0818?: number;
    maxUsageMonth0818?: number;
}

export interface PeakDemandResultDto {
    peakKw: number;
    peakTime: string;
}

export interface DashboardSensorDataDto {
    nodeId: string;
    nodeName: string;
    sensorType: string;
    unit?: string;
    data: { time: string; val: number }[];
}

export interface DashboardSensorDataSearchDto {
    companyId?: number;
    locationId?: number;
    sensorType?: string;
    dtStart?: string;
    dtEnd?: string;
    interval?: number;
}

export interface DashboardEventDto {
    eventId?: number;
    eventDt?: string;
    gatewayId?: string;
    nodeId?: string;
    sensorId?: string;
    thresholdName?: string;
    conditionName?: string;
    conditionValue?: number;
    eventValue?: number;
    level?: string;
    message?: string;
}
