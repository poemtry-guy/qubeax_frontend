import { FC, useEffect, useState } from 'react';
import { Modal } from 'react-bootstrap';
import Swal from 'sweetalert2';
import { KTIcon } from '../../../_metronic/helpers';
import { EqpSensor } from '../eqp/map/core/_models';
import { updateSensor } from '../eqp/map/core/_requests';
import { useAuth } from '../../modules/auth';
import { SensorChart } from '../components/SensorChart';
import { ThresholdModal } from './ThresholdModal';

type Props = {
    show: boolean;
    handleClose: () => void;
    sensor: EqpSensor | null;
    onSuccess?: () => void;
};




const SensorModal: FC<Props> = ({ show, handleClose, sensor, onSuccess }) => {
    const { currentUser } = useAuth();

    // Editable Fields
    const [sensorName, setSensorName] = useState('');
    const [unit, setUnit] = useState('');
    const [chartParams, setChartParams] = useState({ dis: 'DAY', duration: 1, interval: 1 });
    const [showThreshold, setShowThreshold] = useState(false);

    useEffect(() => {
        if (sensor) {
            setSensorName(sensor.sensorName || '');
            setUnit(sensor.unit || '');
            // setChartParams({ dis: 'DAY', duration: 1, interval: 10 });
        }
    }, [sensor]);

    if (!sensor) return null;

    const handleSave = async () => {
        if (!sensor.sensorId) return;
        try {
            await updateSensor({
                ...sensor,
                sensorName,
                unit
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
            console.error('Failed to update sensor:', error);
            Swal.fire({
                text: '정보 수정에 실패했습니다.',
                icon: 'error',
                confirmButtonText: '확인',
            });
        }
    };

    const handlePeriodChange = (dis: string) => {
        let params = { dis: 'DAY', duration: 1, interval: 1 };
        switch (dis) {
            case 'DAY':
                params = { dis: 'DAY', duration: 1, interval: 1 };
                break;
            case 'WEEK':
                params = { dis: 'WEEK', duration: 1, interval: 1 };
                break;
            case 'MONTH':
                params = { dis: 'MONTH', duration: 1, interval: 10 };
                break;
        }
        setChartParams(params);
    };

    const handleThreshold = () => {
        setShowThreshold(true);
    }

    const isManager = currentUser?.userRole === 'MANAGER';

    return (
        <>
            <Modal show={show} onHide={handleClose} size='lg' centered contentClassName='border border-gray-600'>
                <Modal.Header closeButton>
                    <Modal.Title>센서 상세 정보</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {/* Sensor Basic Info */}
                    <div className='mb-10'>
                        <div className='row mb-5 align-items-center'>
                            <label className="col-lg-2 col-form-label fs-6 text-gray-600 fw-semibold">센서 타입</label>
                            <div className="col-lg-4">
                                <div className='form-control form-control-sm form-control-solid'>{sensor.sensorType || '-'}</div>
                            </div>
                        </div>

                        <div className='row mb-5 align-items-center'>
                            <div className="col-lg-2">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">센서명</label>
                            </div>
                            <div className="col-lg-4 fv-row">
                                {isManager ? (
                                    <input
                                        type='text'
                                        className='form-control form-control-sm'
                                        value={sensorName}
                                        onChange={(e) => setSensorName(e.target.value)}
                                    />
                                ) : (
                                    <div className='form-control form-control-sm form-control-solid'>{sensorName || '-'}</div>
                                )}
                            </div>
                            <div className="col-lg-2">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">단위</label>
                            </div>
                            <div className="col-lg-4 fv-row">
                                {isManager ? (
                                    <input
                                        type='text'
                                        className='form-control form-control-sm'
                                        value={unit}
                                        onChange={(e) => setUnit(e.target.value)}
                                    />
                                ) : (
                                    <div className='form-control form-control-sm form-control-solid'>{unit || '-'}</div>
                                )}
                            </div>
                        </div>

                        {isManager && (
                            <div className='d-flex justify-content-end gap-2'>
                                <button type='button' className='btn btn-sm btn-light-primary' onClick={handleThreshold}>
                                    임계치 설정
                                </button>
                                <button type='button' className='btn btn-sm btn-primary' onClick={handleSave}>
                                    저장
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Chart Section */}
                    <div className='mb-5'>
                        <div className="d-flex flex-stack align-items-center mb-2">
                            <h3 className='d-flex align-items-center fw-bolder text-dark fs-7 mb-5'>
                                <KTIcon iconName='chart-line' className='text-primary fs-2 me-2' />센서 로그 (최근 1일)
                            </h3>
                            <div className="d-flex align-items-center gap-2">
                                <button type="button" className={`btn btn-sm ${chartParams.dis === 'DAY' ? 'btn-light-primary' : 'btn-light'}`} onClick={() => handlePeriodChange('DAY')}>1일</button>
                                <button type="button" className={`btn btn-sm ${chartParams.dis === 'WEEK' ? 'btn-light-primary' : 'btn-light'}`} onClick={() => handlePeriodChange('WEEK')}>1주</button>
                                <button type="button" className={`btn btn-sm ${chartParams.dis === 'MONTH' ? 'btn-light-primary' : 'btn-light'}`} onClick={() => handlePeriodChange('MONTH')}>1개월</button>
                            </div>
                        </div>
                        <SensorChart sensor={sensor} title={false} height={300} dis={chartParams.dis} duration={chartParams.duration} interval={chartParams.interval} />
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <button type='button' className='btn btn-sm btn-light' onClick={handleClose}>
                        닫기
                    </button>
                </Modal.Footer>
            </Modal>
            <ThresholdModal show={showThreshold} handleClose={() => setShowThreshold(false)} sensor={sensor} />
        </>
    );
};

export { SensorModal };
