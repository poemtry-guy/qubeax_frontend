import React, { useEffect, useState, FC } from 'react'
import { useAuth } from '../../modules/auth'
import { getCompanies, getCompanyLocations } from '../sys/company/core/_requests'
import { Company, CompanyLocation } from '../sys/company/core/_models'
import { PageTitle, usePageData, useLayout } from '../../../_metronic/layout/core'
import { KTIcon } from '../../../_metronic/helpers'
import { getPowerStatSummary, getPowerUsageChart, getPowerMeteringData, getDashboardPowerUsage, getComparePowerUsage, getSensorData, getRecentEvents } from './core/_requests'
import { PowerStatDto, PowerChartDto, PowerMeteringDto, DashboardPowerUsageDto, DashboardSensorDataDto, DashboardEventDto } from './core/_models'
import ApexCharts from 'apexcharts'
import ReactApexChart from 'react-apexcharts'
import ReactECharts from 'echarts-for-react';
import { ChartBarStacked, Factory, Play, Pause, TrendingUp, Zap, ArrowUp, ArrowDown } from 'lucide-react';

const dashboardBreadCrumbs: any[] = []

const DashboardPower: FC = () => {
    const { currentUser } = useAuth()
    const { setRootContentClass } = usePageData()
    const { setPageContentClass } = useLayout()

    // State
    const [companies, setCompanies] = useState<Company[]>([])
    const [selectedCompany, setSelectedCompany] = useState<{ label: string; value: number } | null>(null)

    // Data State
    const [summary, setSummary] = useState<PowerStatDto | null>(null)
    const [chartData, setChartData] = useState<PowerChartDto[]>([])
    const [meteringData, setMeteringData] = useState<PowerMeteringDto[]>([])
    const [powerUsageList, setPowerUsageList] = useState<DashboardPowerUsageDto[]>([])
    const [activeLocIndex, setActiveLocIndex] = useState(0)
    const [isPaused, setIsPaused] = useState(false)
    const [viewPeriod, setViewPeriod] = useState<'day' | 'month'>('day')
    const [comparePeriod, setComparePeriod] = useState<'day' | 'week' | 'month'>('day')
    const [compareData, setCompareData] = useState<{ target: any[], compare: any[] }>({ target: [], compare: [] })

    // Measurement Data State
    const [sensorDataList, setSensorDataList] = useState<DashboardSensorDataDto[]>([])
    const [sensorType, setSensorType] = useState('ACTENGR')

    // Event State
    const [recentEvents, setRecentEvents] = useState<DashboardEventDto[]>([])

    const [loading, setLoading] = useState(false)

    const activeLocation = powerUsageList[activeLocIndex];

    // Layout Settings (Full Height)
    useEffect(() => {
        setRootContentClass('p-0')
        setPageContentClass('p-0')
        return () => {
            setRootContentClass('bg-secondary')
            setPageContentClass('bg-secondary')
        }
    }, [setRootContentClass, setPageContentClass])

    // Load Companies for Admin
    useEffect(() => {
        if (currentUser?.userRole === 'ADMIN') {
            getCompanies('').then((data) => {
                setCompanies(data.content)
            })
        } else if (currentUser?.companyId) {
            // For non-admin, auto select company
            setSelectedCompany({ label: currentUser.companyName || '', value: currentUser.companyId })
        }
    }, [currentUser])

    // Fetch Dashboard Data
    useEffect(() => {
        const fetchData = async () => {
            if (!selectedCompany) return;
            setLoading(true);
            try {
                const [sumRes, chartRes, meterRes, powerRes] = await Promise.all([
                    getPowerStatSummary(selectedCompany.value),
                    getPowerUsageChart(selectedCompany.value),
                    getPowerMeteringData(selectedCompany.value),
                    getDashboardPowerUsage(selectedCompany.value)
                ]);

                setSummary(sumRes.data);
                setChartData(chartRes.data);
                setMeteringData(meterRes.data);
                setPowerUsageList(powerRes.data);
            } catch (error) {
                console.error("Failed to fetch dashboard data", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        // Set up polling interval if needed, e.g., every 1 minute
        const interval = setInterval(fetchData, 60000);
        return () => clearInterval(interval);
    }, [selectedCompany])

    // Carousel Timer
    useEffect(() => {
        if (powerUsageList.length > 1) {
            if (!isPaused) {
                const interval = setInterval(() => {
                    setActiveLocIndex((prev) => (prev + 1) % powerUsageList.length)
                }, 5000)
                return () => clearInterval(interval)
            }
        } else {
            setActiveLocIndex(0)
        }
    }, [powerUsageList, isPaused])

    // Chart Configuration
    const chartOptions: ApexCharts.ApexOptions = {
        chart: {
            type: 'area',
            height: 250,
            toolbar: { show: false }
        },
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth', width: 2 },
        xaxis: {
            type: 'datetime',
            tickAmount: 10,
            labels: {
                formatter: function (val, timestamp) {
                    return new Date(timestamp || val).getHours().toString().padStart(2, '0');
                }
            }
        },
        yaxis: {
            labels: {
                formatter: (val) => val.toFixed(0)
            }
        },
        tooltip: {
            x: {
                formatter: function (val) {
                    return new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
                }
            },
            y: {
                formatter: (val) => val.toFixed(2) + " kW"
            }
        },
        colors: ['#009EF7'],
        fill: {
            type: 'gradient',
            gradient: {
                shadeIntensity: 1,
                opacityFrom: 0.7,
                opacityTo: 0.9,
                stops: [0, 90, 100]
            }
        }
    };

    const chartSeries = [{
        name: '전력사용량',
        data: chartData.map(d => [new Date(d.timestamp).getTime(), d.val])
    }];

    // Helper for ECharts options
    // Helper for ECharts options
    // Helper for Usage Comparison Bar Chart
    const getUsageComparisonBarOption = (usage: DashboardPowerUsageDto | undefined) => {
        if (!usage) return {};
        const today = usage.usageToday0818 || 0;
        const prevWeekAvg = usage.avgUsagePrevWeek0818 || 0;
        const monthMax = usage.maxUsageMonth0818 || 0;

        return {
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
                valueFormatter: (value: any) => (value as number)?.toLocaleString(undefined, { maximumFractionDigits: 0 }) + ' kWh'
            },
            grid: { top: '10px', left: '3%', right: '10%', bottom: '3%', containLabel: true },
            xAxis: {
                type: 'value',
                axisLabel: { show: false }, // Hide axis values for cleaner look
                splitLine: { show: false }  // Hide grind lines
            },
            yAxis: {
                type: 'category',
                data: ['당일', '전주평균', '당월최대'],
                axisLabel: {
                    interval: 0,
                    fontWeight: 'bold',
                    color: '#7e8299'
                },
                axisTick: { show: false },
                axisLine: { show: false }
            },
            series: [{
                name: '사용량',
                type: 'bar',
                barWidth: '60%',
                data: [
                    { value: today, itemStyle: { color: '#009EF7' } },
                    { value: prevWeekAvg, itemStyle: { color: '#FFC700' } }, // Warning color for comparison
                    { value: monthMax, itemStyle: { color: '#F1416C' } }   // Danger color for max
                ],
                label: {
                    show: true,
                    position: 'right',
                    formatter: (params: any) => params.value ? (params.value as number).toLocaleString(undefined, { maximumFractionDigits: 0 }) : '',
                    fontWeight: 'bold'
                }
            }]
        };
    };

    // Helper for Grade Gauge Chart
    const getGradeGaugeOption = (usage: DashboardPowerUsageDto) => {
        const contract = usage.contractPower || 1;
        const totalUsed = usage.totalMonthlyUsage || 0;

        return {
            tooltip: {
                formatter: (params: any) => {
                    const dataName = params.data.name;
                    const val = params.value;
                    let time = '';
                    if (dataName === '월간 최대' && usage.monthPeakDemand?.peakTime) {
                        time = `<br/>(${new Date(usage.monthPeakDemand.peakTime).toLocaleString()})`;
                    } else if (dataName === '금일 최대' && usage.todayPeakDemand?.peakTime) {
                        time = `<br/>(${new Date(usage.todayPeakDemand.peakTime).toLocaleString()})`;
                    }
                    return `${dataName} : <b>${(val as number).toFixed(2)} kW</b>${time}`;
                }
            },
            series: [
                {
                    type: 'gauge',
                    startAngle: 180,
                    endAngle: 0,
                    center: ['50%', '75%'],
                    radius: '100%',
                    min: 0,
                    max: contract,
                    splitNumber: 5,
                    axisLine: {
                        lineStyle: {
                            width: 15,
                            color: [
                                [0.7, '#50CD89'], // Good
                                [0.9, '#FFC700'], // Warning
                                [1, '#F1416C']    // Danger
                            ]
                        }
                    },
                    pointer: {
                        icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
                        length: '20%',
                        width: 20,
                        offsetCenter: [0, '-60%'],
                        itemStyle: { color: 'auto' }
                    },
                    axisTick: { length: 12, lineStyle: { color: 'auto', width: 0 } },
                    splitLine: { length: 20, lineStyle: { color: 'auto', width: 0 } },
                    axisLabel: {
                        color: '#464646',
                        fontSize: 12,
                        distance: -60,
                        formatter: function (value: number) {
                            // if (value === 0) return '0';
                            // if (value === contract) return contract;
                            return '';
                        }
                    },
                    title: { show: false },
                    detail: {
                        show: false,
                        fontSize: 24,
                        offsetCenter: [0, '-10%'],
                        valueAnimation: true,
                        formatter: function (value: number) {
                            return Math.round(value).toLocaleString() + ' kW';
                        },
                        color: 'inherit'
                    },
                    data: [
                        {
                            value: usage.monthPeakDemand?.peakKw || 0,
                            name: '월간 최대',
                            itemStyle: { color: 'auto' }
                        },
                        {
                            value: usage.todayPeakDemand?.peakKw || 0,
                            name: '금일 최대',
                            pointer: {
                                show: true,
                                icon: 'path://M0,20 L20,20 L10,0 Z',
                                length: '10%',
                                width: 10,
                                offsetCenter: [0, '-75%'], // Place on outer edge
                                itemStyle: { color: '#009EF7' } // Blue for today
                            },
                            title: {
                                offsetCenter: [0, '-100%']
                            },
                            detail: {
                                show: false
                            }
                        }
                    ]
                }
            ]
        };
    };

    // Helper for Node Usage Bar Chart (Day/Month)
    const getNodeUsageBarOption = (usage: DashboardPowerUsageDto, period: 'day' | 'month') => {
        const nodes = usage.nodeUsages || [];
        const isDay = period === 'day';
        const dataKey = isDay ? 'dailyUsage' : 'monthlyUsage';
        const labelText = isDay ? '일간 사용량' : '월간 사용량';

        // Sort by usage for better visualization
        const sortedNodes = [...nodes].sort((a, b) => (a[dataKey] || 0) - (b[dataKey] || 0));

        const colors = ['#009EF7', '#50CD89', '#F1416C', '#FFC700', '#7239EA', '#00C9DB', '#F64E60'];

        return {
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
                valueFormatter: (value: any) => (value as number)?.toFixed(2) + ' kWh'
            },
            grid: { top: '30px', left: '3%', right: '10%', bottom: '3%', containLabel: true },
            xAxis: { type: 'value' },
            yAxis: {
                type: 'category',
                data: sortedNodes.map(n => n.nodeName),
                axisLabel: { interval: 0 }
            },
            series: [{
                name: labelText,
                type: 'bar',
                data: sortedNodes.map((n, idx) => ({
                    value: n[dataKey],
                    itemStyle: { color: colors[idx % colors.length] }
                })),
                label: {
                    show: true,
                    position: 'right',
                    formatter: (params: any) => params.value ? (params.value as number).toFixed(2) + ' kWh' : ''
                }
            }]
        };
    };

    // Fetch Compare Data
    useEffect(() => {
        if (!activeLocation || !activeLocation.locationId) return;

        const fetchCompare = async () => {
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const day = String(today.getDate()).padStart(2, '0');
            const dtTarget = `${year}-${month}-${day}`;

            let compareDate = new Date(today);
            if (comparePeriod === 'day') compareDate.setDate(today.getDate() - 1);
            else if (comparePeriod === 'week') compareDate.setDate(today.getDate() - 7);
            else if (comparePeriod === 'month') compareDate.setMonth(today.getMonth() - 1);

            const cYear = compareDate.getFullYear();
            const cMonth = String(compareDate.getMonth() + 1).padStart(2, '0');
            const cDay = String(compareDate.getDate()).padStart(2, '0');
            const dtCompare = `${cYear}-${cMonth}-${cDay}`;

            try {
                const response = await getComparePowerUsage({
                    locationId: activeLocation.locationId,
                    dtTarget,
                    dtCompare,
                    avg_time: 15
                });
                if (response.data) {
                    setCompareData(response.data);
                }
            } catch (error) {
                console.error("Failed to fetch compare data", error);
            }
        };

        fetchCompare();
    }, [activeLocation, comparePeriod]);

    // Helper for Compare Chart
    const getCompareChartOption = (data: { target: any[], compare: any[] }, period: string) => {
        const targetData = data.target || [];
        const compareData = data.compare || [];

        // Use target timestamps for X-axis (or merge)
        // Assuming time buckets align (e.g. 00:00, 00:15)
        // We need to extract HH:mm from timestamps
        const times = targetData.map(d => {
            const date = new Date(d.time);
            // return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
            return `${String(date.getHours()).padStart(2, '0')}`;
        });

        // If target list is shorter (e.g. current day up to now), use full day labels if possible? 
        // Or just map available data.

        return {
            tooltip: {
                trigger: 'axis',
                valueFormatter: (value: any) => (value as number)?.toFixed(2)
            },
            legend: {
                data: ['금일', period === 'day' ? '전일' : period === 'week' ? '전주' : '전월'],
                bottom: 0
            },
            grid: { top: '30px', left: '3%', right: '4%', bottom: '10%', containLabel: true },
            xAxis: {
                type: 'category',
                data: times,
                boundaryGap: false
            },
            yAxis: { type: 'value' },
            series: [
                {
                    name: '금일',
                    type: 'line',
                    smooth: true,
                    showSymbol: false,
                    data: targetData.map(d => d.usage),
                    itemStyle: { color: '#009EF7' },
                    areaStyle: { opacity: 0.1, color: '#009EF7' }
                },
                {
                    name: period === 'day' ? '전일' : period === 'week' ? '전주' : '전월',
                    type: 'line',
                    smooth: true,
                    showSymbol: false,
                    data: compareData.map(d => d.usage),
                    itemStyle: { color: '#ff0000ff' },
                    lineStyle: { type: 'dashed' }
                }
            ]
        };
    };

    // Fetch Measurement Data
    useEffect(() => {
        if (!activeLocation || !activeLocation.locationId) return;

        getSensorData({
            locationId: activeLocation.locationId,
            sensorType: sensorType,
            interval: 15
        }).then(res => {
            setSensorDataList(res.data || []);
        }).catch(err => {
            console.error("Failed to fetch sensor data", err);
            setSensorDataList([]);
        });
    }, [activeLocation, sensorType]);

    // Fetch Recent Events
    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const params: any = {
                    page: 0,
                    size: 10,
                    sort: 'eventDt,desc'
                }
                if (selectedCompany) {
                    params.companyId = selectedCompany.value;
                } else if (currentUser?.companyId) {
                    params.companyId = currentUser.companyId;
                }
                const response = await getRecentEvents(params);
                if (response.data && Array.isArray(response.data.content)) {
                    setRecentEvents(response.data.content);
                }
            } catch (error) {
                console.error("Failed to fetch recent events", error);
            }
        };

        fetchEvents();
    }, [selectedCompany, currentUser]);

    // Helper for Measurement Chart
    const getMeasurementChartOption = () => {
        if (!sensorDataList || sensorDataList.length === 0) return {};

        // 1. Get all unique timestamps across all nodes to build X-axis
        const allTimesSet = new Set<string>();
        sensorDataList.forEach(node => {
            if (node.data) {
                node.data.forEach(d => allTimesSet.add(d.time));
            }
        });
        const timestamps = Array.from(allTimesSet).sort();

        // 2. Format X-axis labels
        const xAxisLabels = timestamps.map(ts => {
            const date = new Date(ts);
            return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
        });

        // 3. Build series for each node
        const series: any[] = [];

        // Calculate Total
        const totalMap = new Map<string, number>();
        timestamps.forEach(ts => totalMap.set(ts, 0));

        sensorDataList.forEach(node => {
            const nodeDataMap = new Map<string, number>();
            if (node.data) {
                node.data.forEach(d => {
                    nodeDataMap.set(d.time, d.val);
                    // Add to total
                    const currentTotal = totalMap.get(d.time) || 0;
                    totalMap.set(d.time, currentTotal + d.val);
                });
            }

            const dataSeries = timestamps.map(ts => nodeDataMap.get(ts) || 0);

            series.push({
                name: node.nodeName,
                type: 'line',
                // smooth: true,
                showSymbol: true,
                data: dataSeries,
                lineStyle: { width: 1 }
                // itemStyle: { opacity: 0.6 }
            });
        });

        // 4. Add Total Series
        const totalSeriesData = timestamps.map(ts => totalMap.get(ts) || 0);
        series.unshift({ // Add total first or last? Request says "sum line". Usually it stands out.
            name: 'Total',
            type: 'line',
            smooth: true,
            showSymbol: false,
            data: totalSeriesData,
            lineStyle: { width: 3, color: '#009EF7' }, // Make total prominent
            itemStyle: { color: '#009EF7' },
            z: 10 // draw on top
        });

        return {
            tooltip: {
                trigger: 'axis',
                valueFormatter: (value: any) => (value as number)?.toLocaleString()
            },
            legend: {
                type: 'scroll',
                bottom: 0
            },
            grid: { top: '30px', left: '3%', right: '4%', bottom: '15%', containLabel: true },
            xAxis: {
                type: 'category',
                data: xAxisLabels,
                boundaryGap: false
            },
            yAxis: { type: 'value' },
            series: series
        };
    };


    return (
        <>
            <PageTitle breadcrumbs={dashboardBreadCrumbs}>전력량 대시보드</PageTitle>
            <div className='d-flex flex-column h-100'>
                {/* Header Bar */}
                <div className='d-flex justify-content-between align-items-center bg-white flex-grow-0 px-5 py-2 border-bottom'>
                    <div className='row g-2 flex-grow-0 align-items-center'>
                        {currentUser?.userRole === 'ADMIN' && (
                            <div className="col-auto">
                                <select
                                    className='form-select form-select-sm border-0 min-w-200px'
                                    style={{ backgroundColor: '#f5f8fa' }}
                                    value={selectedCompany?.value || ''}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        const found = companies.find(c => c.companyId === val);
                                        setSelectedCompany(found ? { label: found.companyName!, value: found.companyId! } : null);
                                    }}
                                >
                                    <option value=''>- 회사 선택 -</option>
                                    {companies.map((c) => (
                                        <option key={c.companyId} value={c.companyId}>
                                            {c.companyName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    <div className='d-flex gap-2 align-items-center'>
                        {/* Carousel Controls */}
                        {powerUsageList.length > 1 && (
                            <div className='d-flex align-items-center me-3'>
                                <span className='fw-bold text-gray-600 fs-7'>공장/지점 : </span>
                                {powerUsageList.map((usage, idx) => (
                                    <button
                                        key={idx}
                                        className={`btn btn-sm btn-active-light-danger me-1 ${idx === activeLocIndex ? 'btn-light-primary fw-bold' : ''}`}
                                        onClick={() => setActiveLocIndex(idx)}
                                    >
                                        {usage.locationName}
                                    </button>
                                ))}
                                <div
                                    className="btn btn-sm btn-icon btn-color-gray-500 btn-active-color-primary w-25px h-25px"
                                    onClick={() => setIsPaused(!isPaused)}
                                    style={{ cursor: 'pointer' }}
                                    title={isPaused ? "재생" : "일시정지"}
                                >
                                    {isPaused ? <Play size={18} /> : <Pause size={18} />}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Content Area */}
                <div className='d-flex flex-grow-1 position-relative p-5 overflow-auto' style={{ backgroundColor: '#f9f9f9' }}>
                    {!selectedCompany ? (
                        <div className="d-flex justify-content-center align-items-center w-100 h-100 text-gray-500">
                            회사를 선택해 주세요.
                        </div>
                    ) : loading && !summary && powerUsageList.length === 0 ? (
                        <div className="d-flex justify-content-center align-items-center w-100 h-100">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                        </div>
                    ) : (
                        <div className='container-fluid p-0'>
                            {/* NEW: Location Power Usage Section (Carousel) */}
                            {activeLocation && (
                                <div className='row g-5 mb-5'>
                                    <div className='col-4'>
                                        <div className='card card-flush shadow-sm carousel carousel-custom slide h-100'>
                                            <div className='card-header py-2 min-h-auto'>
                                                <div className="card-title">
                                                    <div className="symbol symbol-35px symbol-circle me-3">
                                                        <span className="symbol-label bg-light-primary text-primary">
                                                            <Factory size={24} />
                                                        </span>
                                                    </div>
                                                    <div className="card-label">
                                                        <span className='card-label fw-bold text-dark fs-3'>최대 수요전력</span>
                                                        <span className='text-gray-600 fs-7 d-block'>
                                                            [{activeLocation.locationName}] 계약전력 : {activeLocation.contractPower?.toLocaleString()} kW
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className='card-toolbar'>
                                                    {(() => {
                                                        const percentage = ((activeLocation.monthPeakDemand?.peakKw || 0) / (activeLocation.contractPower || 1)) * 100;
                                                        let badgeClass = 'badge-light-success';
                                                        let badgeText = '보통';

                                                        if (percentage >= 90) {
                                                            badgeClass = 'badge-light-danger';
                                                            badgeText = '경고';
                                                        } else if (percentage >= 70) {
                                                            badgeClass = 'badge-light-warning';
                                                            badgeText = '주의';
                                                        }

                                                        return (
                                                            <span className={`badge ${badgeClass} fs-7 fw-bold`}>{badgeText}</span>
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                            <div className='card-body pt-0 pb-2'>
                                                <div className="row h-100 align-items-center">
                                                    {/* Left: Chart */}
                                                    <div className='col-7'>
                                                        <div className="position-relative" style={{ height: '220px' }}>
                                                            <ReactECharts option={getGradeGaugeOption(activeLocation)} style={{ height: '100%', width: '100%' }} />
                                                            <div className={`position-absolute top-50 start-50 translate-middle text-center fw-bolder fs-4 ${((activeLocation.monthPeakDemand?.peakKw || 0) / (activeLocation.contractPower || 1) * 100) > 100 ? 'text-danger' : 'text-primary'}`} style={{ marginTop: '40px' }}>
                                                                계약전력 대비 : {((activeLocation.monthPeakDemand?.peakKw || 0) / (activeLocation.contractPower || 1) * 100).toFixed(1)}%
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Right: Details */}
                                                    <div className='col-5 ps-0'>
                                                        <div className="d-flex flex-column gap-3">
                                                            {/* Peak Demand */}
                                                            <div className="border border-gray-300 border-dashed rounded py-2 px-3 mb-1">
                                                                <div className="fs-7 text-gray-500 fw-bold mb-1">당일 최대 수요전력</div>
                                                                <div className="d-flex flex-stack">
                                                                    <div className='fs-8 text-gray-600 mt-1'>
                                                                        {activeLocation.todayPeakDemand?.peakTime ? new Date(activeLocation.todayPeakDemand.peakTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                                                                    </div>
                                                                    <div className='fs-5 fw-bolder text-dark'>
                                                                        {activeLocation.todayPeakDemand?.peakKw?.toFixed(2) || '0.00'} <span className="fs-7 text-gray-600 fw-normal">kW</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="border border-gray-300 border-dashed rounded py-2 px-3">
                                                                <div className="fs-7 text-gray-500 fw-bold mb-1">당월 최대 수요전력</div>
                                                                <div className="d-flex flex-stack">
                                                                    <div className='fs-8 text-gray-600 mt-1'>
                                                                        {activeLocation.monthPeakDemand?.peakTime ? new Date(activeLocation.monthPeakDemand.peakTime).toLocaleDateString() : '-'}
                                                                    </div>
                                                                    <div className='fs-5 fw-bolder text-dark'>
                                                                        {activeLocation.monthPeakDemand?.peakKw?.toFixed(2) || '0.00'} <span className="fs-7 text-gray-600 fw-normal">kW</span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Usage */}
                                                            <div className="border border-gray-300 border-dashed rounded py-2 px-3 mt-1">
                                                                <div className="d-flex justify-content-between align-items-center mb-1">
                                                                    <div className="fs-7 text-gray-500 fw-bold">당일 사용전력</div>
                                                                    <div className="fs-5 fw-bolder text-dark">{activeLocation.totalDailyUsage?.toLocaleString() || '0'} <span className="fs-7 text-gray-600 fw-normal">kWh</span></div>
                                                                </div>
                                                                <div className="d-flex justify-content-between align-items-center">
                                                                    <div className="fs-7 text-gray-500 fw-bold">당월 사용전력</div>
                                                                    <div className="fs-5 fw-bolder text-dark">{activeLocation.totalMonthlyUsage?.toLocaleString() || '0'} <span className="fs-7 text-gray-600 fw-normal">kWh</span></div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className='col-4'>
                                        <div className='card card-flush shadow-sm h-100'>
                                            <div className='card-header py-2 min-h-auto'>
                                                <div className="card-title">
                                                    <div className="symbol symbol-35px symbol-circle me-3">
                                                        <span className="symbol-label bg-light-primary text-primary">
                                                            <ChartBarStacked size={24} />
                                                        </span>
                                                    </div>
                                                    <div className="card-label">
                                                        <span className='card-label fw-bold text-dark fs-3'>{viewPeriod === 'day' ? '금일' : '당월'} 설비별 사용량</span>
                                                        <span className='text-gray-400 fs-7 d-block'>
                                                            {viewPeriod === 'day' ? '금일 00시 ~ 현재 누적' : '당월 1일 ~ 현재 누적'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="card-toolbar">
                                                    <ul className="nav nav-pills nav-pills-custom mb-3 rounded px-2 py-1">
                                                        <li className="nav-item">
                                                            <a
                                                                className={`nav-link btn btn-sm btn-active-light-danger btn-color-gray-600 rounded-2 fw-bold px-4 me-1 ${viewPeriod === 'day' ? 'active' : ''}`}
                                                                onClick={() => setViewPeriod('day')}
                                                                style={{ cursor: 'pointer' }}
                                                            >
                                                                당일
                                                            </a>
                                                        </li>
                                                        <li className="nav-item">
                                                            <a
                                                                className={`nav-link btn btn-sm btn-active-light-danger btn-color-gray-600 rounded-2 fw-bold px-4 ${viewPeriod === 'month' ? 'active' : ''}`}
                                                                onClick={() => setViewPeriod('month')}
                                                                style={{ cursor: 'pointer' }}
                                                            >
                                                                당월
                                                            </a>
                                                        </li>
                                                    </ul>
                                                </div>
                                            </div>
                                            <div className='card-body pt-0 pb-2'>
                                                <div style={{ height: '220px' }}>
                                                    <ReactECharts
                                                        option={getNodeUsageBarOption(activeLocation, viewPeriod)}
                                                        style={{ height: '100%', width: '100%' }}
                                                        notMerge={true}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className='col-4'>
                                        <div className='card card-flush shadow-sm h-100'>
                                            <div className='card-header py-2 min-h-auto'>
                                                <div className="card-title">
                                                    <div className="symbol symbol-35px symbol-circle me-3">
                                                        <span className="symbol-label bg-light-primary text-primary">
                                                            <TrendingUp size={24} />
                                                        </span>
                                                    </div>
                                                    <div className="card-label">
                                                        <span className='card-label fw-bold text-dark fs-3'>전력사용량 비교</span>
                                                        <span className='text-gray-400 fs-7 d-block'>
                                                            금일 vs {comparePeriod === 'day' ? '전일' : comparePeriod === 'week' ? '전주' : '전월'} 추이
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="card-toolbar">
                                                    <ul className="nav nav-pills nav-pills-custom mb-3 rounded px-2 py-1">
                                                        <li className="nav-item">
                                                            <a className={`nav-link btn btn-sm btn-active-light-danger btn-color-gray-600 rounded-2 fw-bold px-3 me-1 ${comparePeriod === 'day' ? 'active' : ''}`} onClick={() => setComparePeriod('day')} style={{ cursor: 'pointer' }}>전일</a>
                                                        </li>
                                                        <li className="nav-item">
                                                            <a className={`nav-link btn btn-sm btn-active-light-danger btn-color-gray-600 rounded-2 fw-bold px-3 me-1 ${comparePeriod === 'week' ? 'active' : ''}`} onClick={() => setComparePeriod('week')} style={{ cursor: 'pointer' }}>전주</a>
                                                        </li>
                                                        <li className="nav-item">
                                                            <a className={`nav-link btn btn-sm btn-active-light-danger btn-color-gray-600 rounded-2 fw-bold px-3 ${comparePeriod === 'month' ? 'active' : ''}`} onClick={() => setComparePeriod('month')} style={{ cursor: 'pointer' }}>전월</a>
                                                        </li>
                                                    </ul>
                                                </div>
                                            </div>
                                            <div className='card-body pt-0 pb-2'>
                                                <div style={{ height: '220px' }}>
                                                    <ReactECharts
                                                        option={getCompareChartOption(compareData, comparePeriod)}
                                                        style={{ height: '100%', width: '100%' }}
                                                        notMerge={true}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Row 1: Daily Comparison... (Rest of the dashboard) */}

                            {/* Row 1: Daily Comparison, Peak, Accumulated (Top Row) */}
                            <div className='row g-5 mb-5'>
                                {/* Daily Comparison */}
                                <div className='col-xl-4'>
                                    <div className='card card-flush h-100 shadow-sm'>
                                        <div className='card-header py-4 min-h-auto'>
                                            <div className="card-title">
                                                <div className="symbol symbol-35px symbol-circle me-3">
                                                    <span className="symbol-label bg-light-primary text-primary">
                                                        <Zap size={24} />
                                                    </span>
                                                </div>
                                                <div className="card-label">
                                                    <span className='card-label fw-bold text-dark fs-3'>당일 전기 사용량</span>
                                                    <span className='text-gray-400 fs-7 d-block'>
                                                        08:00 ~ 18:00
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className='card-body pt-0 pb-5'>
                                            <div className="row h-100 align-items-center">
                                                {/* Left: Stats */}
                                                <div className="col-6 border-end pe-4">
                                                    {/* Main Value */}
                                                    <div className="d-flex flex-column align-items-start mb-5">
                                                        <div className="fs-3x fw-bolder text-dark mb-1 lh-1">
                                                            {activeLocation?.usageToday0818?.toLocaleString() || '0'}
                                                            <span className="fs-3 fw-bold text-gray-400 ms-2">kWh</span>
                                                        </div>
                                                        <span className='text-gray-500 fw-bold fs-7'>Toady Usage</span>
                                                    </div>

                                                    {/* Comparison Items */}
                                                    <div className="d-flex flex-column gap-3">
                                                        {/* Vs Prev Week Avg */}
                                                        <div className="d-flex align-items-center">
                                                            {(() => {
                                                                const current = activeLocation?.usageToday0818 || 0;
                                                                const prev = activeLocation?.avgUsagePrevWeek0818 || 0;
                                                                const diff = current - prev;
                                                                const isUp = diff >= 0;
                                                                const percent = prev !== 0 ? ((diff / prev) * 100) : 0;

                                                                return (
                                                                    <>
                                                                        <div className={`symbol symbol - 30px symbol - circle me - 3 bg - light - ${isUp ? 'danger' : 'success'} `}>
                                                                            <span className={`symbol - label ${isUp ? 'text-danger' : 'text-success'} `}>
                                                                                {isUp ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                                                                            </span>
                                                                        </div>
                                                                        <div className="d-flex flex-column">
                                                                            <span className="fs-7 text-gray-500 fw-bold">전주평균 대비</span>
                                                                            <div className={`fs - 6 fw - bolder ${isUp ? 'text-danger' : 'text-success'} `}>
                                                                                {Math.abs(percent).toFixed(1)}% <span className="fs-8 text-gray-500 fw-semibold">({Math.abs(diff).toLocaleString(undefined, { maximumFractionDigits: 0 })} kWh)</span>
                                                                            </div>
                                                                        </div>
                                                                    </>
                                                                );
                                                            })()}
                                                        </div>

                                                        {/* Vs Month Max */}
                                                        <div className="d-flex align-items-center">
                                                            {(() => {
                                                                const current = activeLocation?.usageToday0818 || 0;
                                                                const max = activeLocation?.maxUsageMonth0818 || 0;
                                                                const diff = current - max;
                                                                const isUp = diff >= 0;
                                                                const percent = max !== 0 ? ((diff / max) * 100) : 0;

                                                                return (
                                                                    <>
                                                                        <div className={`symbol symbol - 30px symbol - circle me - 3 bg - light - ${isUp ? 'danger' : 'success'} `}>
                                                                            <span className={`symbol - label ${isUp ? 'text-danger' : 'text-success'} `}>
                                                                                {isUp ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                                                                            </span>
                                                                        </div>
                                                                        <div className="d-flex flex-column">
                                                                            <span className="fs-7 text-gray-500 fw-bold">당월최대 대비</span>
                                                                            <div className={`fs - 6 fw - bolder ${isUp ? 'text-danger' : 'text-success'} `}>
                                                                                {Math.abs(percent).toFixed(1)}% <span className="fs-8 text-gray-500 fw-semibold">({Math.abs(diff).toLocaleString(undefined, { maximumFractionDigits: 0 })} kWh)</span>
                                                                            </div>
                                                                        </div>
                                                                    </>
                                                                );
                                                            })()}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Right: Bar Chart */}
                                                <div className="col-6">
                                                    <div style={{ height: '180px', width: '100%' }}>
                                                        <ReactECharts
                                                            option={getUsageComparisonBarOption(activeLocation)}
                                                            style={{ height: '100%', width: '100%' }}
                                                            notMerge={true}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* New Measurement Data Card */}
                                <div className='col-8'>
                                    <div className='card card-flush shadow-sm h-100'>
                                        <div className='card-header pt-5'>
                                            <h3 className='card-title align-items-start flex-column'>
                                                <span className='card-label fw-bold text-dark'>계측 데이터</span>
                                                <span className='text-gray-400 mt-1 fw-semibold fs-7'>설비별 계측 트렌드 분석</span>
                                            </h3>
                                            <div className='card-toolbar'>
                                                {/* Sensor Select */}
                                                <select
                                                    className='form-select form-select-sm border-0'
                                                    style={{ backgroundColor: '#f5f8fa', width: '150px' }}
                                                    value={sensorType}
                                                    onChange={(e) => setSensorType(e.target.value)}
                                                >
                                                    <option value='ACTENGR'>누적유효전력</option>
                                                    <option value='REACTENGR'>누적무효전력</option>
                                                    <option value='ACTPWR'>순간유효전력</option>
                                                    <option value='REACTPWR'>순간무효전력</option>
                                                    <option value='VOLT'>전압</option>
                                                    <option value='ECUR'>전류</option>
                                                    <option value='PWRFAC'>역률</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className='card-body pt-0'>
                                            <div style={{ height: '250px' }}>
                                                <ReactECharts
                                                    option={getMeasurementChartOption()}
                                                    style={{ height: '100%', width: '100%' }}
                                                    notMerge={true}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            {/* End New Measurement Data Card */}

                            {/* Event, Error, Alarm, Notice Cards */}
                            <div className='row g-5 mb-5'>
                                {/* Event Card */}
                                <div className='col-xl-3'>
                                    <div className='card card-flush h-100 shadow-sm'>
                                        <div className='card-header pt-5'>
                                            <h3 className='card-title align-items-start flex-column'>
                                                <span className='card-label fw-bold text-dark'>이벤트</span>
                                                <span className='text-gray-400 mt-1 fw-semibold fs-7'>Recent Events</span>
                                            </h3>
                                        </div>
                                        <div className='card-body pt-2'>
                                            <div className='hover-scroll-overlay-y pe-6 pe-md-0' style={{ height: '300px' }}>
                                                <div className='table-responsive'>
                                                    <table className='table table-row-dashed table-row-gray-300 align-middle gs-0 gy-4'>
                                                        <thead>
                                                            <tr className='fw-bold text-muted'>
                                                                <th className='min-w-100px'>Time</th>
                                                                <th className='min-w-150px'>Message</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {recentEvents.length > 0 ? (
                                                                recentEvents.map((event, index) => (
                                                                    <tr key={index}>
                                                                        <td>{event.eventDt?.substring(5, 16).replace('T', ' ')}</td>
                                                                        <td>
                                                                            <span className={`badge badge-light-${event.level === 'INFO' ? 'info' : event.level === 'WARN' ? 'warning' : 'danger'} me-2`}>
                                                                                {event.level}
                                                                            </span>
                                                                            <span className='text-gray-600 fw-bold fs-7'>{event.message}</span>
                                                                        </td>
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td colSpan={2} className='text-center text-gray-400 fw-bold py-5'>데이터가 없습니다.</td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Error Card - Placeholder */}
                                <div className='col-xl-3'>
                                    <div className='card card-flush h-100 shadow-sm'>
                                        <div className='card-header pt-5'>
                                            <h3 className='card-title align-items-start flex-column'>
                                                <span className='card-label fw-bold text-dark'>오류</span>
                                                <span className='text-gray-400 mt-1 fw-semibold fs-7'>Errors</span>
                                            </h3>
                                        </div>
                                        <div className='card-body pt-2'>
                                            <div className='hover-scroll-overlay-y pe-6 pe-md-0' style={{ height: '300px' }}>
                                                <div className="d-flex justify-content-center align-items-center h-100 text-gray-400 fw-bold">
                                                    준비중입니다
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Alarm Card - Placeholder */}
                                <div className='col-xl-3'>
                                    <div className='card card-flush h-100 shadow-sm'>
                                        <div className='card-header pt-5'>
                                            <h3 className='card-title align-items-start flex-column'>
                                                <span className='card-label fw-bold text-dark'>알람</span>
                                                <span className='text-gray-400 mt-1 fw-semibold fs-7'>Alarms</span>
                                            </h3>
                                        </div>
                                        <div className='card-body pt-2'>
                                            <div className='hover-scroll-overlay-y pe-6 pe-md-0' style={{ height: '300px' }}>
                                                <div className="d-flex justify-content-center align-items-center h-100 text-gray-400 fw-bold">
                                                    준비중입니다
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Notice Card - Placeholder */}
                                <div className='col-xl-3'>
                                    <div className='card card-flush h-100 shadow-sm'>
                                        <div className='card-header pt-5'>
                                            <h3 className='card-title align-items-start flex-column'>
                                                <span className='card-label fw-bold text-dark'>공지사항</span>
                                                <span className='text-gray-400 mt-1 fw-semibold fs-7'>Notices</span>
                                            </h3>
                                        </div>
                                        <div className='card-body pt-2'>
                                            <div className='hover-scroll-overlay-y pe-6 pe-md-0' style={{ height: '300px' }}>
                                                <div className="d-flex justify-content-center align-items-center h-100 text-gray-400 fw-bold">
                                                    준비중입니다
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            {/* End Event, Error, Alarm, Notice Cards */}
                        </div>
                    )}
                </div>
            </div >
        </>
    )
}

export default DashboardPower
