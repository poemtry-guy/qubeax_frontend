import { create } from 'zustand';

interface SensorState {
    sensorValues: Record<string, any>;
    nodeStatuses: Record<string, string>;
    gatewayStatuses: Record<string, string>;
    updateSensorValue: (sensorId: string, value: any) => void;
    updateNodeStatus: (nodeId: string, status: string) => void;
    updateGatewayStatus: (gwId: string, status: string) => void;
}

export const useSensorStore = create<SensorState>((set) => ({
    sensorValues: {},
    nodeStatuses: {},
    gatewayStatuses: {},
    updateSensorValue: (sensorId, value) =>
        set((state) => ({
            sensorValues: {
                ...state.sensorValues,
                [sensorId]: value,
            },
        })),
    updateNodeStatus: (nodeId, status) =>
        set((state) => ({
            nodeStatuses: {
                ...state.nodeStatuses,
                [nodeId]: status,
            },
        })),
    updateGatewayStatus: (gwId, status) =>
        set((state) => ({
            gatewayStatuses: {
                ...state.gatewayStatuses,
                [gwId]: status,
            },
        })),
}));
