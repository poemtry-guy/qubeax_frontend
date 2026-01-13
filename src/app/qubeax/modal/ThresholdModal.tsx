import { FC, useState, useEffect } from 'react';
import { Modal } from 'react-bootstrap';
import Swal from 'sweetalert2';
import { KTIcon, KTTable } from '../../../_metronic/helpers';
import { EqpSensor, EqpSensorThreshold, EqpSensorThresholdQueryResponse } from '../eqp/map/core/_models';
import { createThreshold, deleteThreshold, getThresholds, updateThreshold } from '../eqp/map/core/_requests';
import { useAuth } from '../../modules/auth';

type Props = {
    show: boolean;
    handleClose: () => void;
    sensor: EqpSensor | undefined;
};

const ThresholdModal: FC<Props> = ({ show, handleClose, sensor }) => {
    const { currentUser } = useAuth();
    const [thresholds, setThresholds] = useState<EqpSensorThreshold[]>([]);

    // Form state
    const [thresholdName, setThresholdName] = useState('');
    const [ruleType, setRuleType] = useState('OVER');
    const [valMin, setValMin] = useState<number | ''>('');
    const [valMax, setValMax] = useState<number | ''>('');
    const [changeRate, setChangeRate] = useState<number | ''>('');
    const [paramLevel, setParamLevel] = useState('INFO');
    const [message, setMessage] = useState('');

    const [editingId, setEditingId] = useState<number | null>(null);

    const fetchThresholds = async () => {
        if (!sensor) return;
        try {
            const response = await getThresholds(`sensorId=${sensor.sensorId}&size=100`);
            setThresholds(response.content);
        } catch (error) {
            console.error("Failed to fetch thresholds", error);
        }
    };

    const resetForm = () => {
        setRuleType('OVER');
        setValMin('');
        setValMax('');
        setChangeRate('');
        setParamLevel('INFO');
        setMessage('');
        setEditingId(null);
    }

    useEffect(() => {
        if (show && sensor?.sensorId) {
            fetchThresholds();
            resetForm();
        }
    }, [show, sensor?.sensorId]);

    // Auto-update name only when creating new rule
    useEffect(() => {
        if (sensor?.sensorName && !editingId) {
            setThresholdName(`${sensor.sensorName} 임계치 (${ruleType})`);
        }
    }, [ruleType, sensor?.sensorName, editingId]);

    const handleEdit = (threshold: EqpSensorThreshold) => {
        setEditingId(threshold.thresholdId || null);
        setThresholdName(threshold.thresholdName || '');
        setRuleType(threshold.ruleType || 'OVER');
        setValMin(threshold.valMin !== undefined ? threshold.valMin : '');
        setValMax(threshold.valMax !== undefined ? threshold.valMax : '');
        setChangeRate(threshold.changeRate !== undefined ? threshold.changeRate : '');
        setParamLevel(threshold.paramLevel || 'INFO');
        setMessage(threshold.message || '');
    };

    const validateForm = (): boolean => {
        if (!thresholdName.trim()) {
            Swal.fire({ text: '임계치 명칭을 입력해주세요.', icon: 'warning', confirmButtonText: '확인' });
            return false;
        }

        if (ruleType === 'OVER' || ruleType === 'UNDER' || ruleType === 'EQUAL') {
            if (valMin === '') {
                Swal.fire({ text: '최소값을 입력해주세요.', icon: 'warning', confirmButtonText: '확인' });
                return false;
            }
        } else if (ruleType === 'BETWEEN') {
            if (valMin === '' || valMax === '') {
                Swal.fire({ text: '최소값과 최대값을 모두 입력해주세요.', icon: 'warning', confirmButtonText: '확인' });
                return false;
            }
            if (Number(valMin) >= Number(valMax)) {
                Swal.fire({ text: '최소값은 최대값보다 작아야 합니다.', icon: 'warning', confirmButtonText: '확인' });
                return false;
            }
        } else if (ruleType === 'CHANGE_RATE') {
            if (changeRate === '') {
                Swal.fire({ text: '변화율을 입력해주세요.', icon: 'warning', confirmButtonText: '확인' });
                return false;
            }
        }

        // Duplicate Check (exclude current editing item)
        const isDuplicate = thresholds.some(t => t.ruleType === ruleType && t.paramLevel === paramLevel && t.thresholdId !== editingId);
        if (isDuplicate) {
            Swal.fire({ text: '이미 동일한 규칙과 레벨의 임계치가 존재합니다.', icon: 'warning', confirmButtonText: '확인' });
            return false;
        }

        return true;
    };

    const handleSave = async () => {
        if (!sensor?.sensorId) return;

        if (!validateForm()) return;

        const thresholdData: EqpSensorThreshold = {
            sensorId: sensor.sensorId,
            thresholdName: thresholdName,
            ruleType: ruleType,
            valMin: valMin === '' ? undefined : Number(valMin),
            valMax: valMax === '' ? undefined : Number(valMax),
            changeRate: changeRate === '' ? undefined : Number(changeRate),
            paramLevel: paramLevel,
            message: message,
            enable: 'Y'
        };

        try {
            if (editingId) {
                await updateThreshold({ ...thresholdData, thresholdId: editingId });
            } else {
                await createThreshold(thresholdData);
            }

            Swal.fire({
                text: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인',
            });
            fetchThresholds();
            resetForm();

        } catch (error) {
            console.error('Failed to save threshold:', error);
            Swal.fire({
                text: '임계치 저장에 실패했습니다.',
                icon: 'error',
                confirmButtonText: '확인',
            });
        }
    };


    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            text: "정말로 삭제하시겠습니까?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "삭제",
            cancelButtonText: "취소"
        });

        if (result.isConfirmed) {
            try {
                await deleteThreshold(id);
                fetchThresholds();
            } catch (error) {
                console.error('Failed to delete threshold:', error);
                Swal.fire({
                    text: '삭제에 실패했습니다.',
                    icon: 'error',
                    confirmButtonText: '확인',
                });
            }
        }
    };

    if (!show) return null;

    return (
        <Modal show={show} onHide={handleClose} size='xl' centered contentClassName='border border-gray-600'>
            <Modal.Header closeButton>
                <Modal.Title className='d-flex align-items-center'>
                    <KTIcon iconName='chart-line-up' className='bg-light-primary text-primary fs-2qx p-1 me-2' />
                    임계치 설정 {sensor?.sensorName}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Input Section */}
                <div className='card mb-5 mb-xl-8 shadow-sm'>
                    <div className='card-body py-3'>
                        <div className="row g-3">
                            <div className="col-md-3">
                                <label className="form-label fs-7 fw-bold text-gray-700 required">명칭</label>
                                <input type="text" className="form-control form-control-sm" placeholder="임계치 명칭" value={thresholdName} onChange={(e) => setThresholdName(e.target.value)} />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label fs-7 fw-bold text-gray-700 required">규칙 유형</label>
                                <select className="form-select form-select-sm" value={ruleType} onChange={(e) => setRuleType(e.target.value)}>
                                    <option value="OVER">초과 (Over)</option>
                                    <option value="UNDER">미만 (Under)</option>
                                    <option value="BETWEEN">범위 (Between)</option>
                                    <option value="EQUAL">일치 (Equal)</option>
                                    <option value="CHANGE_RATE">변화 (Change)</option>
                                </select>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label fs-7 fw-bold text-gray-700">알람 레벨</label>
                                <select className="form-select form-select-sm" value={paramLevel} onChange={(e) => setParamLevel(e.target.value)}>
                                    <option value="INFO">Info</option>
                                    <option value="WARN">Warn</option>
                                    <option value="ERROR">Error</option>
                                    <option value="CRITICAL">Critical</option>
                                </select>
                            </div>
                            <div className="col-md-3 d-flex align-items-end justify-content-end">
                            </div>

                            {/* Conditional Inputs based on Rule Type */}
                            <div className="col-md-3">
                                <label className="form-label fs-7 fw-bold text-gray-700">최소값</label>
                                <input type="number" className="form-control form-control-sm" placeholder="Min" value={valMin} onChange={(e) => setValMin(Number(e.target.value))} disabled={ruleType === 'CHANGE_RATE'} />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label fs-7 fw-bold text-gray-700">최대값</label>
                                <input type="number" className="form-control form-control-sm" placeholder="Max" value={valMax} onChange={(e) => setValMax(Number(e.target.value))} disabled={ruleType !== 'BETWEEN'} />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label fs-7 fw-bold text-gray-700">변화율</label>
                                <input type="number" className="form-control form-control-sm" placeholder="%" value={changeRate} onChange={(e) => setChangeRate(Number(e.target.value))} disabled={ruleType !== 'CHANGE_RATE'} />
                            </div>
                            <div className="col-md-9">
                                <label className="form-label fs-7 fw-bold text-gray-700">알람 메시지</label>
                                <input type="text" className="form-control form-control-sm" placeholder="알람 발생 시 메시지" value={message} onChange={(e) => setMessage(e.target.value)} />
                            </div>
                            <div className="col-md-3 d-flex align-items-end justify-content-end">
                                {currentUser?.userRole === 'MANAGER' || currentUser?.userRole === 'ADMIN' && (
                                    <button className="btn btn-sm btn-primary " onClick={handleSave}>
                                        <KTIcon iconName='save-2' className='fs-2' /> 저장
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* List Section */}
                <div className='mt-5'>
                    <h3 className='fw-bolder text-dark fs-7 mb-5'>
                        설정된 임계치 목록
                        <span className="badge badge-circle badge-secondary ms-2">{thresholds.length}</span>
                    </h3>
                    <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        <KTTable>
                            <thead className="sticky-top bg-light">
                                <tr className='text-center fw-bold fs-7 text-gray-800 border-bottom-2 border-gray-300'>
                                    <th className='min-w-100px'>명칭</th>
                                    <th className='min-w-80px'>유형</th>
                                    <th className='min-w-80px'>조건</th>
                                    <th className='min-w-60px'>레벨</th>
                                    <th className='min-w-150px'>메시지</th>
                                    <th className='min-w-100px'>동작</th>
                                </tr>
                            </thead>
                            <tbody className="text-gray-600 text-center fw-bold">
                                {thresholds.map((t, index) => (
                                    <tr key={index}>
                                        <td>{t.thresholdName}</td>
                                        <td>{t.ruleType}</td>
                                        <td>
                                            {t.ruleType === 'BETWEEN' ? `${t.valMin} ~ ${t.valMax}` :
                                                t.ruleType === 'CHANGE_RATE' ? `${t.changeRate}%` :
                                                    t.ruleType === 'EQUAL' ? `= ${t.valMin}` :
                                                        t.ruleType === 'OVER' ? `> ${t.valMin}` :
                                                            `< ${t.valMin}`}
                                        </td>
                                        <td>
                                            <span className={`badge badge-light-${t.paramLevel === 'INFO' ? 'info' : t.paramLevel === 'WARN' ? 'warning' : 'danger'}`}>
                                                {t.paramLevel}
                                            </span>
                                        </td>
                                        <td className="text-start">{t.message}</td>
                                        <td>
                                            {currentUser?.userRole === 'MANAGER' || currentUser?.userRole === 'ADMIN' && (
                                                <>
                                                    <button className="btn btn-icon btn-sm btn-light-primary me-2" onClick={() => handleEdit(t)}>
                                                        <KTIcon iconName='pencil' className='fs-3' />
                                                    </button>
                                                    <button className="btn btn-icon btn-sm btn-light-danger" onClick={() => t.thresholdId && handleDelete(t.thresholdId)}>
                                                        <KTIcon iconName='trash' className='fs-3' />
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {thresholds.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="text-center py-5 text-muted">
                                            설정된 임계치가 없습니다.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </KTTable>
                    </div>
                </div>
            </Modal.Body>
            <Modal.Footer>
                <button type='button' className='btn btn-sm btn-light' onClick={handleClose}>
                    닫기
                </button>
            </Modal.Footer>
        </Modal>
    );
};

export { ThresholdModal };
