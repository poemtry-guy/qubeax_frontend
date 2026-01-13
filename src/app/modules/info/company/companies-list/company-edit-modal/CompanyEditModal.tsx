import {FC, useState, useEffect} from 'react'
import * as Yup from 'yup'
import {useFormik} from 'formik'
import {isNotEmpty, QUERIES, KTIcon} from '../../../../../../_metronic/helpers'
import {initialCompany, Company} from '../core/_models'
import clsx from 'clsx'
import {useListView} from '../core/ListViewProvider'
import {CompaniesListLoading} from '../components/loading/CompaniesListLoading'
import {createCompany, updateCompany, getCompanyById} from '../core/_requests'
import {useQueryResponse} from '../core/QueryResponseProvider'
import {useQuery} from '@tanstack/react-query'

const CompanyEditModal = () => {
  const {itemIdForUpdate, setItemIdForUpdate} = useListView()
  const enabledQuery: boolean = isNotEmpty(itemIdForUpdate)
  const {refetch} = useQueryResponse()

  const {isLoading, data: company, error} = useQuery({
    queryKey: [`${QUERIES.COMPANIES_LIST}-company-${itemIdForUpdate}`],
    queryFn: () => getCompanyById(itemIdForUpdate),
    enabled: enabledQuery,
  })

  useEffect(() => {
    if (error) {
      setItemIdForUpdate(undefined)
      console.error(error)
    }
  }, [error, setItemIdForUpdate])

  useEffect(() => {
    document.body.classList.add('modal-open')
    return () => {
      document.body.classList.remove('modal-open')
    }
  }, [])

  const cancel = (withRefresh?: boolean) => {
    if (withRefresh) {
      refetch()
    }
    setItemIdForUpdate(undefined)
  }

  return (
    <>
      <div
        className='modal fade show d-block'
        id='kt_modal_add_company'
        role='dialog'
        tabIndex={-1}
        aria-modal='true'
      >
        <div className='modal-dialog modal-dialog-centered mw-650px'>
          <div className='modal-content'>
            <div className='modal-header'>
              <h2 className='fw-bolder'>{itemIdForUpdate ? 'Edit' : 'Add'} Company</h2>
              <div
                className='btn btn-icon btn-sm btn-active-icon-primary'
                data-kt-users-modal-action='close'
                onClick={() => cancel()}
                style={{cursor: 'pointer'}}
              >
                <KTIcon iconName='cross' className='fs-1' />
              </div>
            </div>
            <div className='modal-body scroll-y mx-5 mx-xl-15 my-7'>
              {isLoading ? (
                <CompaniesListLoading />
              ) : (
                <CompanyEditModalForm
                  isCompanyLoading={isLoading}
                  company={company || initialCompany}
                  onClose={cancel}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      <div className='modal-backdrop fade show'></div>
    </>
  )
}

type FormProps = {
  isCompanyLoading: boolean
  company: Company
  onClose: (withRefresh?: boolean) => void
}

const editCompanySchema = Yup.object().shape({
  name: Yup.string()
    .min(2, 'Minimum 2 symbols')
    .max(50, 'Maximum 50 symbols')
    .required('회사명 is required'),
  regNo: Yup.string().max(50, 'Maximum 50 symbols').required('사업자번호 is required'),
})

const CompanyEditModalForm: FC<FormProps> = ({company, isCompanyLoading, onClose}) => {
  const {refetch} = useQueryResponse()
  const formik = useFormik({
    initialValues: company,
    enableReinitialize: true,
    validationSchema: editCompanySchema,
    onSubmit: async (values, {setSubmitting}) => {
      setSubmitting(true)
      try {
        if (isNotEmpty(values.id)) {
          await updateCompany(values)
        } else {
          await createCompany(values)
        }
        onClose(true)
      } catch (ex) {
        console.error(ex)
      } finally {
        setSubmitting(false)
      }
    },
  })

  return (
    <>
      <form id='kt_modal_add_company_form' className='form' onSubmit={formik.handleSubmit} noValidate>
        <div
          className='d-flex flex-column scroll-y me-n7 pe-7'
          id='kt_modal_add_company_scroll'
          data-kt-scroll='true'
          data-kt-scroll-activate='{default: false, lg: true}'
          data-kt-scroll-max-height='auto'
          data-kt-scroll-dependencies='#kt_modal_add_company_header'
          data-kt-scroll-wrappers='#kt_modal_add_company_scroll'
          data-kt-scroll-offset='300px'
        >
          <div className='fv-row mb-7'>
            <label className='required fw-bold fs-6 mb-2'>법인여부</label>
            <select
              className='form-select form-select-solid fw-bolder'
              {...formik.getFieldProps('compType')}
            >
              <option value='Y'>법인</option>
              <option value='N'>개인</option>
            </select>
          </div>

          <div className='fv-row mb-7'>
            <label className='required fw-bold fs-6 mb-2'>회사명</label>
            <input
              placeholder='회사명'
              {...formik.getFieldProps('name')}
              type='text'
              name='name'
              className={clsx(
                'form-control form-control-solid mb-3 mb-lg-0',
                {'is-invalid': formik.touched.name && formik.errors.name},
                {
                  'is-valid': formik.touched.name && !formik.errors.name,
                }
              )}
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
            {formik.touched.name && formik.errors.name && (
              <div className='fv-plugins-message-container'>
                <div className='fv-help-block'>
                  <span role='alert'>{formik.errors.name}</span>
                </div>
              </div>
            )}
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>회사명(영문)</label>
            <input
              placeholder='회사명(영문)'
              {...formik.getFieldProps('nameEn')}
              type='text'
              name='nameEn'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='required fw-bold fs-6 mb-2'>사업자번호</label>
            <input
              placeholder='사업자번호'
              {...formik.getFieldProps('regNo')}
              className={clsx(
                'form-control form-control-solid mb-3 mb-lg-0',
                {'is-invalid': formik.touched.regNo && formik.errors.regNo},
                {
                  'is-valid': formik.touched.regNo && !formik.errors.regNo,
                }
              )}
              type='text'
              name='regNo'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
            {formik.touched.regNo && formik.errors.regNo && (
              <div className='fv-plugins-message-container'>
                <span role='alert'>{formik.errors.regNo}</span>
              </div>
            )}
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>법인번호</label>
            <input
              placeholder='법인번호'
              {...formik.getFieldProps('corpNo')}
              type='text'
              name='corpNo'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>대표자 명</label>
            <input
              placeholder='대표자 명'
              {...formik.getFieldProps('owner')}
              type='text'
              name='owner'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>업종</label>
            <input
              placeholder='업종'
              {...formik.getFieldProps('bizCategory')}
              type='text'
              name='bizCategory'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>업태</label>
            <input
              placeholder='업태'
              {...formik.getFieldProps('bixType')}
              type='text'
              name='bixType'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>우편번호</label>
            <input
              placeholder='우편번호'
              {...formik.getFieldProps('zipcode')}
              type='text'
              name='zipcode'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>주소1</label>
            <input
              placeholder='주소1'
              {...formik.getFieldProps('addr1')}
              type='text'
              name='addr1'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>주소2</label>
            <input
              placeholder='주소2'
              {...formik.getFieldProps('addr2')}
              type='text'
              name='addr2'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='fw-bold fs-6 mb-2'>전화번호</label>
            <input
              placeholder='전화번호'
              {...formik.getFieldProps('phone')}
              type='text'
              name='phone'
              className='form-control form-control-solid mb-3 mb-lg-0'
              autoComplete='off'
              disabled={formik.isSubmitting || isCompanyLoading}
            />
          </div>

          <div className='fv-row mb-7'>
            <label className='required fw-bold fs-6 mb-2'>삭제여부</label>
            <select
              className='form-select form-select-solid fw-bolder'
              {...formik.getFieldProps('deleted')}
            >
              <option value='N'>아니오</option>
              <option value='Y'>예</option>
            </select>
          </div>

          <div className='fv-row mb-7'>
            <label className='required fw-bold fs-6 mb-2'>만료여부</label>
            <select
              className='form-select form-select-solid fw-bolder'
              {...formik.getFieldProps('expired')}
            >
              <option value='N'>아니오</option>
              <option value='Y'>예</option>
            </select>
          </div>
        </div>

        <div className='text-center pt-15'>
          <button
            type='reset'
            onClick={() => onClose()}
            className='btn btn-light me-3'
            data-kt-users-modal-action='cancel'
            disabled={formik.isSubmitting || isCompanyLoading}
          >
            Discard
          </button>

          <button
            type='submit'
            className='btn btn-primary'
            data-kt-users-modal-action='submit'
            disabled={isCompanyLoading || formik.isSubmitting || !formik.isValid || !formik.touched}
          >
            <span className='indicator-label'>Submit</span>
            {(formik.isSubmitting || isCompanyLoading) && (
              <span className='indicator-progress'>
                Please wait...{' '}
                <span className='spinner-border spinner-border-sm align-middle ms-2'></span>
              </span>
            )}
          </button>
        </div>
      </form>
      {(formik.isSubmitting || isCompanyLoading) && <CompaniesListLoading />}
    </>
  )
}

export {CompanyEditModal}