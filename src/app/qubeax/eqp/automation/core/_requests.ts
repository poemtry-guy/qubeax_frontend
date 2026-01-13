
import axios, { AxiosResponse } from 'axios';
import { EqpAutomation } from './_models';

const API_URL = import.meta.env.VITE_APP_API_URL + '/eqp/automations';

export const getAutomations = (query: string): Promise<{ content: EqpAutomation[], totalPages: number, totalElements: number }> => {
    return axios
        .get(`${API_URL}?${query}`)
        .then((response: AxiosResponse<any>) => response.data);
};

export const getAutomationById = (id: string): Promise<EqpAutomation> => {
    return axios
        .get(`${API_URL}/${id}`)
        .then((response: AxiosResponse<EqpAutomation>) => response.data);
};

export const createAutomation = (automation: EqpAutomation): Promise<EqpAutomation> => {
    return axios
        .post(API_URL, automation)
        .then((response: AxiosResponse<EqpAutomation>) => response.data);
};

export const updateAutomation = (id: string, automation: EqpAutomation): Promise<EqpAutomation> => {
    return axios
        .put(`${API_URL}/${id}`, automation)
        .then((response: AxiosResponse<EqpAutomation>) => response.data);
};

export const deleteAutomation = (id: string): Promise<void> => {
    return axios
        .delete(`${API_URL}/${id}`)
        .then(() => { });
};
