import { useState } from 'react'
import * as Yup from 'yup'
import clsx from 'clsx'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useFormik } from 'formik'
import Swal from 'sweetalert2'
import { changePassword } from '../core/_requests'
import { useAuth } from '../core/Auth'
import { AxiosError } from 'axios'

const initialValues = {
	currentPassword: '',
	password: '',
	changepassword: '',
}

const renewPasswordSchema = Yup.object().shape({
	currentPassword: Yup.string()
		.min(3, 'Minimum 3 symbols')
		.max(50, 'Maximum 50 symbols')
		.required('Password is required'),
	password: Yup.string()
		.min(8, '최소 8자 이상 입력해주세요.')
		.max(50, '최대 50자 이내로 입력해주세요.')
		.matches(
			/^(?=.*[a-zA-Z])(?=.*[0-9])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).*$/,
			'영문, 숫자, 특수문자를 모두 포함해야 합니다.'
		)
		.required('새로운 패스워드는 필수 입력입니다.'),
	changepassword: Yup.string()
		.min(8, '최소 8자 이상 입력해주세요.')
		.max(50, '최대 50자 이내로 입력해주세요.')
		.oneOf([Yup.ref('password')], '패스워드가 일치하지 않습니다.')
		.required('패스워드 확인은 필수 입력입니다.'),
})

export function RenewPassword() {
	const [loading, setLoading] = useState(false)
	const navigate = useNavigate()
	const location = useLocation()
	const { user } = location.state
	const { logout } = useAuth()

	const formik = useFormik({
		initialValues,
		validationSchema: renewPasswordSchema,
		onSubmit: async (values, { setStatus, setSubmitting }) => {
			setLoading(true)
			try {
				await changePassword(user.userId, values.password, values.currentPassword)
				setLoading(false)
				Swal.fire({
					text: '패스워드가 성공적으로 변경되었습니다. 다시 로그인해주세요.',
					icon: 'success',
					confirmButtonText: '확인',
				}).then(() => {
					logout()
					navigate('/auth/login')
				})
			} catch (error) {
				console.error(error)
				setLoading(false)
				setSubmitting(false)
				if (error instanceof AxiosError && error.response?.status === 401) {
					setStatus('현재 패스워드가 일치하지 않습니다.')
				} else {
					setStatus('패스워드 변경에 실패했습니다. 다시 시도해주세요.')
				}
			}
		},
	})

	return (
		<form
			className='form w-100 fv-plugins-bootstrap5 fv-plugins-framework'
			noValidate
			id='kt_login_renew_password_form'
			onSubmit={formik.handleSubmit}
		>
			{/* begin::Heading */}
			<div className='text-center mb-11'>
				{/* <h1 className='text-gray-900 fw-bolder mb-3'></h1> */}
				<img alt='Logo' src="/media/logos/logo_qubeax_w.png" className='mb-5 w-350px' />
				<div className='text-gray-500 fw-bold fs-4'>AX 통합 모니터링 시스템</div>
			</div>
			{/* begin::Heading */}


			<div className='text-center mb-10'>
				<h1 className='text-gray-900 fw-bolder mb-3'>패스워드 변경</h1>
				<div className='text-gray-500 fw-semibold fs-6'>
					새로운 패스워드를 설정해 주세요.
				</div>
			</div>

			{formik.status && (
				<div className='mb-lg-15 alert alert-danger'>
					<div className='alert-text font-weight-bold'>{formik.status}</div>
				</div>
			)}

			<div className='fv-row mb-8'>
				<label className='form-label fw-bolder text-gray-900 fs-6'>현재 패스워드</label>
				<input
					type='password'
					autoComplete='off'
					{...formik.getFieldProps('currentPassword')}
					className={clsx(
						'form-control bg-transparent',
						{
							'is-invalid': formik.touched.currentPassword && formik.errors.currentPassword,
						},
						{
							'is-valid': formik.touched.currentPassword && !formik.errors.currentPassword,
						}
					)}
				/>
				{formik.touched.currentPassword && formik.errors.currentPassword && (
					<div className='fv-plugins-message-container'>
						<div className='fv-help-block'>
							<span role='alert'>{formik.errors.currentPassword}</span>
						</div>
					</div>
				)}
			</div>

			<div className='fv-row mb-8'>
				<label className='form-label fw-bolder text-gray-900 fs-6'>새로운 패스워드</label>
				<input
					type='password'
					autoComplete='off'
					{...formik.getFieldProps('password')}
					className={clsx(
						'form-control bg-transparent',
						{
							'is-invalid': formik.touched.password && formik.errors.password,
						},
						{
							'is-valid': formik.touched.password && !formik.errors.password,
						}
					)}
				/>
				{formik.touched.password && formik.errors.password && (
					<div className='fv-plugins-message-container'>
						<div className='fv-help-block'>
							<span role='alert'>{formik.errors.password}</span>
						</div>
					</div>
				)}
			</div>

			<div className='fv-row mb-8'>
				<label className='form-label fw-bolder text-gray-900 fs-6'>새로운 패스워드 (확인)</label>
				<input
					type='password'
					autoComplete='off'
					{...formik.getFieldProps('changepassword')}
					className={clsx(
						'form-control bg-transparent',
						{
							'is-invalid': formik.touched.changepassword && formik.errors.changepassword,
						},
						{
							'is-valid': formik.touched.changepassword && !formik.errors.changepassword,
						}
					)}
				/>
				{formik.touched.changepassword && formik.errors.changepassword && (
					<div className='fv-plugins-message-container'>
						<div className='fv-help-block'>
							<span role='alert'>{formik.errors.changepassword}</span>
						</div>
					</div>
				)}
			</div>

			<div className='d-flex flex-wrap justify-content-center pb-lg-0'>
				<button type='submit' id='kt_password_renew_submit' className='btn btn-primary me-4'>
					<span className='indicator-label'>변경</span>
					{loading && (
						<span className='indicator-progress'>
							Please wait...
							<span className='spinner-border spinner-border-sm align-middle ms-2'></span>
						</span>
					)}
				</button>
				<Link to='/auth/login'>
					<button
						type='button'
						id='kt_login_password_renew_form_cancel_button'
						className='btn btn-light'
						disabled={formik.isSubmitting || !formik.isValid}
					>
						취소
					</button>
				</Link>
			</div>
		</form>
	)
}
