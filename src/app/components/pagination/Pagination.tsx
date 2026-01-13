import { FC } from 'react'
import clsx from 'clsx'
import { KTIcon } from '../../../_metronic/helpers'

type Props = {
	currentPage: number
	totalPages: number
	onPageChange: (page: number) => void
}

const Pagination: FC<Props> = ({ currentPage, totalPages, onPageChange }) => {
	const pageNumbers = []
	const maxPagesToShow = 10

	let startPage, endPage
	if (totalPages <= maxPagesToShow) {
		startPage = 1
		endPage = totalPages
	} else {
		if (currentPage <= Math.ceil(maxPagesToShow / 2)) {
			startPage = 1
			endPage = maxPagesToShow
		} else if (currentPage + Math.floor(maxPagesToShow / 2) >= totalPages) {
			startPage = totalPages - maxPagesToShow + 1
			endPage = totalPages
		} else {
			startPage = currentPage - Math.floor(maxPagesToShow / 2)
			endPage = currentPage + Math.floor(maxPagesToShow / 2)
		}
	}

	for (let i = startPage; i <= endPage; i++) {
		pageNumbers.push(i)
	}

	if (totalPages < 2) {
		return null
	}

	return (
		<div className='d-flex justify-content-center'>
			<ul className='pagination'>
				<li className={clsx('page-item', { disabled: currentPage === 1 })}>
					<a onClick={() => onPageChange(1)} style={{ cursor: 'pointer' }} className='page-link'>
						<KTIcon iconName="double-left" className='fs-2' />
					</a>
				</li>
				<li className={clsx('page-item', { disabled: currentPage === 1 })}>
					<a onClick={() => onPageChange(currentPage - 1)} style={{ cursor: 'pointer' }} className='page-link'>
						<KTIcon iconName="left" className='fs-2' />
					</a>
				</li>

				{startPage > 1 && (
					<li className='page-item disabled'>
						<span className='page-link'>...</span>
					</li>
				)}

				{pageNumbers.map((page) => (
					<li key={page} className={clsx('page-item', { active: currentPage === page })}>
						<a onClick={() => onPageChange(page)} style={{ cursor: 'pointer' }} className='page-link'>
							{page}
						</a>
					</li>
				))}

				{endPage < totalPages && (
					<li className='page-item disabled'>
						<span className='page-link'>...</span>
					</li>
				)}

				<li className={clsx('page-item', { disabled: currentPage === totalPages })}>
					<a onClick={() => onPageChange(currentPage + 1)} style={{ cursor: 'pointer' }} className='page-link'>
						<KTIcon iconName="right" className='fs-2' />
					</a>
				</li>
				<li className={clsx('page-item', { disabled: currentPage === totalPages })}>
					<a onClick={() => onPageChange(totalPages)} style={{ cursor: 'pointer' }} className='page-link'>
						<KTIcon iconName="double-right" className='fs-2' />
					</a>
				</li>
			</ul>
		</div>
	)
}

export { Pagination }
