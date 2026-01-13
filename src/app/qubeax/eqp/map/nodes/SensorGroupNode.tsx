import React, { memo, useState } from 'react';
import { Handle, Position } from 'reactflow';
import { EqpSensor, EqpControl } from '../core/_models';
import { KTIcon } from '../../../../../_metronic/helpers';
import SensorItem from './SensorItem';
import { ControlModal } from '../../../modal/ControlModal';

interface SensorGroupNodeProps {
    data: {
        nodeId: string;
        sensors?: EqpSensor[];
        controls?: EqpControl[];
        onSensorClick?: (sensor: EqpSensor) => void;
        onControlAdd?: (sensor: EqpSensor) => void;
        onControlEdit?: (control: EqpControl) => void;
    }
}

const SensorGroupNode = ({ data }: SensorGroupNodeProps) => {
    const [selectedControl, setSelectedControl] = useState<EqpControl | null>(null);

    return (
        <div className="card shadow-sm min-w-300px border border-dashed border-gray-500 bg-light-primary">
            <div className="card-header min-h-30px px-3 pt-1 pb-0">
                <h3 className="card-title fs-7 fw-bolder text-gray-800">센서정보</h3>
            </div>
            <div className="card-body px-4 py-2">
                {data.sensors && data.sensors.length > 0 && (
                    <div className="mb-2">
                        {data.sensors.map((sensor, index) => (
                            <SensorItem
                                key={sensor.sensorId || index}
                                sensor={sensor}
                                onSensorClick={data.onSensorClick}
                                onControlAdd={data.onControlAdd}
                                onControlEdit={data.onControlEdit}
                            />
                        ))}
                    </div>
                )}
                {data.controls && data.controls.length > 0 && (
                    <div>
                        <div className="separator separator-dotted separator-content mt-5 mb-3"><span className="fw-semibold text-gray-600 fs-8 w-100px">제어</span></div>
                        {data.controls.map((control, index) => (
                            <div key={index} className="d-flex align-items-center mb-1">
                                <span className="bullet bullet-dot bg-warning me-2"></span>
                                <span
                                    className="fs-8 text-gray-800 cursor-pointer hover-primary"
                                    onClick={() => setSelectedControl(control)}
                                >
                                    {control.controlName}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
                {(!data.sensors?.length && !data.controls?.length) && (
                    <div className="fs-8 text-gray-500 text-center">No items</div>
                )}
            </div>
            <Handle type="target" position={Position.Left} />
            {selectedControl && (
                <ControlModal
                    show={true}
                    handleClose={() => setSelectedControl(null)}
                    control={selectedControl}
                />
            )}
        </div>
    );
};

export default memo(SensorGroupNode);
