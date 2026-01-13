import { useAuth } from '../../../../app/modules/auth'
import { KTIcon, toAbsoluteUrl } from '../../../helpers'
import { HeaderUserMenu } from '../../../partials'


const AsideToolbar = () => {
	const { currentUser } = useAuth()

	return (
		<>
			{/*begin::User*/}
			<div className='aside-user d-flex align-items-sm-center justify-content-center py-5'>
				{/*begin::Symbol*/}
				<div className='symbol symbol-50px'>
					<div className="symbol-label fs-2 fw-bold bg-info text-inverse-info">{currentUser?.name.substring(0, 1)}</div>
				</div>
				{/*end::Symbol*/}

				{/*begin::Wrapper*/}
				<div className='aside-user-info flex-row-fluid flex-wrap ms-5'>
					{/*begin::Section*/}
					<div className='d-flex'>
						{/*begin::Info*/}
						<div className='flex-grow-1 me-2'>
							{/*begin::Username*/}
							<a href='#' className='text-white text-hover-primary fs-6 fw-bold'>
								{currentUser?.name}
							</a>
							{/*end::Username*/}

							{/*begin::Description*/}
							<span className='text-gray-600 fw-bold d-block fs-8 mb-1'>{currentUser?.companyName}</span>
							{/*end::Description*/}
						</div>
						{/*end::Info*/}

						{/*begin::User menu*/}
						<div className='me-n2'>
							{/*begin::Action*/}
							<a
								href='#'
								className='btn btn-icon btn-sm btn-active-color-primary mt-n2'
								data-kt-menu-trigger='click'
								data-kt-menu-placement='bottom-start'
								data-kt-menu-overflow='false'
							>
								<KTIcon iconName='setting-2' className='text-muted fs-1' />
							</a>

							<HeaderUserMenu />
							{/*end::Action*/}
						</div>
						{/*end::User menu*/}
					</div>
					{/*end::Section*/}
				</div>
				{/*end::Wrapper*/}
			</div>
			{/*end::User*/}
		</>
	)
}

export { AsideToolbar }
