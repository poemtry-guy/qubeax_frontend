import React, { FC, useMemo, useState, useEffect } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useAuth } from '../../../modules/auth'
import { Menu, initialMenu } from './core/_models'
import { getSysMenus, deleteMenus, getCompMenus, updateCompMenus } from './core/_requests'
import { KTCard, KTCardBody, KTIcon, KTTable, KTTableHeader  } from '../../../../_metronic/helpers'
import { PageTitle, PageLink } from '../../../../_metronic/layout/core'
import Swal from 'sweetalert2'
import MenuAddEditModal from './MenuAddEditModal' // Import the modal

const MenuPage: FC = () => {
	const { currentUser } = useAuth()
	const queryClient = useQueryClient()

	const [selected, setSelected] = useState<string[]>([])
	const [showModal, setShowModal] = useState(false) // State to control modal visibility
	const [editingMenu, setEditingMenu] = useState<Menu | undefined>(undefined) // State to hold menu being edited

	// Fetch all system menus
	const { data: menus, isLoading: isLoadingSysMenus } = useQuery<Menu[]>({
		queryKey: ['sysMenus'],
		queryFn: getSysMenus,
		enabled: !!currentUser,
	})

	// Fetch company menus for MANAGER role
	const { data: compMenus, isLoading: isLoadingCompMenus } = useQuery<string[]>({
		queryKey: ['compMenus', currentUser?.userRole],
		queryFn: () => getCompMenus(currentUser!.userRole!),
		enabled: !!currentUser && currentUser.userRole === 'MANAGER',
	})

	useEffect(() => {
		if (currentUser?.userRole === 'MANAGER' && compMenus) {
			setSelected(compMenus)
		}
	}, [compMenus, currentUser?.userRole])

	const buildHierarchy = (menus: Menu[]): Menu[] => {
		if (!menus) return []
		const menuMap = new Map<string, Menu>()
		const roots: Menu[] = []

		menus.forEach((menu) => {
			menu.children = []
			menuMap.set(menu.menuId, menu)
		})

		menus.forEach((menu) => {
			if (menu.parentMenuId && menuMap.has(menu.parentMenuId)) {
				const parent = menuMap.get(menu.parentMenuId)
				if (parent) {
					parent.children = [...(parent.children || []), menu].sort((a, b) => a.sortSeq - b.sortSeq)
				}
			} else {
				roots.push(menu)
			}
		})

		return roots.sort((a, b) => a.sortSeq - b.sortSeq);
	}

	const hierarchicalMenus = useMemo(() => (menus ? buildHierarchy(menus) : []), [menus])

	const deleteMutation = useMutation({
		mutationFn: deleteMenus,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['sysMenus'] })
			setSelected([])
			Swal.fire({ title: '삭제되었습니다.', icon: 'success', confirmButtonText: '확인' })
		},
		onError: () => {
			Swal.fire({ title: '오류', text: '삭제 중 오류가 발생했습니다.', icon: 'error', confirmButtonText: '확인' })
		},
	})

	const updateCompMenusMutation = useMutation({
		mutationFn: (menuIds: string[]) => updateCompMenus(currentUser!.userRole!, menuIds),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['compMenus', currentUser?.userRole] })
			Swal.fire({ title: '저장되었습니다.', icon: 'success', confirmButtonText: '확인' })
		},
		onError: () => {
			Swal.fire({ title: '오류', text: '저장 중 오류가 발생했습니다.', icon: 'error', confirmButtonText: '확인' })
		}
	})

	const handleDelete = () => {
		if (selected.length === 0) {
			Swal.fire({ title: '선택 필요', text: '삭제할 메뉴를 선택해주세요.', icon: 'warning', confirmButtonText: '확인' })
			return
		}
		Swal.fire({
			title: '삭제 확인',
			text: '선택한 메뉴를 삭제하시겠습니까?',
			icon: 'warning',
			showCancelButton: true,
			confirmButtonText: '삭제',
			cancelButtonText: '취소',
		}).then((result) => {
			if (result.isConfirmed) {
				deleteMutation.mutate(selected)
			}
		})
	}

	const handleSaveManager = () => {
		updateCompMenusMutation.mutate(selected)
	}

	const handleAddClick = () => {
		setEditingMenu(undefined) // Clear any previous editing state
		setShowModal(true)
	}

	const handleEditClick = (menu: Menu) => {
		setEditingMenu(menu)
		setShowModal(true)
	}

	const handleModalClose = () => {
		setShowModal(false)
	}

	const isLoading = isLoadingSysMenus || isLoadingCompMenus

	return (
		<>
			<KTCard className='mb-5'>
				<KTCardBody className='d-flex justify-content-end align-items-center py-4'>
					<div className='card-toolbar'>
						{currentUser?.userRole === 'ADMIN' && (
							<>
								<button type='button' className='btn btn-primary btn-sm me-2' onClick={handleAddClick}>
									<KTIcon iconName='plus' className='fs-3' />
									신규
								</button>
								<button type='button' className='btn btn-danger btn-sm' onClick={handleDelete}>
									<KTIcon iconName='trash' className='fs-3' />
									삭제
								</button>
							</>
						)}
						{currentUser?.userRole === 'MANAGER' && (
							<button type='button' className='btn btn-primary btn-sm' onClick={handleSaveManager}>
								저장
							</button>
						)}
					</div>
				</KTCardBody>
			</KTCard>

			<KTCard>
				<KTCardBody>
					<table className='table align-middle gs-0 gy-4'>
						<thead>
							<tr className='fw-bold text-muted bg-light'>
								<th className='ps-4 w-50px'>
									{/* Checkbox for all */}
								</th>
								<th className='ps-4 min-w-100px rounded-start'>메뉴명</th>
								<th className='min-w-125px'>URL</th>
								<th className='min-w-150px'>기능 및 설명</th>
								<th className='min-w-50px'>순서</th>
								<th className='min-w-75px'>사용여부</th>
								<th className='min-w-100px text-end rounded-end'>동작</th>
							</tr>
						</thead>
						<tbody>
							{isLoading ? (
								<tr><td colSpan={7} className='text-center'>Loading...</td></tr>
							) : hierarchicalMenus.length > 0 ? (
								hierarchicalMenus.map((menu) => (
									<MenuRow
										key={menu.menuId}
										menu={menu}
										level={0}
										selected={selected}
										setSelected={setSelected}
										role={currentUser?.userRole}
										onEditClick={handleEditClick} // Pass edit handler
									/>
								))
							) : (
								<tr><td colSpan={7} className='text-center'>데이터가 없습니다.</td></tr>
							)}
						</tbody>
					</table>
				</KTCardBody>
			</KTCard>

			<MenuAddEditModal
				show={showModal}
				handleClose={handleModalClose}
				menu={editingMenu}
			/>
		</>
	)
}

const MenuRow: FC<{
	menu: Menu
	level: number
	selected: string[]
	setSelected: React.Dispatch<React.SetStateAction<string[]>>
	role?: string
	onEditClick: (menu: Menu) => void // Add edit handler to props
}> = ({ menu, level, selected, setSelected, role, onEditClick }) => {
	const isSelected = selected.includes(menu.menuId)

	const handleSelect = () => {
		if (isSelected) {
			setSelected(selected.filter((id) => id !== menu.menuId));
		} else {
			setSelected([...selected, menu.menuId]);
		}
	};

	return (
		<>

			<tr>
				<td className='ps-4'>
					<div className='form-check form-check-sm form-check-custom form-check-solid'>
						<input
							className='form-check-input'
							type='checkbox'
							checked={isSelected}
							onChange={handleSelect}
						/>
					</div>
				</td>
				<td style={{ paddingLeft: `${20 * level}px` }}>
					<div className='d-flex align-items-center'>
						<div className='d-flex justify-content-start flex-column'>
							<span className='text-dark fw-bold fs-6'>
								{menu.menuNameKo}
							</span>
							<span className='text-muted fw-semibold d-block fs-7'>
								{menu.menuNameEn}
							</span>
						</div>
					</div>
				</td>
				<td>{menu.menuUrl}</td>
				<td>{menu.defaultRoleCode}</td>
				<td>{menu.sortSeq}</td>
				<td>
					<span className={`badge badge-light-${menu.useYn === 'Y' ? 'success' : 'danger'}`}>
						{menu.useYn === 'Y' ? '사용' : '미사용'}
					</span>
				</td>
				<td className='text-end'>
					{role === 'ADMIN' && (
						<button className='btn btn-icon btn-bg-light btn-active-color-primary btn-sm' onClick={() => onEditClick(menu)}>
							<KTIcon iconName='pencil' className='fs-3' />
						</button>
					)}
				</td>
			</tr>
			{menu.children &&
				menu.children.map((child) => (
					<MenuRow
						key={child.menuId}
						menu={child}
						level={level + 1}
						selected={selected}
						setSelected={setSelected}
						role={role}
						onEditClick={onEditClick} // Pass down the edit handler
					/>
				))}
		</>
	)
}


const MenuPageWrapper: FC = () => {
	return (
		<>
			<PageTitle breadcrumbs={menuBreadcrumbs}>메뉴 관리</PageTitle>
			<MenuPage />
		</>
	)
}

const menuBreadcrumbs: Array<PageLink> = [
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

export default MenuPageWrapper