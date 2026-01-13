import React, { useEffect } from 'react';
import { useSse } from '../hooks/useSse';
import { useSensorStore } from '../stores/useSensorStore';
import { useAuth } from '../../modules/auth';

const SseDataHandler: React.FC = () => {
    const { currentUser } = useAuth();
    // Adjust the URL to match your backend API
    const API_URL = import.meta.env.VITE_APP_API_URL;
    const { data, error } = useSse(currentUser ? `${API_URL}/sse/subscribe` : null);
    const updateSensorValue = useSensorStore((state) => state.updateSensorValue);
    const updateNodeStatus = useSensorStore((state) => state.updateNodeStatus);
    const updateGatewayStatus = useSensorStore((state) => state.updateGatewayStatus);

    useEffect(() => {
        if (data) {
            console.log('Received data:', data);
            if (Array.isArray(data)) {
                data.forEach(item => {
                    if (item.sensorId) {
                        // Check for val, it might be null/undefined but we might still want to update (or check strictly)
                        // The original code checked data.val !== undefined
                        if (item.val !== undefined) {
                            updateSensorValue(item.sensorId, item.val);
                        }
                    }
                });
            } else if (data.type === 'node-status') {
                if (data.nodeId && data.status) {
                    updateNodeStatus(data.nodeId, data.status);
                }
            } else if (data.type === 'gateway-status') {
                if (data.gwId && data.status) {
                    updateGatewayStatus(data.gwId, data.status);
                }
            } else if (data.sensorId && data.val !== undefined) {
                updateSensorValue(data.sensorId, data.val);
            }
        }
    }, [data, updateSensorValue, updateNodeStatus, updateGatewayStatus]);

    useEffect(() => {
        if (error) {
            console.error('SSE Error:', error);
        }
    }, [error]);

    return null; // This component doesn't render anything visible
};

export default SseDataHandler;
