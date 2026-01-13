import { FC, useState, useMemo } from 'react';
import { Modal } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { KTIcon, KTTable, KTTableHeader } from '../../../_metronic/helpers';
import { Pagination } from '../../components/pagination/Pagination';
import { EqpGateway } from '../eqp/map/core/_models';
import { getGateways } from '../eqp/map/core/_requests';

type Props = {
    show: boolean;
    handleClose: () => void;
    onSelectGateway: (gateway: EqpGateway) => void;
};

const GatewaySelectModal: FC<Props> = ({ show, handleClose, onSelectGateway }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' }>({ key: 'gwId', order: 'asc' });

    const { data, isLoading, isError } = useQuery({
        queryKey: ['gateways', 'unassigned', searchTerm, show],
        queryFn: () => getGateways(`page=0&size=1000&sort=${sort.key},${sort.order}&keyword=${searchTerm}`),
        enabled: show,
    });

    const filteredGateways = useMemo(() => {
        if (!data?.content) return [];
        return data.content.filter(gw => !gw.companyId || !gw.locationId);
    }, [data]);

    const paginatedGateways = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;
        return filteredGateways.slice(startIndex, startIndex + pageSize);
    }, [filteredGateways, currentPage, pageSize]);

    const totalPages = Math.ceil(filteredGateways.length / pageSize);

    const headers = useMemo(
        () => [
            { key: 'gwSerial', value: 'Serial No', className: 'min-w-100px', sortable: true },
            { key: 'gwName', value: '게이트웨이 명', className: 'min-w-100px', sortable: true },
        ],
        []
    );

    const handleSearch = () => {
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    return (
        <Modal show={show} onHide={handleClose} size='lg' centered>
            <Modal.Header closeButton>
                <Modal.Title>게이트웨이 선택</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className='d-flex align-items-center justify-content-end mb-5'>
                    <div className='d-flex align-items-center position-relative my-1'>
                        <KTIcon iconName='magnifier' className='fs-3 position-absolute ms-2' />
                        <input
                            type='text'
                            className='form-control form-control-sm ps-10'
                            placeholder='Serial No, Name'
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        />
                    </div>
                    <button type='button' className='btn btn-outline btn-sm btn-active-light-primary ms-2' onClick={handleSearch}>
                        <KTIcon iconName='magnifier' className='fs-3' />
                        검색
                    </button>
                </div>

                <KTTable>
                    <KTTableHeader headers={headers} onSort={setSort} sort={sort} />
                    <tbody className='text-gray-600 text-center border-bottom fw-bold'>
                        {isLoading ? (
                            <tr><td colSpan={headers.length}>로딩 중...</td></tr>
                        ) : isError ? (
                            <tr><td colSpan={headers.length}>오류 발생</td></tr>
                        ) : paginatedGateways.length > 0 ? (
                            paginatedGateways.map((gw) => (
                                <tr key={gw.gwId} onClick={() => onSelectGateway(gw)} style={{ cursor: 'pointer' }}>
                                    <td>{gw.gwSerial}</td>
                                    <td>{gw.gwName}</td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={headers.length}>데이터가 없습니다.</td></tr>
                        )}
                    </tbody>
                </KTTable>
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                />
            </Modal.Body>
            <Modal.Footer>
                <button type='button' className='btn btn-sm btn-light' onClick={handleClose}>닫기</button>
            </Modal.Footer>
        </Modal>
    );
};

export default GatewaySelectModal;
