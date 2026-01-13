import { FC, useEffect, useRef, useState } from 'react';
import { Modal } from 'react-bootstrap';
import Swal from 'sweetalert2';
import { KTIcon } from '../../../_metronic/helpers';
import { EqpNode, EqpSensor } from '../eqp/map/core/_models';
import { updateNode } from '../eqp/map/core/_requests';
import { useAuth } from '../../modules/auth';
import { getCodes } from '../sys/code/core/_requests';
import { Code } from '../sys/code/core/_models';
import { SensorChart } from '../components/SensorChart';

type Props = {
    show: boolean;
    handleClose: () => void;
    node: EqpNode | null;
    onSuccess?: () => void;
};


const getDisplayValue = (sensor: EqpSensor): string => {
    let valStr = sensor.val?.val;
    if (valStr === undefined || valStr === null) return '-';

    // Normalize value based on type for comparison (e.g. 0.0 -> 0 for Integer)
    if (sensor.valueType?.toLowerCase() === 'integer') {
        const num = parseFloat(valStr);
        if (!isNaN(num)) {
            valStr = Math.floor(num).toString();
        }
    }

    // 1. Check Control Setting Mapping
    if (sensor.controls && sensor.controls.length > 0) {
        const control = sensor.controls[0];
        if (control.setting) {
            try {
                const settings = JSON.parse(control.setting);

                if (control.controlType === 'SW') {
                    if (settings.on && String(settings.on.code) === valStr) {
                        return settings.on.value;
                    }
                    if (settings.off && String(settings.off.code) === valStr) {
                        return settings.off.value;
                    }
                } else if (settings.items && Array.isArray(settings.items)) {
                    const matchedItem = settings.items.find((item: any) => String(item.code) === valStr);
                    if (matchedItem) return matchedItem.value;
                }
            } catch (e) {
                // Ignore JSON error
            }

            const pairs = control.setting.split(/[,;]/);
            for (const pair of pairs) {
                const separatorIndex = pair.search(/[:=]/);
                if (separatorIndex > -1) {
                    const code = pair.substring(0, separatorIndex).trim();
                    const label = pair.substring(separatorIndex + 1).trim();
                    if (code === valStr) {
                        return label;
                    }
                }
            }
        }
    }

    // 2. Format based on Value Type
    if (sensor.valueType === 'float') {
        const num = parseFloat(valStr);
        if (!isNaN(num)) {
            return num.toFixed(sensor.fpoint ?? 2);
        }
    } else if (sensor.valueType === 'integer') {
        const num = parseInt(valStr);
        if (!isNaN(num)) return num.toString();
    } else if (sensor.valueType === 'boolean') {
        return (valStr === '1' || valStr.toLowerCase() === 'true') ? 'True' : 'False';
    }

    return valStr;
};

const NodeModal: FC<Props> = ({ show, handleClose, node, onSuccess }) => {
    const { currentUser } = useAuth();

    // Editable Fields
    const [nodeName, setNodeName] = useState('');
    const [manufacturerName, setManufacturerName] = useState('');
    const [modelName, setModelName] = useState('');
    const [modelNo, setModelNo] = useState('');

    const [codeMap, setCodeMap] = useState<{ [key: string]: string }>({});

    useEffect(() => {
        if (node) {
            setNodeName(node.nodeName || '');
            setManufacturerName(node.manufacturerName || '');
            setModelName(node.modelName || '');
            setModelNo(node.modelNo || '');

            const fetchCodes = async () => {
                try {
                    const newCodeMap: { [key: string]: string } = {};

                    // Fetch NET_TYPE codes
                    const netTypes = await getCodes('grpCode=FACILITY&parentCode=NET_TYPE');
                    netTypes.forEach((code: Code) => {
                        newCodeMap[code.code] = code.codeNameKo;
                    });

                    // Fetch SubType if netType exists
                    if (node.netType) {
                        const subTypes = await getCodes(`grpCode=FACILITY&parentCode=${node.netType}`);
                        subTypes.forEach((code: Code) => {
                            newCodeMap[code.code] = code.codeNameKo;
                        });
                    }

                    setCodeMap(prev => ({ ...prev, ...newCodeMap }));
                } catch (error) {
                    console.error("Failed to fetch codes", error);
                }
            };
            fetchCodes();
        }
    }, [node]);

    const rtimeSensors = node?.sensors?.filter(s => s.sensorType === 'RTIME') || [];
    const staticSensors = node?.sensors?.filter(s => s.sensorType !== 'RTIME') || [];

    if (!node) return null;

    const handleSave = async () => {
        if (!node.nodeId) return;
        try {
            await updateNode({
                ...node,
                nodeName,
                manufacturerName,
                modelName,
                modelNo
            });

            Swal.fire({
                text: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인',
            }).then(() => {
                if (onSuccess) onSuccess();
                handleClose();
            });
        } catch (error) {
            console.error('Failed to update node:', error);
            Swal.fire({
                text: '정보 수정에 실패했습니다.',
                icon: 'error',
                confirmButtonText: '확인',
            });
        }
    };

    const isManager = currentUser?.userRole === 'MANAGER';

    return (
        <Modal show={show} onHide={handleClose} size='lg' centered>
            <Modal.Header closeButton>
                <Modal.Title>설비 상세 정보</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Node Basic Info */}
                <div className='mb-5'>

                    <div className='row mb-2 d-flex align-items-center'>
                        <div className="col-lg-2">
                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">제조사</label>
                        </div>
                        <div className='col-lg-4 fv-row'>
                            {isManager ? (
                                <input
                                    type='text'
                                    className='form-control form-control-sm'
                                    value={nodeName}
                                    onChange={(e) => setNodeName(e.target.value)}
                                />
                            ) : (
                                <div className='form-control form-control-sm form-control-solid'>{nodeName || '-'}</div>
                            )}
                        </div>
                        <div className="col-lg-2">
                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">제조사</label>
                        </div>
                        <div className='col-lg-4 fv-row'>
                            {isManager ? (
                                <input
                                    type='text'
                                    className='form-control form-control-sm'
                                    value={modelName}
                                    onChange={(e) => setModelName(e.target.value)}
                                />
                            ) : (
                                <div className='form-control form-control-sm form-control-solid'>{modelName || '-'}</div>
                            )}
                        </div>
                    </div>

                    <div className='row mb-2 d-flex align-items-center'>
                        <div className="col-lg-2">
                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">모델명</label>
                        </div>
                        <div className='col-lg-4 fv-row'>
                            {isManager ? (
                                <input
                                    type='text'
                                    className='form-control form-control-sm'
                                    value={modelName}
                                    onChange={(e) => setModelName(e.target.value)}
                                />
                            ) : (
                                <div className='form-control form-control-sm form-control-solid'>{modelName || '-'}</div>
                            )}
                        </div>
                        <div className="col-lg-2">
                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">모델번호</label>
                        </div>
                        <div className='col-lg-4 fv-row'>
                            {isManager ? (
                                <input
                                    type='text'
                                    className='form-control form-control-sm'
                                    value={modelNo}
                                    onChange={(e) => setModelNo(e.target.value)}
                                />
                            ) : (
                                <div className='form-control form-control-sm form-control-solid'>{modelNo || '-'}</div>
                            )}
                        </div>
                    </div>

                    {/* Communication Info - Conditionally Rendered */}
                    {node.netType && (
                        <div className='row'>
                            <div className='col-md-12 fv-row'>
                                <label className='col-form-label fs-7 text-gray-600 fw-semibold pb-1'>통신 방식</label>
                                <div className='d-flex gap-3'>
                                    <span className='badge badge-light-primary fs-6'>
                                        {codeMap[node.netType] || node.netType}
                                    </span>
                                    {node.subType && (
                                        <span className='badge badge-light-success fs-6'>
                                            {codeMap[node.subType] || node.subType}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}


                    <div className='d-flex justify-content-end'>
                        {isManager && (
                            <button type='button' className='btn btn-sm btn-primary' onClick={handleSave}>
                                저장
                            </button>
                        )}
                    </div>

                </div>

                {/* Sensors Section - Conditionally Rendered */}
                {node.sensors && node.sensors.length > 0 && (
                    <div className='mb-5'>
                        {/* Chart only if RTIME sensors exist */}
                        {rtimeSensors.length > 0 && (
                            <>
                                <h3 className='d-flex align-items-center fw-bolder text-dark fs-7 mb-5'>
                                    <KTIcon iconName='chart-line' className='text-primary fs-2 me-2' />센서 정보 (최근 1일)
                                </h3>
                                <div className='row g-5'>
                                    {rtimeSensors.map((sensor) => (
                                        <div className='col-md-6' key={sensor.sensorId}>
                                            <SensorChart sensor={sensor} height={150} />
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Static Sensors */}
                {staticSensors.length > 0 && (
                    <div className='mb-15'>
                        <h3 className='d-flex align-items-center fw-bolder text-dark fs-7 mb-5'>
                            <KTIcon iconName='element-11' className='text-primary fs-2 me-2' />센서 정보 (상태/설정)
                        </h3>
                        <div className='row g-5'>
                            {staticSensors.map((sensor) => (
                                <div className='col-md-3' key={sensor.sensorId}>
                                    <div className='card card-bordered h-100'>
                                        <div className='card-header min-h-auto py-2 px-3 border-0'>
                                            <h3 className='card-title fw-bold text-gray-800 fs-7 m-0'>
                                                {sensor.sensorName}
                                            </h3>
                                        </div>
                                        <div className='card-body p-3 d-flex align-items-center justify-content-center flex-column'>
                                            <span className='fs-2qx fw-bold text-dark'>
                                                {getDisplayValue(sensor)}
                                                {sensor.unit && <span className='fs-4 text-gray-400 ms-1'>{sensor.unit}</span>}
                                            </span>
                                            <span className='text-gray-400 fs-8 mt-1'>{sensor.sensorId}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Control Info Section - Conditionally Rendered */}
                {/* {node.controls && node.controls.length > 0 && (
                    <>
                        <div className='separator my-10'></div>
                        <div className='mb-7'>
                            <h3 className='fw-bolder text-dark mb-5'>제어 정보</h3>
                            <div className='table-responsive'>
                                <table className='table table-row-dashed table-row-gray-300 align-middle gs-0 gy-4'>
                                    <thead>
                                        <tr className='fw-bold text-muted'>
                                            <th className='min-w-150px'>Control Name</th>
                                            <th className='min-w-100px'>Type</th>
                                            <th className='min-w-100px'>Direct Control</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {node.controls.map((ctrl, index) => (
                                            <tr key={index}>
                                                <td className='fw-bold text-dark'>{ctrl.controlName}</td>
                                                <td>{ctrl.controlType}</td>
                                                <td>
                                                    <button className='btn btn-sm btn-light-primary'>
                                                        제어
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )} */}
            </Modal.Body>
            <Modal.Footer>
                <button type='button' className='btn btn-sm btn-light' onClick={handleClose}>
                    닫기
                </button>
            </Modal.Footer>
        </Modal>
    );
};



export { NodeModal };
