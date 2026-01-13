import React, { FC } from 'react';
import { flexRender, Header } from '@tanstack/react-table';
import { Company } from '../../core/_models';

type Props = {
  header: Header<Company, unknown>;
};

const CustomHeaderColumn: FC<Props> = ({ header }) => {
  return <>
    {flexRender(
      header.column.columnDef.header,
      header.getContext()
    )}
  </>;
};

export { CustomHeaderColumn };
