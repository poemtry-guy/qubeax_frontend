import React, { useEffect, useState, useCallback, useMemo, FC } from 'react'
import { useAuth } from '../../../modules/auth'
import { useNavigate, useParams } from 'react-router-dom';
import { getCompanies, getCompanyLocations } from '../../sys/company/core/_requests'
import { getMaps, getGateways, createMapPosition, updateMapPosition, updateGateway } from './core/_requests'
import { Company, CompanyLocation } from '../../sys/company/core/_models'
import { EqpGatewayQueryResponse, EqpMapInfo, EqpGateway, EqpMapPosition, EqpNode, EqpSensor, EqpControl } from './core/_models'
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    useNodesState,
    useEdgesState,
    Node,
    Edge,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { DrawerComponent } from '../../../../_metronic/assets/ts/components'
import { GatewayDrawer } from '../../drawer/eqp/GatewayDrawer'
import { NodeDrawer } from '../../drawer/eqp/NodeDrawer'
import { SensorDrawer } from '../../drawer/eqp/SensorDrawer'
import { ControlDrawer } from '../../drawer/eqp/ControlDrawer'
import { PageTitle, PageLink, usePageData, useLayout } from '../../../../_metronic/layout/core'
import { KTCard, KTCardBody, KTIcon } from '../../../../_metronic/helpers'
import EqpNodeNode from './nodes/EqpNodeNode'
import GatewayNode from './nodes/GatewayNode'
import SensorGroupNode from './nodes/SensorGroupNode'
import GatewaySelectModal from '../../modal/GatewaySelectModal'
import { GatewayModal } from '../../modal/GatewayModal'
import { NodeModal } from '../../modal/NodeModal'
import { SensorModal } from '../../modal/SensorModal'

const MapPage: FC = () => {
    const { currentUser } = useAuth()
    const { setRootContentClass } = usePageData()
    const { setPageContentClass } = useLayout()
    const [companies, setCompanies] = useState<Company[]>([])
    const [locations, setLocations] = useState<CompanyLocation[]>([])
    const [maps, setMaps] = useState<EqpMapInfo[]>([])

    const [selectedCompany, setSelectedCompany] = useState<{ label: string; value: number } | null>(null)
    const [selectedLocation, setSelectedLocation] = useState<{ label: string; value: number } | null>(null)
    const [selectedMap, setSelectedMap] = useState<EqpMapInfo | null>(null)

    const [eqpData, setEqpData] = useState<EqpGateway[]>([]); // New state for raw data
    const [nodes, setNodes, onNodesChange] = useNodesState([])
    const [edges, setEdges, onEdgesState] = useEdgesState([])

    const [isNodeDrawerOpen, setIsNodeDrawerOpen] = useState(false);
    const [isGatewayDrawerOpen, setIsGatewayDrawerOpen] = useState(false); // New state for GatewayDrawer
    const [isGatewaySelectModalOpen, setIsGatewaySelectModalOpen] = useState(false);
    const [selectedGatewayId, setSelectedGatewayId] = useState<string | undefined>(undefined);
    const [selectedParentNodeId, setSelectedParentNodeId] = useState<string | undefined>(undefined);

    const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
    const [selectedGatewayForModal, setSelectedGatewayForModal] = useState<EqpGateway | null>(null);
    const [isNodeModalOpen, setIsNodeModalOpen] = useState(false);
    const [selectedNodeForModal, setSelectedNodeForModal] = useState<EqpNode | null>(null);
    const [isSensorModalOpen, setIsSensorModalOpen] = useState(false);
    const [selectedSensorForModal, setSelectedSensorForModal] = useState<EqpSensor | null>(null);

    const [editingGateway, setEditingGateway] = useState<EqpGateway | undefined>()
    const [editingNode, setEditingNode] = useState<EqpNode | undefined>()
    const [isSensorDrawerOpen, setIsSensorDrawerOpen] = useState(false);
    const [editingSensor, setEditingSensor] = useState<EqpSensor | undefined>()
    const [isControlDrawerOpen, setIsControlDrawerOpen] = useState(false);
    const [editingControl, setEditingControl] = useState<EqpControl | undefined>()
    const [selectedSensorForControl, setSelectedSensorForControl] = useState<EqpSensor | undefined>(undefined);
    const [selectedNodeIdForControl, setSelectedNodeIdForControl] = useState<string | undefined>(undefined);

    const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null)
    const [selectedNodeForMenu, setSelectedNodeForMenu] = useState<EqpNode | null>(null)

    const nodeTypes = useMemo(() => ({
        gatewayNode: GatewayNode,
        eqpNodeNode: EqpNodeNode,
        sensorGroupNode: SensorGroupNode,
    }), []);

    const onNodeDragStop = (event: React.MouseEvent, node: Node) => {
        if (!selectedMap) return;

        const { id, position, type } = node;
        let entityId = '';
        let entityType = '';

        if (type === 'gatewayNode') {
            entityId = id.split('-')[1];
            entityType = 'GATEWAY';
        } else if (type === 'eqpNodeNode') {
            entityId = id.split('-')[1];
            entityType = 'NODE';
        } else if (type === 'sensorGroupNode') {
            entityId = id.split('-')[1]; // This is the nodeId
            entityType = 'SNGROUP';
        }

        if (!entityId) return;

        const existingPosition = selectedMap.positions?.find(p => p.entityId === entityId && p.entityType === entityType);

        if (existingPosition) {
            // If the position has not changed, do not save.
            if (existingPosition.coordX === position.x && existingPosition.coordY === position.y) {
                return;
            }

            const updatedPosition = {
                ...existingPosition,
                coordX: position.x,
                coordY: position.y,
            };
            // Only update the backend. The visual position is already updated by React Flow.
            // A full re-render is not needed and is inefficient.
            updateMapPosition(updatedPosition).catch(err => {
                console.error("Failed to update position", err);
                // TODO: Revert node position on API call failure.
            });
        } else {
            const newPosition = {
                mapId: selectedMap.mapId as number,
                companyId: selectedMap.companyId,
                locationId: selectedMap.locationId,
                entityId: entityId,
                entityType: entityType,
                coordX: position.x,
                coordY: position.y
            }
            createMapPosition(newPosition).catch(err => {
                console.error("Failed to create position", err);
                // TODO: Revert node position on API call failure.
            });
        }
    };

    const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
        const isAdmin = currentUser?.userRole === 'ADMIN';

        if (node.type === 'gatewayNode') {
            if (isAdmin) {
                setEditingGateway(node.data)
                setIsGatewayDrawerOpen(true)
            } else {
                setSelectedGatewayForModal(node.data);
                setIsGatewayModalOpen(true);
            }
            setMenuPosition(null)
        } else if (node.type === 'eqpNodeNode') {
            if (isAdmin) {
                setEditingNode(node.data)
                setIsNodeDrawerOpen(true)
            } else {
                setSelectedNodeForModal(node.data);
                setIsNodeModalOpen(true);
            }
            setMenuPosition(null)
        }
    }, [currentUser])

    const handleMenuSelect = (type: 'equipment' | 'sensor') => {
        if (type === 'equipment') {
            if (selectedNodeForMenu) {
                // When adding a child, the selected node is the parent
                setSelectedGatewayId(selectedNodeForMenu.gwId);
                setSelectedParentNodeId(selectedNodeForMenu.nodeId);
                setIsNodeDrawerOpen(true)
            }
        } else if (type === 'sensor') {
            if (selectedNodeForMenu) {
                setSelectedParentNodeId(selectedNodeForMenu.nodeId);
                setIsSensorDrawerOpen(true);
            }
        }
        setMenuPosition(null)
        setSelectedNodeForMenu(null)
    }

    const handleAddNode = useCallback((gateway: EqpGateway) => {
        setSelectedGatewayId(gateway.gwId);
        setSelectedParentNodeId(undefined);
        setIsNodeDrawerOpen(true);
    }, []);

    const handleAddChild = useCallback((event: React.MouseEvent, node: EqpNode) => {
        event.preventDefault();
        event.stopPropagation();

        // handleMenuSelect에서 처리
        setMenuPosition({ x: event.clientX, y: event.clientY });
        setSelectedNodeForMenu(node);
    }, []);

    const handleSensorClick = useCallback((sensor: EqpSensor) => {
        if (currentUser?.userRole === 'ADMIN') {
            setEditingSensor(sensor);
            setSelectedParentNodeId(sensor.nodeId);
            setIsSensorDrawerOpen(true);
        } else {
            setSelectedSensorForModal(sensor);
            setIsSensorModalOpen(true);
        }
    }, [currentUser]);

    const handleControlAdd = useCallback((sensor: EqpSensor) => {
        setEditingControl(undefined);
        setSelectedSensorForControl(sensor);
        setSelectedNodeIdForControl(sensor.nodeId);
        setIsControlDrawerOpen(true);
    }, []);

    const handleControlEdit = useCallback((control: EqpControl) => {
        setEditingControl(control);

        let sensor;
        eqpData.map(gateway => {
            gateway.nodes?.map(node => {
                if (node.nodeId === control.nodeId) {
                    sensor = node.sensors?.find(s => s.sensorId === control.sensorId);
                }
            });
        });

        setSelectedSensorForControl(sensor);
        setSelectedNodeIdForControl(control.nodeId);
        setIsControlDrawerOpen(true);
    }, []);

    const handleGatewaySelect = async (gateway: EqpGateway) => {
        if (!selectedCompany || !selectedLocation) {
            alert('회사와 설치위치를 먼저 선택해주세요.');
            return;
        }

        try {
            const updatedGateway = {
                ...gateway,
                companyId: selectedCompany.value,
                locationId: selectedLocation.value
            };
            await updateGateway(updatedGateway);

            // Refresh data
            if (selectedMap) {
                const query = `companyId=${selectedCompany.value}&locationId=${selectedLocation.value}&size=1000`
                getGateways(query).then((response: EqpGatewayQueryResponse) => {
                    setEqpData(response.content || []);
                })
            }
            setIsGatewaySelectModalOpen(false);
        } catch (error) {
            console.error("Failed to update gateway", error);
            alert('게이트웨이 추가에 실패했습니다.');
        }
    }

    useEffect(() => {
        setRootContentClass('p-0')
        setPageContentClass('p-0')
        return () => {
            setRootContentClass('bg-secondary')
            setPageContentClass('bg-secondary')
        }
    }, [setRootContentClass, setPageContentClass])

    // Cookie helper
    const setCookie = (name: string, value: string, days: number) => {
        let expires = ''
        if (days) {
            const date = new Date()
            date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
            expires = '; expires=' + date.toUTCString()
        }
        document.cookie = name + '=' + (value || '') + expires + '; path=/'
    }

    const getCookie = (name: string) => {
        const nameEQ = name + '='
        const ca = document.cookie.split(';')
        for (let i = 0; i < ca.length; i++) {
            let c = ca[i]
            while (c.charAt(0) === ' ') c = c.substring(1, c.length)
            if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length)
        }
        return null
    }

    // Fetch Companies (ADMIN only)
    useEffect(() => {
        if (currentUser?.userRole === 'ADMIN') {
            getCompanies('').then((data) => {
                setCompanies(data.content)
            })
        } else if (currentUser?.companyId) {
            // Non-ADMIN, company is fixed
        }
    }, [currentUser])

    // Fetch Locations
    useEffect(() => {
        const fetchLocations = async () => {
            let companyIdToUse = currentUser?.companyId
            if (currentUser?.userRole === 'ADMIN') {
                if (selectedCompany) {
                    companyIdToUse = selectedCompany.value
                } else {
                    setLocations([])
                    return
                }
            }

            if (companyIdToUse) {
                try {
                    const response = await getCompanyLocations(companyIdToUse)
                    let locs: CompanyLocation[] = []

                    if (Array.isArray(response)) {
                        locs = response
                    } else if (response && 'content' in response) {
                        // @ts-ignore
                        locs = response.content
                    }

                    setLocations(locs)

                    // Handle default selection or cookie restoration
                    const savedLocId = getCookie('qubeax_map_location_id')
                    let targetLoc = null;

                    if (savedLocId) {
                        const found = locs.find((l) => l.locationId === Number(savedLocId))
                        if (found) {
                            targetLoc = found;
                        }
                    }

                    // If no cookie match, or if we want to enforce first selection logic
                    // Select first location if available (for both ADMIN and Non-ADMIN)
                    if (!targetLoc && locs.length > 0) {
                        targetLoc = locs[0];
                    }

                    if (targetLoc) {
                        setSelectedLocation({ label: targetLoc.locationName!, value: targetLoc.locationId! })
                    } else {
                        setSelectedLocation(null)
                    }
                } catch (e) {
                    console.error(e)
                }
            }
        }

        fetchLocations()
    }, [currentUser, selectedCompany])

    // Fetch Maps when Location changes
    useEffect(() => {
        if (selectedLocation) {
            setCookie('qubeax_map_location_id', String(selectedLocation.value), 365)
            getMaps(undefined, selectedLocation.value).then((data) => {
                setMaps(data)
                if (data.length > 0) {
                    setSelectedMap(data[0]) // Default to first map
                } else {
                    setSelectedMap(null)
                }
            })
        } else {
            setMaps([])
            setSelectedMap(null)
        }
    }, [selectedLocation])

    useEffect(() => {
        let companyIdToUse: number | undefined

        if (currentUser?.userRole === 'ADMIN') {
            companyIdToUse = selectedCompany?.value
        } else {
            companyIdToUse = currentUser?.companyId
        }

        if (selectedMap && companyIdToUse && selectedLocation) {
            const query = `companyId=${companyIdToUse}&locationId=${selectedLocation.value}&size=1000`
            getGateways(query).then((response: EqpGatewayQueryResponse) => {
                setEqpData(response.content || []); // Set the raw data from content property
            })
        } else {
            setEqpData([]); // Clear data
            setNodes([]);
            setEdges([]);
        }
    }, [currentUser, selectedCompany, selectedLocation, selectedMap, setEqpData, setNodes, setEdges]) // Added setEqpData to dependency array

    // New useEffect to process eqpData into React Flow elements
    useEffect(() => {
        const processAndSetNodes = async () => {
            if (!selectedMap) return;

            const positionMap = new Map(selectedMap.positions?.map(p => [p.entityId, p]));
            const newPositions: EqpMapPosition[] = [];
            let yPosForUnpositioned = 0;

            for (const gw of eqpData) {
                if (!positionMap.has(gw.gwId!)) {
                    const newPosition: EqpMapPosition = {
                        mapId: selectedMap.mapId as number,
                        entityId: gw.gwId!,
                        entityType: 'GATEWAY',
                        coordX: 0,
                        coordY: yPosForUnpositioned,
                    };
                    yPosForUnpositioned += 150;

                    try {
                        const savedPosition = await createMapPosition(newPosition);
                        newPositions.push(savedPosition);
                        positionMap.set(gw.gwId!, savedPosition);
                    } catch (err) {
                        console.error("Failed to create position for gateway", gw.gwId, err);
                    }
                }

                if (gw.nodes) {
                    for (const node of gw.nodes) {
                        if (!positionMap.has(node.nodeId!)) {
                            const parentPosition = positionMap.get(gw.gwId!);
                            const parentCoords = parentPosition ? { x: parentPosition.coordX, y: parentPosition.coordY } : { x: 0, y: 0 };
                            const newPosition: EqpMapPosition = {
                                mapId: selectedMap.mapId as number,
                                entityId: node.nodeId!,
                                entityType: 'NODE',
                                coordX: parentCoords.x + 300,
                                coordY: parentCoords.y + (gw.nodes.indexOf(node) * 100),
                            };
                            try {
                                const savedPosition = await createMapPosition(newPosition);
                                newPositions.push(savedPosition);
                                positionMap.set(node.nodeId!, savedPosition);
                            } catch (err) {
                                console.error("Failed to create position for node", node.nodeId, err);
                            }
                        }
                    }
                }
            }

            if (newPositions.length > 0) {
                setSelectedMap(prevMap => ({
                    ...prevMap!,
                    positions: [...(prevMap!.positions || []), ...newPositions],
                }));
            }

            const reactFlowNodes: Node[] = [];
            const reactFlowEdges: Edge[] = [];

            eqpData.forEach((gw) => {
                const gwPositionData = positionMap.get(gw.gwId!);
                const gwPosition = gwPositionData ? { x: gwPositionData.coordX, y: gwPositionData.coordY } : { x: 0, y: 0 };

                reactFlowNodes.push({
                    id: `gw-${gw.gwId}`,
                    type: 'gatewayNode',
                    position: gwPosition,
                    data: { ...gw, iconName: 'router', userRole: currentUser?.userRole, onAddNode: handleAddNode },
                });

                if (gw.nodes) {
                    gw.nodes.forEach((node) => {
                        const nodePositionData = positionMap.get(node.nodeId!);
                        const nodePosition = nodePositionData ? { x: nodePositionData.coordX, y: nodePositionData.coordY } : { x: gwPosition.x + 300, y: gwPosition.y };

                        reactFlowNodes.push({
                            id: `node-${node.nodeId}`,
                            type: 'eqpNodeNode',
                            position: nodePosition,
                            data: { ...node, userRole: currentUser?.userRole, onAddChild: handleAddChild },
                        });

                        // Edge creation logic
                        if (node.parentNodeId) {
                            // Connect to parent node
                            reactFlowEdges.push({
                                id: `edge-node${node.parentNodeId}-node${node.nodeId}`,
                                source: `node-${node.parentNodeId}`,
                                target: `node-${node.nodeId}`,
                                animated: true,
                            });

                            // If netType and subType are present, also connect to Gateway
                            if (node.netType && node.subType) {
                                reactFlowEdges.push({
                                    id: `edge-gw${gw.gwId}-node${node.nodeId}`,
                                    source: `gw-${gw.gwId}`,
                                    target: `node-${node.nodeId}`,
                                    animated: true,
                                    style: { stroke: '#ff0000' } // Optional: distinguish gateway connection
                                });
                            }
                        } else {
                            // Default: Connect to Gateway
                            reactFlowEdges.push({
                                id: `edge-gw${gw.gwId}-node${node.nodeId}`,
                                source: `gw-${gw.gwId}`,
                                target: `node-${node.nodeId}`,
                                animated: true,
                            });
                        }

                        // Sensor Group Node creation
                        if ((node.sensors && node.sensors.length > 0) || (node.controls && node.controls.length > 0)) {
                            const entityId = `SG${node.nodeId}`;
                            const sensorGroupPositionData = selectedMap.positions?.find(p => p.entityId === entityId && p.entityType === 'SNGROUP');
                            const sensorGroupPosition = sensorGroupPositionData ? { x: sensorGroupPositionData.coordX, y: sensorGroupPositionData.coordY } : { x: nodePosition.x + 200, y: nodePosition.y };

                            reactFlowNodes.push({
                                id: `sensorGroup-${entityId}`,
                                type: 'sensorGroupNode',
                                position: sensorGroupPosition,
                                data: {
                                    nodeId: node.nodeId,
                                    sensors: node.sensors,
                                    controls: node.controls,
                                    onSensorClick: handleSensorClick,
                                    onControlAdd: handleControlAdd,
                                    onControlEdit: handleControlEdit
                                },
                            });

                            reactFlowEdges.push({
                                id: `edge-node${node.nodeId}-sensorGroup-${entityId}`,
                                source: `node-${node.nodeId}`,
                                target: `sensorGroup-${entityId}`,
                                animated: false,
                                style: { strokeDasharray: '5,5' }
                            });
                        }
                    });
                }
            });

            setNodes(reactFlowNodes);
            setEdges(reactFlowEdges);
        };

        processAndSetNodes();
    }, [eqpData, selectedMap, currentUser, setNodes, setEdges, setSelectedMap, handleAddNode, handleAddChild]);
    return (
        <>
            <div className='d-flex flex-column h-100'>
                <div className='d-flex justify-content-between align-items-center bg-white flex-grow-0 px-5 py-2 border-bottom'>
                    <div className='d-flex flex-wrap gap-2 align-items-center'>
                        <div className={`border-end ${currentUser?.userRole === 'ADMIN' ? '' : 'd-none'}`}>
                            <select className='form-select form-select-sm border-0 min-w-150px' value={selectedCompany?.value || ''} onChange={(e) => {
                                const val = Number(e.target.value);
                                const found = companies.find(c => c.companyId === val);
                                setSelectedCompany(found ? { label: found.companyName!, value: found.companyId! } : null);
                            }}>
                                <option value=''>회사선택</option>
                                {companies.map((c) => (
                                    <option key={c.companyId} value={c.companyId}>
                                        {c.companyName}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="border-end">
                            <select className='form-select form-select-sm border-0 min-w-150px' value={selectedLocation?.value || ''} onChange={(e) => {
                                const val = Number(e.target.value);
                                const found = locations.find(l => l.locationId === val);
                                setSelectedLocation(found ? { label: found.locationName!, value: found.locationId! } : null);
                            }}>
                                {locations.length === 0 && <option value=''>설치위치 선택</option>}
                                {locations.map((l) => (
                                    <option key={l.locationId} value={l.locationId}>
                                        {l.locationName}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="border-end">
                            <select className='form-select form-select-sm border-0 min-w-150px' value={selectedMap?.mapId || ''} onChange={(e) => {
                                const val = Number(e.target.value);
                                const found = maps.find(m => m.mapId === val);
                                setSelectedMap(found || null);
                            }}>
                                {maps.length === 0 && <option value=''>도면 선택</option>}
                                {maps.map((m) => (
                                    <option key={m.mapId} value={m.mapId ? m.mapId : ''}>
                                        {m.mapName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className='d-flex gap-2'>
                        {/* Button to open GatewayDrawer */}
                        {currentUser?.userRole === 'ADMIN' && (
                            <button
                                id='kt_gateway_drawer_toggle'
                                className='btn btn-sm btn-primary'
                                onClick={() => setIsGatewaySelectModalOpen(true)}
                            >
                                <KTIcon iconName='plus' className='fs-3' />
                                게이트웨이 추가
                            </button>
                        )}
                        {/* Removed the generic "Add Node" button to clarify workflow */}
                    </div>
                </div>
                <div className='d-flex flex-grow-1 position-relative' style={{ border: '1px solid #eee' }}>
                    {selectedMap ? (
                        <div style={{ width: '100%', height: '100%' }}>
                            <ReactFlow
                                nodes={nodes}
                                edges={edges}
                                onNodesChange={onNodesChange}
                                nodeTypes={nodeTypes} // Pass nodeTypes to ReactFlow
                                onNodeDragStop={onNodeDragStop}
                                onNodeClick={onNodeClick}
                                fitView
                            >
                                <Background style={{ backgroundColor: '#2E2E2E' }} />
                                <Controls />
                            </ReactFlow>
                        </div>
                    ) : (
                        <div className="d-flex justify-content-center align-items-center w-100 h-100 text-gray-500">
                            설치위치 (공장/빌딩), 도면을 선택해 주세요.
                        </div>
                    )}
                </div>
            </div>
            {/* GatewayDrawer */}
            <GatewayDrawer
                isShow={isGatewayDrawerOpen} // Pass isShow prop
                itemToEdit={editingGateway}
                companyId={selectedCompany?.value}
                locationId={selectedLocation?.value}
                onClose={() => {
                    setIsGatewayDrawerOpen(false)
                    setEditingGateway(undefined)
                }}
                onSuccess={() => {
                    if (selectedMap && selectedCompany?.value && selectedLocation?.value) {
                        const query = `companyId=${selectedCompany.value}&locationId=${selectedLocation.value}&size=1000`
                        getGateways(query).then((response: EqpGatewayQueryResponse) => {
                            setEqpData(response.content || []);
                        })
                    }
                    setIsGatewayDrawerOpen(false);
                    setEditingGateway(undefined)
                }}
            />
            {/* NodeDrawer */}
            <NodeDrawer
                isShow={isNodeDrawerOpen} // Pass isShow prop
                gwId={selectedGatewayId}
                parentNodeId={selectedParentNodeId}
                itemToEdit={editingNode}
                onClose={() => {
                    setIsNodeDrawerOpen(false)
                    setEditingNode(undefined)
                    setSelectedGatewayId(undefined)
                }}
                onSuccess={() => {
                    if (selectedMap && selectedCompany?.value && selectedLocation?.value) {
                        const query = `companyId=${selectedCompany.value}&locationId=${selectedLocation.value}&size=1000`
                        getGateways(query).then((response: EqpGatewayQueryResponse) => {
                            setEqpData(response.content || []);
                        })
                    }
                    setIsNodeDrawerOpen(false)
                    setEditingNode(undefined)
                    setSelectedGatewayId(undefined)
                }}
            />
            {/* SensorDrawer */}
            <SensorDrawer
                isShow={isSensorDrawerOpen}
                nodeId={selectedParentNodeId}
                itemToEdit={editingSensor}
                onClose={() => {
                    setIsSensorDrawerOpen(false)
                    setEditingSensor(undefined)
                    setSelectedParentNodeId(undefined)
                }}
                onSuccess={() => {
                    // Refresh data if needed, similar to other drawers
                    if (selectedMap && selectedCompany?.value && selectedLocation?.value) {
                        const query = `companyId=${selectedCompany.value}&locationId=${selectedLocation.value}&size=1000`
                        getGateways(query).then((response: EqpGatewayQueryResponse) => {
                            setEqpData(response.content || []);
                        })
                    }
                    setIsSensorDrawerOpen(false)
                    setEditingSensor(undefined)
                    setSelectedParentNodeId(undefined)
                }}
            />
            {/* ControlDrawer */}
            <ControlDrawer
                isShow={isControlDrawerOpen}
                itemToEdit={editingControl}
                nodeId={selectedNodeIdForControl}
                selectedSensor={selectedSensorForControl}
                onClose={() => {
                    setIsControlDrawerOpen(false)
                    setEditingControl(undefined)
                    setSelectedSensorForControl(undefined)
                    setSelectedNodeIdForControl(undefined)
                }}
                onSuccess={() => {
                    if (selectedMap && selectedCompany?.value && selectedLocation?.value) {
                        const query = `companyId=${selectedCompany.value}&locationId=${selectedLocation.value}&size=1000`
                        getGateways(query).then((response: EqpGatewayQueryResponse) => {
                            setEqpData(response.content || []);
                        })
                    }
                    setIsControlDrawerOpen(false)
                    setEditingControl(undefined)
                    setSelectedSensorForControl(undefined)
                    setSelectedNodeIdForControl(undefined)
                }}
            />
            {/* GatewaySelectModal */}
            <GatewaySelectModal
                show={isGatewaySelectModalOpen}
                handleClose={() => setIsGatewaySelectModalOpen(false)}
                onSelectGateway={handleGatewaySelect}
            />
            {/* Display Modals (Read-Only for Non-Admin) */}
            <GatewayModal
                show={isGatewayModalOpen}
                handleClose={() => setIsGatewayModalOpen(false)}
                gateway={selectedGatewayForModal}
                onSuccess={() => {
                    if (selectedMap && selectedCompany?.value && selectedLocation?.value) {
                        const query = `companyId=${selectedCompany.value}&locationId=${selectedLocation.value}&size=1000`;
                        getGateways(query).then((response: EqpGatewayQueryResponse) => {
                            setEqpData(response.content || []);
                        });
                    }
                }}
            />
            <NodeModal
                show={isNodeModalOpen}
                handleClose={() => setIsNodeModalOpen(false)}
                node={selectedNodeForModal}
            />
            <SensorModal
                show={isSensorModalOpen}
                handleClose={() => setIsSensorModalOpen(false)}
                sensor={selectedSensorForModal}
                onSuccess={() => {
                    if (selectedMap && selectedCompany?.value && selectedLocation?.value) {
                        const query = `companyId=${selectedCompany.value}&locationId=${selectedLocation.value}&size=1000`;
                        getGateways(query).then((response: EqpGatewayQueryResponse) => {
                            setEqpData(response.content || []);
                        });
                    }
                }}
            />
            {/* Popup Menu */}
            {menuPosition && (
                <>
                    <div
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            zIndex: 999,
                        }}
                        onClick={() => {
                            setMenuPosition(null)
                            setSelectedNodeForMenu(null)
                        }}
                    />
                    <div
                        className='menu menu-sub menu-sub-dropdown menu-column menu-rounded menu-gray-600 menu-state-bg-light-primary fw-bold w-150px py-4 show'
                        style={{
                            position: 'fixed',
                            top: menuPosition.y,
                            left: menuPosition.x,
                            zIndex: 1000,
                            boxShadow: '0px 0px 30px rgba(0, 0, 0, 0.15)',
                            backgroundColor: 'white',
                        }}
                    >
                        <div className='menu-item px-3'>
                            <a href='#' className='menu-link px-3' onClick={(e) => { e.preventDefault(); handleMenuSelect('equipment'); }}>
                                <KTIcon iconName='abstract-26' className='text-info fs-3 me-4' />
                                설비노드
                            </a>
                        </div>
                        <div className='menu-item px-3'>
                            <a href='#' className='menu-link px-3' onClick={(e) => { e.preventDefault(); handleMenuSelect('sensor'); }}>
                                <KTIcon iconName='drop' className='text-success fs-3 me-4' />
                                센서노드
                            </a>
                        </div>
                    </div>
                </>
            )}
        </>
    )
}

const MapPageWrapper: FC = () => {
    const { id } = useParams<{ id: string }>()
    const pageTitle = '시스템 구성도'
    return (
        <>
            <PageTitle breadcrumbs={mapBreadcrumbs}>{pageTitle}</PageTitle>
            <MapPage />
        </>
    )
}

const mapBreadcrumbs: Array<PageLink> = [
    {
        title: '설비관리',
        path: '/eqp/map',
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

export default MapPageWrapper