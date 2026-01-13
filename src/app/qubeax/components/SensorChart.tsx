import { FC, useEffect, useRef } from 'react';
import ApexCharts, { ApexOptions } from 'apexcharts';
import { getCSSVariableValue } from '../../../_metronic/assets/ts/_utils';
import { EqpSensor } from '../eqp/map/core/_models';
import { getSensorLog } from '../eqp/map/core/_requests';

type Props = {
    sensor: EqpSensor;
    height?: number;
    title?: boolean;
    dis?: string;
    duration?: number;
    interval?: number;
}

const SensorChart: FC<Props> = ({ sensor, height = 300, title = true, dis = 'DAY', duration = 1, interval = 1 }) => {
    const chartRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const fetchLog = async () => {
            if (!sensor.sensorId || !chartRef.current) return;

            try {
                const logs = await getSensorLog(sensor.sensorId, dis, duration, interval);
                const dataPoints = logs.map(d => ({
                    x: new Date(d.ts).getTime(),
                    y: Math.round(d.val * 100) / 100
                }));

                const chart = new ApexCharts(chartRef.current, getChartOptions(height, dataPoints, sensor.sensorName));
                chart.render();

                return () => {
                    chart.destroy();
                };
            } catch (error) {
                console.error(`Failed to fetch log for sensor ${sensor.sensorId}`, error);
            }
        };

        let destroyChart: (() => void) | undefined;
        fetchLog().then(destroy => {
            destroyChart = destroy;
        });

        return () => {
            if (destroyChart) destroyChart();
        };
    }, [sensor, height, dis, duration, interval]);

    return (
        <div className='card card-bordered h-100'>
            {title && (
                <div className='card-header min-h-auto py-2 px-3 border-0'>
                    <h3 className='card-title fw-bold text-gray-800 fs-7 m-0'>{sensor.sensorName} <span className='text-gray-400 fs-8 fw-semibold ms-2'>({sensor.sensorId})</span></h3>
                </div>
            )}
            <div className='card-body p-2'>
                <div ref={chartRef} className='w-100' style={{ height: `${height}px` }}></div>
            </div>
        </div>
    );
};

function getChartOptions(height: number, data: { x: number, y: number }[], sensorName?: string): ApexOptions {
    const labelColor = getCSSVariableValue('--bs-gray-500');
    const borderColor = getCSSVariableValue('--bs-gray-200');
    const baseColor = getCSSVariableValue('--bs-primary');

    return {
        series: [{
            name: sensorName || 'Value',
            data: data
        }],
        chart: {
            fontFamily: 'inherit',
            type: 'line',
            height: height,
            toolbar: {
                show: false
            },
            zoom: {
                enabled: false
            }
        },
        xaxis: {
            type: 'datetime',
            tooltip: {
                enabled: false
            },
            axisBorder: { show: false },
            axisTicks: { show: false },
            labels: {
                datetimeUTC: false,
                style: {
                    colors: labelColor,
                    fontSize: '12px'
                },
                datetimeFormatter: {
                    year: 'yyyy',
                    month: 'MMM \'yy',
                    day: 'dd MMM',
                    hour: 'HH:mm'
                }
            }
        },
        yaxis: {
            min: 0,
            forceNiceScale: true,
            labels: {
                style: {
                    colors: labelColor,
                    fontSize: '12px'
                },
                formatter: function (val) {
                    return val.toFixed(0);
                }
            }
        },
        stroke: {
            curve: 'smooth',
            width: 2
        },
        grid: {
            borderColor: borderColor,
            strokeDashArray: 4,
            yaxis: {
                lines: { show: true }
            }
        },
        colors: [baseColor],
        tooltip: {
            theme: 'light',
            x: {
                format: 'dd MMM HH:mm'
            }
        }
    };
}

export { SensorChart };
