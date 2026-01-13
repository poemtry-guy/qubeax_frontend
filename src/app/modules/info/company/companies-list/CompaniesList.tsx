import {useMemo, useEffect, useState, useRef} from 'react'
import {useReactTable, Row, getCoreRowModel, ColumnDef} from '@tanstack/react-table'
import {useQueryClient, useMutation} from '@tanstack/react-query'
import {useListView, ListViewProvider} from './core/ListViewProvider'
import {useQueryRequest, QueryRequestProvider} from './core/QueryRequestProvider'
import {
  useQueryResponseData,
  useQueryResponseLoading,
  useQueryResponsePagination,
  QueryResponseProvider,
  useQueryResponse,
} from './core/QueryResponseProvider'
import {CompanyEditModal} from './company-edit-modal/CompanyEditModal'
import {
  KTCard,
  KTCardBody,
  KTIcon,
  QUERIES,
  initialQueryState,
  useDebounce,
  PaginationState,
} from '../../../../../_metronic/helpers'
import {Company} from './core/_models'
import {deleteSelectedCompanies, deleteCompany} from './core/_requests'
import {MenuComponent} from '../../../../../_metronic/assets/ts/components'
import clsx from 'clsx'
import {CustomHeaderColumn} from './table/columns/CustomHeaderColumn'
import {CustomRow} from './table/columns/CustomRow'
import {CompanyCustomHeader} from './table/columns/CompanyCustomHeader'
import {CompanySelectionCell} from './table/columns/CompanySelectionCell'
import {CompanySelectionHeader} from './table/columns/CompanySelectionHeader'
import {CompanyActionsCell} from './table/columns/CompanyActionsCell'
import {CompaniesListLoading} from './components/loading/CompaniesListLoading'

const CompaniesList = () => {
  const {itemIdForUpdate} = useListView()
  const companies = useQueryResponseData()
  const isLoading = useQueryResponseLoading()

  const columns: ColumnDef<Company>[] = useMemo(
    () => [
      {
        header: () => <CompanySelectionHeader />,
        id: 'selection',
        cell: (info) => <CompanySelectionCell id={info.row.original.id} />,
      },
      {
        header: (props) => (
          <CompanyCustomHeader tableProps={props} title='회사명' className='min-w-125px' />
        ),
        accessorKey: 'name',
      },
      {
        header: (props) => (
          <CompanyCustomHeader tableProps={props} title='사업자번호' className='min-w-125px' />
        ),
        accessorKey: 'regNo',
      },
      {
        header: (props) => (
          <CompanyCustomHeader tableProps={props} title='대표자명' className='min-w-125px' />
        ),
        accessorKey: 'owner',
      },
      {
        header: (props) => (
          <CompanyCustomHeader tableProps={props} title='주소1' className='min-w-125px' />
        ),
        accessorKey: 'addr1',
      },
      {
        header: (props) => (
          <CompanyCustomHeader tableProps={props} title='만료여부' className='min-w-125px' />
        ),
        accessorKey: 'expired',
      },
      {
        header: (props) => (
          <CompanyCustomHeader tableProps={props} title='작성일자' className='min-w-125px' />
        ),
        accessorKey: 'insertDt',
      },
      {
        header: (props) => (
          <CompanyCustomHeader tableProps={props} title='Actions' className='text-end min-w-100px' />
        ),
        id: 'actions',
        cell: (info) => <CompanyActionsCell id={info.row.original.id} />,
      },
    ],
    []
  )

  const table = useReactTable({
    data: companies,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <>
      <KTCard>
        <CompaniesListHeader />
        <KTCardBody className='py-4'>
          <div className='table-responsive'>
            <table
              id='kt_table_companies'
              className='table align-middle table-row-dashed fs-6 gy-5 dataTable no-footer'
            >
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr
                    key={headerGroup.id}
                    className='text-start text-muted fw-bolder fs-7 text-uppercase gs-0'
                  >
                    {headerGroup.headers.map((header) => (
                      <CustomHeaderColumn key={header.id} header={header} />
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className='text-gray-600 fw-bold'>
                {table.getRowModel().rows.length > 0 ? (
                  table.getRowModel().rows.map((row: Row<Company>) => <CustomRow row={row} key={row.id} />)
                ) : (
                  <tr>
                    <td colSpan={columns.length}>
                      <div className='d-flex text-center w-100 align-content-center justify-content-center'>
                        No matching records found
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <CompaniesListPagination />
          {isLoading && <CompaniesListLoading />}
        </KTCardBody>
      </KTCard>
      {itemIdForUpdate !== undefined && <CompanyEditModal />}
    </>
  )
}

const CompaniesListHeader = () => {
  const {selected} = useListView()
  return (
    <div className='card-header border-0 pt-6'>
      <CompaniesListSearchComponent />
      <div className='card-toolbar'>
        {selected.length > 0 ? <CompaniesListGrouping /> : <CompaniesListToolbar />}
      </div>
    </div>
  )
}

const CompaniesListSearchComponent = () => {
  const {updateState} = useQueryRequest()
  const [searchTerm, setSearchTerm] = useState<string>('')

  const applySearch = () => {
    updateState({search: searchTerm, ...initialQueryState})
  }

  return (
    <div className='card-title'>
      <div className='d-flex align-items-center position-relative my-1'>
        <KTIcon iconName='magnifier' className='fs-1 position-absolute ms-6' />
        <input
          type='text'
          data-kt-company-table-filter='search'
          className='form-control form-control-solid w-250px ps-14'
          placeholder='Search company'
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              applySearch()
            }
          }}
        />
        <button type='button' className='btn btn-primary ms-2' onClick={applySearch}>
          검색
        </button>
      </div>
    </div>
  )
}

const CompaniesListGrouping = () => {
  const {selected, clearSelected} = useListView()
  const queryClient = useQueryClient()
  const {query} = useQueryResponse()

  const deleteSelectedItems = useMutation({
    mutationFn: () => deleteSelectedCompanies(selected),
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: [`${QUERIES.COMPANIES_LIST}-${query}`]})
      clearSelected()
    },
  })

  return (
    <div className='d-flex justify-content-end align-items-center'>
      <div className='fw-bolder me-5'>
        <span className='me-2'>{selected.length}</span> Selected
      </div>
      <button
        type='button'
        className='btn btn-danger'
        onClick={async () => await deleteSelectedItems.mutateAsync()}
      >
        Delete Selected
      </button>
    </div>
  )
}

const CompaniesListToolbar = () => {
  const {setItemIdForUpdate} = useListView()
  const openAddCompanyModal = () => {
    setItemIdForUpdate(null)
  }

  return (
    <div className='d-flex justify-content-end' data-kt-company-table-toolbar='base'>
      <CompaniesListFilter />
      <button type='button' className='btn btn-primary' onClick={openAddCompanyModal}>
        <KTIcon iconName='plus' className='fs-2' />
        추가
      </button>
    </div>
  )
}

const CompaniesListFilter = () => {
  const {updateState} = useQueryRequest()
  const {isLoading} = useQueryResponse()

  useEffect(() => {
    MenuComponent.reinitialization()
  }, [])

  const resetData = () => {
    updateState({filter: undefined, ...initialQueryState})
  }

  const filterData = () => {
    updateState({
      ...initialQueryState,
    })
  }

  return (
    <>
      <button
        disabled={isLoading}
        type='button'
        className='btn btn-light-primary me-3'
        data-kt-menu-trigger='click'
        data-kt-menu-placement='bottom-end'
      >
        <KTIcon iconName='filter' className='fs-2' />
        Filter
      </button>
      <div className='menu menu-sub menu-sub-dropdown w-300px w-md-325px' data-kt-menu='true'>
        <div className='px-7 py-5'>
          <div className='fs-5 text-gray-900 fw-bolder'>Filter Options</div>
        </div>
        <div className='separator border-gray-200'></div>
        <div className='px-7 py-5' data-kt-company-table-filter='form'>
          <div className='d-flex justify-content-end'>
            <button
              type='button'
              disabled={isLoading}
              onClick={resetData}
              className='btn btn-light btn-active-light-primary fw-bold me-2 px-6'
              data-kt-menu-dismiss='true'
              data-kt-company-table-filter='reset'
            >
              Reset
            </button>
            <button
              disabled={isLoading}
              type='button'
              onClick={filterData}
              className='btn btn-primary fw-bold px-6'
              data-kt-menu-dismiss='true'
              data-kt-company-table-filter='filter'
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

const CompaniesListPagination = () => {
  const pagination = useQueryResponsePagination()
  const isLoading = useQueryResponseLoading()
  const {updateState} = useQueryRequest()
  const updatePage = (page: number | undefined | null) => {
    if (!page || isLoading || pagination.page === page) {
      return
    }
    updateState({page, items_per_page: pagination.items_per_page || 10})
  }

  const PAGINATION_PAGES_COUNT = 5
  const sliceLinks = (pagination?: PaginationState) => {
    if (!pagination?.links?.length) {
      return []
    }
    const scopedLinks = [...pagination.links]
    let pageLinks: Array<{label: string; active: boolean; url: string | null; page: number | null}> = []
    const previousLink: {label: string; active: boolean; url: string | null; page: number | null} =
      scopedLinks.shift()!
    const nextLink: {label: string; active: boolean; url: string | null; page: number | null} =
      scopedLinks.pop()!
    const halfOfPagesCount = Math.floor(PAGINATION_PAGES_COUNT / 2)
    pageLinks.push(previousLink)
    if (
      pagination.page <= Math.round(PAGINATION_PAGES_COUNT / 2) ||
      scopedLinks.length <= PAGINATION_PAGES_COUNT
    ) {
      pageLinks = [...pageLinks, ...scopedLinks.slice(0, PAGINATION_PAGES_COUNT)]
    } else if (
      pagination.page > scopedLinks.length - halfOfPagesCount &&
      scopedLinks.length > PAGINATION_PAGES_COUNT
    ) {
      pageLinks = [
        ...pageLinks,
        ...scopedLinks.slice(scopedLinks.length - PAGINATION_PAGES_COUNT, scopedLinks.length),
      ]
    } else {
      pageLinks = [
        ...pageLinks,
        ...scopedLinks.slice(
          pagination.page - 1 - halfOfPagesCount,
          pagination.page + halfOfPagesCount
        ),
      ]
    }
    pageLinks.push(nextLink)
    return pageLinks
  }

  const paginationLinks = useMemo(() => sliceLinks(pagination), [pagination])

  const mappedLabel = (label: string): string => {
    if (label === '&laquo; Previous') {
      return 'Previous'
    }
    if (label === 'Next &raquo;') {
      return 'Next'
    }
    return label
  }

  return (
    <div className='row'>
      <div className='col-sm-12 col-md-5 d-flex align-items-center justify-content-center justify-content-md-start'></div>
      <div className='col-sm-12 col-md-7 d-flex align-items-center justify-content-center justify-content-md-end'>
        <div id='kt_table_companies_paginate'>
          <ul className='pagination'>
            <li className={clsx('page-item', {disabled: isLoading || pagination.page === 1})}>
              <a onClick={() => updatePage(1)} style={{cursor: 'pointer'}} className='page-link'>
                First
              </a>
            </li>
            {paginationLinks
              ?.map((link) => ({...link, label: mappedLabel(link.label)}))
              .map((link) => (
                <li
                  key={link.label}
                  className={clsx('page-item', {
                    active: pagination.page === link.page,
                    disabled: isLoading,
                    previous: link.label === 'Previous',
                    next: link.label === 'Next',
                  })}
                >
                  <a
                    className={clsx('page-link', {
                      'page-text': link.label === 'Previous' || link.label === 'Next',
                      'me-5': link.label === 'Previous',
                    })}
                    onClick={() => updatePage(link.page)}
                    style={{cursor: 'pointer'}}
                  >
                    {mappedLabel(link.label)}
                  </a>
                </li>
              ))}
            <li
              className={clsx('page-item', {
                disabled: isLoading || pagination.page === (pagination.links?.length || 3) - 2,
              })}
            >
              <a
                onClick={() => updatePage((pagination.links?.length || 3) - 2)}
                style={{cursor: 'pointer'}}
                className='page-link'
              >
                Last
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

const CompaniesListWrapper = () => (
  <QueryRequestProvider>
    <QueryResponseProvider>
      <ListViewProvider>
        <CompaniesList />
      </ListViewProvider>
    </QueryResponseProvider>
  </QueryRequestProvider>
)

export {CompaniesListWrapper}