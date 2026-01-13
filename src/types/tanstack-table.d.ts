import {
    ColumnDef as TanStackColumnDef,
    ColumnMeta as TanStackColumnMeta,
} from '@tanstack/react-table';

declare module '@tanstack/react-table' {
    interface ColumnMeta<TData extends AnimateSharedLayoutProps, TValue> {
        align?: 'left' | 'center' | 'right';
    }
}