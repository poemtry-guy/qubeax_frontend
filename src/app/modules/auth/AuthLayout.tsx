
import { useEffect } from 'react'
import { Outlet, Link } from 'react-router-dom'
import { toAbsoluteUrl } from '../../../_metronic/helpers'

const AuthLayout = () => {
	useEffect(() => {
		const root = document.getElementById('root')
		if (root) {
			root.style.height = '100%'
		}
		return () => {
			if (root) {
				root.style.height = 'auto'
			}
		}
	}, [])

	return (
		<div className='d-flex flex-column flex-column-fluid h-100 justify-content-center align-items-center'>
			{/* begin::Body */}
			<div className='d-flex flex-column flex-column-fluid p-10'>
				{/* begin::Form */}
				<div className='d-flex flex-center flex-column flex-column-fluid'>
					{/* begin::Wrapper */}
					<div className='w-lg-500px p-10'>
						<Outlet />
					</div>
					{/* end::Wrapper */}
				</div>
				{/* end::Form */}

				{/* begin::Footer */}
				{/* <div className='d-flex flex-center flex-wrap px-5'>
					<div className='d-flex fw-semibold text-primary fs-base'>
						<a href='#' className='px-5' target='_blank'>
							Terms
						</a>

						<a href='#' className='px-5' target='_blank'>
							Plans
						</a>

						<a href='#' className='px-5' target='_blank'>
							Contact Us
						</a>
					</div>
				</div> */}
				{/* end::Footer */}
			</div>
			{/* end::Body */}
		</div>
	)
}

export { AuthLayout }
