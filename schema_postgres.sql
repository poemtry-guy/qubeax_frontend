-------------------------------------------------------------
-- SYS_MENU

-- 1. 테이블 생성 DDL
CREATE TABLE sys_menu (
    -- 기본 키 및 식별자
    menu_id             VARCHAR(20) PRIMARY KEY,    -- 메뉴 고유 ID (PK)
    
    -- 기본 정보
    menu_name_ko        VARCHAR(100) NOT NULL,      -- 메뉴명 (한글)
    menu_name_en        VARCHAR(100),               -- 메뉴명 (영문)
    
    -- 계층 구조 및 경로
    parent_menu_id      VARCHAR(20),                -- 상위 메뉴 ID (NULL이면 최상위 메뉴)
    menu_level          INTEGER NOT NULL DEFAULT 1, -- 메뉴 깊이 (1부터 시작)
    menu_url            VARCHAR(255),               -- 메뉴 클릭 시 이동할 URL/라우트
    menu_icon           VARCHAR(50),                -- 메뉴 아이콘 정보
    
    -- 권한 및 관리
    default_role_code   VARCHAR(10) NOT NULL,       -- 해당 메뉴의 기본 접근 허용 역할 코드 (sys_code 참조)
    sort_seq            INTEGER NOT NULL DEFAULT 1, -- 메뉴 정렬 순서
    use_yn              CHAR(1) NOT NULL DEFAULT 'Y', -- 사용 여부 (Y/N)
    
    -- 제약 조건
    -- 상위 메뉴 ID가 자기 자신을 참조 (Self-Reference)
    CONSTRAINT fk_sys_menu_parent
        FOREIGN KEY (parent_menu_id) 
        REFERENCES sys_menu (menu_id)
        ON DELETE RESTRICT
);

-- 2. 인덱스 생성
-- 메뉴 계층 구조 탐색 및 정렬에 사용될 인덱스
CREATE INDEX idx_sys_menu_parent_sort ON sys_menu (parent_menu_id, sort_seq);
-- 기본 역할별 메뉴 조회를 위한 인덱스
CREATE INDEX idx_sys_menu_role ON sys_menu (default_role_code);

-- 3. 테이블 및 컬럼 설명 저장 (COMMENT ON)
COMMENT ON TABLE sys_menu IS '시스템 메뉴 마스터 정보 관리 테이블';

delete from sys_menu;
commit;

insert into sys_menu values ('SYS_0001', '시스템관리', 'System Manage', null, 1, '/sys', '', 'MANAGER', 1, 'Y');
insert into sys_menu values ('SYS_1001', '사용자', 'Users', 'SYS_0001', 2, '/sys/users', '', 'MANAGER', 1, 'Y');
insert into sys_menu values ('SYS_1002', '설비/센서', 'Devices', 'SYS_0001', 2, '/sys/equipments', '', 'MANAGER', 2, 'Y');
insert into sys_menu values ('SYS_1003', '코드관리', 'Codes', 'SYS_0001', 2, '/sys/codes', '', 'MANAGER', 3, 'Y');

insert into sys_menu values ('WORK_0001', '작업', 'Work Order', null, 1, '/works', '', 'MANAGER', 2, 'Y');
insert into sys_menu values ('WORK_1001', '작업관리', 'Work', 'WORK_0001', 2, '/works/manage', '', 'MANAGER', 1, 'Y');
insert into sys_menu values ('WORK_1002', '일정관리', 'Calendar', 'WORK_0001', 2, '/works/calendar', '', 'MANAGER', 2, 'Y');
insert into sys_menu values ('WORK_1003', '작업자 투입관리', 'Info', 'WORK_0001', 2, '/works/input', '', 'MANAGER', 3, 'Y');
insert into sys_menu values ('WORK_1004', '실시간 현황', 'RT Status', 'WORK_0001', 2, '/works/rt', '', 'MANAGER', 4, 'Y');


insert into sys_menu values ('FAC_0001', '설비현황', 'Work Order', null, 1, '/fac', '', 'MANAGER', 3, 'Y');
insert into sys_menu values ('FAC_1001', '실시간모니터링', 'Work', 'FAC_0001', 2, '/fac/monitoring', '', 'MANAGER', 1, 'Y');
insert into sys_menu values ('FAC_1002', '예방보전일정', 'Calendar', 'FAC_0001', 2, '/fac/calendar', '', 'MANAGER', 2, 'Y');
insert into sys_menu values ('FAC_1003', '설비 로그/알람', 'Info', 'FAC_0001', 2, '/fac/logs', '', 'MANAGER', 3, 'Y');
insert into sys_menu values ('FAC_1004', '설비 가동율', 'RT Status', 'FAC_0001', 2, '/fac/wrate', '', 'MANAGER', 4, 'Y');
insert into sys_menu values ('FAC_1005', 'OEE', 'OEE', 'FAC_0001', 2, '/fac/oee', '', 'MANAGER', 5, 'Y');
insert into sys_menu values ('FAC_1006', '자동제어', 'OEE', 'FAC_0001', 2, '/fac/control', '', 'MANAGER', 6, 'Y');

insert into sys_menu values ('ALA_0001', '알람/알림', 'Work Order', null, 1, '/logs', '', 'MANAGER', 4, 'Y');
insert into sys_menu values ('ALA_1001', '실시간 설비알람', 'Work', 'ALA_0001', 2, '/logs/rtfac', '', 'MANAGER', 1, 'Y');
insert into sys_menu values ('ALA_1002', '알람 규칙', 'Work', 'ALA_0001', 2, '/logs/rules', '', 'MANAGER', 2, 'Y');
insert into sys_menu values ('ALA_1003', '제어이력', 'Calendar', 'ALA_0001', 2, '/logs/controls', '', 'MANAGER', 3, 'Y');
insert into sys_menu values ('ALA_1004', '데이터이력', 'Info', 'ALA_0001', 2, '/logs/dataes', '', 'MANAGER', 4, 'Y');
insert into sys_menu values ('ALA_1005', '장애이력', 'RT Status', 'ALA_0001', 2, '/logs/errors', '', 'MANAGER', 5, 'Y');


insert into sys_menu values ('STAT_0001', '통계/리포트', 'Work Order', null, 1, '/stat', '', 'MANAGER', 4, 'Y');
insert into sys_menu values ('STAT_1001', '유휴전력통계', 'Work', 'STAT_0001', 2, '/stat/spo', '', 'MANAGER', 1, 'Y');
insert into sys_menu values ('STAT_1002', '가동율통계', 'Work', 'STAT_0001', 2, '/logs/workrate', '', 'MANAGER', 2, 'Y');
insert into sys_menu values ('STAT_1003', 'AI 분석', 'Calendar', 'STAT_0001', 2, '/logs/aiala', '', 'MANAGER', 3, 'Y');







-------------------------------------------------------------
-- SYS_CODE

CREATE TABLE sys_code (
    -- 기본 키 및 식별자
    grp_code        VARCHAR(10) NOT NULL,    -- 그룹 코드 (예: 'SENS_TYP', 'STATUS')
    code            VARCHAR(10) NOT NULL,    -- 개별 코드 (예: 'TEMP', 'ACT', '01')
    
    -- 계층 구조 관리
    parent_grp_code VARCHAR(10),             -- 상위 그룹 코드
    parent_code     VARCHAR(10),             -- 상위 개별 코드
    
    -- 코드 값 및 설명
    code_name_ko    VARCHAR(100) NOT NULL, -- 코드명 (한글)
    code_name_en    VARCHAR(100),            -- 코드명 (영어)
    ext_val         VARCHAR(50),			 -- 기타 값 1
    ext_val2        VARCHAR(50),			 -- 기타 값 2
    ext_val3        VARCHAR(50),			 -- 기타 값 3 
    code_desc       VARCHAR(255),            -- 코드에 대한 상세 설명
    
    -- 관리 속성
    sort_seq        INTEGER      NOT NULL DEFAULT 1, -- 정렬 순서
    use_yn          CHAR(1)      NOT NULL DEFAULT 'Y', -- 사용 여부 (Y/N)
    
    -- 공통 필드 (Common Fields)
    insert_dt           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    insert_user         bigint,
    update_dt           TIMESTAMP,
    update_user         bigint,
    
    -- 제약 조건
    PRIMARY KEY (grp_code, code)
);

-- 인덱스 생성
CREATE INDEX idx_sys_code_01 ON sys_code (grp_code);
CREATE INDEX idx_sys_code_02 ON sys_code (parent_grp_code, parent_code);


-------------------------------------------------------------
-- SYS FILE

CREATE TABLE sys_file (
    -- 기본 키 및 고유 식별자
    file_id             BIGSERIAL PRIMARY KEY,      -- 파일 정보 관리 테이블의 고유 ID (Primary Key)
    file_uuid           UUID NOT NULL UNIQUE,       -- 실제 파일 시스템에 저장된 이름으로 사용되는 고유 UUID
    -- 파일 메타데이터
    original_name       VARCHAR(255) NOT NULL,      -- 사용자가 업로드한 원본 파일 이름
    file_ext            VARCHAR(10),                -- 파일 확장자 (예: 'pdf', 'jpg')
    file_size           BIGINT,                     -- 파일 크기 (Byte 단위)
    mime_type           VARCHAR(100),               -- 파일의 MIME 타입 (예: 'application/pdf')
    -- 저장 위치
    path        		VARCHAR(255) NOT NULL,      -- 파일이 저장된 물리적 경로 또는 클라우드 스토리지 경로/버킷
    -- 연관 정보 (범용 첨부 파일 관리)
    related_table       VARCHAR(50),                -- 파일이 연결된 상위 테이블 이름 (예: 'sys_company', 'sys_user')
    related_id          BIGINT,                     -- 상위 테이블의 Primary Key 값
    -- 관리 속성
    is_public           BOOLEAN NOT NULL DEFAULT FALSE, -- 외부 공개 가능 여부 (FALSE: 내부용, TRUE: 공개 가능)
    -- 공통 필드 (Audit Trail)
    insert_dt           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 등록일시
    insert_user         bigint,       -- 등록자 ID
    update_dt           TIMESTAMP,                  -- 수정일시
    update_user         bigint                 -- 수정자 ID
);

-- 2. 인덱스 생성
-- UUID는 파일 접근의 핵심이므로 UNIQUE 인덱스를 포함한 PRIMARY KEY와 별개로 빠른 조회를 위해 인덱스를 생성합니다.
CREATE INDEX idx_sys_file_uuid ON sys_file (file_uuid); 

-- 연관 테이블 및 ID에 대한 인덱스 생성 (특정 게시글이나 설비에 첨부된 파일 조회 효율화)
CREATE INDEX idx_sys_file_related ON sys_file (related_table, related_id);


-------------------------------------------------------------
-- INFO COMPANY

CREATE TABLE info_company (
    company_id          BIGSERIAL PRIMARY KEY,		-- 회사 ID 자동증가
    company_name        VARCHAR(100) NOT NULL,		-- 회사 명
    company_name_en     VARCHAR(100),				-- 회사 명 영문 (Sub에 사용을 위해 특수문자 X)
    company_type        bpchar(1) DEFAULT 'C'::bpchar NOT NULL,		-- 회사 타입 (C 법인, P 개인)
    reg_no              VARCHAR(12) NOT NULL,		-- 사업자번호
    corp_no             VARCHAR(12),				-- 법인번호
    ceo_name            VARCHAR(50),				-- 대표자 명
    biz_category        VARCHAR(100),				-- 업종
    biz_type   			VARCHAR(100),				-- 업태
    zipcode         	VARCHAR(10),				-- 우편번호
    addr_main	        VARCHAR(255) NOT NULL,		-- 주소 1
    addr_sub      		VARCHAR(100),				-- 주소 2
    phone          		VARCHAR(100),				-- 전화번호
    fax					VARCHAR(100),				-- FAX 번호
    website				VARCHAR(255),				-- Web Site 주소
    contact_email       VARCHAR(100),				-- 연락 Email
    bill_email			VARCHAR(100),				-- 계산서 Email
    deleted 			bpchar(1) DEFAULT 'N'::bpchar NULL,		-- 삭제여부
    expired 			bpchar(1) DEFAULT 'N'::bpchar NULL,		-- 만료여부
    approval 			bpchar(1) DEFAULT 'N'::bpchar NULL,		-- 승인여부
    file_logo			bigint,						-- logo 기본
    file_logo_width		bigint,						-- logo 가로 길게
    memo                TEXT,						-- 메모
    insert_dt           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    insert_user         bigint,
    update_dt           TIMESTAMP,
    update_user         bigint,
    
	-- FK 1: 일반 로고 파일
    CONSTRAINT fk_info_company_logo_file
        FOREIGN KEY (file_logo) 
        REFERENCES sys_file (file_id) 
        ON DELETE SET NULL,
        
    -- FK 2: 작은 로고 파일
    CONSTRAINT fk_info_company_logo_file_small
        FOREIGN KEY (file_logo_width) 
        REFERENCES sys_file (file_id) 
        ON DELETE SET NULL    
    
);

-- 2. 인덱스 생성
CREATE UNIQUE INDEX idx_info_company_reg_no ON info_company (reg_no);
CREATE INDEX idx_info_company_name ON info_company (company_name);

CREATE INDEX idx_info_company_logo_file_id ON info_company (file_logo);
CREATE INDEX idx_info_company_logo_file_id_small ON info_company (file_logo_width);

-- 테이블 자체에 대한 코멘트
COMMENT ON TABLE info_company IS '회사 정보 관리 테이블';



-------------------------------------------------------------
-- SYS COMPANY_CODE

CREATE TABLE sys_company_code (
	company_id      BIGINT NOT NULL,          -- 소속 회사 ID (info_company 참조)
    -- 기본 키 및 식별자
    grp_code        VARCHAR(10) NOT NULL,    -- 그룹 코드 (예: 'SENS_TYP', 'STATUS')
    code            VARCHAR(10) NOT NULL,    -- 개별 코드 (예: 'TEMP', 'ACT', '01')
    
    -- 계층 구조 관리
    parent_grp_code VARCHAR(10),             -- 상위 그룹 코드
    parent_code     VARCHAR(10),             -- 상위 개별 코드
    
    -- 코드 값 및 설명
    code_name_ko    VARCHAR(100) NOT NULL, -- 코드명 (한글)
    code_name_en    VARCHAR(100),            -- 코드명 (영어)
    ext_val         VARCHAR(50),			 -- 기타 값 1
    ext_val2        VARCHAR(50),			 -- 기타 값 2
    ext_val3        VARCHAR(50),			 -- 기타 값 3 
    code_desc       VARCHAR(255),            -- 코드에 대한 상세 설명
    
    -- 관리 속성
    sort_seq        INTEGER      NOT NULL DEFAULT 1, -- 정렬 순서
    use_yn          CHAR(1)      NOT NULL DEFAULT 'Y', -- 사용 여부 (Y/N)
    
    -- 공통 필드 (Common Fields)
    insert_dt           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    insert_user         bigint,
    update_dt           TIMESTAMP,
    update_user         bigint,
    
    -- 제약 조건
    PRIMARY KEY (company_id, grp_code, code), -- 복합 기본 키
    
	-- FK: sys_company 참조
    CONSTRAINT fk_company_code_company
        FOREIGN KEY (company_id)
        REFERENCES info_company (company_id)
        ON DELETE CASCADE    
);

-- 인덱스 생성
CREATE INDEX idx_sys_company_code_01 ON sys_company_code (company_id, grp_code);
CREATE INDEX idx_sys_company_code_02 ON sys_company_code (company_id, parent_grp_code, parent_code);

COMMENT ON TABLE sys_company_code IS '회사 코드 테이블';




-------------------------------------------------------------
-- INFO USER

CREATE TABLE info_user (
    -- 기본 키 및 식별자
    user_id             BIGSERIAL PRIMARY KEY,      -- 사용자 고유 ID (PK, 자동 증가)
    company_id          BIGINT NOT NULL,            -- 회사 ID (sys_company 테이블 참조)
    
    -- 로그인 및 보안 정보
    login_id            VARCHAR(50) NOT NULL,       -- 로그인 ID (시스템 내 유일해야 함)
    password            VARCHAR(255) NOT NULL,      -- 비밀번호 해시 값 (일방향 해시 저장)
    
    -- 개인 정보
    name           		VARCHAR(50) NOT NULL,       -- 사용자 이름
    phone        		VARCHAR(50),                -- 전화번호 (암호화하여 저장됨을 가정)
    email               VARCHAR(100),               -- 이메일 주소 (유일해야 함)
    
    -- 회사 및 공장 정보
    position_code       VARCHAR(10),                -- 직책 코드 (예: 팀장, 매니저) (sys_company_code 참조)
    rank_code           VARCHAR(10),                -- 직급 코드 (예: 사원, 대리) (sys_company_code 참조)
    plant_code          VARCHAR(10),                -- 공장/사업장 구분 코드 (예: P1, P2) (sys_code 참조)

    user_role			VARCHAR(10),				-- 권한 LEVEL (ADMIN, MANAGER, USER, WORKER, GUEST)
    
    -- 상태 및 동의 정보
    deleted				CHAR(1) not null default 'N', -- 삭제 여부
    expired				CHAR(1) not null default 'N', -- 만료 여부
    pwd_temp			CHAR(1) not null default 'N', -- 임시 패스워드 발급 여부
    agree_marketing     CHAR(1) NOT NULL DEFAULT 'Y', -- 마케팅 정보 수신 동의 여부 (Y/N)
    agree_term     		CHAR(1) NOT NULL DEFAULT 'Y', -- 개인정보 약관 동의 여부 (Y/N)
    use_alarm			CHAR(1) not null default 'Y', -- 알람 수신 여부
    use_mobile_app		CHAR(1) not null default 'N', -- 모바일 App 사용여부
    device_type			CHAR(1) not null default 'A', -- 모바일 App 사용여부 (Android, iOS)
    device_token		VARCHAR(100), 				-- FCM Token
    
    last_login_dt       TIMESTAMP,                  -- 최종 로그인 일시
    
    -- 공통 필드 (Audit Trail)
    insert_dt           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, 
    insert_user         bigint,       
    update_dt           TIMESTAMP,                  
    update_user         bigint,
    
    -- 제약 조건
    CONSTRAINT uk_info_user_login_id UNIQUE (login_id),
    CONSTRAINT uk_info_user_email UNIQUE (email),
    
    -- FK: 회사 정보 연계
    CONSTRAINT fk_info_user_company
        FOREIGN KEY (company_id) 
        REFERENCES info_company (company_id) 
        ON DELETE RESTRICT -- 회사 정보 삭제 시 사용자 정보도 삭제해야 하므로 RESTRICT
);

-- 2. 인덱스 생성
CREATE INDEX idx_info_user_company_id ON info_user (company_id);
CREATE INDEX idx_info_user_plant ON info_user (plant_code);

-- 3. 테이블 및 컬럼 설명 저장 (COMMENT ON)
COMMENT ON TABLE info_user IS '시스템 사용자 정보 관리 테이블';




-------------------------------------------------------------
-- INFO USER TOKEN


-- 1. 테이블 생성 DDL
CREATE TABLE info_user_token (
    -- 기본 키 및 식별자
    token_id            BIGSERIAL PRIMARY KEY,      -- 토큰 정보 레코드의 고유 ID (PK)
    
    -- 연관 정보
    user_id             BIGINT NOT NULL,            -- 토큰 소유 사용자 ID (info_user 테이블 참조)
    
    -- 토큰 및 상태 정보
    refresh_token       VARCHAR(255) NOT NULL UNIQUE, -- 실제 Refresh Token 값 (또는 해시/UUID)
    expires_at          TIMESTAMP NOT NULL,         -- 토큰 만료 일시
    is_revoked          BOOLEAN NOT NULL DEFAULT FALSE, -- 토큰 회수/무효화 여부 (TRUE 시 사용 불가)
    
    -- 보안 및 이력
    issued_ip           VARCHAR(40),                -- 토큰 발급 시 IP 주소 (IPv4 15, IPv6 39)
    last_used_at        TIMESTAMP,                  -- 토큰 최종 사용 (AT 재발급) 일시
    
    -- FK: 사용자 정보 연계
    CONSTRAINT fk_info_user_token_user
        FOREIGN KEY (user_id) 
        REFERENCES info_user (user_id) 
        ON DELETE CASCADE -- 사용자가 삭제되면 관련 토큰도 삭제 (보안 조치)
);

-- 2. 인덱스 생성
-- 사용자별 토큰 목록 조회를 위한 인덱스
CREATE INDEX idx_info_user_token_user_id ON info_user_token (user_id);
-- 만료되지 않은 토큰의 빠른 검색을 위한 복합 인덱스
CREATE INDEX idx_info_user_token_active ON info_user_token (is_revoked, expires_at);

-- 3. 테이블 및 컬럼 설명 저장 (COMMENT ON)
COMMENT ON TABLE info_user_token IS '사용자 Refresh Token 관리 테이블';




/*
 * SYS_APIKEY
 */

CREATE TABLE sys_apikey (
    -- 기본 키 및 식별자
    apikey_id           BIGSERIAL PRIMARY KEY,      -- API 키 레코드의 고유 ID (PK)
    company_id          BIGINT NOT NULL,            -- 소유 회사 ID (sys_company 테이블 참조)
    
    -- 키 정보
    api_key             VARCHAR(255) NOT NULL UNIQUE, -- 발급된 API 키 값 (고유해야 함)
    key_name            VARCHAR(100) NOT NULL,      -- 키의 용도 또는 이름 (예: 'Mobile App Access')
    
    -- 권한 및 제어
    api_role            VARCHAR(10),                -- 키가 가지는 권한/역할 코드 (예: 'READ', 'FULL') (sys_code 참조)
    ip_whitelist        TEXT,                       -- 접근을 허용할 IP 주소 목록 (JSON 배열 또는 콤마 구분 문자열)
    
    -- 상태 및 만료
    expires_at          TIMESTAMP,                  -- 키 만료 일시 (NULL이면 영구적)
    is_active           CHAR(1) not null default 'Y', -- 키 활성 상태 (TRUE: 사용 가능, FALSE: 비활성화)
    last_used_at        TIMESTAMP,                  -- 키 최종 사용 일시 (모니터링용)
    
    -- 공통 필드 (Audit Trail)
    insert_dt           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 등록일시 (키 발급 시점)
    insert_user         bigint,       -- 등록자 ID
    update_dt           TIMESTAMP,                  -- 수정일시
    update_user         bigint,                -- 수정자 ID
    
    -- 제약 조건
    
    -- FK: 회사 정보 연계
    CONSTRAINT fk_sys_apikey_company
        FOREIGN KEY (company_id) 
        REFERENCES info_company (company_id) 
        ON DELETE CASCADE -- 회사가 삭제되면 관련 API 키도 삭제
);

-- 2. 인덱스 생성
-- 회사별 키 목록 조회를 위한 인덱스
CREATE INDEX idx_sys_apikey_company_id ON sys_apikey (company_id);
-- 활성화된 키의 빠른 검증 및 만료 확인을 위한 복합 인덱스
CREATE INDEX idx_sys_apikey_active_check ON sys_apikey (is_active, expires_at);

-- 3. 테이블 및 컬럼 설명 저장 (COMMENT ON)
COMMENT ON TABLE sys_apikey IS '회사별 API 접근 키 관리 테이블';

/*
 * 회사별 메뉴 사용 설정
 */
CREATE TABLE sys_company_menu (
    company_id      BIGINT NOT NULL,
    menu_id         VARCHAR(20) NOT NULL,
    
    use_yn          CHAR(1) NOT NULL DEFAULT 'Y',
    
    insert_dt       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    insert_user     bigint,
    
    PRIMARY KEY (company_id, menu_id),
    CONSTRAINT fk_comp_menu_company FOREIGN KEY (company_id) REFERENCES info_company (company_id) ON DELETE CASCADE,
    CONSTRAINT fk_comp_menu_menu FOREIGN KEY (menu_id) REFERENCES sys_menu (menu_id) ON DELETE CASCADE
);
COMMENT ON TABLE sys_company_menu IS '회사별 메뉴 사용 가능 여부 설정 테이블';

/**
 * 회사 Role 별 메뉴
 */
CREATE TABLE sys_company_role_menu (
    company_id      BIGINT NOT NULL,
    user_role       VARCHAR(10) NOT NULL,
    menu_id         VARCHAR(20) NOT NULL,
    
    can_read        CHAR(1) NOT NULL DEFAULT 'Y',
    can_write       CHAR(1) NOT NULL DEFAULT 'N',
    can_delete      CHAR(1) NOT NULL DEFAULT 'N',
    can_export      CHAR(1) NOT NULL DEFAULT 'N',
    
    insert_dt       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    insert_user     bigint,
    
    -- PK: 한 회사, 한 역할, 한 메뉴에 대한 권한 설정은 하나여야 함
    PRIMARY KEY (company_id, user_role, menu_id),
    
    -- FKs: 세 개의 마스터 테이블 참조
    CONSTRAINT fk_comp_role_perm_company FOREIGN KEY (company_id) REFERENCES info_company (company_id) ON DELETE CASCADE,
    CONSTRAINT fk_comp_role_perm_menu FOREIGN KEY (menu_id) REFERENCES sys_menu (menu_id) ON DELETE CASCADE
);
CREATE INDEX idx_comp_role_menu_comp_role ON sys_company_role_menu (company_id);

COMMENT ON TABLE sys_company_role_menu IS '회사별 역할에 따른 메뉴 세부 권한(CRUD) 테이블';


