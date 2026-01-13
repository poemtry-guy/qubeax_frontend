import axios from "axios";
import { TimeSeriesCompareResponse, TimeSeriesCompareSearchDto, TimeSeriesStatResponse, TimeSeriesStatSearchDto, TimeSeriesTrendResponse } from "./_models";

const API_URL = import.meta.env.VITE_APP_API_URL
const STAT_URL = `${API_URL}/v1/stat`;

export function getTimeSeriesStats(params: TimeSeriesStatSearchDto) {
    // Explicitly serializing arrays for axios to match Spring Boot's expectation if needed,
    // usually axios handles arrays as nodeId[]=1&nodeId[]=2 suitable for Spring MVC.
    // However, sometimes we need `paramsSerializer`.
    // Default axios serialization `nodeId[]=VAL` works with `@RequestParam List<String> nodeId`.
    return axios.get<TimeSeriesStatResponse>(`${STAT_URL}/timeseries`, {
        params: params,
        paramsSerializer: {
            indexes: null // results in nodeId=1&nodeId=2 (no brackets) OR brackets depending on config. 
            // Spring Boot Default: nodeId=1&nodeId=2 works. 
            // Axios default with null: nodeId[]=1.
            // Let's standard axios behavior first.
        }
    });
}

export function getTrendAnalysis(params: TimeSeriesStatSearchDto) {
    return axios.get<TimeSeriesTrendResponse>(`${STAT_URL}/trend`, {
        params: params,
        paramsSerializer: {
            indexes: null
        }
    });
}

export function getComparisonAnalysis(params: TimeSeriesCompareSearchDto) {
    return axios.get<TimeSeriesCompareResponse>(`${STAT_URL}/compare`, {
        params: params,
        paramsSerializer: {
            indexes: null
        }
    });
}
