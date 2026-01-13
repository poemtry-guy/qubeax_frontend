import { FC, useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import ReactECharts from 'echarts-for-react'

import { useAuth } from '../../modules/auth'
import Flatpickr from 'react-flatpickr'
import 'flatpickr/dist/flatpickr.css'
import { Korean } from 'flatpickr/dist/l10n/ko.js'
import Swal from 'sweetalert2'

import { NodeSensorSelectModal } from '../modal/NodeSensorSelectModal'
import { NodeSensorSelection } from '../components/NodeSensorSelector'
import { EqpNode, EqpSensor } from '../eqp/map/core/_models'
import { getComparisonAnalysis } from './core/_requests'
import { getCompanies } from '../sys/company/core/_requests'
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../_metronic/helpers'
import { Company } from '../sys/company/core/_models'
import { PageLink, PageTitle } from '../../../_metronic/layout/core'
import clsx from 'clsx'

const CompareStatPage: FC = () => {
    const { currentUser } = useAuth()
    const isAdmin = currentUser?.userRole?.includes('ADMIN')

    // --- State ---
    const now = new Date()
    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)

    // Mode: 'DAY' | 'MONTH'
    const [mode, setMode] = useState<'DAY' | 'MONTH'>('DAY');

    const [dtTarget, setDtTarget] = useState<Date>(now)
    const [dtCompare, setDtCompare] = useState<Date>(yesterday)

    const [avgTime, setAvgTime] = useState<number | undefined>(10)
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(undefined)
    const [companies, setCompanies] = useState<Company[]>([])

    // Filters
    const [showSelectModal, setShowSelectModal] = useState(false)
    const [selectedItems, setSelectedItems] = useState<Array<{ type: 'NODE' | 'SENSOR', id: string, name: string }>>([])
    const [isEnabled, setIsEnabled] = useState(false)

    // Query Params State (Trigger for fetch)
    const [queryParams, setQueryParams] = useState({
        dtTarget: toDateString(now),
        dtCompare: toDateString(yesterday),
        companyId: undefined as number | undefined,
        nodeIds: [] as string[],
        sensorIds: [] as string[],
        avg_time: 10 as number | undefined
    })

    // --- Effects ---
    useEffect(() => {
        if (isAdmin) {
            getCompanies('').then(res => setCompanies(res.content)).catch(console.error)
        } else if (currentUser?.companyId) {
            setSelectedCompanyId(currentUser.companyId)
            setQueryParams(p => ({ ...p, companyId: currentUser.companyId }))
        }
    }, [isAdmin, currentUser])

    // Update AvgTime defaults on mode change
    useEffect(() => {
        if (mode === 'DAY') {
            setAvgTime(10);

            // Adjust dates to day mode if needed? 
            // Just keep current date objects, formatter will handle logic
        } else {
            setAvgTime(60);
        }
    }, [mode]);

    // --- Data Fetching ---
    const { data: response, isLoading, refetch } = useQuery({
        queryKey: ['compareAnalysis', queryParams],
        queryFn: async () => {
            const res = await getComparisonAnalysis({
                dtTarget: queryParams.dtTarget,
                dtCompare: queryParams.dtCompare,
                companyId: queryParams.companyId,
                nodeId: queryParams.nodeIds,
                sensorId: queryParams.sensorIds,
                avg_time: queryParams.avg_time
            })
            return res.data
        },
        enabled: isEnabled,
        refetchOnWindowFocus: false
    })

    const comparisons = response?.comparisons || []

    // --- Search Handler ---
    const handleSearch = () => {
        if (!selectedItems.some(i => i.type === 'SENSOR')) {
            Swal.fire({ text: '센서를 선택해주세요.', icon: 'warning' })
            return
        }

        let targetStr = '';
        let compareStr = '';

        if (mode === 'DAY') {
            targetStr = toDateString(dtTarget);
            compareStr = toDateString(dtCompare);
        } else {
            targetStr = toMonthString(dtTarget);
            compareStr = toMonthString(dtCompare);
        }

        setQueryParams({
            dtTarget: targetStr,
            dtCompare: compareStr,
            companyId: selectedCompanyId,
            nodeIds: selectedItems.filter(i => i.type === 'NODE').map(i => i.id),
            sensorIds: selectedItems.filter(i => i.type === 'SENSOR').map(i => i.id),
            avg_time: avgTime
        })
        setIsEnabled(true)
        // If queryParams barely changed but we want to force refetch? 
        // With react-query, new params object triggers refetch automatically if enabled.
        // If params are strictly equal, it won't. But we create new object.
        if (isEnabled) {
            setTimeout(refetch, 0);
        }
    }

    // --- Chart Data Processing ---
    const chartOptions = useMemo(() => {
        if (!comparisons || comparisons.length === 0) return {};

        // We assume 1 sensor for simple comparison visualization or create multiple grids?
        // Requirement implies multiple sensors can be selected.
        // If multiple sensors, drawing them all on one chart might be chaotic if units differ.
        // But let's follow TrendStatPage approach: Multiple Y-Axes.

        const seriesList: any[] = [];
        const yAxes: any[] = [];
        const colors = ['#009ef7', '#50cd89', '#f1416c', '#ffc700', '#7239ea'];
        const colors2 = ['#f1416c', '#ffc700', '#7239ea'];

        // Helper to normalize timestamp to X-Axis
        // Mode DAY: Normalize to HH:mm of "Day 0" (e.g. 1970-01-01 HH:mm)
        // Mode MONTH: Normalize to Day (1~31)
        const normalizeTime = (tsStr: string) => {
            const d = new Date(tsStr);
            if (mode === 'DAY') {
                // Keep HH:mm, set YMD to fixed epoch
                return new Date(1970, 0, 1, d.getHours(), d.getMinutes()).getTime();
            } else {
                // Keep Day, set YM to fixed epoch
                // Use day of month - 1 for consistency
                return d.getDate();
            }
        };

        comparisons.forEach((comp, idx) => {
            const color = colors[idx % colors.length];
            const color2 = colors2[idx % colors2.length];

            // Target Data (Line)
            const targetData = comp.targetData.map(p => [normalizeTime(p.ts), p.val])
                .sort((a, b) => (a[0] as number) - (b[0] as number));

            // Compare Data (Area)
            const compareData = comp.compareData.map(p => [normalizeTime(p.ts), p.val])
                .sort((a, b) => (a[0] as number) - (b[0] as number));

            const nameBase = `${comp.nodeName}-${comp.sensorName}`;

            seriesList.push({
                name: `${nameBase} (대상)`,
                type: 'line',
                data: targetData,
                smooth: true,
                yAxisIndex: idx,
                itemStyle: { color: color },
                showSymbol: false
            });

            seriesList.push({
                name: `${nameBase} (비교)`,
                type: 'line',
                data: compareData,
                smooth: true,
                yAxisIndex: idx,
                areaStyle: { opacity: 0.2, color: color2 },
                // lineStyle: { type: 'dashed', color: color2 },
                itemStyle: { color: color2 },
                showSymbol: false
            });

            yAxes.push({
                type: 'value',
                name: `${nameBase} (${comp.unit})`,
                position: idx % 2 === 0 ? 'left' : 'right',
                offset: Math.floor(idx / 2) * 60,
                axisLine: { show: true, lineStyle: { color: color } },
                splitLine: { show: idx === 0 } // Show grids only for first axis
            });
        });

        const leftAxesCount = Math.ceil(yAxes.length / 2)
        const rightAxesCount = Math.floor(yAxes.length / 2)
        const gridL = (leftAxesCount > 0 ? leftAxesCount * 60 : 50)
        const gridR = (rightAxesCount > 0 ? rightAxesCount * 60 : 50)

        // X-Axis Config
        const xAxis = {
            type: mode === 'DAY' ? 'time' : 'category',
            boundaryGap: false,
            // For Month, we used getDate() 1..31. Category axis is better?
            // If data points are missing, 'time' axis is strictly better for scale.
            // But we mapped month -> 1..31 integers. 'value' axis works for that.
            // Let's use 'value' for month (Day 1 to 31) and 'time' for Day.
        };

        let finalXAxis: any = {};
        if (mode === 'DAY') {
            finalXAxis = {
                type: 'time',
                min: new Date(1970, 0, 1, 0, 0, 0).getTime(),
                max: new Date(1970, 0, 1, 23, 59, 59).getTime(),
                axisLabel: {
                    formatter: (val: number) => {
                        const d = new Date(val);
                        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                    }
                }
            };
        } else {
            finalXAxis = {
                type: 'value',
                min: 1,
                max: 31,
                interval: 1,
                axisLabel: {
                    formatter: '{value}일'
                }
            };
        }

        return {
            tooltip: {
                trigger: 'axis',
                formatter: (params: any[]) => {
                    if (!params.length) return '';
                    let label = '';
                    if (mode === 'DAY') {
                        const d = new Date(params[0].value[0]);
                        label = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                    } else {
                        label = `${params[0].value[0]}일`;
                    }

                    let html = `<b>${label}</b><br/>`;
                    params.forEach(p => {
                        const val = p.value[1] != null ? p.value[1].toFixed(2) : 'N/A';
                        html += `${p.marker} ${p.seriesName}: ${val}<br/>`;
                    });
                    return html;
                }
            },
            legend: { bottom: 0 },
            grid: { left: gridL, right: gridR, bottom: '10%' },
            xAxis: finalXAxis,
            yAxis: yAxes,
            series: seriesList,
            toolbox: { feature: { saveAsImage: { show: true } } },
        };
    }, [comparisons, mode]);

    // --- Helpers ---
    const handleModalSelect = (selection: NodeSensorSelection) => {
        const type = selection.type
        if (type !== 'NODE' && type !== 'SENSOR') return
        const item = selection.item
        if (!item) return
        const id = type === 'NODE' ? String((item as EqpNode).nodeId) : String((item as EqpSensor).sensorId)
        const name = type === 'NODE' ? (item as EqpNode).nodeName : (item as EqpSensor).sensorName
        if (!selectedItems.some(i => i.type === type && i.id === id)) {
            setSelectedItems(prev => [...prev, { type, id, name: name || '' }])
        }
    }

    const handleRemoveItem = (type: 'NODE' | 'SENSOR', id: string) => {
        setSelectedItems(prev => prev.filter(i => !(i.type === type && i.id === id)))
    }

    const headers = [
        { key: 'ts', value: '시간/일자', className: 'min-w-100px', sortable: false },
        { key: 'sensor', value: '센서명', className: 'min-w-150px', sortable: false },
        { key: 'target', value: '현재값', className: 'min-w-100px', sortable: false },
        { key: 'compare', value: '비교값', className: 'min-w-100px', sortable: false },
        { key: 'diff', value: '차이', className: 'min-w-100px', sortable: false },
    ]

    // Table Data Aggregation
    const tableData = useMemo(() => {
        if (!comparisons || comparisons.length === 0) return [];

        let rows: any[] = [];

        comparisons.forEach(comp => {
            // Map by time key
            const map = new Map<number, { target?: number, compare?: number }>();

            const getKey = (tsStr: string) => {
                const d = new Date(tsStr);
                if (mode === 'DAY') {
                    // Normalize to 0-23 * 60 + min
                    return d.getHours() * 60 + d.getMinutes();
                } else {
                    return d.getDate();
                }
            };

            comp.targetData.forEach(d => {
                const k = getKey(d.ts);
                if (!map.has(k)) map.set(k, {});
                map.get(k)!.target = d.val;
            });

            comp.compareData.forEach(d => {
                const k = getKey(d.ts);
                if (!map.has(k)) map.set(k, {});
                map.get(k)!.compare = d.val;
            });

            // Sort keys
            const sortedKeys = Array.from(map.keys()).sort((a, b) => a - b);

            sortedKeys.forEach(k => {
                const v = map.get(k)!;
                let timeLabel = '';
                if (mode === 'DAY') {
                    const h = Math.floor(k / 60);
                    const m = k % 60;
                    timeLabel = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                } else {
                    timeLabel = `${k}일`;
                }

                const diff = (v.target !== undefined && v.compare !== undefined)
                    ? (v.target - v.compare)
                    : null;

                rows.push({
                    sensorName: `${comp.nodeName}-${comp.sensorName}`,
                    timeLabel,
                    target: v.target,
                    compare: v.compare,
                    diff,
                    unit: comp.unit
                });
            });
        });

        // Limit table rows for performance if needed
        return rows;
    }, [comparisons, mode]);

    return (
        <div className='d-flex flex-column gap-5'>
            {/* Search Card */}
            <KTCard>
                <KTCardBody className='py-4'>
                    <div className='d-flex flex-wrap align-items-center gap-5'>
                        {/* Mode Toggle */}
                        <div className="btn-group btn-group-sm me-3">
                            <button
                                type="button"
                                className={clsx("btn", mode === 'DAY' ? 'btn-primary' : 'btn-light')}
                                onClick={() => setMode('DAY')}
                            >
                                일간비교
                            </button>
                            <button
                                type="button"
                                className={clsx("btn", mode === 'MONTH' ? 'btn-primary' : 'btn-light')}
                                onClick={() => setMode('MONTH')}
                            >
                                월간비교
                            </button>
                        </div>

                        {isAdmin && (
                            <div className='d-flex align-items-center'>
                                <label className='form-label me-2 mb-0'>회사:</label>
                                <select
                                    className='form-select form-select-sm w-150px'
                                    value={selectedCompanyId || ''}
                                    onChange={(e) => setSelectedCompanyId(Number(e.target.value))}
                                >
                                    <option value="">선택</option>
                                    {companies.map(c => <option key={c.companyId} value={c.companyId}>{c.companyName}</option>)}
                                </select>
                            </div>
                        )}

                        {/* Date Pickers */}
                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>기준일(대상):</label>
                            <div className='text-primary fw-bolder'>
                                <Flatpickr
                                    className='form-control form-control-sm form-control-solid w-120px'
                                    value={dtTarget}
                                    onChange={([d]) => setDtTarget(d)}
                                    options={{
                                        locale: Korean,
                                        dateFormat: mode === 'DAY' ? 'Y-m-d' : 'Y-m',
                                        enableTime: false
                                    }}
                                    key={`target-${mode}`} // Force re-render on mode change to update Flatpickr config
                                />
                            </div>
                        </div>

                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>비교일(대상):</label>
                            <div className='text-danger fw-bolder'>
                                <Flatpickr
                                    className='form-control form-control-sm form-control-solid w-120px'
                                    value={dtCompare}
                                    onChange={([d]) => setDtCompare(d)}
                                    options={{
                                        locale: Korean,
                                        dateFormat: mode === 'DAY' ? 'Y-m-d' : 'Y-m',
                                        enableTime: false
                                    }}
                                    key={`compare-${mode}`}
                                />
                            </div>
                        </div>

                        {/* Avg Time */}
                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>평균(분):</label>
                            <select
                                className='form-select form-select-sm w-100px'
                                value={avgTime || ''}
                                onChange={(e) => setAvgTime(e.target.value ? Number(e.target.value) : undefined)}
                            >
                                {mode === 'DAY' ? (
                                    <>
                                        <option value="">Raw</option>
                                        <option value="1">1분</option>
                                        <option value="5">5분</option>
                                        <option value="10">10분</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="10">10분</option>
                                        <option value="20">20분</option>
                                        <option value="30">30분</option>
                                        <option value="60">60분</option>
                                    </>
                                )}
                            </select>
                        </div>

                        <button className='btn btn-sm btn-primary' onClick={handleSearch}>
                            <KTIcon iconName='magnifier' className='fs-3' /> 검색
                        </button>
                    </div>

                    <div className='d-flex flex-wrap align-items-center gap-2 mt-3'>
                        <span className='fs-6 fw-bold text-gray-700 me-3'>대상 센서:</span>
                        {selectedItems.map(item => (
                            <span key={`${item.type}-${item.id}`} className={`badge badge-light-${item.type === 'NODE' ? 'primary' : 'success'} border border-${item.type === 'NODE' ? 'primary' : 'success'} d-flex align-items-center gap-2 p-2`}>
                                {item.type === 'NODE' ? <KTIcon iconName='parcel' className='fs-4 text-primary' /> : <KTIcon iconName='chart-line' className='fs-4 text-success' />}
                                <span>{item.name}</span>
                                <span className='cursor-pointer text-hover-danger' onClick={() => handleRemoveItem(item.type, item.id)}>
                                    <KTIcon iconName='cross' className='fs-5' />
                                </span>
                            </span>
                        ))}
                        <button className='btn btn-icon btn-sm btn-active-light-primary w-30px h-30px' onClick={() => setShowSelectModal(true)} title='추가'>
                            <KTIcon iconName='plus' className='fs-2' />
                        </button>
                    </div>
                </KTCardBody>
            </KTCard>

            {/* Chart Area */}
            <KTCard>
                <KTCardBody>
                    {(!comparisons || comparisons.length === 0) && !isLoading ? (
                        <div className='d-flex justify-content-center align-items-center' style={{ height: '400px' }}>
                            <span className='text-gray-400'>데이터가 없습니다.</span>
                        </div>
                    ) : (
                        <div className='w-100'>
                            <ReactECharts option={chartOptions} style={{ height: '400px', width: '100%' }} notMerge={true} lazyUpdate={true} />
                        </div>
                    )}
                </KTCardBody>
            </KTCard>

            {/* Table Area */}
            <KTCard>
                <KTCardBody>
                    <div className='table-responsive' style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        <KTTable>
                            <KTTableHeader headers={headers} onSort={() => { }} />
                            <tbody className='text-gray-600 text-center border-bottom fw-bold text-center'>
                                {tableData.map((row, idx) => (
                                    <tr key={idx}>
                                        <td>{row.timeLabel}</td>
                                        <td className='text-start ps-5'>{row.sensorName}</td>
                                        <td>{row.target !== undefined ? row.target.toFixed(2) : '-'}</td>
                                        <td>{row.compare !== undefined ? row.compare.toFixed(2) : '-'}</td>
                                        <td>
                                            {row.diff !== null ? (
                                                <span className={row.diff > 0 ? 'text-danger' : 'text-primary'}>
                                                    {row.diff > 0 ? '+' : ''}{row.diff.toFixed(2)}
                                                </span>
                                            ) : '-'}
                                        </td>
                                    </tr>
                                ))}
                                {tableData.length === 0 && (
                                    <tr><td colSpan={5}>데이터가 없습니다.</td></tr>
                                )}
                            </tbody>
                        </KTTable>
                    </div>
                </KTCardBody>
            </KTCard>

            <NodeSensorSelectModal
                show={showSelectModal}
                handleClose={() => setShowSelectModal(false)}
                onSelect={handleModalSelect}
                companyId={isAdmin ? (selectedCompanyId) : currentUser?.companyId}
                displayMode='WITH_SENSOR'
                selectableTargets={['SENSOR']}
                multiSelect={true}
                selectedIds={selectedItems.map(i => i.id)}
            />
        </div>
    )
}

function toDateString(date: Date) {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toMonthString(date: Date) {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

const CompareStatPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={statBreadCrumbs}>비교 분석</PageTitle>
            <CompareStatPage />
        </>
    )
}

const statBreadCrumbs: Array<PageLink> = [
    {
        title: '통계',
        path: '/stat/compare',
        isSeparator: false,
        isActive: false,
    },
    {
        title: '',
        path: '',
        isSeparator: true,
        isActive: false,
    },
]

export default CompareStatPageWrapper;
