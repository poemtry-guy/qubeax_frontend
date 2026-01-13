import axios from 'axios';
import { Page, SysModule, SysModuleSearch, SysModuleStatus } from './_models';

const URL_BASE = import.meta.env.VITE_APP_API_URL
const API_URL = `${URL_BASE}/v1/sys/module`

export const getModules = (params: SysModuleSearch) => {
    return axios.get<Page<SysModule>>(`${API_URL}`, { params });
};

export const getModule = (id: number) => {
    return axios.get<SysModule>(`${API_URL}/${id}`);
};

export const createModule = (formData: FormData) => {
    return axios.post<SysModule>(`${API_URL}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
};

export const deleteModule = (id: number) => {
    return axios.delete(`${API_URL}/${id}`);
};

export const getModuleStatus = (id: number) => {
    return axios.get<SysModuleStatus[]>(`${API_URL}/${id}/status`);
};

// Plugin File API
const PLUGIN_API_URL = `${URL_BASE}/v1/sys/pluginfile`

import { SysPluginFile, SysPluginFileSearch, SysPluginFileDetail } from './_models';

export const getPluginFiles = (params: SysPluginFileSearch) => {
    return axios.get<Page<SysPluginFile>>(`${PLUGIN_API_URL}`, { params });
};

export const getPluginFile = (pluginId: number) => {
    return axios.get<SysPluginFileDetail>(`${PLUGIN_API_URL}/${pluginId}`);
};

export const downloadPluginFileUrl = (pluginId: number) => {
    return `${PLUGIN_API_URL}/download/${pluginId}`;
}

export const downloadPluginFile = (pluginId: number) => {
    return axios.get(`${PLUGIN_API_URL}/download/${pluginId}`, { responseType: 'blob' });
};
