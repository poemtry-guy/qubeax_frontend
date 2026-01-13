
import { useState } from 'react'
import * as Yup from 'yup'
import clsx from 'clsx'
import { Link, useNavigate } from 'react-router-dom'
import Swal from 'sweetalert2'
import { useFormik } from 'formik'
import { getUserByToken, login } from '../core/_requests'
import { toAbsoluteUrl } from '../../../../_metronic/helpers'
import { useAuth } from '../core/Auth'

const loginSchema = Yup.object().shape({
	loginId: Yup.string()
		.min(3, '최소 5자 이상')
		.max(50, '최대 50자 이내')
		.required('ID는 필수 입력 입니다.'),
	password: Yup.string()
		.min(3, '최소 5자 이상')
		.max(50, '최대 50자 이내')
		.required('패스워드는 필수 입력 입니다.'),
})

const initialValues = {
	loginId: '',
	password: '',
}

/*
  Formik+YUP+Typescript:
  https://jaredpalmer.com/formik/docs/tutorial#getfieldprops
  https://medium.com/@maurice.de.beijer/yup-validation-and-typescript-and-formik-6c342578a20e
*/

export function Login() {
	const [loading, setLoading] = useState(false)
	const { saveAuth, setCurrentUser } = useAuth()
	const navigate = useNavigate()

	const formik = useFormik({
		initialValues,
		validationSchema: loginSchema,
		onSubmit: async (values, { setStatus, setSubmitting }) => {
			setLoading(true)
			try {
				const { data: auth } = await login(values.loginId, values.password)
				saveAuth(auth) // Save auth data temporarily
				const { data: user } = await getUserByToken(auth.accessToken)

				if (user.pwdTemp === 'Y') {
					setLoading(false)
					Swal.fire({
						html: '임시패스워드가 발급되었습니다.<br>새로운 패스워드를 설정해 주십시오',
						icon: 'info',
						confirmButtonText: '확인',
					}).then((result) => {
						if (result.isConfirmed) {
							navigate('/auth/renew-password', { state: { user } })
						}
					})
				} else {
					setCurrentUser(user)
					setLoading(false)
				}
			} catch (error) {
				console.error(error)
				saveAuth(undefined)
				setStatus('The login details are incorrect')
				setSubmitting(false)
				setLoading(false)
			}
		},
	})

	return (
		<form
			className='form w-100'
			onSubmit={formik.handleSubmit}
			noValidate
			id='kt_login_signin_form'
		>
			{/* begin::Heading */}
			<div className='text-center mb-11'>
				{/* <h1 className='text-gray-900 fw-bolder mb-3'></h1> */}
				<img alt='Logo' src="/media/logos/logo_qubeax_w.png" className='mb-5 w-350px' />
				<div className='text-gray-500 fw-bold fs-4'>AX 통합 모니터링 시스템</div>
			</div>
			{/* begin::Heading */}

			{formik.status ? (
				<div className='mb-lg-15 alert alert-danger'>
					<div className='alert-text font-weight-bold'>{formik.status}</div>
				</div>
			) : (
				<></>
			)}

			{/* begin::Form group */}
			<div className='fv-row mb-8'>
				<label className='form-label fs-6 fw-bolder text-gray-900'>Login ID</label>
				<input
					placeholder='Login ID'
					{...formik.getFieldProps('loginId')}
					className={clsx(
						'form-control bg-transparent',
						{ 'is-invalid': formik.touched.loginId && formik.errors.loginId },
						{
							'is-valid': formik.touched.loginId && !formik.errors.loginId,
						}
					)}
					type='text'
					name='loginId'
					autoComplete='off'
				/>
				{formik.touched.loginId && formik.errors.loginId && (
					<div className='fv-plugins-message-container'>
						<span role='alert'>{formik.errors.loginId}</span>
					</div>
				)}
			</div>
			{/* end::Form group */}

			{/* begin::Form group */}
			<div className='fv-row mb-3'>
				<label className='form-label fw-bolder text-gray-900 fs-6 mb-0'>Password</label>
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
			{/* end::Form group */}

			{/* begin::Wrapper */}
			<div className='d-flex flex-stack flex-wrap gap-3 fs-base fw-semibold mb-8'>
				<div />

				{/* begin::Link 
				<Link to='/auth/forgot-password' className='link-primary'>
					패스워드를 분실하셨나요?
				</Link>
				*/}
				{/* end::Link */}
			</div>
			{/* end::Wrapper */}

			{/* begin::Action */}
			<div className='d-grid mb-10'>
				<button
					type='submit'
					id='kt_sign_in_submit'
					className='btn btn-primary'
					disabled={formik.isSubmitting || !formik.isValid}
				>
					{!loading && <span className='indicator-label'>로그인</span>}
					{loading && (
						<span className='indicator-progress' style={{ display: 'block' }}>
							Please wait...
							<span className='spinner-border spinner-border-sm align-middle ms-2'></span>
						</span>
					)}
				</button>
			</div>
			{/* end::Action */}

			{/* <div className='text-gray-500 text-center fw-semibold fs-6'>
				Not a Member yet?{' '}
				<Link to='/auth/registration' className='link-primary'>
					Sign up
				</Link>
			</div> */}
		</form>
	)
}
