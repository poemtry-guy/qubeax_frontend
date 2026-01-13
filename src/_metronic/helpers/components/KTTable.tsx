import { FC, PropsWithChildren } from 'react';

const KTTable: FC<PropsWithChildren> = ({ children }) => {
  return (
    <div className='table-responsive'>
      <table className='table align-middle table-hover table-rounded border table-row-gray-300 gy-4'>
        {children}
      </table>
    </div>
  );
};

export { KTTable };
