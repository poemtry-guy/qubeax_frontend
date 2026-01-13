import React, {FC, useState, useEffect} from 'react'
import {useMutation, useQueryClient} from '@tanstack/react-query'
import {Menu, initialMenu} from './core/_models'
import {createMenu, updateMenu} from './core/_requests'
import {Modal} from 'react-bootstrap'
import Swal from 'sweetalert2'
import {KTIcon} from '../../../../_metronic/helpers'

type Props = {
  show: boolean
  handleClose: () => void
  menu?: Menu
}

const MenuAddEditModal: FC<Props> = ({show, handleClose, menu}) => {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<Menu>(initialMenu)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  useEffect(() => {
    if (menu) {
      setFormData(menu)
    } else {
      setFormData(initialMenu)
    }
    setErrors({})
  }, [menu])

  const createMutation = useMutation({
    mutationFn: createMenu,
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['sysMenus']})
      Swal.fire({title: '저장되었습니다.', icon: 'success', confirmButtonText: '확인'})
      handleClose()
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || '저장 중 오류가 발생했습니다.'
      Swal.fire({title: '오류', text: message, icon: 'error', confirmButtonText: '확인'})
    },
  })

  const updateMutation = useMutation({
    mutationFn: updateMenu,
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['sysMenus']})
      Swal.fire({title: '저장되었습니다.', icon: 'success', confirmButtonText: '확인'})
      handleClose()
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || '수정 중 오류가 발생했습니다.'
      Swal.fire({title: '오류', text: message, icon: 'error', confirmButtonText: '확인'})
    },
  })

  const validate = () => {
    const newErrors: { [key: string]: string } = {}
    if (!formData.menuId) newErrors.menuId = '메뉴 ID는 필수입니다.'
    if (!formData.menuNameKo) newErrors.menuNameKo = '메뉴명(한글)은 필수입니다.'
    if (!formData.defaultRoleCode) newErrors.defaultRoleCode = '기본 역할 코드는 필수입니다.'
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const {name, value} = e.target
    setFormData({...formData, [name]: value})
    if (errors[name]) {
      setErrors({...errors, [name]: ''})
    }
  }

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const {name, checked} = e.target
    setFormData({...formData, [name]: checked ? 'Y' : 'N'})
  }

  const handleSubmit = () => {
    if (validate()) {
      if (formData.menuId && menu?.menuId) { // Check for existing menuId to determine update
        updateMutation.mutate(formData)
      } else {
        createMutation.mutate(formData)
      }
    }
  }

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{menu ? '메뉴 수정' : '메뉴 추가'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <form>
          <div className='mb-3'>
            <label className='form-label required'>메뉴 ID</label>
            <input
              type='text'
              name='menuId'
              className={`form-control form-control-sm ${errors.menuId ? 'is-invalid' : ''}`}
              value={formData.menuId}
              onChange={handleChange}
              disabled={!!menu} // Disable if editing existing menu
            />
            {errors.menuId && <div className='invalid-feedback'>{errors.menuId}</div>}
          </div>
          <div className='mb-3'>
            <label className='form-label required'>메뉴명 (한글)</label>
            <input
              type='text'
              name='menuNameKo'
              className={`form-control form-control-sm ${errors.menuNameKo ? 'is-invalid' : ''}`}
              value={formData.menuNameKo}
              onChange={handleChange}
            />
            {errors.menuNameKo && <div className='invalid-feedback'>{errors.menuNameKo}</div>}
          </div>
          <div className='mb-3'>
            <label className='form-label'>메뉴명 (영문)</label>
            <input
              type='text'
              name='menuNameEn'
              className='form-control form-control-sm'
              value={formData.menuNameEn || ''}
              onChange={handleChange}
            />
          </div>
          <div className='mb-3'>
            <label className='form-label'>상위 메뉴 ID</label>
            <input
              type='text'
              name='parentMenuId'
              className='form-control form-control-sm'
              value={formData.parentMenuId || ''}
              onChange={handleChange}
            />
          </div>
          <div className='mb-3'>
            <label className='form-label'>메뉴 깊이</label>
            <input
              type='number'
              name='menuLevel'
              className='form-control form-control-sm'
              value={formData.menuLevel}
              onChange={handleChange}
            />
          </div>
          <div className='mb-3'>
            <label className='form-label'>메뉴 URL</label>
            <input
              type='text'
              name='menuUrl'
              className='form-control form-control-sm'
              value={formData.menuUrl || ''}
              onChange={handleChange}
            />
          </div>
          <div className='mb-3'>
            <label className='form-label'>메뉴 아이콘</label>
            <input
              type='text'
              name='menuIcon'
              className='form-control form-control-sm'
              value={formData.menuIcon || ''}
              onChange={handleChange}
            />
          </div>
          <div className='mb-3'>
            <label className='form-label required'>기본 역할 코드</label>
            <input
              type='text'
              name='defaultRoleCode'
              className={`form-control form-control-sm ${errors.defaultRoleCode ? 'is-invalid' : ''}`}
              value={formData.defaultRoleCode}
              onChange={handleChange}
            />
            {errors.defaultRoleCode && <div className='invalid-feedback'>{errors.defaultRoleCode}</div>}
          </div>
          <div className='mb-3'>
            <label className='form-label'>정렬 순서</label>
            <input
              type='number'
              name='sortSeq'
              className='form-control form-control-sm'
              value={formData.sortSeq}
              onChange={handleChange}
            />
          </div>
          <div className='mb-3'>
            <label className='form-label'>사용 여부</label>
            <div className='form-check form-switch form-check-custom form-check-solid'>
              <input
                className='form-check-input'
                type='checkbox'
                name='useYn'
                checked={formData.useYn === 'Y'}
                onChange={handleCheckboxChange}
              />
              <label className='form-check-label'>{formData.useYn === 'Y' ? '사용' : '미사용'}</label>
            </div>
          </div>
        </form>
      </Modal.Body>
      <Modal.Footer>
        <button type='button' className='btn btn-light' onClick={handleClose}>
          취소
        </button>
        <button type='button' className='btn btn-primary' onClick={handleSubmit}>
          {menu ? '수정' : '추가'}
        </button>
      </Modal.Footer>
    </Modal>
  )
}

export default MenuAddEditModal
