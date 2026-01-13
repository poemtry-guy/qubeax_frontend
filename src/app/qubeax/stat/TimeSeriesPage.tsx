import { FC, useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import ReactECharts from 'echarts-for-react'

import { useAuth } from '../../modules/auth'
import { usePageData, useLayout } from '../../../_metronic/layout/core'
import Flatpickr from 'react-flatpickr'
import 'flatpickr/dist/flatpickr.css'
import { Korean } from 'flatpickr/dist/l10n/ko.js'
import Swal from 'sweetalert2'
import { getCSSVariableValue } from '../../../_metronic/assets/ts/_utils'

import { NodeSensorSelectModal } from '../modal/NodeSensorSelectModal'
import { NodeSensorSelection } from '../components/NodeSensorSelector'
import { EqpNode, EqpSensor } from '../eqp/map/core/_models'
import { getTimeSeriesStats } from './core/_requests'
import { TimeSeriesPoint, TimeSeriesStatSensor } from './core/_models'
import { getCompanies } from '../sys/company/core/_requests'
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader } from '../../../_metronic/helpers'
import { Company } from '../sys/company/core/_models'
import { PageLink, PageTitle } from '../../../_metronic/layout/core'

const TimeSeriesPage: FC = () => {
    const { currentUser } = useAuth()
    const { setRootContentClass } = usePageData()
    const { setPageContentClass } = useLayout()
    const isAdmin = currentUser?.userRole?.includes('ADMIN')

    // --- State ---
    const now = new Date()
    const before1 = new Date()
    before1.setDate(now.getDate() - 1)

    const [dtStart, setDtStart] = useState<Date>(before1)
    const [dtEnd, setDtEnd] = useState<Date>(now)
    const [avgTime, setAvgTime] = useState<number | undefined>(10)
    const [trend, setTrend] = useState<string>('')
    const [selectedCompanyId, setSelectedCompanyId] = useState<number | undefined>(undefined)
    const [companies, setCompanies] = useState<Company[]>([])

    // New States
    const [periodMode, setPeriodMode] = useState<string>('1D')
    const [chartType, setChartType] = useState<'line' | 'bar' | 'area'>('line')

    // Filters
    const [showSelectModal, setShowSelectModal] = useState(false)
    const [selectedItems, setSelectedItems] = useState<Array<{ type: 'NODE' | 'SENSOR', id: string, name: string }>>([])

    // Query Params State (Trigger for fetch)
    const [queryParams, setQueryParams] = useState({
        dtStart: toLocalISOString(before1),
        dtEnd: toLocalISOString(now),
        companyId: undefined as number | undefined,
        nodeIds: [] as string[],
        sensorIds: [] as string[],
        avg_time: undefined as number | undefined,
        trend: ''
    })

    // // Layout Settings (Full Height)
    // useEffect(() => {
    //     setRootContentClass('p-0')
    //     setPageContentClass('p-0')
    //     return () => {
    //         setRootContentClass('bg-secondary')
    //         setPageContentClass('bg-secondary')
    //     }
    // }, [setRootContentClass, setPageContentClass])

    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    // --- Effects ---
    useEffect(() => {
        if (isAdmin) {
            getCompanies('').then(res => setCompanies(res.content)).catch(console.error)
        } else if (currentUser?.companyId) {
            setSelectedCompanyId(currentUser.companyId)
            setQueryParams(p => ({ ...p, companyId: currentUser.companyId }))
        }
    }, [isAdmin, currentUser])

    const [isEnabled, setIsEnabled] = useState(false)

    // --- Data Fetching ---
    const { data: response, isLoading } = useQuery({
        queryKey: ['timeSeriesStats', queryParams],
        queryFn: async () => {
            const res = await getTimeSeriesStats({
                dtStart: queryParams.dtStart,
                dtEnd: queryParams.dtEnd,
                companyId: queryParams.companyId,
                nodeId: queryParams.nodeIds,
                sensorId: queryParams.sensorIds,
                avg_time: queryParams.avg_time,
                trend: queryParams.trend
            })
            return res.data
        },
        enabled: isEnabled
    })

    const points = response?.data || []
    const sensors = response?.sensors || []

    // Period Change Handler
    const handlePeriodChange = (mode: string) => {
        setPeriodMode(mode)
        const end = new Date()
        let start = new Date()

        if (mode === '1D') {
            start.setDate(end.getDate() - 1)
            setDtStart(start)
            setDtEnd(end)
        } else if (mode === '1W') {
            start.setDate(end.getDate() - 7)
            setDtStart(start)
            setDtEnd(end)
        } else if (mode === '1M') {
            start.setMonth(end.getMonth() - 1)
            setDtStart(start)
            setDtEnd(end)
        }
        // CUSTOM: do not change dates, user will select
    }

    // --- Search Handler ---
    const handleSearch = () => {
        if (dtStart > dtEnd) {
            Swal.fire({ text: '시작일은 종료일보다 이전이어야 합니다.', icon: 'warning' })
            return
        }

        if (!selectedItems.some(i => i.type === 'SENSOR')) {
            Swal.fire({ text: '센서를 선택해주세요.', icon: 'warning' })
            return
        }

        setQueryParams({
            dtStart: toLocalISOString(dtStart),
            dtEnd: toLocalISOString(dtEnd),
            companyId: selectedCompanyId,
            nodeIds: selectedItems.filter(i => i.type === 'NODE').map(i => i.id),
            sensorIds: selectedItems.filter(i => i.type === 'SENSOR').map(i => i.id),
            avg_time: avgTime,
            trend: trend
        })
        setIsEnabled(true)
    }

    // --- Chart Data Processing ---
    const chartOptions = useMemo(() => {
        if (!points || points.length === 0) return {}

        // Group data
        const groups: { [key: string]: { name: string, gwId: string, nodeId: string, sensorId: string, data: [number, number][], type: string } } = {}
        points.forEach(p => {
            const key = `${p.gwId}_${p.nodeId}_${p.sensorId}_${p.type}`
            if (!groups[key]) {
                const typeSuffix = p.type === 'trend' ? '(Trend)' : ''
                groups[key] = {
                    name: `${p.nodeName}-${p.sensorName} ${typeSuffix}`.trim(),
                    gwId: p.gwId,
                    nodeId: p.nodeId,
                    sensorId: p.sensorId,
                    type: p.type || 'data',
                    data: []
                }
            }
            const ts = new Date(p.ts).getTime()
            const val = typeof p.val === 'number' ? parseFloat(p.val.toFixed(2)) : p.val
            groups[key].data.push([ts, val as number])
        })

        // Sort data
        Object.values(groups).forEach(g => g.data.sort((a, b) => a[0] - b[0]))
        const seriesList = Object.values(groups)

        // ECharts Colors
        const colors = [
            '#009ef7', '#50cd89', '#f1416c', '#ffc700', '#7239ea',
            '#00c4f7', '#47be7d', '#d9214e', '#ffb000', '#5619e0'
        ]

        // Generate Multiple Y-Axes
        const yAxes = seriesList.map((s, idx) => {
            const sensor = sensors.find(sn => sn.nodeId === s.nodeId && sn.sensorId === s.sensorId)
            const unit = sensor?.unit ? ` (${sensor.unit})` : ''

            const isLeft = idx % 2 === 0
            const offsetIndex = Math.floor(idx / 2)

            return {
                type: 'value',
                name: `${s.name}${unit}`,
                nameLocation: 'middle',
                nameGap: 40,
                nameRotate: 90,
                min: 0,
                position: isLeft ? 'left' : 'right',
                offset: offsetIndex * 60,
                axisLine: { show: true, lineStyle: { color: colors[idx % colors.length] } },
                axisLabel: { formatter: '{value}' },
                splitLine: { show: idx === 0 } // Only show grid for first axis
            }
        })

        // Build Series and MarkLines/MarkAreas
        const echartsSeries = seriesList.map((s, idx) => {
            const color = colors[idx % colors.length]
            const sensor = sensors.find(sn => sn.nodeId === s.nodeId && sn.sensorId === s.sensorId)

            const markLineData: any[] = []
            const markAreaData: any[] = []

            // Add Min/Max markers (using markPoint)
            const markPointData: any[] = [
                { type: 'max', name: 'Max', label: { show: true, formatter: '{c}' } },
                { type: 'min', name: 'Min', label: { show: true, formatter: '{c}' } }
            ]

            if (sensor && sensor.thresholds && s.type !== 'trend') {
                sensor.thresholds.forEach(th => {
                    // Colors for levels
                    let lineColor = getCSSVariableValue('--bs-info')
                    if (th.paramLevel === 'CRITICAL') lineColor = getCSSVariableValue('--bs-danger')
                    else if (th.paramLevel === 'ERROR') lineColor = getCSSVariableValue('--bs-danger')
                    else if (th.paramLevel === 'WARN') lineColor = getCSSVariableValue('--bs-warning')

                    if (th.ruleType === 'BETWEEN') {
                        if (th.valMin != null && th.valMax != null) {
                            markAreaData.push([
                                { yAxis: th.valMin, itemStyle: { color: lineColor, opacity: 0.1 }, label: { show: true, position: 'insideLeft', color: lineColor, formatter: `${th.thresholdName || 'Range'}` } },
                                { yAxis: th.valMax }
                            ])
                        }
                    } else if (th.ruleType === 'OVER' || th.ruleType === 'UNDER' || th.ruleType === 'EQUAL') {
                        if (th.valMin != null) {
                            markLineData.push({
                                yAxis: th.valMin,
                                lineStyle: { color: lineColor, type: 'dashed' },
                                label: { show: true, position: 'end', color: lineColor, formatter: `${th.thresholdName || 'Min'}: {c}` }
                            })
                        }
                    } else {
                        // Line thresholds
                        if (th.changeRate != null) {
                            markLineData.push({
                                yAxis: th.changeRate,
                                lineStyle: { color: lineColor, type: 'dashed' },
                                label: { show: true, position: 'end', color: lineColor, formatter: `${th.thresholdName || 'changeRate'}: {c}` }
                            })
                        }
                    }
                })
            }

            return {
                name: s.name,
                type: chartType === 'area' ? 'line' : chartType,
                areaStyle: chartType === 'area' ? { opacity: 0.3 } : undefined,
                data: s.data,
                smooth: true,
                showSymbol: false,
                yAxisIndex: idx, // Bind to specific Y axis
                itemStyle: { color: color },
                markLine: markLineData.length > 0 ? { data: markLineData, symbol: ['none', 'none'] } : undefined,
                markArea: markAreaData.length > 0 ? { data: markAreaData } : undefined,
                markPoint: s.type !== 'trend' ? { data: markPointData, symbolSize: 40 } : undefined
            }
        })

        // Calculate grid margins based on number of axes
        const leftAxesCount = Math.ceil(yAxes.length / 2)
        const rightAxesCount = Math.floor(yAxes.length / 2)
        // ECharts grid takes raw number as px or string with %
        const gridL = (leftAxesCount > 0 ? leftAxesCount * 60 : 30)
        const gridR = (rightAxesCount > 0 ? rightAxesCount * 80 : 80)

        return {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'cross'
                },
                formatter: (params: any[]) => {
                    if (!params.length) return ''
                    const date = new Date(params[0].value[0])
                    let html = `<b>${formatDate(date.getTime())}</b><br/>`
                    params.forEach(p => {
                        html += `${p.marker} ${p.seriesName}: ${p.value[1] != null ? p.value[1].toFixed(2) : 'N/A'}<br/>`
                    })
                    return html
                }
            },
            legend: {
                type: 'scroll',
                bottom: 0
            },
            grid: {
                left: gridL,
                right: gridR,
                bottom: '10%',
                containLabel: false // Manually calculated margins
            },
            xAxis: {
                type: 'time',
                boundaryGap: false,
                splitNumber: 15,
                axisLabel: {
                    formatter: (value: number) => {
                        const d = new Date(value)
                        const h = d.getHours()
                        const m = d.getMinutes()
                        if (h === 0 && m === 0) {
                            return `${d.getMonth() + 1}/${d.getDate()}`
                        }
                        return String(h).padStart(2, '0')
                    }
                }
            },
            yAxis: yAxes.length > 0 ? yAxes : [{ type: 'value', min: 0 }],
            toolbox: {
                feature: {
                    saveAsImage: { show: true }
                }
            },
            dataZoom: [
                { type: 'inside', start: 0, end: 100 },
                { type: 'slider', start: 0, end: 100 }
            ],
            series: echartsSeries
        }
    }, [points, chartType, sensors])

    // --- Helpers ---
    const handleModalSelect = (selection: NodeSensorSelection) => {
        const type = selection.type
        // Ensure type is NODE or SENSOR before proceeding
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
        { key: 'gwId', value: 'GW ID', className: 'min-w-50px', sortable: false },
        { key: 'nodeName', value: '설비명', className: 'min-w-50px', sortable: false },
        { key: 'sensorName', value: '센서명', className: 'min-w-50px', sortable: false },
        { key: 'ts', value: '일시', className: 'min-w-150px', sortable: false },
        { key: 'val', value: '값', className: 'min-w-100px', sortable: false },
    ]

    return (
        <div className='d-flex flex-column gap-5'>
            {/* Search Card */}
            <KTCard>
                <KTCardBody className='py-4'>
                    <div className='d-flex flex-wrap align-items-center gap-5'>
                        {/* Company (Admin) */}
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

                        {/* Period Mode */}
                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>기간선택:</label>
                            <select
                                className='form-select form-select-sm w-100px'
                                value={periodMode}
                                onChange={(e) => handlePeriodChange(e.target.value)}
                            >
                                <option value="1D">1일</option>
                                <option value="1W">1주일</option>
                                <option value="1M">1개월</option>
                                <option value="CUSTOM">직접선택</option>
                            </select>
                        </div>

                        {/* Date Range (Conditional) */}
                        {periodMode === 'CUSTOM' && (
                            <>
                                <div className='d-flex align-items-center position-relative my-1'>
                                    <div className='d-flex align-items-center position-relative my-1'>
                                        <KTIcon iconName='calendar' className='fs-3 position-absolute ms-2' />
                                        <div className='w-150px'>
                                            <Flatpickr
                                                className='form-control form-control-sm ps-10'
                                                value={dtStart}
                                                onChange={([d]) => setDtStart(d)}
                                                options={{ locale: Korean, dateFormat: 'Y-m-d H:i', enableTime: true, time_24hr: true }}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <span>~</span>
                                <div className='d-flex align-items-center position-relative my-1'>
                                    <div className='d-flex align-items-center position-relative my-1'>
                                        <KTIcon iconName='calendar' className='fs-3 position-absolute ms-2' />
                                        <div className='w-150px'>
                                            <Flatpickr
                                                className='form-control form-control-sm ps-10'
                                                value={dtEnd}
                                                onChange={([d]) => setDtEnd(d)}
                                                options={{ locale: Korean, dateFormat: 'Y-m-d H:i', enableTime: true, time_24hr: true }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Avg Time */}
                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>평균(분):</label>
                            <select
                                className='form-select form-select-sm w-100px'
                                value={avgTime || ''}
                                onChange={(e) => setAvgTime(e.target.value ? Number(e.target.value) : undefined)}
                            >
                                <option value="">Raw</option>
                                <option value="1">1분</option>
                                <option value="5">5분</option>
                                <option value="10">10분</option>
                                <option value="30">30분</option>
                                <option value="60">60분</option>
                            </select>
                        </div>

                        {/* Trend */}
                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>추세:</label>
                            <select
                                className='form-select form-select-sm w-100px'
                                value={trend}
                                onChange={(e) => setTrend(e.target.value)}
                            >
                                <option value="">없음</option>
                                <option value="linear">Linear</option>
                                <option value="randomforest">Random Forest</option>
                            </select>
                        </div>

                        {/* Chart Type */}
                        <div className='d-flex align-items-center'>
                            <label className='form-label me-2 mb-0'>차트:</label>
                            <select
                                className='form-select form-select-sm w-100px'
                                value={chartType}
                                onChange={(e) => setChartType(e.target.value as any)}
                            >
                                <option value="line">Line</option>
                                <option value="bar">Bar</option>
                                <option value="area">Area</option>
                            </select>
                        </div>

                        <button className='btn btn-sm btn-primary' onClick={handleSearch}>
                            <KTIcon iconName='magnifier' className='fs-3' /> 검색
                        </button>
                    </div>

                    {/* Filter Tags */}
                    <div className='d-flex flex-wrap align-items-center gap-2 mt-3'>
                        <span className='fs-6 fw-bold text-gray-700 me-3'>대상:</span>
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
                    {(!points || points.length === 0) && !isLoading ? (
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
                            <tbody className='text-gray-600 text-center border-bottom fw-bold'>
                                {points?.map((row, idx) => {
                                    const sensor = sensors.find(s => s.gwId === row.gwId && s.nodeId === row.nodeId && s.sensorId === row.sensorId)
                                    const unit = sensor?.unit || ''
                                    return (
                                        <tr className="text-center" key={idx}>
                                            <td>{row.gwId}</td>
                                            <td>{row.nodeName}</td>
                                            <td>{row.sensorName}</td>
                                            <td>{formatDate(row.ts)}</td>
                                            <td>
                                                {typeof row.val === 'number' ? row.val.toFixed(2) : row.val}
                                                {unit && <span className='ms-1 text-gray-500 fs-7'>{unit}</span>}
                                            </td>
                                        </tr>
                                    )
                                })}
                                {(!points || points.length === 0) && (
                                    <tr>
                                        <td colSpan={5} className='text-center'>
                                            데이터가 없습니다.
                                        </td>
                                    </tr>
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
            />
        </div>
    )
}

function formatDate(ts: string | number) {
    if (!ts) return ''
    const date = new Date(ts)
    return toLocalISOString(date)
}

function toLocalISOString(date: Date) {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

const TimeSeriesPageWrapper: FC = () => {
    return (
        <>
            <PageTitle breadcrumbs={statBreadCrumbs}>시계열 분석</PageTitle>
            <TimeSeriesPage />
        </>
    )
}

const statBreadCrumbs: Array<PageLink> = [
    {
        title: '통계',
        path: '/stat/timeseries',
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

export default TimeSeriesPageWrapper
