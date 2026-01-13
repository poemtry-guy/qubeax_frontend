export interface SysModule {
    id: number;
    verModule: string;
    moduleType: string;
    fileId?: number;
    majorUpdate: string;
    comment: string;
    targetGws?: string;
    targetGwList?: string[];
    insertDt: string;
    insertUser?: number;
}

export interface SysModuleStatus {
    moduleId: number;
    gwId: string;
    gwName: string;
    isRecv: string;
    isUpdated: string;
    recvDt?: string;
    updateDt?: string;
}

export interface SysModuleSearch {
    type?: string
    version?: string
    page?: number
    size?: number
    sort?: string[]
}

export interface Page<T> {
    content: T[];
    pageable: {
        sort: {
            empty: boolean;
            sorted: boolean;
            unsorted: boolean;
        };
        offset: number;
        pageNumber: number;
        pageSize: number;
        paged: boolean;
        unpaged: boolean;
    };
    last: boolean;
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
    sort: {
        empty: boolean;
        sorted: boolean;
        unsorted: boolean;
    };
    first: boolean;
    numberOfElements: number;
    empty: boolean;
}

export interface SysPluginFile {
    fileId: number;
    originalName: string;
    fileExt: string;
    fileSize: number;
    mimeType: string;
    relatedTable: string;
    relatedId: string;
    insertDt: string;
    insertUser: number;
    relatedName?: string;
    relatedType?: string;
    locationName?: string;
    companyName?: string;
}

export interface SysPluginFileDetail extends SysPluginFile {
    history: SysPluginFile[];
}

export interface SysPluginFileSearch {
    companyId?: number;
    type?: string;
    keyword?: string;
    page?: number;
    size?: number;
    sort?: string[];
}
