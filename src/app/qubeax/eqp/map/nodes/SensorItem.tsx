import React, { memo } from 'react';
import { EqpSensor, EqpControl } from '../core/_models';
import { KTIcon } from '../../../../../_metronic/helpers';
import { useSensorStore } from '../../../stores/useSensorStore';
import { useAuth } from '../../../../modules/auth';

interface SensorItemProps {
    sensor: EqpSensor;
    onSensorClick?: (sensor: EqpSensor) => void;
    onControlAdd?: (sensor: EqpSensor) => void;
    onControlEdit?: (control: EqpControl) => void;
}

const SensorItem = ({ sensor, onSensorClick, onControlAdd, onControlEdit }: SensorItemProps) => {
    const { currentUser } = useAuth();
    const liveValue = useSensorStore((state) => state.sensorValues[sensor.sensorId!]);
    const displayValue = liveValue !== undefined ? liveValue : (sensor.val?.val || '-');
    const isAdmin = currentUser?.userRole === 'ADMIN';

    return (
        <div className="row align-items-center mb-1 gx-2">
            <div className="col-md-5 d-flex align-items-center">
                <span className="bullet bullet-dot bg-success me-2"></span>
                <span className="fs-7 fw-semibold text-gray-800 cursor-pointer hover-primary" onClick={() => onSensorClick && onSensorClick(sensor)} >
                    {sensor.sensorName}
                </span>
            </div>
            <div className="col-md-4 fs-7 fw-semibold text-white text-end bg-dark border-white min-w-80px">{displayValue}</div>
            <span className="col-md-2 fs-8 fw-semibold text-gray-700">{sensor.unit || ''}</span>
            <div className="col-md-1 fs-8 fw-semibold text-gray-700 text-end">
                {isAdmin && sensor.sensorType === 'STATUS_SN' && (
                    <>
                        {sensor.controls && sensor.controls.length > 0 ? (
                            <a href="#" className='' onClick={(e) => { e.preventDefault(); onControlEdit && onControlEdit(sensor.controls![0]); }}>
                                <KTIcon iconName='setting-2' className='fs-5 text-primary' />
                            </a>
                        ) : (
                            <a href="#" className='' onClick={(e) => { e.preventDefault(); onControlAdd && onControlAdd(sensor); }}>
                                <KTIcon iconName='plus' className='fs-5 text-primary' />
                            </a>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default memo(SensorItem);
