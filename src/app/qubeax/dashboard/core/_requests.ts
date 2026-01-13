import axios from 'axios';
import { PowerStatDto, PowerChartDto, PowerMeteringDto } from './_models';

const URL_BASE = import.meta.env.VITE_APP_API_URL;
const API_URL = `${URL_BASE}/v1/stat/power`;

export const getPowerStatSummary = (companyId: number) => {
    return axios.get<PowerStatDto>(`${API_URL}/${companyId}/summary`);
};

export const getPowerUsageChart = (companyId: number) => {
    return axios.get<PowerChartDto[]>(`${API_URL}/${companyId}/chart`);
};

export const getPowerMeteringData = (companyId: number) => {
    return axios.get<PowerMeteringDto[]>(`${API_URL}/${companyId}/metering`);
};

const DASHBOARD_API_URL = `${URL_BASE}/v1/dashboard/electric`;

export const getDashboardPowerUsage = (companyId: number) => {
    return axios.get<import('./_models').DashboardPowerUsageDto[]>(`${DASHBOARD_API_URL}/powerusage`, {
        params: { companyId }
    });
};

export const getComparePowerUsage = (params: any) => {
    return axios.get<any>(`${DASHBOARD_API_URL}/compareUsage`, {
        params: params
    });
};

export const getSensorData = (params: any) => {
    return axios.get<import('./_models').DashboardSensorDataDto[]>(`${DASHBOARD_API_URL}/sensordata`, {
        params: params
    });
};

export const getRecentEvents = (params: any) => {
    return axios.get<any>(`${URL_BASE}/v1/log/event`, {
        params
    });
};
