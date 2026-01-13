import { FC, useEffect, useState } from 'react';
import { Modal } from 'react-bootstrap';
import Swal from 'sweetalert2';
import { EqpControl } from '../eqp/map/core/_models';
import axios from 'axios';

type Props = {
    show: boolean;
    handleClose: () => void;
    control: EqpControl | null;
    onSuccess?: () => void;
};

const ControlModal: FC<Props> = ({ show, handleClose, control, onSuccess }) => {
    const [setting, setSetting] = useState<any>(null);
    const [value, setValue] = useState<string>(''); // For TX, SL, DD
    const [sliderValue, setSliderValue] = useState<number>(0);

    useEffect(() => {
        if (control && control.setting) {
            try {
                const parsed = JSON.parse(control.setting);
                setSetting(parsed);
                // Initialize values if needed
                if (control.controlType === 'SL' && parsed.min !== undefined) {
                    setSliderValue(parsed.min);
                }
            } catch (e) {
                console.error("Failed to parse control setting", e);
                setSetting(null);
            }
        } else {
            setSetting(null);
        }
        setValue('');
    }, [control]);

    const handleCommand = async (code: string) => {
        if (!control) return;

        try {
            // Confirm Dialog
            const result = await Swal.fire({
                text: '제어 명령을 전송하시겠습니까?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '전송',
                cancelButtonText: '취소',
            });

            if (result.isConfirmed) {
                // Send Command
                // Assuming a backend endpoint exists for sending commands. 
                // Since it wasn't in _requests.ts, I'll use a direct axios call or a placeholder.
                // Or maybe updateControl is misused? Usually separate endpoint.
                // Pattern: POST /api/v1/eqp/control/{id}/command or similar.
                // I will assume a generic "control" endpoint or similar. 
                // Given user instructions, I'll create a likely endpoint.

                await axios.post(`${import.meta.env.VITE_APP_API_URL}/v1/eqp/control/command`, {
                    controlId: control.controlId,
                    value: code
                });

                Swal.fire({
                    text: '명령이 전송되었습니다.',
                    icon: 'success',
                    confirmButtonText: '확인',
                }).then(() => {
                    if (onSuccess) onSuccess();
                    handleClose();
                });
            }
        } catch (error) {
            console.error('Failed to send command:', error);
            Swal.fire({
                text: '명령 전송에 실패했습니다.',
                icon: 'error',
                confirmButtonText: '확인',
            });
        }
    };

    const onSendClick = () => {
        if (!control) return;
        if (control.controlType === 'SL') {
            handleCommand(String(sliderValue));
        } else {
            handleCommand(value);
        }
    };

    const renderControlUI = () => {
        if (!control || !setting) {
            if (control?.controlType === 'TX') {
                return (
                    <div className="d-flex gap-2">
                        <input
                            type="text"
                            className="form-control"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            placeholder="명령어 입력"
                        />
                    </div>
                );
            }
            return <div className="text-gray-500">설정 정보가 없습니다.</div>;
        }

        switch (control.controlType) {
            case 'SW':
                return (
                    <div className="d-flex justify-content-center gap-4">
                        {setting.on && (
                            <button className="btn btn-sm btn-success w-100px" onClick={() => handleCommand(setting.on.code)}>
                                {setting.on.value || 'ON'}
                            </button>
                        )}
                        {setting.off && (
                            <button className="btn btn-sm btn-danger w-100px" onClick={() => handleCommand(setting.off.code)}>
                                {setting.off.value || 'OFF'}
                            </button>
                        )}
                    </div>
                );
            case 'DD':
                return (
                    <div className="d-flex gap-2">
                        <select className="form-select form-select-sm" value={value} onChange={(e) => setValue(e.target.value)}>
                            <option value="">선택하세요</option>
                            {setting.items && setting.items.map((item: any, index: number) => (
                                <option key={index} value={item.code}>{item.value}</option>
                            ))}
                        </select>
                    </div>
                );
            case 'SL':
                return (
                    <div className="d-flex flex-column gap-2">
                        <div className="d-flex justify-content-between text-gray-600">
                            <span>{setting.min}</span>
                            <span>{sliderValue}</span>
                            <span>{setting.max}</span>
                        </div>
                        <input
                            type="range"
                            className="form-range form-range-sm"
                            min={setting.min}
                            max={setting.max}
                            value={sliderValue}
                            onChange={(e) => setSliderValue(Number(e.target.value))}
                        />
                    </div>
                );
            case 'TX':
                return (
                    <div className="d-flex gap-2">
                        <input
                            type="text"
                            className="form-control"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            placeholder="명령어 입력"
                        />
                    </div>
                );
            default:
                return <div>지원하지 않는 제어 타입입니다. ({control.controlType})</div>;
        }
    };

    if (!control) return null;

    return (
        <Modal show={show} onHide={handleClose} centered>
            <Modal.Header closeButton>
                <Modal.Title>제어 명령 ({control.controlName})</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className="py-2">
                    {renderControlUI()}
                </div>
            </Modal.Body>
            <Modal.Footer>
                {control.controlType !== 'SW' && (
                    <button
                        type='button'
                        className='btn btn-sm btn-primary'
                        onClick={onSendClick}
                        disabled={control.controlType !== 'SL' && !value}
                    >
                        전송
                    </button>
                )}
                <button type='button' className='btn btn-sm btn-light' onClick={handleClose}>
                    닫기
                </button>
            </Modal.Footer>
        </Modal>
    );
};

export { ControlModal };
