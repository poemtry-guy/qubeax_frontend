import { FC, useState, useEffect, useMemo, useCallback } from 'react';
import { KTCard, KTCardBody, KTIcon } from '../../../_metronic/helpers';
import { EqpGateway, EqpNode, EqpSensor, EqpControl } from '../eqp/map/core/_models';
import { getGateways } from '../eqp/map/core/_requests';

export type SelectionTarget = 'GATEWAY' | 'NODE' | 'SENSOR' | 'CONTROL' | 'NONE';
export type DisplayMode = 'ALL' | 'WITH_SENSOR' | 'WITH_CONTROL' | 'NODE_ONLY';

export interface NodeSensorSelection {
    gwId?: string;
    nodeId?: string;
    sensorId?: string; // string based on model
    controlId?: string;
    type: SelectionTarget;
    item?: any;
}

export interface NodeSensorSelectorProps {
    companyId?: number;
    locationId?: number;
    searchTerm?: string;
    displayMode?: DisplayMode; // Default to ALL if not provided
    selectableTargets?: SelectionTarget[]; // Default to ALL if not provided
    onSelect: (selection: NodeSensorSelection) => void;
    selectedId?: string; // ID of currently selected item for highlighting (Single)
    selectedIds?: string[]; // IDs of currently selected items for highlighting (Multi)
    height?: string; // Optional height style
}

export const NodeSensorSelector: FC<NodeSensorSelectorProps> = ({
    companyId,
    locationId,
    searchTerm: externalSearchTerm = '',
    displayMode = 'ALL',
    selectableTargets,
    onSelect,
    selectedId,
    selectedIds,
    height = 'calc(100vh - 300px)'
}) => {
    const [gateways, setGateways] = useState<EqpGateway[]>([]);
    const [expandedGateways, setExpandedGateways] = useState<string[]>([]);
    const [expandedNodes, setExpandedNodes] = useState<string[]>([]);
    const [searchTerm, setSearchTerm] = useState(externalSearchTerm);

    useEffect(() => {
        if (externalSearchTerm !== searchTerm) {
            setSearchTerm(externalSearchTerm);
        }
    }, [externalSearchTerm]);

    useEffect(() => {
        const fetchGateways = async () => {
            if (!companyId) {
                setGateways([]);
                // ... rest of fetch functionality
                return;
            }
            try {
                let query = `size=1000&companyId=${companyId}`;
                if (locationId) query += `&locationId=${locationId}`;
                const response = await getGateways(query);
                setGateways(response.content);
            } catch (error) {
                console.error("Failed to load gateways", error);
                setGateways([]);
            }
        };
        fetchGateways();
    }, [companyId, locationId]);

    const isTargetSelectable = (target: SelectionTarget) => {
        if (!selectableTargets || selectableTargets.length === 0) return true;
        return selectableTargets.includes(target);
    };

    const filterGateways = useCallback((gateways: EqpGateway[], term: string, mode: DisplayMode) => {

        const filterNodes = (nodes: EqpNode[], currentTerm: string): EqpNode[] => {
            const lowerTerm = currentTerm.toLowerCase();
            return nodes.reduce((acc: EqpNode[], node) => {
                const matchesNode = node.nodeName?.toLowerCase().includes(lowerTerm);

                // If node matches, we show all its children/sensors (effectively clearing the filter for this branch)
                // Unless the term was already empty, in which case it stays empty.
                const shouldShowAll = !!currentTerm && matchesNode;
                const nextTerm = shouldShowAll ? '' : currentTerm;

                let filteredSensors = node.sensors || [];
                let filteredControls = node.controls || [];
                let filteredChildren = node.childNodes ? filterNodes(node.childNodes, nextTerm) : [];

                if (nextTerm) {
                    const nextLower = nextTerm.toLowerCase();
                    filteredSensors = filteredSensors.filter(s => s.sensorName?.toLowerCase().includes(nextLower));
                    filteredControls = filteredControls.filter(c => c.controlName?.toLowerCase().includes(nextLower));
                }

                // Mode filtering
                if (mode === 'NODE_ONLY') {
                    filteredSensors = [];
                    filteredControls = [];
                } else if (mode === 'WITH_SENSOR') {
                    filteredControls = [];
                } else if (mode === 'WITH_CONTROL') {
                    filteredSensors = [];
                }

                let effectiveSensors = filteredSensors;
                let effectiveControls = filteredControls;

                // Visibility Check
                const keepNode = () => {
                    // 1. If we are showing all (matchesNode), we generally keep it. 
                    //    BUT: strict modes still apply? 
                    //    If I search "NodeA" (matches) but mode is WITH_SENSOR and it has NO sensors/children, 
                    //    should it show?
                    //    If it matches the search, user probably wants to see it?
                    //    However, if it's strictly "Select Sensor", a node with no sensors is dead end.
                    //    But let's stick to the previous logic: strictness applies to Structure existence.

                    // If matchesNode is true, nextTerm is empty, so we kept all sensors.
                    // If it still has 0 sensors (because it had 0 to begin with), and strict mode is on:

                    if (mode === 'WITH_SENSOR') {
                        if (effectiveSensors.length === 0 && filteredChildren.length === 0) {
                            // Even if it matches name, if there are absolutely no sensors to display in this branch, hide it?
                            // Or show it as an empty folder?
                            // User request: "Node should be included in search".
                            // If I search Node, I want to see Node.
                            // If I strictly hide it, they can't see it.
                            // So let's relax: If matchesNode is true, keep it regardless of content?
                            if (matchesNode && currentTerm) return true; // Explicit match on this node

                            return false;
                        }
                    }
                    else if (mode === 'WITH_CONTROL') {
                        if (effectiveControls.length === 0 && filteredChildren.length === 0) {
                            if (matchesNode && currentTerm) return true;
                            return false;
                        }
                    }

                    // For ALL or NODE_ONLY
                    // If term exists, and doesn't match, and no content -> remove
                    // If matchesNode, keep.
                    if (currentTerm && !matchesNode && effectiveSensors.length === 0 && effectiveControls.length === 0 && filteredChildren.length === 0) return false;

                    return true;
                }

                if (keepNode()) {
                    acc.push({
                        ...node,
                        sensors: effectiveSensors,
                        controls: effectiveControls,
                        childNodes: filteredChildren
                    });
                }
                return acc;
            }, []);
        };

        const lowerMainTerm = term.toLowerCase();
        return gateways.reduce((acc: EqpGateway[], gw) => {
            const matchesGw = gw.gwName?.toLowerCase().includes(lowerMainTerm);

            // If Gateway Matches, show all children?
            const shouldShowAll = !!term && matchesGw;
            const nextTerm = shouldShowAll ? '' : term;

            const filteredNodes = gw.nodes ? filterNodes(gw.nodes, nextTerm) : [];

            if (filteredNodes.length > 0 || (matchesGw && (mode === 'ALL' || mode === 'NODE_ONLY'))) {
                if ((mode === 'WITH_SENSOR' || mode === 'WITH_CONTROL') && filteredNodes.length === 0) {
                    // Empty GW in strict mode
                    // But if GW name matched?
                    if (matchesGw && term) {
                        acc.push({ ...gw, nodes: [] });
                    }
                } else {
                    acc.push({
                        ...gw,
                        nodes: filteredNodes
                    });
                }
            }
            return acc;
        }, []);
    }, []);

    const filteredGateways = useMemo(() => filterGateways(gateways, searchTerm, displayMode), [gateways, searchTerm, displayMode, filterGateways]);

    // Expand search results
    useEffect(() => {
        if (searchTerm) {
            const allGwIds: string[] = [];
            const allNodeIds: string[] = [];

            const traverseNodes = (nodes: EqpNode[]) => {
                nodes.forEach(node => {
                    if (node.nodeId) allNodeIds.push(String(node.nodeId));
                    if (node.childNodes) traverseNodes(node.childNodes);
                });
            };

            filteredGateways.forEach(gw => {
                if (gw.gwId) allGwIds.push(String(gw.gwId));
                if (gw.nodes) traverseNodes(gw.nodes);
            });

            setExpandedGateways(allGwIds);
            setExpandedNodes(allNodeIds);
        }
    }, [filteredGateways, searchTerm]);

    const handleGatewaySelect = (gw: EqpGateway) => {
        if (isTargetSelectable('GATEWAY')) {
            onSelect({
                type: 'GATEWAY',
                gwId: gw.gwId,
                item: gw
            });
        }
    };

    const handleGatewayExpand = (e: React.MouseEvent, gw: EqpGateway) => {
        e.stopPropagation();
        if (!gw.gwId) return;
        const id = String(gw.gwId);
        setExpandedGateways(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    // Helper to check selection
    const isSelected = (id?: string | number) => {
        if (!id) return false;
        const strId = String(id);
        if (selectedId === strId) return true;
        if (selectedIds && selectedIds.includes(strId)) return true;
        return false;
    };

    return (
        <KTCard className='card-flush h-100'>
            <div className='card-header min-h-50px'>
                <h3 className='card-title fs-5'>설비 구성</h3>
                <div className='card-toolbar'>
                    <button
                        type='button'
                        className='btn btn-sm btn-icon btn-light'
                        onClick={() => onSelect({ type: 'NONE' })}
                        title='선택해제'
                    >
                        <KTIcon iconName='arrows-circle' className='fs-2' />
                    </button>
                </div>
            </div>
            <KTCardBody className='pt-0 pb-5 px-4'>
                <div className='d-flex align-items-center position-relative my-1'>
                    <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                    <input
                        type='text'
                        className='form-control form-control-sm ps-10'
                        placeholder='노드, 센서명'
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className='border border-gray-200 shadow-sm overflow-auto' style={{ height: height }}>
                    <div className="menu menu-column menu-rounded menu-sub-indention fw-semibold">
                        {filteredGateways.map(gw => (
                            <div key={gw.gwId} className="menu-item">
                                <div
                                    className={`menu-link py-2 ${isSelected(gw.gwId) ? 'active bg-light-primary' : ''}`}
                                    onClick={() => handleGatewaySelect(gw)}
                                >
                                    <span className="menu-icon" onClick={(e) => handleGatewayExpand(e, gw)}>
                                        <KTIcon iconName={expandedGateways.includes(String(gw.gwId)) ? 'minus' : 'plus'} className='fs-4' />
                                    </span>
                                    <span className="menu-title">
                                        <KTIcon iconName='router' className='fs-5 text-warning me-2' />
                                        {gw.gwName}
                                    </span>
                                </div>
                                {gw.gwId && expandedGateways.includes(String(gw.gwId)) && gw.nodes && (
                                    <div className="ms-4 border-start ps-2">
                                        {gw.nodes.filter(n => !n.parentNodeId).map(node => (
                                            <NodeItem
                                                key={node.nodeId}
                                                node={node}
                                                expandedNodes={expandedNodes}
                                                setExpandedNodes={setExpandedNodes}
                                                onSelect={onSelect}
                                                selectedId={selectedId}
                                                selectedIds={selectedIds}
                                                selectableTargets={selectableTargets}
                                                isTargetSelectable={isTargetSelectable}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </KTCardBody>
        </KTCard>
    );
};

type NodeItemProps = {
    node: EqpNode;
    expandedNodes: string[];
    setExpandedNodes: React.Dispatch<React.SetStateAction<string[]>>;
    onSelect: (selection: NodeSensorSelection) => void;
    selectedId?: string;
    selectedIds?: string[];
    selectableTargets?: SelectionTarget[];
    isTargetSelectable: (target: SelectionTarget) => boolean;
};

const NodeItem: FC<NodeItemProps> = ({ node, expandedNodes, setExpandedNodes, onSelect, selectedId, selectedIds, isTargetSelectable }) => {
    const isExpanded = node.nodeId ? expandedNodes.includes(String(node.nodeId)) : false;
    const hasChildren = (node.childNodes && node.childNodes.length > 0) ||
        (node.sensors && node.sensors.length > 0) ||
        (node.controls && node.controls.length > 0);

    const handleNodeSelect = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isTargetSelectable('NODE')) {
            onSelect({
                type: 'NODE',
                gwId: node.gwId,
                nodeId: node.nodeId,
                item: node
            });
        }
    };

    const handleNodeExpand = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!node.nodeId) return;
        const id = String(node.nodeId);
        setExpandedNodes(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const handleSelectSensor = (e: React.MouseEvent, sensor: EqpSensor) => {
        e.stopPropagation();
        if (isTargetSelectable('SENSOR')) {
            onSelect({
                type: 'SENSOR',
                gwId: node.gwId,
                nodeId: node.nodeId,
                sensorId: sensor.sensorId,
                item: sensor
            });
        }
    };

    const handleSelectControl = (e: React.MouseEvent, control: EqpControl) => {
        e.stopPropagation();
        if (isTargetSelectable('CONTROL')) {
            onSelect({
                type: 'CONTROL',
                gwId: node.gwId,
                nodeId: node.nodeId,
                controlId: control.controlId,
                item: control
            });
        }
    };

    // Helper to check selection
    const isSelected = (id?: string | number) => {
        if (!id) return false;
        const strId = String(id);
        if (selectedId === strId) return true;
        if (selectedIds && selectedIds.includes(strId)) return true;
        return false;
    };

    return (
        <div className="menu-item">
            <div
                className={`menu-link py-1 ${isSelected(node.nodeId) ? 'active bg-light-primary' : ''}`}
                onClick={handleNodeSelect}
            >
                <span className="menu-icon" onClick={handleNodeExpand}>
                    {hasChildren ? (
                        <KTIcon iconName={isExpanded ? 'minus' : 'plus'} className='fs-5' />
                    ) : (
                        <span className="bullet bullet-dot"></span>
                    )}
                </span>
                <span className="menu-title fs-7">
                    <KTIcon iconName='parcel' className='fs-6 text-primary me-1' />
                    {node.nodeName}
                </span>
            </div>
            {isExpanded && (
                <div className="ms-4 border-start ps-2">
                    {node.childNodes?.map(child => (
                        <NodeItem
                            key={child.nodeId}
                            node={child}
                            expandedNodes={expandedNodes}
                            setExpandedNodes={setExpandedNodes}
                            onSelect={onSelect}
                            selectedId={selectedId}
                            selectedIds={selectedIds}
                            isTargetSelectable={isTargetSelectable}
                        />
                    ))}
                    {node.sensors?.map(sensor => (
                        <div key={sensor.sensorId} className="menu-item">
                            <div
                                className={`menu-link py-1 ${isSelected(sensor.sensorId) ? 'active bg-light-primary' : ''}`}
                                onClick={(e) => handleSelectSensor(e, sensor)}
                            >
                                <span className="menu-bullet">
                                    <span className="bullet bullet-dot"></span>
                                </span>
                                <span className="menu-title fs-7">
                                    <KTIcon iconName='chart-line' className='fs-6 text-success me-1' />
                                    {sensor.sensorName}
                                </span>
                            </div>
                        </div>
                    ))}
                    {node.controls?.map(control => (
                        <div key={control.controlId} className="menu-item">
                            <div
                                className={`menu-link py-1 ${isSelected(control.controlId) ? 'active bg-light-primary' : ''}`}
                                onClick={(e) => handleSelectControl(e, control)}
                            >
                                <span className="menu-bullet">
                                    <span className="bullet bullet-dot"></span>
                                </span>
                                <span className="menu-title fs-7">
                                    <KTIcon iconName='setting-4' className='fs-6 text-danger me-1' />
                                    {control.controlName}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
