import React, { FC, useState, useEffect } from 'react'
import { KTIcon, KTCard, KTCardBody, KTCardHeader } from '../../../../_metronic/helpers'
import { EqpControl, EqpSensor } from '../../eqp/map/core/_models'
import { createControl, updateControl, deleteControl } from '../../eqp/map/core/_requests'
import Swal from 'sweetalert2'

interface Props {
    isShow: boolean
    itemToEdit?: EqpControl
    nodeId?: string
    selectedSensor?: EqpSensor
    onSuccess?: () => void
    onClose?: () => void
}

const ControlDrawer: FC<Props> = ({ isShow, itemToEdit, nodeId, selectedSensor, onSuccess, onClose }) => {
    const initialValues: EqpControl = {
        controlName: '',
        controlType: '',
        controlCommand: '',
        address: '',
        nodeId: nodeId,
        sensorId: selectedSensor?.sensorId,
        isActive: 'Y'
    }

    const [formValues, setFormValues] = useState<EqpControl>(initialValues)
    const [settingFields, setSettingFields] = useState<any>({})
    const [controlValue, setControlValue] = useState<any>('')
    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const isEditMode = Boolean(itemToEdit);

    useEffect(() => {
        if (isShow) {
            let data: EqpControl;
            if (isEditMode && itemToEdit) {
                data = itemToEdit;
            } else {
                data = { ...initialValues, nodeId: nodeId, sensorId: selectedSensor?.sensorId, address: selectedSensor?.address, controlName: (selectedSensor?.sensorName || '') + ' 제어' };
            }

            setFormValues(data);

            try {
                const parsedSettings = data.setting ? JSON.parse(data.setting) : null
                initializeSettings(data.controlType, parsedSettings)
            } catch (e) {
                console.error('Failed to parse settings JSON', e)
                initializeSettings(data.controlType)
            }

            setErrors({});
        }
    }, [isShow, isEditMode, itemToEdit, nodeId, selectedSensor]);

    useEffect(() => {
        if (isShow) {
            if (selectedSensor?.val?.val !== undefined && selectedSensor.val?.val !== null) {
                const sensorValue = selectedSensor.val.val
                switch (formValues.controlType) {
                    case 'SW':
                        try {
                            const settings = JSON.parse(formValues.setting || '{}')
                            if (settings.on && sensorValue === settings.on.code) {
                                setControlValue(true)
                            } else {
                                setControlValue(false)
                            }
                        } catch (e) {
                            console.error('Failed to parse settings for SW control type', e)
                            setControlValue(false)
                        }
                        break
                    case 'SL':
                    case 'DD':
                    case 'TX':
                    default:
                        setControlValue(sensorValue)
                        break
                }
            } else {
                try {
                    const settings = JSON.parse(formValues.setting || '{}')
                    switch (formValues.controlType) {
                        case 'SW':
                            setControlValue(false) // Default to OFF
                            break
                        case 'SL':
                            setControlValue(settings.min || 0) // Default to min value
                            break
                        case 'DD':
                            setControlValue(settings.items?.[0]?.code || '') // Default to first item
                            break
                        case 'TX':
                            setControlValue('') // Default to empty string
                            break
                        default:
                            setControlValue('')
                            break
                    }
                } catch (e) {
                    console.error('Failed to parse settings for control action', e)
                    setControlValue('')
                }
            }
        }
    }, [isShow, formValues.controlType, formValues.setting, selectedSensor])


    useEffect(() => {
        if (!isShow) return;

        let dataToSave = settingFields;
        if (formValues.controlType === 'DD') {
            dataToSave = { items: settingFields };
        }

        const newSettingString = JSON.stringify(dataToSave)
        if (newSettingString !== formValues.setting) {
            setFormValues((prev) => ({ ...prev, setting: newSettingString }))
        }
    }, [settingFields, formValues.controlType])

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormValues((prev) => {
            const newState = { ...prev, [name]: value }
            if (name === 'controlType') {
                initializeSettings(value)
                newState.setting = ''
            }
            return newState
        })
        if (errors[name]) {
            setErrors({ ...errors, [name]: '' })
        }
    }

    const handleSubmit = async () => {
        const newErrors: { [key: string]: string } = {}
        if (!formValues.controlName) newErrors.controlName = '제어명은 필수입니다.'
        if (!formValues.controlType) newErrors.controlType = '제어타입은 필수입니다.'
        if (!formValues.controlCommand) newErrors.controlCommand = '제어명령은 필수입니다.'
        if (!formValues.address) newErrors.address = '주소는 필수입니다.'

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }

        setLoading(true)
        try {
            if (isEditMode) {
                await updateControl(formValues)
            } else {
                await createControl(formValues)
            }
            setErrors({})
            await Swal.fire({
                text: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인'
            })
            if (onSuccess) onSuccess()
            if (onClose) onClose()
        } catch (error) {
            console.error(error)
            Swal.fire({
                text: `제어 ${isEditMode ? '수정' : '추가'}에 실패했습니다.`,
                icon: 'error',
                confirmButtonText: '확인'
            })
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async () => {
        if (!formValues.controlId) return

        const result = await Swal.fire({
            text: "관련데이터가 삭제됩니다. 삭제하시겠습니까?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "삭제",
            cancelButtonText: "취소"
        })

        if (result.isConfirmed) {
            setLoading(true)
            try {
                await deleteControl(formValues.controlId)
                await Swal.fire({
                    text: '삭제되었습니다.',
                    icon: 'success',
                    confirmButtonText: '확인'
                })
                if (onSuccess) onSuccess()
                if (onClose) onClose()
            } catch (error) {
                console.error(error)
                Swal.fire({
                    text: '삭제에 실패했습니다.',
                    icon: 'error',
                    confirmButtonText: '확인'
                })
            } finally {
                setLoading(false)
            }
        }
    }

    const initializeSettings = (type?: string, currentSettings?: any) => {
        switch (type) {
            case 'SW':
                setSettingFields(currentSettings || { on: { code: '1', value: '' }, off: { code: '0', value: '' } })
                break
            case 'SL':
                setSettingFields(currentSettings || { min: 0, max: 100 })
                break
            case 'DD':
                setSettingFields(currentSettings?.items && currentSettings.items.length > 0 ? currentSettings.items : [{ code: '', value: '' }])
                break
            default:
                setSettingFields({})
                break
        }
    }

    const handleSettingChange = (path: (string | number)[], value: any) => {
        setSettingFields((prev: any) => {
            const newSettings = JSON.parse(JSON.stringify(prev)) // Deep copy
            let current = newSettings
            for (let i = 0; i < path.length - 1; i++) {
                current = current[path[i]]
            }
            current[path[path.length - 1]] = value
            return newSettings
        })
    }

    const addDropdownItem = () => {
        setSettingFields((prev: any[]) => [...prev, { code: '', value: '' }])
    }

    const removeDropdownItem = (index: number) => {
        setSettingFields((prev: any[]) => prev.filter((_, i) => i !== index))
    }


    const renderSettingFields = () => {
        switch (formValues.controlType) {
            case 'SW':
                return (
                    <>
                        <div className="row g-2 mb-2">
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">ON 설정</label>
                            </div>
                            <div className="col-lg-3">
                                <input type="text" placeholder="Code" className={`form-control form-control-sm`} value={settingFields.on?.code || ''} onChange={(e) => handleSettingChange(['on', 'code'], e.target.value)} />
                            </div>
                            <div className="col-lg-5">
                                <input type="text" placeholder="Value" className={`form-control form-control-sm`} value={settingFields.on?.value || ''} onChange={(e) => handleSettingChange(['on', 'value'], e.target.value)} />
                            </div>
                        </div>
                        <div className="row g-2 mb-2">
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">OFF 설정</label>
                            </div>
                            <div className="col-lg-3">
                                <input type="text" placeholder="Code" className={`form-control form-control-sm`} value={settingFields.off?.code || ''} onChange={(e) => handleSettingChange(['off', 'code'], e.target.value)} />
                            </div>
                            <div className="col-lg-5">
                                <input type="text" placeholder="Value" className={`form-control form-control-sm`} value={settingFields.off?.value || ''} onChange={(e) => handleSettingChange(['off', 'value'], e.target.value)} />
                            </div>
                        </div>
                    </>
                )
            case 'SL':
                return (
                    <div className="row g-2 mb-2">
                        <div className="col-lg-4">
                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">범위 설정</label>
                        </div>
                        <div className="col-lg-3">
                            <input type="number" placeholder="Min" className={`form-control form-control-sm`} value={settingFields.min ?? ''} onChange={(e) => handleSettingChange(['min'], Number(e.target.value))} />
                        </div>
                        <div className="col-lg-4">
                            <input type="number" placeholder="Max" className={`form-control form-control-sm`} value={settingFields.max ?? ''} onChange={(e) => handleSettingChange(['max'], Number(e.target.value))} />
                        </div>
                    </div>
                )
            case 'DD':
                return (
                    <>
                        {Array.isArray(settingFields) &&
                            settingFields.map((item, index) => (
                                <div className="row g-2 mb-2" key={index}>
                                    <div className="col-lg-4">
                                        <label className="col-form-label fw-semibold fs-6 text-gray-600">항목 {index + 1}</label>
                                    </div>
                                    <div className="col-lg-2">
                                        <input type="text" placeholder="Code" className={`form-control form-control-sm`} value={item.code || ''} onChange={(e) => handleSettingChange([index, 'code'], e.target.value)} />
                                    </div>
                                    <div className="col-lg-4">
                                        <input type="text" placeholder="Value" className={`form-control form-control-sm`} value={item.value || ''} onChange={(e) => handleSettingChange([index, 'value'], e.target.value)} />
                                    </div>
                                    <div className="col-lg-2">
                                        {index == 0 && (
                                            <button type="button" className="btn btn-sm btn-icon btn-light-primary" onClick={addDropdownItem}>
                                                <KTIcon iconName="plus" className="fs-2" />
                                            </button>
                                        )}
                                        {index > 0 && (
                                            <button type="button" className="btn btn-sm btn-icon btn-light-danger" onClick={() => removeDropdownItem(index)} >
                                                <KTIcon iconName="trash" className="fs-2" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                    </>
                )
            case 'TX':
                return (
                    <div className="row mb-2">
                        <div className="col-lg-12">
                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">별도의 설정이 필요하지 않습니다.</label>
                        </div>
                    </div>
                )
            default:
                return null
        }
    }


    return (
        <>
            <div
                id='kt_control_drawer'
                className={`bg-white drawer drawer-end ${isShow ? 'drawer-on' : ''}`}
                style={{ zIndex: 108, position: 'fixed', top: 0, right: 0, width: '500px', height: '100%', display: isShow ? 'block' : 'none' }}
            >
                <KTCard className='shadow-none rounded-0 w-100'>
                    <KTCardHeader
                        text={isEditMode ? 'Control 수정' : 'Control 추가'}
                        className='w-100'
                        id='kt_control_drawer_header'
                        toolbar={
                            <button type='button' className='btn btn-sm btn-icon btn-active-light-primary me-n5' id='kt_control_drawer_close' onClick={() => onClose && onClose()}>
                                <KTIcon iconName='cross' className='fs-1' />
                            </button>
                        }
                    />
                    <KTCardBody className='position-relative' scroll={true} height={800}>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">제어명</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='controlName' className={`form-control form-control-sm ${errors.controlName ? 'is-invalid' : ''}`} value={formValues.controlName || ''} onChange={handleChange} />
                                {errors.controlName && <div className='fv-plugins-message-container invalid-feedback'>{errors.controlName}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">제어 타입</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select name='controlType' className={`form-select form-select-sm ${errors.controlType ? 'is-invalid' : ''}`} value={formValues.controlType || ''} onChange={handleChange}>
                                    <option value=''>선택</option>
                                    <option value='SW'>스위치</option>
                                    <option value='SL'>슬라이드</option>
                                    <option value='TX'>텍스트</option>
                                    <option value='DD'>드롭다운</option>
                                </select>
                                {errors.controlType && <div className='fv-plugins-message-container invalid-feedback'>{errors.controlType}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">제어 명령</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='controlCommand' className={`form-control form-control-sm ${errors.controlCommand ? 'is-invalid' : ''}`} value={formValues.controlCommand || ''} onChange={handleChange} />
                                {errors.controlCommand && <div className='fv-plugins-message-container invalid-feedback'>{errors.controlCommand}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">주소</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='address' className={`form-control form-control-sm ${errors.address ? 'is-invalid' : ''}`} value={formValues.address || ''} onChange={handleChange} />
                                {errors.address && <div className='fv-plugins-message-container invalid-feedback'>{errors.address}</div>}
                            </div>
                        </div>

                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">활성화 여부</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div className="form-check form-check-custom form-check-solid">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="isActive"
                                        checked={formValues.isActive === 'Y'}
                                        onChange={(e) => setFormValues({ ...formValues, isActive: e.target.checked ? 'Y' : 'N' })}
                                    />
                                    <label className="form-check-label text-gray-600">
                                        사용
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className='separator separator-dotted separator-content border-dark my-8'><span className="fw-semibold fs-6 w-125px">제어코드 정보</span></div>

                        {renderSettingFields()}

                    </KTCardBody>
                    <div className='card-footer py-5 text-center' id='kt_control_drawer_footer'>
                        <button className='btn btn-sm btn-primary' onClick={handleSubmit} disabled={loading}>
                            {loading ? '저장중...' : '저장'}
                        </button>
                        {isEditMode && (
                            <button className='btn btn-sm btn-danger ms-2' onClick={handleDelete} disabled={loading}>
                                삭제
                            </button>
                        )}
                    </div>
                </KTCard>
            </div>
            {isShow && <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0, 0, 0, 0.4)', zIndex: 107 }} onClick={onClose}></div>}
        </>
    )
}

export { ControlDrawer }
