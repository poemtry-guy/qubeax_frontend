import { FC } from 'react';
import { KTIcon } from '..';

type KTTableHeaderProps = {
    headers: Array<{
        key: string;
        value: string;
        className?: string;
        sortable?: boolean;
    }>;
    onSort: (sort: { key: string; order: 'asc' | 'desc' }) => void;
    sort?: {
        key: string;
        order: 'asc' | 'desc';
    };
};

const KTTableHeader: FC<KTTableHeaderProps> = ({ headers, onSort, sort }) => {
    return (
        <thead>
            <tr className='text-center fw-bold fs-7 text-gray-800 border-bottom-2 border-gray-300 bg-light'>
                {headers.map((header) => (
                    <th
                        key={header.key}
                        className={header.className}
                        style={{ cursor: header.sortable ? 'pointer' : 'default' }}
                        onClick={() => {
                            if (header.sortable) {
                                onSort({
                                    key: header.key,
                                    order: sort?.key === header.key && sort?.order === 'asc' ? 'desc' : 'asc',
                                });
                            }
                        }}
                    >
                        {header.value}
                        {sort?.key === header.key && (
                            <KTIcon
                                iconName={sort.order === 'asc' ? 'arrow-up' : 'arrow-down'}
                                className='ms-2'
                            />
                        )}
                    </th>
                ))}
            </tr>
        </thead>
    );
};

export { KTTableHeader };
