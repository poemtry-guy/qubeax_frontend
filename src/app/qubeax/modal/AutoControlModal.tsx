
import { FC, useState, useEffect, useMemo } from 'react';
import { Modal } from 'react-bootstrap';
import Swal from 'sweetalert2';
import { KTIcon, KTTable } from '../../../_metronic/helpers';
import { EqpAutomation, AutomationCondition, AutomationAction } from '../eqp/automation/core/_models';
import { EqpSensor, EqpSensorThreshold, EqpControl, EqpNode, EqpGateway } from '../eqp/map/core/_models';
import { getGateways } from '../eqp/map/core/_requests';
import { getThresholds } from '../eqp/map/core/_requests';
import { createAutomation, updateAutomation, deleteAutomation } from '../eqp/automation/core/_requests';
import { useAuth } from '../../modules/auth';

type Props = {
    show: boolean;
    handleClose: () => void;
    automation?: EqpAutomation; // If provided, edit mode
    refetch?: () => void;
};

const AutoControlModal: FC<Props> = ({ show, handleClose, automation, refetch }) => {
    const { currentUser } = useAuth();
    const [step, setStep] = useState(1);

    // --- State: General Automation Info ---
    const [autoName, setAutoName] = useState('');
    const [description, setDescription] = useState('');
    const [isActive, setIsActive] = useState('Y');

    // --- State: Step 1 (Condition) ---
    // We need to select a Gateway first to narrow down sensors/controls
    const [gateways, setGateways] = useState<EqpGateway[]>([]);
    const [selectedGatewayId, setSelectedGatewayId] = useState<string>('');
    const [nodes, setNodes] = useState<EqpNode[]>([]);
    const [selectedNodeId, setSelectedNodeId] = useState<string>('');

    // Sensor Selection
    const [sensors, setSensors] = useState<EqpSensor[]>([]); // All sensors in Gateway
    const [filteredSensors, setFilteredSensors] = useState<EqpSensor[]>([]); // Sensors to display based on Node selection
    const [selectedSensorId, setSelectedSensorId] = useState<string>('');

    // Condition Logic
    // We will simplify the recursive JSON structure for this specific UI requirement:
    // "Select sensor, search threshold or manual input -> Add to list"
    // We will store a list of conditions that are implicitly ANDed or ORed.
    // Based on requirement: "Sensor settings... list displayed at bottom... add button"
    // Let's assume we are building a list of conditions.
    // For now, let's map them to a simple array for UI, then convert to recursive JSON on save.
    interface SimpleCondition {
        id: number;
        sensorId: string;
        sensorName: string;
        operator: '>' | '<' | '=' | '!=';
        value: number | string;
        thresholdId?: number; // if picked from threshold
    }
    const [conditions, setConditions] = useState<SimpleCondition[]>([]);

    // Condition Input State
    const [condOperator, setCondOperator] = useState<'>' | '<' | '=' | '!='>('>');
    const [condValue, setCondValue] = useState<string>('');
    const [availableThresholds, setAvailableThresholds] = useState<EqpSensorThreshold[]>([]);
    const [selectedThresholdId, setSelectedThresholdId] = useState<string>(''); // For dropdown
    const [editingConditionId, setEditingConditionId] = useState<number | null>(null);

    // Sync sensor names in conditions when sensors are loaded (for Edit mode display)
    useEffect(() => {
        if (sensors.length > 0 && conditions.length > 0) {
            setConditions(prev => prev.map(c => {
                // If name is placeholder (ID or Unknown), try to find real name
                const s = sensors.find(sen => sen.sensorId === c.sensorId);
                if (s && (c.sensorName === c.sensorId || c.sensorName === 'Unknown')) {
                    return { ...c, sensorName: s.sensorName || c.sensorId };
                }
                return c;
            }));
        }
    }, [sensors]);

    // --- State: Step 2 (Action) ---
    // Actions can be targeted at any control in any Gateway
    const [actSelectedGatewayId, setActSelectedGatewayId] = useState<string>('');
    const [actSelectedNodeId, setActSelectedNodeId] = useState<string>('');
    // Removed state for actNodes and actControls, will use useMemo

    interface SimpleAction {
        id: number;
        gatewayId: string;
        nodeId: string;
        controlId: string;
        controlName: string;
        value: string; // The code (0, 1, etc.)
        valueLabel?: string; // The display label (OFF, ON, etc.)
        delaySec: number;
    }
    const [actions, setActions] = useState<SimpleAction[]>([]);

    // Action Input State
    const [actControlId, setActControlId] = useState<string>('');
    const [actControlSetting, setActControlSetting] = useState<any>(null); // Parsed JSON setting
    const [actControlType, setActControlType] = useState<string>('');
    const [actValue, setActValue] = useState<string>('');
    const [actDelay, setActDelay] = useState<number>(0);
    const [editingActionId, setEditingActionId] = useState<number | null>(null);

    // --- Derived State for Step 2 ---
    // Nodes for Step 2 (filtered by actSelectedGatewayId)
    const actNodes = useMemo(() => {
        if (!actSelectedGatewayId) return [];
        const gateway = gateways.find(g => String(g.gwId) === actSelectedGatewayId);
        if (gateway && gateway.nodes) {
            let validNodes: EqpNode[] = [];
            const traverse = (nodes: EqpNode[]) => {
                nodes.forEach(n => {
                    // Check if node has single item controls (not recursive check for children)
                    if (n.controls && n.controls.length > 0) {
                        // Only add if unique
                        if (!validNodes.some(vn => vn.nodeId === n.nodeId)) {
                            validNodes.push(n);
                        }
                    }
                    if (n.childNodes) traverse(n.childNodes);
                });
            };
            traverse(gateway.nodes);
            return validNodes;
        }
        return [];
    }, [actSelectedGatewayId, gateways]);

    // Controls for Step 2 (filtered by actSelectedNodeId and actNodes)
    const actControls = useMemo(() => {
        if (actSelectedNodeId) {
            const node = actNodes.find(n => String(n.nodeId) === actSelectedNodeId);
            return node && node.controls ? node.controls : [];
        }
        return [];
    }, [actSelectedNodeId, actNodes]);

    // --- Fetch Logic ---
    useEffect(() => {
        if (show) {
            setStep(1); // Always reset to step 1
            // Initial load
            fetchGateways();
            if (automation) {
                // Populate form if editing
                populateForm(automation);
            } else {
                resetForm();
            }
        }
    }, [show, automation]);

    const fetchGateways = async () => {
        try {
            // Fetch enough gateways. Ideally we should have a search, but for modal let's fetch a batch
            const res = await getGateways('size=1000');
            setGateways(res.content);
        } catch (e) { console.error(e); }
    };

    const populateForm = (auto: EqpAutomation) => {
        // Reset Inputs First to clear previous history
        setSelectedGatewayId('');
        setSelectedNodeId('');
        setSelectedSensorId('');
        setCondOperator('>');
        setCondValue('');
        setSelectedThresholdId('');
        setAvailableThresholds([]);

        setActSelectedGatewayId('');
        setActSelectedNodeId('');
        setActControlId('');
        setActValue('');
        setActDelay(0);

        setEditingConditionId(null);
        setEditingActionId(null);

        setAutoName(auto.autoName);
        setDescription(auto.description || '');
        setIsActive(auto.isActive);

        if (auto.conditionJson) {
            try {
                const cObj = JSON.parse(auto.conditionJson) as AutomationCondition;

                // Attempt to restore Gateway selection if preserved in JSON
                if (cObj.children && cObj.children.length > 0) {
                    const first = cObj.children[0] as any;
                    if (first.gw_id) setSelectedGatewayId(first.gw_id);
                    // Note: Setting selectedGatewayId will trigger useEffect to fetch sensors.
                }

                if (cObj.children) {
                    const mappedConds: SimpleCondition[] = cObj.children.map((c, idx) => ({
                        id: Date.now() + idx,
                        sensorId: c.sensor_id || '',
                        sensorName: (c as any).sensor_name || c.sensor_id || 'Unknown',
                        operator: c.operator as any,
                        value: c.value !== undefined ? c.value : ''
                    }));
                    setConditions(mappedConds);
                }
            } catch (e) {
                console.error("Failed to parse condition JSON", e);
            }
        }

        if (auto.actionJson) {
            try {
                const aObjs = JSON.parse(auto.actionJson) as AutomationAction[];
                const mappedActs: SimpleAction[] = aObjs.map((a, idx) => ({
                    id: Date.now() + idx + 100,
                    gatewayId: (a as any).gw_id || '', // Cast to any because interface might be missing gw_id property visually but json has it
                    nodeId: (a as any).node_id || '',
                    controlId: a.control_id || '',
                    controlName: (a as any).control_name || a.control_id || 'Unknown',
                    value: a.value !== undefined ? String(a.value) : '',
                    valueLabel: (a as any).value_label,
                    delaySec: a.delay_sec || 0
                }));
                setActions(mappedActs);
            } catch (e) {
                console.error("Failed to parse action JSON", e);
            }
        }
    };

    const resetForm = () => {
        setStep(1);
        setAutoName('');
        setDescription('');
        setIsActive('Y');
        setSelectedGatewayId('');
        setSelectedNodeId('');
        setSelectedSensorId('');
        setConditions([]);
        setActions([]);
        setCondValue('');
        setAvailableThresholds([]);
        setActControlId('');
        setActValue('');
        setActDelay(0);
        setNodes([]); // Reset filtered nodes
        setFilteredSensors([]); // Reset filtered sensors
        setActSelectedGatewayId('');
        setActSelectedNodeId('');
        setEditingConditionId(null);
        setEditingActionId(null);
    };

    // --- Handlers: Step 1 ---
    useEffect(() => {
        if (!selectedGatewayId) {
            setSensors([]);
            setNodes([]);
            return;
        }

        // Flatten nodes to find all sensors and controls in this gateway
        const gateway = gateways.find(g => String(g.gwId) === selectedGatewayId);
        if (gateway && gateway.nodes) {
            let allSensors: EqpSensor[] = [];
            let allControls: EqpControl[] = [];
            let allNodes: EqpNode[] = [];

            const traverse = (nodes: EqpNode[]) => {
                nodes.forEach(n => {
                    // Filter: Only nodes with sensors and unique
                    if (n.sensors && n.sensors.length > 0) {
                        if (!allNodes.some(existing => existing.nodeId === n.nodeId)) {
                            allNodes.push(n);
                            if (n.sensors) allSensors.push(...n.sensors);
                            if (n.controls) allControls.push(...n.controls);
                        }
                    }

                    if (n.childNodes) traverse(n.childNodes);
                });
            };
            traverse(gateway.nodes);

            setNodes(allNodes); // Store flattened, filtered nodes
            setSensors(allSensors);
        }
    }, [selectedGatewayId, gateways]);

    // Update Filtered Sensors based on Node Selection
    useEffect(() => {
        if (selectedNodeId) {
            // Find sensors belonging to this node. 
            const filtered = sensors.filter(s => String(s.nodeId) === selectedNodeId);
            setFilteredSensors(filtered);
        } else {
            // If no node selected, show nothing (Enforce hierarchy)
            setFilteredSensors([]);
        }
    }, [selectedNodeId, sensors]);

    // When sensor selected, fetch thresholds
    useEffect(() => {
        if (selectedSensorId) {
            getThresholds(`sensorId=${selectedSensorId}&size=100`)
                .then(res => setAvailableThresholds(res.content))
                .catch(e => console.error(e));
        } else {
            setAvailableThresholds([]);
        }
    }, [selectedSensorId]);

    // --- Handlers: Step 2 (Effect logic replaced by useMemo) ---
    // Removed useEffects for actNodes and actControls population

    // When Action Control Selected, parse settings
    useEffect(() => {
        if (actControlId) {
            const ctrl = actControls.find(c => c.controlId === actControlId);
            if (ctrl) {
                setActControlType(ctrl.controlType || '');
                if (ctrl.setting) {
                    try {
                        const parsed = JSON.parse(ctrl.setting);
                        setActControlSetting(parsed);

                        // Set default values based on type
                        if (ctrl.controlType === 'SW') {
                            // Default to OFF code if available, else empty
                            setActValue(parsed.off?.code || '');
                        } else if (ctrl.controlType === 'DD') {
                            // Default to first item
                            if (parsed.items && parsed.items.length > 0) {
                                setActValue(parsed.items[0].code);
                            }
                        } else if (ctrl.controlType === 'SL') {
                            setActValue(String(parsed.min || 0));
                        } else {
                            setActValue('');
                        }

                    } catch (e) {
                        console.error('Failed to parse control setting', e);
                        setActControlSetting(null);
                        setActValue('');
                    }
                } else {
                    setActControlSetting(null);
                    setActValue('');
                }
            }
        } else {
            setActControlSetting(null);
            setActControlType('');
            setActValue('');
        }
    }, [actControlId, actControls]);





    // Sync Action names when gateways are loaded (for Edit mode)
    useEffect(() => {
        if (gateways.length === 0 || actions.length === 0) return;

        let hasChanges = false;
        const mapped = actions.map(a => {
            const gw = gateways.find(g => String(g.gwId) === a.gatewayId);
            if (!gw) return a;

            let foundControl: EqpControl | undefined;
            const updates: any = {};

            // Helper to find node and control
            const findCtrl = (nodes: EqpNode[]) => {
                for (const node of nodes) {
                    if (String(node.nodeId) === a.nodeId) {
                        foundControl = node.controls?.find(c => c.controlId === a.controlId);
                        if (foundControl) return;
                    }
                    if (node.childNodes) findCtrl(node.childNodes);
                    if (foundControl) return;
                }
            };
            if (gw.nodes) findCtrl(gw.nodes);

            if (foundControl && foundControl.controlName) {
                if (foundControl.controlName !== a.controlName) {
                    updates.controlName = foundControl.controlName;
                }

                // Also resolve valueLabel from settings if possible
                if (foundControl.setting) {
                    try {
                        const parsed = JSON.parse(foundControl.setting);
                        let label = a.value;
                        if (foundControl.controlType === 'SW') {
                            if (String(parsed.on?.code) === String(a.value)) label = parsed.on?.value || 'ON';
                            else if (String(parsed.off?.code) === String(a.value)) label = parsed.off?.value || 'OFF';
                        } else if (foundControl.controlType === 'DD') {
                            const item = parsed.items?.find((i: any) => String(i.code) === String(a.value));
                            if (item) label = item.value;
                        }
                        if (label !== a.valueLabel) updates.valueLabel = label;
                    } catch (e) { /* ignore */ }
                }
            }

            if (Object.keys(updates).length > 0) {
                hasChanges = true;
                return { ...a, ...updates };
            }
            return a;
        });

        if (hasChanges) {
            setActions(mapped);
        }
    }, [gateways, actions]);


    const handleAddCondition = () => {
        if (!selectedSensorId) {
            Swal.fire({ text: '센서를 선택해주세요.', icon: 'warning' });
            return;
        }

        // Determine value source: Manual or Threshold
        let finalValue = condValue;
        let finalOperator = condOperator;

        if (selectedThresholdId) {
            const th = availableThresholds.find(t => String(t.thresholdId) === selectedThresholdId);
            if (th) {
                // Map threshold rule to operator
                if (th.ruleType === 'OVER') { finalOperator = '>'; finalValue = String(th.valMin); }
                else if (th.ruleType === 'UNDER') { finalOperator = '<'; finalValue = String(th.valMin); }
                else if (th.ruleType === 'EQUAL') { finalOperator = '='; finalValue = String(th.valMin); }
                else {
                    // For complex types like BETWEEN, UI needs adaptation. 
                    // Requirement says "Threshold or manual input".
                    // We simplified to >, <, =, !=. Let's stick to simple ones for now.
                    finalOperator = '>'; finalValue = String(th.valMin);
                }
            }
        }

        if (finalValue === '') {
            Swal.fire({ text: '비교값을 입력하거나 임계치를 선택해주세요.', icon: 'warning' });
            return;
        }

        const sensor = sensors.find(s => s.sensorId === selectedSensorId);

        if (editingConditionId !== null) {
            // Update existing
            setConditions(conditions.map(c => c.id === editingConditionId ? {
                ...c,
                sensorId: selectedSensorId,
                sensorName: sensor?.sensorName || '',
                operator: finalOperator,
                value: finalValue,
                thresholdId: selectedThresholdId ? Number(selectedThresholdId) : undefined
            } : c));
            setEditingConditionId(null);
        } else {
            // Add new
            const newCond: SimpleCondition = {
                id: Date.now(),
                sensorId: selectedSensorId,
                sensorName: sensor?.sensorName || '',
                operator: finalOperator,
                value: finalValue,
            };
            setConditions([...conditions, newCond]);
        }

        // Reset inputs
        setCondValue('');
        setSelectedThresholdId('');
        setCondOperator('>');
        setSelectedSensorId(''); // Reset sensor selection as requested

        if (editingConditionId !== null) {
            setEditingConditionId(null);
        }
    };

    const handleEditCondition = (cond: SimpleCondition) => {
        // Find sensor to set Node ID (so filtered list is correct)
        const s = sensors.find(sen => sen.sensorId === cond.sensorId);
        if (s) {
            setSelectedNodeId(String(s.nodeId));
        }

        setSelectedSensorId(cond.sensorId);
        setCondOperator(cond.operator);
        setCondValue(String(cond.value));
        setSelectedThresholdId(cond.thresholdId ? String(cond.thresholdId) : '');
        setEditingConditionId(cond.id);
    };

    const handleRemoveCondition = (id: number) => {
        setConditions(conditions.filter(c => c.id !== id));
    };


    // --- Handlers: Step 2 ---
    const handleAddAction = () => {
        if (!actControlId) {
            Swal.fire({ text: '제어 항목을 선택해주세요.', icon: 'warning' });
            return;
        }
        if (actValue === '') {
            Swal.fire({ text: '제어값을 입력해주세요.', icon: 'warning' });
            return;
        }

        const ctrl = actControls.find(c => c.controlId === actControlId);

        // Determine Label
        let currentLabel = actValue;
        if (actControlSetting) {
            if (actControlType === 'SW') {
                if (String(actControlSetting.on?.code) === actValue) currentLabel = actControlSetting.on?.value || 'ON';
                else if (String(actControlSetting.off?.code) === actValue) currentLabel = actControlSetting.off?.value || 'OFF';
            } else if (actControlType === 'DD') {
                const item = actControlSetting.items?.find((i: any) => String(i.code) === actValue);
                if (item) currentLabel = item.value;
            }
        }

        if (editingActionId !== null) {
            // Update existing
            setActions(actions.map(a => a.id === editingActionId ? {
                ...a,
                gatewayId: actSelectedGatewayId,
                nodeId: actSelectedNodeId,
                controlId: actControlId,
                controlName: ctrl?.controlName || '',
                value: actValue,
                valueLabel: currentLabel,
                delaySec: actDelay
            } : a));
            setEditingActionId(null);
        } else {
            // Add new
            const newAct: SimpleAction = {
                id: Date.now(),
                gatewayId: actSelectedGatewayId,
                nodeId: actSelectedNodeId,
                controlId: actControlId,
                controlName: ctrl?.controlName || '',
                value: actValue,
                valueLabel: currentLabel,
                delaySec: actDelay
            };
            setActions([...actions, newAct]);
        }


        // Reset inputs
        setActValue('');
        setActDelay(0);
        setActControlId(''); // Reset control selection

        // For editing, we definitely clear everything to return to "neutral" state
        if (editingActionId !== null) {
            setActSelectedNodeId('');
            setActSelectedGatewayId('');
            setEditingActionId(null);
        }
        // For Add, we also reset control. Gateway/Node can stay for convenience,
        // but if user says "initialization" is wrong, maybe they want full reset?
        // Let's reset Control ID which is the main "Input" for this row.
        // The previous code already did setActControlId('').
        // I will double check if Select inputs need clearing.
        // Assuming actControlId clearing is sufficient to hide the ActValue input (since it gets disabled/reset).
    };

    const handleEditAction = (action: SimpleAction) => {
        // Populate form
        // Since we use useMemo, setting IDs is enough to trigger list generation on next render.
        setActSelectedGatewayId(action.gatewayId);
        setActSelectedNodeId(action.nodeId);
        setActControlId(action.controlId);
        setActValue(action.value);
        setActDelay(action.delaySec);
        setEditingActionId(action.id);
    };

    const handleRemoveAction = (id: number) => {
        setActions(actions.filter(a => a.id !== id));
        if (editingActionId === id) {
            setEditingActionId(null);
            setActControlId('');
            setActValue('');
        }
    };


    const handleDelete = async () => {
        if (!automation?.autoId) return;

        const result = await Swal.fire({
            text: "삭제하시겠습니까?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "삭제",
            cancelButtonText: "취소"
        });

        if (result.isConfirmed) {
            try {
                await deleteAutomation(String(automation.autoId));
                Swal.fire({ text: '삭제되었습니다.', icon: 'success' });
                if (refetch) refetch();
                handleClose();
            } catch (error) {
                console.error(error);
                Swal.fire({ text: '삭제 실패', icon: 'error' });
            }
        }
    };


    // --- Save Logic ---
    const handleSave = async () => {
        if (!autoName) {
            Swal.fire({ text: '자동화 규칙 명칭을 입력해주세요.', icon: 'warning' });
            return;
        }
        if (conditions.length === 0) {
            Swal.fire({ text: '최소 하나 이상의 조건이 필요합니다.', icon: 'warning' });
            return;
        }
        if (actions.length === 0) {
            Swal.fire({ text: '최소 하나 이상의 제어 동작이 필요합니다.', icon: 'warning' });
            return;
        }

        // Construct JSONs
        // Condition: Group AND of all items
        const conditionJsonObj: AutomationCondition = {
            type: 'GROUP',
            operator: 'AND',
            children: conditions.map(c => {
                const s = sensors.find(s => s.sensorId === c.sensorId);
                return {
                    type: 'ITEM',
                    sensor_id: c.sensorId,
                    sensor_name: c.sensorName,
                    gw_id: selectedGatewayId,
                    node_id: s?.nodeId,
                    operator: c.operator,
                    value: c.value
                } as any;
            })
        };

        const actionJsonObj: AutomationAction[] = actions.map(a => {
            return {
                control_id: a.controlId,
                control_name: a.controlName,
                gw_id: a.gatewayId,
                node_id: a.nodeId,
                value: a.value,
                value_label: a.valueLabel,
                delay_sec: a.delaySec
            } as any;
        });

        const payload: EqpAutomation = {
            companyId: currentUser?.companyId || 0, // Fallback
            autoName,
            isActive,
            description,
            conditionJson: JSON.stringify(conditionJsonObj),
            actionJson: JSON.stringify(actionJsonObj)
        };

        try {
            if (automation?.autoId) {
                await updateAutomation(automation.autoId, payload);
            } else {
                await createAutomation(payload);
            }

            Swal.fire({ text: '저장되었습니다.', icon: 'success' });
            if (refetch) refetch();
            handleClose();
        } catch (e) {
            console.error(e);
            Swal.fire({ text: '저장 실패', icon: 'error' });
        }
    };


    if (!show) return null;

    return (
        <Modal show={show} onHide={handleClose} size='xl' centered contentClassName='border border-gray-600'>
            <Modal.Header closeButton>
                <Modal.Title className='d-flex align-items-center'>
                    <KTIcon iconName='technology-4' className='bg-light-primary text-primary fs-2qx p-1 me-2' />
                    자동제어 설정 {automation?.autoId ? '(수정)' : '(신규)'}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body className='p-0'>
                <div className="d-flex flex-column flex-lg-row">
                    {/* Left Sidebar for Steps */}
                    <div className="flex-column flex-lg-row-auto w-lg-250px w-xl-350px mb-10 mb-lg-0 p-5">
                        <div className="card card-flush shadow-sm">
                            <div className="card-body px-8 py-8">
                                <div className="stepper stepper-pills stepper-column d-flex flex-column flex-grow-1">
                                    {/* Step 1 */}
                                    <div className={`stepper-item ${step === 1 ? 'current' : 'completed'} mb-5`} onClick={() => setStep(1)} style={{ cursor: 'pointer' }}>
                                        <div className="stepper-wrapper">
                                            <div className="stepper-icon w-40px h-40px">
                                                <i className="stepper-check fas fa-check"></i>
                                                <span className="stepper-number">1</span>
                                            </div>
                                            <div className="stepper-label">
                                                <h3 className="stepper-title">센서 조건 설정</h3>
                                                <div className="stepper-desc">작동 조건 및 임계치 정의</div>
                                            </div>
                                        </div>
                                        <div className="stepper-line h-40px"></div>
                                    </div>
                                    {/* Step 2 */}
                                    <div className={`stepper-item ${step === 2 ? 'current' : ''} mb-5`} onClick={() => setStep(2)} style={{ cursor: 'pointer' }}>
                                        <div className="stepper-wrapper">
                                            <div className="stepper-icon w-40px h-40px">
                                                <i className="stepper-check fas fa-check"></i>
                                                <span className="stepper-number">2</span>
                                            </div>
                                            <div className="stepper-label">
                                                <h3 className="stepper-title">제어 동작 설정</h3>
                                                <div className="stepper-desc">실행할 제어 및 지연시간</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="separator my-10"></div>

                                {/* Base Info Input in Sidebar */}
                                <div className="mb-5">
                                    <label className="form-label fs-7 fw-bold text-gray-700 required">규칙 명칭</label>
                                    <input type="text" className="form-control form-control-sm" value={autoName} onChange={(e) => setAutoName(e.target.value)} placeholder="예: 야간 조명 자동화" />
                                </div>
                                <div className="mb-5">
                                    <label className="form-label fs-7 fw-bold text-gray-700">설명</label>
                                    <textarea className="form-control form-control-sm" rows={3} value={description} onChange={(e) => setDescription(e.target.value)}></textarea>
                                </div>
                                <div className="mb-5 d-flex justify-content-between align-items-center">
                                    <label className="form-check form-switch form-check-custom form-check-solid">
                                        <input className="form-check-input" type="checkbox" checked={isActive === 'Y'} onChange={(e) => setIsActive(e.target.checked ? 'Y' : 'N')} />
                                        <span className="form-check-label fw-bold text-gray-700">활성화 여부</span>
                                    </label>
                                    {automation?.autoId && (
                                        <button className="btn btn-sm btn-light-danger" onClick={handleDelete}>
                                            <KTIcon iconName='trash' className='fs-3 me-1' /> 삭제
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Content Area */}
                    <div className="flex-lg-row-fluid ms-lg-7 ms-xl-0 p-5">

                        {step === 1 && (
                            <div className="card shadow-sm">
                                <div className="card-header">
                                    <h3 className="card-title"> Step 1. 센서 조건 설정</h3>
                                </div>
                                <div className="card-body">
                                    <div className="row g-3 mb-5">
                                        <div className="col-md-6">
                                            <label className="form-label fs-7 fw-bold text-gray-700 required">대상 Gateway</label>
                                            <select className="form-select form-select-sm" value={selectedGatewayId} onChange={(e) => {
                                                setSelectedGatewayId(e.target.value)
                                                setSelectedNodeId('')
                                                setSelectedSensorId('')
                                            }}>
                                                <option value="">Gateway 선택</option>
                                                {gateways.map(g => (
                                                    <option key={g.gwId} value={g.gwId}>{g.gwName}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fs-7 fw-bold text-gray-700">대상 설비</label>
                                            <select className="form-select form-select-sm" value={selectedNodeId} onChange={(e) => {
                                                setSelectedNodeId(e.target.value)
                                                setSelectedSensorId('')
                                            }} disabled={!selectedGatewayId}>
                                                <option value="">선택</option>
                                                {nodes.map(n => (
                                                    <option key={n.nodeId} value={n.nodeId}>{n.nodeName}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="separator separator-dashed my-5"></div>

                                    <div className="row g-3 align-items-end">
                                        <div className="col-md-3">
                                            <label className="form-label fs-7 fw-bold text-gray-700 required">센서 선택</label>
                                            <select className="form-select form-select-sm" value={selectedSensorId} onChange={(e) => setSelectedSensorId(e.target.value)} disabled={!selectedNodeId}>
                                                <option value="">센서 선택</option>
                                                {filteredSensors.map(s => (
                                                    <option key={s.sensorId} value={s.sensorId}>{s.sensorName}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label fs-7 fw-bold text-gray-700">임계치 불러오기</label>
                                            <select className="form-select form-select-sm" value={selectedThresholdId} onChange={(e) => setSelectedThresholdId(e.target.value)} disabled={!selectedSensorId}>
                                                <option value="">직접 입력</option>
                                                {availableThresholds.map(t => (
                                                    <option key={t.thresholdId} value={t.thresholdId}>{t.thresholdName} ({t.valMin})</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-2">
                                            <label className="form-label fs-7 fw-bold text-gray-700">비교 연산</label>
                                            <select className="form-select form-select-sm" value={condOperator} onChange={(e) => setCondOperator(e.target.value as any)} disabled={!!selectedThresholdId}>
                                                <option value=">">초과 {'>'}</option>
                                                <option value="<">미만 {'<'}</option>
                                                <option value="=">일치 {'='}</option>
                                                <option value="!=">불일치 {'!='}</option>
                                            </select>
                                        </div>
                                        <div className="col-md-2">
                                            <label className="form-label fs-7 fw-bold text-gray-700">비교값</label>
                                            <input type="number" className="form-control form-control-sm" value={condValue} onChange={(e) => setCondValue(e.target.value)} disabled={!!selectedThresholdId} placeholder="Value" />
                                        </div>
                                        <div className="col-md-2 text-end">
                                            <button className={`btn btn-sm ${editingConditionId ? 'btn-primary' : 'btn-light-primary'}`} onClick={handleAddCondition}>
                                                <KTIcon iconName={editingConditionId ? 'save-2' : 'plus'} className='fs-3' /> {editingConditionId ? '저장' : '추가'}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-8">
                                        <h5 className="fw-bold mb-3">설정된 조건 목록 (AND 조건)</h5>
                                        <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                            <KTTable>
                                                <thead className="sticky-top bg-light">
                                                    <tr className="fw-bold text-muted bg-light text-center border-bottom-2 border-gray-300">
                                                        <th className="min-w-100px ps-4">센서명</th>
                                                        <th className="min-w-100px">연산자</th>
                                                        <th className="min-w-100px">값</th>
                                                        <th className="min-w-100px text-end pe-4">관리</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="text-gray-600 text-center fw-bold">
                                                    {conditions.length === 0 ? (
                                                        <tr><td colSpan={4} className="text-center text-gray-400 py-5">추가된 조건이 없습니다.</td></tr>
                                                    ) : (
                                                        conditions.map(c => (
                                                            <tr key={c.id}>
                                                                <td className="ps-4 text-dark fw-bold">{c.sensorName}</td>
                                                                <td className="text-gray-600 fw-bold">{c.operator}</td>
                                                                <td className="text-info fw-bold">{c.value}</td>
                                                                <td className="text-end pe-4">
                                                                    <button className="btn btn-icon btn-light-primary btn-sm me-1" onClick={() => handleEditCondition(c)}>
                                                                        <KTIcon iconName='pencil' className='fs-3' />
                                                                    </button>
                                                                    <button className="btn btn-icon btn-bg-light btn-active-color-danger btn-sm" onClick={() => handleRemoveCondition(c.id)}>
                                                                        <KTIcon iconName='trash' className='fs-3' />
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </KTTable>
                                        </div>
                                    </div>
                                </div>
                                <div className="card-footer d-flex justify-content-end">
                                    <button className="btn btn-primary btn-sm" onClick={() => {
                                        if (conditions.length === 0) {
                                            Swal.fire({ text: '최소 하나 이상의 조건이 필요합니다.', icon: 'warning' });
                                            return;
                                        }
                                        setStep(2);
                                    }}>
                                        다음 단계 <KTIcon iconName='arrow-right' className='fs-3 ms-1' />
                                    </button>
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="card shadow-sm">
                                <div className="card-header">
                                    <h3 className="card-title"> Step 2. 제어 동작 설정</h3>
                                </div>
                                <div className="card-body">
                                    <div className="row g-3 mb-5">
                                        <div className="col-md-6">
                                            <label className="form-label fs-7 fw-bold text-gray-700 required">대상 Gateway</label>
                                            <select className="form-select form-select-sm" value={actSelectedGatewayId} onChange={(e) => {
                                                setActSelectedGatewayId(e.target.value)
                                                setActSelectedNodeId('')
                                                setActControlId('')
                                            }}>
                                                <option value="">Gateway 선택</option>
                                                {gateways.map(g => (
                                                    <option key={g.gwId} value={g.gwId}>{g.gwName}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fs-7 fw-bold text-gray-700 required">대상 설비</label>
                                            <select className="form-select form-select-sm" value={actSelectedNodeId} onChange={(e) => {
                                                setActSelectedNodeId(e.target.value)
                                                setActControlId('')
                                            }} disabled={!actSelectedGatewayId}>
                                                <option value="">설비 선택 (제어 가능 항목만 표시)</option>
                                                {actNodes.map(n => (
                                                    <option key={n.nodeId} value={n.nodeId}>{n.nodeName}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="separator separator-dashed my-5"></div>

                                    <div className="row g-3 align-items-end">
                                        <div className="col-md-4">
                                            <label className="form-label fs-7 fw-bold text-gray-700 required">제어 항목</label>
                                            <select className="form-select form-select-sm" value={actControlId} onChange={(e) => setActControlId(e.target.value)} disabled={!actSelectedNodeId}>
                                                <option value="">제어 대상 선택</option>
                                                {actControls.map(c => (
                                                    <option key={c.controlId} value={c.controlId}>{c.controlName} ({c.controlType})</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label fs-7 fw-bold text-gray-700 required">제어값</label>
                                            {actControlType === 'SW' ? (
                                                <select className="form-select form-select-sm" value={actValue} onChange={(e) => setActValue(e.target.value)} disabled={!actControlId}>
                                                    <option value="">선택</option>
                                                    {actControlSetting?.on && <option value={actControlSetting.on.code}>{actControlSetting.on.value || 'ON'}</option>}
                                                    {actControlSetting?.off && <option value={actControlSetting.off.code}>{actControlSetting.off.value || 'OFF'}</option>}
                                                </select>
                                            ) : actControlType === 'DD' ? (
                                                <select className="form-select form-select-sm" value={actValue} onChange={(e) => setActValue(e.target.value)} disabled={!actControlId}>
                                                    <option value="">선택</option>
                                                    {actControlSetting?.items?.map((item: any, idx: number) => (
                                                        <option key={idx} value={item.code}>{item.value}</option>
                                                    ))}
                                                </select>
                                            ) : actControlType === 'SL' ? (
                                                <div className="d-flex align-items-center">
                                                    <input
                                                        type="range"
                                                        className="form-range form-range-sm me-2"
                                                        min={actControlSetting?.min || 0}
                                                        max={actControlSetting?.max || 100}
                                                        value={Number(actValue) || 0}
                                                        onChange={(e) => setActValue(e.target.value)}
                                                        disabled={!actControlId}
                                                    />
                                                    <input
                                                        type="number"
                                                        className="form-control form-control-sm w-70px"
                                                        value={actValue}
                                                        onChange={(e) => setActValue(e.target.value)}
                                                        disabled={!actControlId}
                                                    />
                                                </div>
                                            ) : (
                                                <input type="text" className="form-control form-control-sm" placeholder="On/Off or Value" value={actValue} onChange={(e) => setActValue(e.target.value)} disabled={!actControlId} />
                                            )}
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label fs-7 fw-bold text-gray-700">실행 지연</label>
                                            <div className="input-group input-group-sm">
                                                <input type="number" className="form-control" placeholder="0" value={actDelay} onChange={(e) => setActDelay(Number(e.target.value))} />
                                                <span className="input-group-text">초 후</span>
                                            </div>
                                        </div>
                                        <div className="col-md-2 text-end">
                                            <button className={`btn btn-sm ${editingActionId ? 'btn-primary' : 'btn-light-primary'}`} onClick={handleAddAction}>
                                                <KTIcon iconName={editingActionId ? 'save-2' : 'plus'} className='fs-3' /> {editingActionId ? '저장' : '추가'}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-8">
                                        <h5 className="fw-bold mb-3">설정된 동작 목록 (순차 실행)</h5>
                                        <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                            <KTTable>
                                                <thead className="sticky-top bg-light">
                                                    <tr className="fw-bold text-muted bg-light text-center border-bottom-2 border-gray-300">
                                                        <th className="min-w-100px ps-4">제어명</th>
                                                        <th className="min-w-100px">값</th>
                                                        <th className="min-w-100px">지연 시간</th>
                                                        <th className="min-w-100px pe-4">관리</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="text-gray-600 text-center fw-bold">
                                                    {actions.length === 0 ? (
                                                        <tr><td colSpan={4} className="text-center text-gray-400 py-5">추가된 동작이 없습니다.</td></tr>
                                                    ) : (
                                                        actions.map(a => (
                                                            <tr key={a.id}>
                                                                <td className="text-start ps-4 text-dark fw-bold">{a.controlName}</td>
                                                                <td className="text-primary fw-bold">{a.valueLabel || a.value}</td>
                                                                <td className="text-gray-600">{a.delaySec > 0 ? `${a.delaySec}초 후 실행` : '즉시 실행'}</td>
                                                                <td className="text-end pe-4">
                                                                    <button className="btn btn-icon btn-light-primary btn-sm me-1" onClick={() => handleEditAction(a)}>
                                                                        <KTIcon iconName='pencil' className='fs-3' />
                                                                    </button>
                                                                    <button className="btn btn-icon btn-bg-light btn-active-color-danger btn-sm" onClick={() => handleRemoveAction(a.id)}>
                                                                        <KTIcon iconName='trash' className='fs-3' />
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </KTTable>
                                        </div>
                                    </div>
                                </div>
                                <div className="card-footer d-flex justify-content-between">
                                    <button className="btn btn-light btn-sm" onClick={() => setStep(1)}>
                                        <KTIcon iconName='arrow-left' className='fs-3 me-1' /> 이전 단계
                                    </button>
                                    <button className="btn btn-primary btn-sm" onClick={handleSave}>
                                        <KTIcon iconName='save-2' className='fs-3 me-1' /> 저장
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </Modal.Body>
        </Modal>
    );
};

export { AutoControlModal };
