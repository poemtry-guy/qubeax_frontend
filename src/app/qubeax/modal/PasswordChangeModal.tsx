import React, { FC, useState } from 'react';
import { Modal } from 'react-bootstrap';
import Swal from 'sweetalert2';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { changePassword } from '../sys/user/core/_requests'; // This will be created soon

type Props = {
  show: boolean;
  handleClose: () => void;
  userId?: number;
};

const PasswordChangeModal: FC<Props> = ({ show, handleClose, userId }) => {
  const queryClient = useQueryClient();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});

  const passwordChangeMutation = useMutation({
    mutationFn: (data: { userId: number; newPassword: string }) =>
      changePassword(data.userId, data.newPassword), // currentPassword is not needed here, backend will handle
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
      Swal.fire({
        title: '비밀번호 변경됨',
        icon: 'success',
        confirmButtonText: '확인',
      });
      handleClose();
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || '비밀번호 변경 중 오류가 발생했습니다.';
      Swal.fire({
        title: '오류',
        text: message,
        icon: 'error',
        confirmButtonText: '확인',
      });
    },
  });

  const validate = () => {
    const newErrors: { newPassword?: string; confirmPassword?: string } = {};

    if (!newPassword) {
      newErrors.newPassword = '새 비밀번호는 필수입니다.';
    } else if (!/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`])(?=.{8,}).*$/.test(newPassword)) {
      newErrors.newPassword = '비밀번호는 숫자, 영문, 특수문자를 포함하여 최소 8자리 이상이어야 합니다.';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = '비밀번호 확인은 필수입니다.';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = '비밀번호가 일치하지 않습니다.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate() && userId) {
      passwordChangeMutation.mutate({ userId, newPassword });
    }
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>비밀번호 변경</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form>
          <div className='mb-3'>
            <label className='form-label required'>새 비밀번호</label>
            <input
              type='password'
              className={`form-control form-control-sm ${errors.newPassword ? 'is-invalid' : ''}`}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setErrors({ ...errors, newPassword: undefined });
              }}
            />
            {errors.newPassword && <div className='invalid-feedback'>{errors.newPassword}</div>}
          </div>
          <div className='mb-3'>
            <label className='form-label required'>새 비밀번호 확인</label>
            <input
              type='password'
              className={`form-control form-control-sm ${errors.confirmPassword ? 'is-invalid' : ''}`}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setErrors({ ...errors, confirmPassword: undefined });
              }}
            />
            {errors.confirmPassword && <div className='invalid-feedback'>{errors.confirmPassword}</div>}
          </div>
        </form>
      </Modal.Body>
      <Modal.Footer>
        <button type='button' className='btn btn-light' onClick={handleClose}>
          취소
        </button>
        <button type='button' className='btn btn-primary' onClick={handleSubmit}>
          변경
        </button>
      </Modal.Footer>
    </Modal>
  );
};

export default PasswordChangeModal;
