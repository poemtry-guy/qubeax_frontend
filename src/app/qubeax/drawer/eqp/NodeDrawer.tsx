import React, { FC, useState, useEffect } from 'react'
import { KTIcon, KTCard, KTCardBody, KTCardHeader } from '../../../../_metronic/helpers'
import { EqpNode } from '../../eqp/map/core/_models'
import { createNode, updateNode, deleteNode } from '../../eqp/map/core/_requests'
import { getCodes } from '../../sys/code/core/_requests'
import { Code } from '../../sys/code/core/_models'
import Swal from 'sweetalert2'

interface Props {
    isShow: boolean
    itemToEdit?: EqpNode
    gwId?: string
    parentNodeId?: string
    onSuccess?: () => void
    onClose?: () => void
}

const NodeDrawer: FC<Props> = ({ isShow, itemToEdit, gwId, parentNodeId, onSuccess, onClose }) => {
    const initialValues: EqpNode = {
        nodeName: '',
        nodeType: '',
        gwId: gwId,
        parentNodeId: parentNodeId
    }

    const [formValues, setFormValues] = useState<EqpNode>(initialValues)
    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const [pluginFile, setPluginFile] = useState<File | null>(null)
    const isEditMode = Boolean(itemToEdit);


    const [nodeTypes, setNodeTypes] = useState<Code[]>([])
    const [netTypes, setNetTypes] = useState<Code[]>([])
    const [subTypes, setSubTypes] = useState<Code[]>([])
    const [codeCache, setCodeCache] = useState<{ [key: string]: Code[] }>({});

    const getCachedCodes = async (parentCode: string) => {
        if (codeCache[parentCode]) {
            return codeCache[parentCode];
        }
        try {
            const data = await getCodes(`grpCode=FACILITY&parentCode=${parentCode}`);
            setCodeCache(prev => ({ ...prev, [parentCode]: data }));
            return data;
        } catch (error) {
            console.error(`Failed to fetch codes for ${parentCode}`, error);
            return [];
        }
    };

    useEffect(() => {
        if (isShow) {
            if (isEditMode && itemToEdit) {
                setFormValues(itemToEdit);
            } else {
                setFormValues({ ...initialValues, gwId: gwId });
            }
            setPluginFile(null);
            setErrors({});

        }
    }, [isShow, isEditMode, itemToEdit, gwId]);

    useEffect(() => {
        const fetchInitialCodes = async () => {
            const fetchedNodeTypes = await getCachedCodes('NODE_TYPE');
            setNodeTypes(fetchedNodeTypes);
            const fetchedNetTypes = await getCachedCodes('NET_TYPE');
            setNetTypes(fetchedNetTypes);
        }
        fetchInitialCodes()
    }, [])

    useEffect(() => {
        const fetchSubTypes = async () => {
            if (formValues.netType) {
                const fetchedSubTypes = await getCachedCodes(formValues.netType);
                setSubTypes(fetchedSubTypes);
            } else {
                setSubTypes([]);
            }
        };
        fetchSubTypes();
    }, [formValues.netType]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target
        setFormValues({ ...formValues, [name]: value })
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setPluginFile(e.target.files[0]);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            setPluginFile(e.dataTransfer.files[0]);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };


    const handleSubmit = async () => {
        const newErrors: { [key: string]: string } = {}
        if (!formValues.nodeName) newErrors.nodeName = '노드명은 필수입니다.'
        if (!formValues.nodeType) newErrors.nodeType = '노드타입은 필수입니다.'

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }

        setLoading(true)
        try {
            const formData = new FormData();
            Object.keys(formValues).forEach(key => {
                const value = formValues[key as keyof EqpNode];
                if (value !== null && value !== undefined) {
                    formData.append(key, String(value));
                }
            });

            if (pluginFile) {
                formData.append('pluginFile', pluginFile);
            }

            if (isEditMode) {
                await updateNode(formData)
            } else {
                await createNode(formData)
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
                text: `노드 ${isEditMode ? '수정' : '추가'}에 실패했습니다.`,
                icon: 'error',
                confirmButtonText: '확인'
            })
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async () => {
        if (!formValues.nodeId) return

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
                await deleteNode(formValues.nodeId)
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

    return (
        <>
            <div
                id='kt_node_drawer'
                className={`bg-white drawer drawer-end ${isShow ? 'drawer-on' : ''}`}
                style={{ zIndex: 107, position: 'fixed', top: 0, right: 0, width: '500px', height: '100%', display: isShow ? 'block' : 'none' }}
            >
                <div className='card shadow-none rounded-0 w-100'>
                    <div className='card-header' id='kt_node_drawer_header'>
                        <h3 className='card-title fw-bolder text-gray-900'>{isEditMode ? 'Node 수정' : 'Node 추가'}</h3>
                        <div className='card-toolbar'>
                            <button
                                type='button'
                                className='btn btn-sm btn-icon btn-active-light-primary me-n5'
                                id='kt_node_drawer_close'
                                onClick={() => onClose && onClose()}
                            >
                                <KTIcon iconName='cross' className='fs-1' />
                            </button>
                        </div>
                    </div>
                    <div className='card-body position-relative hover-scroll-overlay-y' style={{ height: 'calc(100vh - 120px)' }}>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">노드 타입</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <select
                                    name='nodeType'
                                    className={`form-select form-select-sm ${errors.nodeType ? 'is-invalid' : ''}`}
                                    value={formValues.nodeType || ''}
                                    onChange={handleChange}
                                >
                                    <option value=''>선택</option>
                                    {nodeTypes.map((type) => (
                                        <option key={type.code} value={type.code}>
                                            {type.codeNameKo}
                                        </option>
                                    ))}
                                </select>
                                {errors.nodeType && <div className='fv-plugins-message-container invalid-feedback'>{errors.nodeType}</div>}
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label required fs-6 text-gray-600 fw-semibold">노드명</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='nodeName' className={`form-control form-control-sm ${errors.nodeName ? 'is-invalid' : ''}`} value={formValues.nodeName || ''} onChange={handleChange} />
                                {errors.nodeName && <div className='fv-plugins-message-container invalid-feedback'>{errors.nodeName}</div>}
                            </div>
                        </div>
                        {formValues.nodeType && (
                            <>
                                <div className='separator separator-dotted separator-content border-dark my-8'><span className="fw-semibold fs-6 w-125px">접속정보</span></div>
                                <div className='row mb-2 d-flex align-items-center'>
                                    <div className="col-lg-4">
                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold">네트워크 타입</label>
                                    </div>
                                    <div className='col-lg-8 fv-row'>
                                        <select
                                            name='netType'
                                            className='form-select form-select-sm'
                                            value={formValues.netType || ''}
                                            onChange={handleChange}
                                        >
                                            <option value=''>선택</option>
                                            {netTypes.map((type) => (
                                                <option key={type.code} value={type.code}>
                                                    {type.codeNameKo}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className='row mb-2 d-flex align-items-center'>
                                    <div className="col-lg-4">
                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold">통신방식</label>
                                    </div>
                                    <div className='col-lg-8 fv-row'>
                                        <select
                                            name='subType'
                                            className='form-select form-select-sm'
                                            value={formValues.subType || ''}
                                            onChange={handleChange}
                                            disabled={!formValues.netType}
                                        >
                                            <option value=''>선택</option>
                                            {subTypes.map((type) => (
                                                <option key={type.code} value={type.code}>
                                                    {type.codeNameKo}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {formValues.subType && (
                                    <>
                                        {(formValues.netType === 'NT_TCP' || formValues.netType === 'NT_UDP') && (
                                            <>
                                                <div className='row mb-2 d-flex align-items-center'>
                                                    <div className='col-lg-8 fv-row'>
                                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">IP 주소</label>
                                                        <input type='text' name='ipAddr' className='form-control form-control-sm' value={formValues.ipAddr || ''} onChange={handleChange} />
                                                    </div>
                                                    <div className='col-lg-4 fv-row'>
                                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">포트번호</label>
                                                        <input type='number' name='port' className='form-control form-control-sm' value={formValues.port || ''} onChange={handleChange} />
                                                    </div>
                                                </div>
                                            </>
                                        )}

                                        {formValues.netType === 'NT_UART' && (
                                            <>
                                                <div className='row mb-2 d-flex align-items-center'>
                                                    <div className="col-lg-4">
                                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold">Serial 포트</label>
                                                    </div>
                                                    <div className='col-lg-8 fv-row'>
                                                        <input type='text' name='serialPort' className='form-control form-control-sm' value={formValues.serialPort || ''} onChange={handleChange} />
                                                    </div>
                                                </div>
                                                <div className='row mb-2 d-flex align-items-center'>
                                                    <div className='col-lg-6 fv-row'>
                                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">Baudrate</label>
                                                        <select name='baudRate' className='form-select form-select-sm' value={formValues.baudRate || ''} onChange={handleChange}>
                                                            <option value={4800}>4800</option>
                                                            <option value={7200}>7200</option>
                                                            <option value={9600}>9600</option>
                                                            <option value={19200}>19200</option>
                                                            <option value={38400}>38400</option>
                                                            <option value={56000}>56000</option>
                                                            <option value={57600}>57600</option>
                                                            <option value={115200}>115200</option>
                                                        </select>
                                                    </div>
                                                    <div className='col-lg-6 fv-row'>
                                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">Databits</label>
                                                        <select name='dataBits' className='form-select form-select-sm' value={formValues.dataBits || ''} onChange={handleChange}>
                                                            <option value={4}>4</option>
                                                            <option value={5}>5</option>
                                                            <option value={6}>6</option>
                                                            <option value={7}>7</option>
                                                            <option value={8}>8</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                <div className='row mb-2 d-flex align-items-center'>
                                                    <div className='col-lg-6 fv-row'>
                                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">Parity</label>
                                                        <select name='parity' className='form-select form-select-sm' value={formValues.parity || ''} onChange={handleChange}>
                                                            <option value={'N'}>None</option>
                                                            <option value={'O'}>Odd</option>
                                                            <option value={'E'}>Even</option>
                                                            <option value={'M'}>Mark</option>
                                                            <option value={'S'}>Space</option>
                                                        </select>
                                                    </div>
                                                    <div className='col-lg-6 fv-row'>
                                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">Stopbits</label>
                                                        <select name='stopBits' className='form-select form-select-sm' value={formValues.stopBits || ''} onChange={handleChange}>
                                                            <option value={1}>1</option>
                                                            <option value={1.5}>1.5</option>
                                                            <option value={2}>2</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                {(formValues.subType === 'UART_MB485' || formValues.subType === 'UART_485') && (
                                                    <div className='row mb-2 d-flex align-items-center'>
                                                        <div className='col-lg-6 fv-row'>
                                                            <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">Slave ID</label>
                                                            <input type='number' name='slaveId' className='form-control form-control-sm' value={formValues.slaveId || ''} onChange={handleChange} />
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        <div className='row mb-2 d-flex align-items-center'>
                                            <div className='col-lg-6 fv-row'>
                                                <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">통신 Timeout(ms)</label>
                                                <input type='number' name='commTimeout' className='form-control form-control-sm' value={formValues.commTimeout || ''} onChange={handleChange} />
                                            </div>
                                            <div className='col-lg-6 fv-row'>
                                                <label className="col-form-label fs-6 text-gray-600 fw-semibold py-1">수집 주기(ms)</label>
                                                <input type='number' name='collectInterval' className='form-control form-control-sm' value={formValues.collectInterval || ''} onChange={handleChange} />
                                            </div>
                                        </div>

                                    </>
                                )}
                            </>
                        )}

                        <div className='separator separator-dotted separator-content border-dark my-8'><span className="fw-semibold fs-6 w-125px">부가정보</span></div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">제조사</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='manufacturerName' className='form-control form-control-sm' value={formValues.manufacturerName || ''} onChange={handleChange} />
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">모델명</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='modelName' className='form-control form-control-sm' value={formValues.modelName || ''} onChange={handleChange} />
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">모델번호</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <input type='text' name='modelNo' className='form-control form-control-sm' value={formValues.modelNo || ''} onChange={handleChange} />
                            </div>
                        </div>
                        <div className='row mb-2 d-flex align-items-center'>
                            <div className="col-lg-4">
                                <label className="col-form-label fs-6 text-gray-600 fw-semibold">Plugin File</label>
                            </div>
                            <div className='col-lg-8 fv-row'>
                                <div
                                    className='dropzone d-flex align-items-center justify-content-center bg-light-primary border-dashed border-primary rounded p-5'
                                    style={{ cursor: 'pointer' }}
                                    onDrop={handleDrop}
                                    onDragOver={handleDragOver}
                                    onClick={() => document.getElementById('pluginFile')?.click()}
                                >
                                    <input
                                        type='file'
                                        id='pluginFile'
                                        style={{ display: 'none' }}
                                        onChange={handleFileChange}
                                    />
                                    {pluginFile ? (
                                        <div className="d-flex align-items-center">
                                            <KTIcon iconName='file' className='fs-2x text-primary me-3' />
                                            <span className="text-gray-800 fw-bold">{pluginFile.name}</span>
                                        </div>
                                    ) : (
                                        <div className='text-center'>
                                            <KTIcon iconName='file-up' className='fs-3x text-primary' />
                                            <div className='mt-2'>
                                                <span className='fs-7 fw-bold text-gray-600'>Drop files here or click to upload.</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className='card-footer py-5 text-center' id='kt_node_drawer_footer'>
                        <button className='btn btn-sm btn-primary' onClick={handleSubmit} disabled={loading}>
                            {loading ? '저장중...' : '저장'}
                        </button>
                        {isEditMode && (
                            <button className='btn btn-sm btn-danger ms-2' onClick={handleDelete} disabled={loading}>
                                삭제
                            </button>
                        )}
                    </div>
                </div>
            </div>
            {isShow && <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0, 0, 0, 0.4)', zIndex: 106 }} onClick={onClose}></div>}
        </>
    )
}

export { NodeDrawer }