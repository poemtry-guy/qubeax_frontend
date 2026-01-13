import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FC, useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { PageTitle, PageLink } from '../../../../_metronic/layout/core';
import { KTCard, KTCardBody, KTIcon } from '../../../../_metronic/helpers';
import { User, initialUser } from './core/_models';
import { getUserById, createUser, updateUser, deleteUser, requestTempPassword } from './core/_requests';
import Swal from 'sweetalert2';
import { useLayout } from '../../../../_metronic/layout/core'; // Import useLayout
import { useAuth } from '../../../../app/modules/auth'; // Import useAuth
import PasswordChangeModal from '../../modal/PasswordChangeModal'; // Import PasswordChangeModal
import CompanySelectModal from '../../modal/CompanySelectModal'; // Import CompanySelectModal
import { Company } from '../company/core/_models'; // Import Company model
import { getCompanyById as fetchCompanyById } from '../company/core/_requests'; // Import getCompanyById for fetching company name
import { getCodes } from '../code/core/_requests';

const UserDetailPage: FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();
    const { setPageContentClass } = useLayout(); // Use useLayout to get the setter
    const { currentUser } = useAuth(); // Get currentUser

    useEffect(() => {
        setPageContentClass('container'); // Set the class when component mounts
        return () => {
            setPageContentClass(''); // Clean up when component unmounts
        };
    }, [setPageContentClass]);

    const [formData, setFormData] = useState<User>(initialUser);
    const [passwordConfirm, setPasswordConfirm] = useState<string>(''); // State for password confirmation
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false); // State for password change modal
    const [showCompanySelectModal, setShowCompanySelectModal] = useState(false); // State for company select modal
    const [selectedCompanyName, setSelectedCompanyName] = useState<string>(''); // State to display selected company name

    const numericId = id ? parseInt(id, 10) : undefined;
    const isNew = !numericId || isNaN(numericId)
    const isCurrentUser = currentUser?.userId === formData.userId; // Determine if the user being edited is the current user

    const { data: userData, isLoading } = useQuery({
        queryKey: ['user', numericId],
        queryFn: () => (numericId ? getUserById(numericId) : Promise.resolve(undefined)),
        enabled: !!numericId && !isNaN(numericId),
    });

    const { data: rankCodes } = useQuery({
        queryKey: ['codes', 'rank'],
        queryFn: () => getCodes('parentGrpCode=SYSTEM&parentCode=USER_RANK')
    });

    const { data: positionCodes } = useQuery({
        queryKey: ['codes', 'position'],
        queryFn: () => getCodes('parentGrpCode=SYSTEM&parentCode=USER_POS')
    });

    useEffect(() => {
        if (isNew) {
            if (currentUser?.userRole !== 'ADMIN') {
                setFormData({ ...initialUser, companyId: currentUser?.companyId || 0 }); // Set companyId for non-ADMIN new users
                setSelectedCompanyName(currentUser?.companyName || ''); // Assuming currentUser has companyName
            } else {
                setFormData(initialUser);
                setSelectedCompanyName('');
            }
        } else if (userData) {
            setFormData(userData)
            if (userData.companyId) { // Fetch company name for existing user
                fetchCompanyById(userData.companyId).then(company => {
                    if (company) {
                        setSelectedCompanyName(company.companyName || '');
                    }
                }).catch(error => console.error("Failed to fetch company name", error));
            }
        }
    }, [isNew, userData, currentUser, fetchCompanyById]) // Added fetchCompanyById to dependencies

    const createMutation = useMutation({
        mutationFn: createUser,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            Swal.fire({
                title: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인',
            }).then(() => {
                navigate('/sys/user');
            });
        },
        onError: (error: any) => {
            const message = error.response?.data?.message || '저장 중 오류가 발생했습니다.';
            Swal.fire({
                title: '오류',
                text: message,
                icon: 'error',
                confirmButtonText: '확인',
            });
        },
    });

    const updateMutation = useMutation({
        mutationFn: updateUser,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            Swal.fire({
                title: '저장되었습니다.',
                icon: 'success',
                confirmButtonText: '확인',
            }).then(() => {
                navigate('/sys/user');
            });
        },
        onError: (error: any) => {
            const message = error.response?.data?.message || '수정 중 오류가 발생했습니다.';
            Swal.fire({
                title: '오류',
                text: message,
                icon: 'error',
                confirmButtonText: '확인',
            });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: deleteUser,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            Swal.fire({
                title: '삭제되었습니다.',
                icon: 'success',
                confirmButtonText: '확인',
            }).then(() => {
                navigate('/sys/user');
            });
        },
        onError: (error: any) => {
            const message = error.response?.data?.message || '삭제 중 오류가 발생했습니다.';
            Swal.fire({
                title: '오류',
                text: message,
                icon: 'error',
                confirmButtonText: '확인',
            });
        },
    });

    const requestTempPasswordMutation = useMutation({
        mutationFn: requestTempPassword,
        onSuccess: () => {
            Swal.fire({
                title: '임시 비밀번호가 발급되었습니다.',
                icon: 'success',
                confirmButtonText: '확인',
            });
        },
        onError: (error: any) => {
            const message = error.response?.data?.message || '임시 비밀번호 발급 중 오류가 발생했습니다.';
            Swal.fire({
                title: '오류',
                text: message,
                icon: 'error',
                confirmButtonText: '확인',
            });
        },
    });

    const validate = () => {
        const newErrors: { [key: string]: string } = {};

        if (!formData.companyId) newErrors.companyId = '회사 ID는 필수입니다.';

        if (!formData.loginId) {
            newErrors.loginId = '로그인 ID는 필수입니다.';
        } else if (formData.loginId.length < 6) {
            newErrors.loginId = '로그인 ID는 최소 6자리 이상이어야 합니다.';
        }

        if (!formData.name) newErrors.name = '이름은 필수입니다.';

        if (!formData.email) {
            newErrors.email = '이메일은 필수입니다.';
        } else if (!/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(formData.email || '')) {
            newErrors.email = '이메일 형식이 올바르지 않습니다.';
        }

        if (isNew) { // Only validate password for new users
            if (!formData.password) {
                newErrors.password = '비밀번호는 필수입니다.';
            } else if (!/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`])(?=.{8,}).*$/.test(formData.password)) {
                newErrors.password = '비밀번호는 숫자, 영문, 특수문자를 포함하여 최소 8자리 이상이어야 합니다.';
            }

            if (!passwordConfirm) {
                newErrors.passwordConfirm = '비밀번호 확인은 필수입니다.';
            } else if (formData.password !== passwordConfirm) {
                newErrors.passwordConfirm = '비밀번호가 일치하지 않습니다.';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'passwordConfirm') {
            setPasswordConfirm(value);
            if (errors.passwordConfirm) {
                setErrors({ ...errors, passwordConfirm: '' });
            }
        } else {
            setFormData({ ...formData, [name]: value });
            if (errors[name]) {
                setErrors({ ...errors, [name]: '' });
            }
        }
    };

    const handleSwitchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setFormData({ ...formData, [name]: checked ? 'Y' : 'N' });
    };

    const handleRequestTempPassword = () => {
        if (!formData.userId) {
            Swal.fire({
                title: '오류',
                text: '사용자 ID가 없습니다.',
                icon: 'error',
                confirmButtonText: '확인',
            });
            return;
        }
        Swal.fire({
            title: '임시 비밀번호 발급 확인',
            text: '임시 비밀번호를 발급하시겠습니까?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: '발급',
            cancelButtonText: '취소',
        }).then((result) => {
            if (result.isConfirmed) {
                requestTempPasswordMutation.mutate(formData.userId!);
            }
        });
    };

    const handleSave = () => {
        if (validate()) {
            if (id) {
                updateMutation.mutate(formData);
            } else {
                createMutation.mutate(formData);
            }
        }
    };

    const handleDelete = () => {
        if (id) {
            Swal.fire({
                title: '삭제 확인',
                text: '관련 데이터가 모두 삭제됩니다. 삭제하시겠습니까?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '삭제',
                cancelButtonText: '취소',
                customClass: {
                    confirmButton: 'btn btn-danger',
                    cancelButton: 'btn btn-light',
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    deleteMutation.mutate(parseInt(id, 10));
                }
            });
        }
    };

    const handleSelectCompany = (company: Company) => {
        setFormData({ ...formData, companyId: company.companyId || 0 });
        setSelectedCompanyName(company.companyName || '');
        if (errors.companyId) {
            setErrors({ ...errors, companyId: '' });
        }
    };

    if (isLoading && id) {
        return <div>Loading...</div>;
    }

    return (
        <>
            <div className='d-flex flex-wrap flex-stack mb-5'>
                <div className='d-flex align-items-center gap-2 gap-lg-2'>
                    {!location.pathname.startsWith('/sys/userdetail') && (
                        <button type='button' className='btn btn-sm p-0' onClick={() => navigate(-1)}>
                            <KTIcon iconName='left' className='fs-2qx' />
                        </button>
                    )}
                    <h3 className='fw-bold my-2'>사용자 정보</h3>
                </div>
                <div className='d-flex align-items-center gap-2 gap-lg-2'>
                    <button type='button' className='btn btn-sm btn-primary' onClick={handleSave}>
                        <KTIcon iconName='file-up' className='fs-3' />
                        저장
                    </button>
                    {id && !location.pathname.startsWith('/sys/userdetail') && (
                        <button type='button' className='btn btn-sm btn-danger' onClick={handleDelete}>
                            <KTIcon iconName='trash' className='fs-3' />
                            삭제
                        </button>
                    )}
                    {!location.pathname.startsWith('/sys/userdetail') && (
                        <button type='button' className='btn btn-sm btn-light' onClick={() => navigate(-1)}>
                            <KTIcon iconName='cross-circle' className='fs-3' />
                            취소
                        </button>
                    )}
                </div>
            </div>

            <div className='row'>
                <div className='col-lg-12'> {/* Full width for user details */}
                    <KTCard>
                        <KTCardBody>
                            {currentUser?.userRole === 'ADMIN' && isNew ? ( // ADMIN and new user (editable)
                                <div className='row mb-2 d-flex align-items-center'>
                                    <div className="col-lg-2">
                                        <label className="col-form-label required fs-6 text-gray-600 fw-semibold">회사</label>
                                    </div>
                                    <div className='col-lg-4 fv-row'>
                                        <div className='input-group'>
                                            <input
                                                type='text'
                                                name='companyName'
                                                className={`form-control form-control-sm ${errors.companyId ? 'is-invalid' : ''}`}
                                                value={selectedCompanyName}
                                                readOnly
                                            />
                                            <button className='btn btn-white btn-sm px-3' type='button' onClick={() => setShowCompanySelectModal(true)}>
                                                <KTIcon iconName='magnifier' className='fs-3' />
                                            </button>
                                        </div>
                                        {errors.companyId && <div className='fv-plugins-message-container invalid-feedback'>{errors.companyId}</div>}
                                    </div>
                                </div>
                            ) : (
                                <input type="hidden" name="companyId" value={formData.companyId || ''} />
                            )}
                            <div className='row mb-2 d-flex align-items-center'>
                                <div className="col-lg-2">
                                    <label className="col-form-label required fs-6 text-gray-600 fw-semibold">로그인 ID</label>
                                </div>
                                <div className='col-lg-4 fv-row'>
                                    <input type='text' name='loginId' className={`form-control form-control-sm ${!isNew ? 'form-control-transparent' : ''} ${errors.loginId ? 'is-invalid' : ''}`} value={formData.loginId || ''} onChange={handleFormChange} readOnly={!isNew} />
                                    {errors.loginId && <div className='fv-plugins-message-container invalid-feedback'>{errors.loginId}</div>}
                                </div>
                                <div className="col-lg-2">
                                    <label className="col-form-label required fs-6 text-gray-600 fw-semibold">이름</label>
                                </div>
                                <div className='col-lg-4 fv-row'>
                                    <input type='text' name='name' className={`form-control form-control-sm ${errors.name ? 'is-invalid' : ''}`} value={formData.name || ''} onChange={handleFormChange} />
                                    {errors.name && <div className='fv-plugins-message-container invalid-feedback'>{errors.name}</div>}
                                </div>
                            </div>
                            <div className='row mb-2 d-flex align-items-center'>
                                <div className="col-lg-2">
                                    <label className="col-form-label required fs-6 text-gray-600 fw-semibold">이메일</label>
                                </div>
                                <div className='col-lg-4 fv-row'>
                                    <input type='text' name='email' className={`form-control form-control-sm ${errors.email ? 'is-invalid' : ''}`} value={formData.email || ''} onChange={handleFormChange} />
                                    {errors.email && <div className='fv-plugins-message-container invalid-feedback'>{errors.email}</div>}
                                </div>
                                <div className="col-lg-2">
                                    <label className="col-form-label fs-6 text-gray-600 fw-semibold">전화번호</label>
                                </div>
                                <div className='col-lg-4 fv-row'>
                                    <input type='text' name='phone' className='form-control form-control-sm' value={formData.phone || ''} onChange={handleFormChange} />
                                </div>
                            </div>

                            {isNew && ( // Show password fields only for new users
                                <>
                                    <div className='row mb-2 d-flex align-items-center'>
                                        <div className="col-lg-2">
                                            <label className="col-form-label required fs-6 text-gray-600 fw-semibold">비밀번호</label>
                                        </div>
                                        <div className='col-lg-4 fv-row'>
                                            <input type='password' name='password' className={`form-control form-control-sm ${errors.password ? 'is-invalid' : ''}`} value={formData.password || ''} onChange={handleFormChange} />
                                            {errors.password && <div className='fv-plugins-message-container invalid-feedback'>{errors.password}</div>}
                                        </div>
                                        <div className="col-lg-2">
                                            <label className="col-form-label required fs-6 text-gray-600 fw-semibold">비밀번호 확인</label>
                                        </div>
                                        <div className='col-lg-4 fv-row'>
                                            <input type='password' name='passwordConfirm' className={`form-control form-control-sm ${errors.passwordConfirm ? 'is-invalid' : ''}`} value={passwordConfirm} onChange={handleFormChange} />
                                            {errors.passwordConfirm && <div className='fv-plugins-message-container invalid-feedback'>{errors.passwordConfirm}</div>}
                                        </div>
                                    </div>
                                </>
                            )}
                            {!isNew && ( // Show password related buttons in edit mode
                                <div className='row mb-2 d-flex align-items-center'>
                                    <div className="col-lg-2">
                                        <label className="col-form-label fs-6 text-gray-600 fw-semibold">비밀번호</label>
                                    </div>
                                    <div className='col-lg-4 fv-row'>
                                        {isCurrentUser && ( // Show password change button only for self
                                            <button
                                                type='button'
                                                className='btn btn-light-primary btn-sm me-2'
                                                onClick={() => setShowPasswordChangeModal(true)}
                                            >
                                                비밀번호 변경
                                            </button>
                                        )}
                                        {((currentUser?.userRole === 'ADMIN' || currentUser?.userRole === 'MANAGER') && !isCurrentUser) && ( // Show temporary password button for ADMIN/MANAGER if not self
                                            <button
                                                type='button'
                                                className='btn btn-light-warning btn-sm'
                                                onClick={handleRequestTempPassword}
                                            >
                                                임시 비밀번호 발급
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className='row mb-2 d-flex align-items-center'>
                                <div className="col-lg-2">
                                    <label className="col-form-label fs-6 text-gray-600 fw-semibold">직책</label>
                                </div>
                                <div className='col-lg-4 fv-row'>
                                    <select name='positionCode' className='form-select form-select-sm' value={formData.positionCode || ''} onChange={handleFormChange}>
                                        <option value="">선택</option>
                                        {positionCodes?.map(code => (
                                            <option key={code.code} value={code.code}>{code.codeNameKo}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="col-lg-2">
                                    <label className="col-form-label fs-6 text-gray-600 fw-semibold">직급</label>
                                </div>
                                <div className='col-lg-4 fv-row'>
                                    <select name='rankCode' className='form-select form-select-sm' value={formData.rankCode || ''} onChange={handleFormChange}>
                                        <option value="">선택</option>
                                        {rankCodes?.map(code => (
                                            <option key={code.code} value={code.code}>{code.codeNameKo}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className='row mb-2 d-flex align-items-center'>
                                <div className="col-lg-2">
                                    <label className="col-form-label fs-6 text-gray-600 fw-semibold">공장/사업장</label>
                                </div>
                                <div className='col-lg-4 fv-row'>
                                    <input type='text' name='plantCode' className='form-control form-control-sm' value={formData.plantCode || ''} onChange={handleFormChange} />
                                </div>
                                {((currentUser?.userRole === 'ADMIN' || currentUser?.userRole === 'MANAGER')) && (
                                    <>
                                        <div className="col-lg-2">
                                            <label className="col-form-label fs-6 text-gray-600 fw-semibold">권한</label>
                                        </div>
                                        <div className='col-lg-4 fv-row'>
                                            <select name='userRole' className='form-select form-select-sm' value={formData.userRole || 'USER'} onChange={handleFormChange}>
                                                <option value='ADMIN'>전체관리자</option>
                                                <option value='MANAGER'>관리자</option>
                                                <option value='USER'>일반사용자</option>
                                                <option value='WORKER'>작업자</option>
                                                <option value='GUEST'>외부참조</option>
                                            </select>
                                        </div>
                                    </>
                                )}
                            </div>
                        </KTCardBody>
                    </KTCard>
                </div>
            </div>
            {/* Password Change Modal */}
            {showPasswordChangeModal && (
                <PasswordChangeModal
                    show={showPasswordChangeModal}
                    handleClose={() => setShowPasswordChangeModal(false)}
                    userId={formData.userId}
                />
            )}
            {/* Company Select Modal */}
            <CompanySelectModal
                show={showCompanySelectModal}
                handleClose={() => setShowCompanySelectModal(false)}
                onSelectCompany={handleSelectCompany}
            />
        </>
    );
};


const UserDetailPageWrapper: FC = () => {
    const { id } = useParams<{ id: string }>()
    const pageTitle = id ? '사용자 수정' : '사용자 추가'
    return (
        <>
            <PageTitle breadcrumbs={userBreadcrumbs}>{pageTitle}</PageTitle>
            <UserDetailPage />
        </>
    )
}

const userBreadcrumbs: Array<PageLink> = [
    {
        title: '시스템 관리',
        path: '/sys',
        isSeparator: false,
        isActive: false,
    },
    {
        title: '',
        path: '',
        isSeparator: true,
        isActive: false,
    },
]


export default UserDetailPageWrapper;