import { useEffect, useState } from 'react';
import { getAuth } from '../../modules/auth/core/AuthHelpers';

export const useSse = (url: string | null) => {
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState<any>(null);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        if (!url) return;

        const auth = getAuth();
        const token = auth?.accessToken;
        const finalUrl = token ? `${url}?token=${encodeURIComponent(token)}` : url;

        console.log(`Connecting to SSE: ${finalUrl} (Attempt: ${retry})`);
        const eventSource = new EventSource(finalUrl);

        eventSource.onmessage = (event) => {
            try {
                const parsedData = JSON.parse(event.data);
                setData(parsedData);
            } catch (e) {
                setData(event.data);
            }
        };

        eventSource.addEventListener('sensor-data', (event: MessageEvent) => {
            try {
                console.log(event.data);
                const parsedData = JSON.parse(event.data);
                setData(parsedData);
            } catch (e) {
                setData(event.data);
            }
        });

        eventSource.addEventListener('node-status', (event: MessageEvent) => {
            try {
                const parsedData = JSON.parse(event.data);
                setData({ ...parsedData, type: 'node-status' }); // Add type to distinguish
            } catch (e) {
                setData(event.data);
            }
        });

        eventSource.addEventListener('gateway-status', (event: MessageEvent) => {
            try {
                const parsedData = JSON.parse(event.data);
                setData({ ...parsedData, type: 'gateway-status' }); // Add type to distinguish
            } catch (e) {
                setData(event.data);
            }
        });

        let reconnectTimeout: NodeJS.Timeout;

        eventSource.onerror = (e) => {
            console.error('SSE Error, reconnecting in 3s...', e);
            setError(e);
            eventSource.close();

            reconnectTimeout = setTimeout(() => {
                setRetry((prev) => prev + 1);
            }, 3000);
        };

        return () => {
            eventSource.close();
            if (reconnectTimeout) {
                clearTimeout(reconnectTimeout);
            }
        };
    }, [url, retry]);

    return { data, error };
};
