/*
SQLyog Community v13.3.0 (64 bit)
MySQL - 10.6.22-MariaDB-0ubuntu0.22.04.1 : Database - ciprox
*********************************************************************
*/

/*!40101 SET NAMES utf8 */;

/*!40101 SET SQL_MODE=''*/;

/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
CREATE DATABASE /*!32312 IF NOT EXISTS*/`ciprox` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci */;

USE `ciprox`;

/*Table structure for table `eqp_condev` */

DROP TABLE IF EXISTS `eqp_condev`;

CREATE TABLE `eqp_condev` (
  `cd_id` varchar(50) NOT NULL COMMENT '장비 ID',
  `gw_id` varchar(50) NOT NULL COMMENT '게이트웨이 UUID',
  `name` varchar(100) NOT NULL COMMENT '장비 명',
  `net_type` varchar(6) NOT NULL COMMENT '네트워크 타입',
  `sub_type` varchar(6) NOT NULL COMMENT 'Protocol 종류',
  `port` int(11) DEFAULT NULL COMMENT '포트번호 (TCP, UDP)',
  `ipaddr` varchar(15) DEFAULT NULL COMMENT 'IP 주소 (TCP, UDP)',
  `serial` varchar(50) DEFAULT NULL COMMENT 'Serial Port',
  `baud_rate` int(11) DEFAULT NULL COMMENT 'Baud Rate',
  `data_bis` int(11) DEFAULT NULL COMMENT 'Data bits',
  `parity` int(11) DEFAULT NULL COMMENT 'Parity',
  `stop_bits` float DEFAULT NULL COMMENT 'Stop bits',
  `time_out` int(11) DEFAULT NULL COMMENT '접속 Timeout 설정',
  `collect_interval` int(11) DEFAULT NULL COMMENT '수집주기 (millisec)',
  `location` varchar(100) DEFAULT NULL COMMENT '설치위치',
  `model_name` varchar(100) DEFAULT NULL COMMENT '모델명',
  `plugin_send` bigint(20) NOT NULL COMMENT '분석 플러그인 파일 ID',
  `deleted` char(1) DEFAULT 'N' COMMENT '삭제여부',
  `status` char(1) DEFAULT 'N' COMMENT '동작상태 (Y/N)',
  `last_recv_dt` datetime DEFAULT NULL COMMENT '최종 수신시간',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정사용자',
  PRIMARY KEY (`cd_id`,`gw_id`),
  UNIQUE KEY `UQ_cd_id` (`cd_id`),
  KEY `FK_eqp_gateway_TO_eqp_condev` (`gw_id`),
  CONSTRAINT `FK_eqp_gateway_TO_eqp_condev` FOREIGN KEY (`gw_id`) REFERENCES `eqp_gateway` (`gw_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�뿰寃곗옣移� �젙蹂� (吏곸젒 �젒�냽 �옣鍮� PLC �벑)';

/*Table structure for table `eqp_control` */

DROP TABLE IF EXISTS `eqp_control`;

CREATE TABLE `eqp_control` (
  `cl_id` varchar(50) NOT NULL COMMENT '제어 ID',
  `dv_id` varchar(50) NOT NULL COMMENT '수집대상 장치 ID',
  `cd_id` varchar(50) NOT NULL COMMENT '연결장치 ID',
  `ref_sensor` varchar(50) DEFAULT NULL COMMENT '참조 센서 ID',
  `type` varchar(6) NOT NULL COMMENT '제어타입 (code CT 참조)',
  `name` varchar(100) NOT NULL COMMENT '제어 명',
  `idx` int(11) DEFAULT NULL COMMENT '제어 주소 또는 순번',
  `command` varchar(20) DEFAULT NULL COMMENT '제어 command 또는 주소',
  `setting` longtext DEFAULT NULL COMMENT '설정 JSON',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정 사용자',
  PRIMARY KEY (`cl_id`),
  UNIQUE KEY `UQ_cl_id` (`cl_id`),
  KEY `FK_eqp_sensor_TO_eqp_control` (`ref_sensor`),
  KEY `FK_eqp_device_TO_eqp_control` (`dv_id`,`cd_id`),
  CONSTRAINT `FK_eqp_sensor_TO_eqp_control` FOREIGN KEY (`ref_sensor`) REFERENCES `eqp_sensor` (`sn_id`),
  CONSTRAINT `eqp_control_ibfk_1` FOREIGN KEY (`dv_id`, `cd_id`) REFERENCES `eqp_device` (`dv_id`, `cd_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='장비 제어 정보'

/*Table structure for table `eqp_device` */

DROP TABLE IF EXISTS `eqp_device`;

CREATE TABLE `eqp_device` (
  `dv_id` varchar(50) NOT NULL COMMENT '수집대상 장치 ID',
  `cd_id` varchar(50) NOT NULL COMMENT '연결장치 ID',
  `name` varchar(100) NOT NULL COMMENT '장치 명',
  `status` char(1) DEFAULT 'N' COMMENT '동작상태 (Y/N)',
  `comment` varchar(512) DEFAULT NULL COMMENT '설명',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정 사용자',
  PRIMARY KEY (`dv_id`,`cd_id`),
  UNIQUE KEY `UQ_d_id` (`dv_id`),
  KEY `FK_eqp_condev_TO_eqp_device` (`cd_id`),
  CONSTRAINT `FK_eqp_condev_TO_eqp_device` FOREIGN KEY (`cd_id`) REFERENCES `eqp_condev` (`cd_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�닔吏� �옣移� �젙蹂� (PLC �뿰寃� �옣移�)';

/*Table structure for table `eqp_gateway` */

DROP TABLE IF EXISTS `eqp_gateway`;

CREATE TABLE `eqp_gateway` (
  `gw_id` varchar(50) NOT NULL COMMENT '게이트웨이 UUID',
  `serial` varchar(20) NOT NULL COMMENT '시리얼번호',
  `comp_id` bigint(20) DEFAULT NULL COMMENT '회사 ID',
  `name` varchar(100) NOT NULL COMMENT '게이트웨이 명',
  `site_id` bigint(20) DEFAULT NULL COMMENT '사이트 ID',
  `location` varchar(100) DEFAULT NULL COMMENT '설치위치',
  `status` char(1) DEFAULT 'N' COMMENT '동작상태 (Y/N)',
  `deleted` char(1) DEFAULT 'N' COMMENT '삭제여부 (Y/N)',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정 사용자',
  PRIMARY KEY (`gw_id`),
  UNIQUE KEY `UQ_gw_id` (`gw_id`),
  KEY `FK_gateway_compid` (`comp_id`),
  CONSTRAINT `FK_gateway_compid` FOREIGN KEY (`comp_id`) REFERENCES `info_comp` (`comp_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='게이트웨이 정보'

/*Table structure for table `eqp_gateway_network` */

DROP TABLE IF EXISTS `eqp_gateway_network`;

CREATE TABLE `eqp_gateway_network` (
  `gn_id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '네트워크 ID',
  `gw_id` varchar(50) NOT NULL COMMENT '게이트웨이 UUID',
  `type` varchar(6) NOT NULL COMMENT '네트워크 타입 (ETH, WIFI)',
  `ipaddr` varchar(15) NOT NULL COMMENT 'IP 정보',
  `dhcp` char(1) DEFAULT 'Y' COMMENT 'DHCP 여부',
  PRIMARY KEY (`gn_id`,`gw_id`),
  UNIQUE KEY `UQ_gn_id` (`gn_id`),
  KEY `FK_eqp_gateway_TO_eqp_gateway_network` (`gw_id`),
  CONSTRAINT `FK_eqp_gateway_TO_eqp_gateway_network` FOREIGN KEY (`gw_id`) REFERENCES `eqp_gateway` (`gw_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�꽕�젙 �꽕�듃�썙�겕 �젙蹂�';

/*Table structure for table `eqp_sensor` */

DROP TABLE IF EXISTS `eqp_sensor`;

CREATE TABLE `eqp_sensor` (
  `sn_id` varchar(50) NOT NULL COMMENT '센서 ID',
  `dv_id` varchar(50) NOT NULL COMMENT '수집대상 장치 ID',
  `cd_id` varchar(50) NOT NULL COMMENT '연결장치 ID',
  `type` varchar(6) NOT NULL COMMENT '센서타입 (code ST)',
  `sensor_cd` varchar(6) NOT NULL COMMENT '센서코드 (code ST level 2)',
  `name` varchar(50) NOT NULL COMMENT '센서명',
  `unit` varchar(10) DEFAULT NULL COMMENT '측정단위',
  `val_type` varchar(10) DEFAULT NULL COMMENT '측정값 (BOOL, INT, FLOAT, STRING)',
  `fpoint` int(11) DEFAULT NULL COMMENT '소수점 자리수',
  `idx` int(11) DEFAULT NULL COMMENT '패킷 순번',
  `chart_type` varchar(6) DEFAULT NULL COMMENT '표현 차트 종류',
  `threshold_max` double DEFAULT NULL COMMENT '임계치 최대값',
  `threshold_min` double DEFAULT NULL COMMENT '임계치 최소값',
  `expression` longtext DEFAULT NULL COMMENT '표현식 (value 별 표현식 JSON)',
  `show_dashboard` varchar(1) DEFAULT NULL COMMENT 'Dashboard 표시여부 (Y/N)',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최송 수정 사용자',
  PRIMARY KEY (`sn_id`),
  UNIQUE KEY `UQ_sn_id` (`sn_id`),
  KEY `FK_eqp_device_TO_eqp_sensor` (`dv_id`,`cd_id`),
  CONSTRAINT `eqp_sensor_ibfk_1` FOREIGN KEY (`dv_id`, `cd_id`) REFERENCES `eqp_device` (`dv_id`, `cd_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�꽱�꽌 �벑濡� �젙蹂�';

/*Table structure for table `eqp_sensor_val` */

DROP TABLE IF EXISTS `eqp_sensor_val`;

CREATE TABLE `eqp_sensor_val` (
  `sn_id` varchar(50) NOT NULL COMMENT '센서 ID',
  `type` varchar(10) DEFAULT NULL COMMENT '센서 값 Type',
  `val` varchar(50) DEFAULT NULL COMMENT '센서 값 1',
  `val_2` varchar(50) DEFAULT NULL COMMENT '센서 값 2',
  `val_3` varchar(50) DEFAULT NULL COMMENT '센서 값 3',
  `recv_dt` datetime DEFAULT NULL COMMENT '수신 시간',
  `version` bigint(20) DEFAULT 0,
  PRIMARY KEY (`sn_id`),
  CONSTRAINT `FK_eqp_sensor_TO_eqp_sensor_val` FOREIGN KEY (`sn_id`) REFERENCES `eqp_sensor` (`sn_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='최종 수신 센서 값'


/*Table structure for table `eqp_server` */

DROP TABLE IF EXISTS `eqp_server`;

CREATE TABLE `eqp_server` (
  `id` varchar(50) NOT NULL COMMENT '서버 ID',
  `gw_id` varchar(50) NOT NULL COMMENT '게이트웨이 UUID',
  `name` varchar(100) DEFAULT NULL COMMENT '서버 명',
  `type` varchar(6) DEFAULT NULL COMMENT '서버 타입 (RESTAPI, TCP �벑 - codes �뿰�룞)',
  `url` varchar(255) DEFAULT NULL COMMENT 'IP 또는 URL',
  `port` int(11) DEFAULT NULL COMMENT '접속 포트 번호',
  `apikey` varchar(255) DEFAULT NULL COMMENT 'bearer token API Key �젙蹂�',
  `userid` varchar(100) DEFAULT NULL COMMENT '접속정보 사용자 ID',
  `user_pwd` varchar(255) DEFAULT NULL COMMENT '접속정보 사용자 패스워드',
  `send_file` bigint(20) DEFAULT NULL COMMENT '서버 전송용 패킷 변환 파일 ID',
  `send_type` varchar(6) DEFAULT NULL COMMENT '전송 인증 종류 (None, Bearer 등)',
  `comment` varchar(512) DEFAULT NULL COMMENT '설명/추가정보',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정 사용자',
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_id` (`id`),
  KEY `FK_eqp_gateway_TO_eqp_server` (`gw_id`),
  CONSTRAINT `FK_eqp_gateway_TO_eqp_server` FOREIGN KEY (`gw_id`) REFERENCES `eqp_gateway` (`gw_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�뜲�씠�꽣 �쟾�넚 �꽌踰� �젙蹂�';

/*Table structure for table `info_comp` */

DROP TABLE IF EXISTS `info_comp`;

CREATE TABLE `info_comp` (
  `comp_id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `comp_type` char(1) NOT NULL DEFAULT 'Y' COMMENT '회사 번인 여부 (Y 법인, N 개인)',
  `name` varchar(100) NOT NULL COMMENT '회사명',
  `name_en` varchar(100) DEFAULT NULL COMMENT '회사영문명',
  `reg_no` varchar(12) DEFAULT NULL COMMENT '사업자번호',
  `corp_no` varchar(12) DEFAULT NULL COMMENT '법인번호',
  `owner` varchar(20) DEFAULT NULL COMMENT '대표자명',
  `biz_category` varchar(100) DEFAULT NULL COMMENT '업종',
  `biz_type` varchar(100) DEFAULT NULL COMMENT '업태',
  `zipcode` varchar(6) DEFAULT NULL COMMENT '우편번호',
  `addr1` varchar(200) DEFAULT NULL COMMENT '주소 1',
  `addr2` varchar(200) DEFAULT NULL COMMENT '주소 2 (상세)',
  `phone` varchar(100) DEFAULT NULL COMMENT '전화번호 (암호화)',
  `email` varchar(255) DEFAULT NULL COMMENT '이메일',
  `deleted` char(1) DEFAULT 'N' COMMENT '삭제여부 (Y/N)',
  `expired` char(1) DEFAULT 'N' COMMENT '만료여부 (Y/N)',
  `approval` char(1) DEFAULT 'N' COMMENT '승인여부 (Y/N)',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정 사용자',
  PRIMARY KEY (`comp_id`),
  UNIQUE KEY `UQ_comp_id` (`comp_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�쉶�궗 �젙蹂�';

/*Table structure for table `info_comp_charger` */

DROP TABLE IF EXISTS `info_comp_charger`;

CREATE TABLE `info_comp_charger` (
  `charger_id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '담당자 ID',
  `comp_id` bigint(20) NOT NULL COMMENT 'ID',
  `name` varchar(20) DEFAULT NULL COMMENT '담당자 명',
  `posision` varchar(20) DEFAULT NULL COMMENT '직급/직책',
  `phone` varchar(100) DEFAULT NULL COMMENT '전화번호 (암호화)',
  `mobile` varchar(100) DEFAULT NULL COMMENT '휴대폰 번호 (암호화)',
  `email` varchar(100) NOT NULL COMMENT '이메일',
  `insert_dt` datetime DEFAULT NULL COMMENT '작성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '작성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정 사용자',
  PRIMARY KEY (`charger_id`,`comp_id`),
  UNIQUE KEY `UQ_charger_id` (`charger_id`),
  KEY `FK_info_comp_TO_info_comp_charger` (`comp_id`),
  CONSTRAINT `FK_info_comp_TO_info_comp_charger` FOREIGN KEY (`comp_id`) REFERENCES `info_comp` (`comp_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�쉶�궗 �떞�떦�옄 �젙蹂�';

/*Table structure for table `info_user` */

DROP TABLE IF EXISTS `info_user`;

CREATE TABLE `info_user` (
  `user_id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '사용자 ID',
  `comp_id` bigint(20) DEFAULT NULL COMMENT '회사 ID',
  `login_id` varchar(50) NOT NULL COMMENT '로그인 ID',
  `password` varchar(255) NOT NULL COMMENT '로그인 패스워드',
  `pwd_temp` char(1) DEFAULT 'N' COMMENT '임시 패스워드 발행여부',
  `name` varchar(20) NOT NULL COMMENT '사용자 명',
  `phone` varchar(100) DEFAULT NULL COMMENT '전화번호',
  `mobile` varchar(100) DEFAULT NULL COMMENT '휴대폰 번호',
  `email` varchar(100) DEFAULT NULL COMMENT '이메일',
  `role` varchar(10) DEFAULT NULL COMMENT '권한 (ADMIN, MANAGER, USER, GUEST)',
  `deleted` char(1) DEFAULT 'N' COMMENT '삭제여부 (Y/N)',
  `expired` char(1) DEFAULT 'N' COMMENT '만료여부 (Y/N)',
  `agree_term` char(1) DEFAULT 'Y' COMMENT '약관동의 (Y/N)',
  `agree_marketing` char(1) DEFAULT 'Y' COMMENT '마켓팅동의 (Y/N)',
  `last_login_dt` datetime DEFAULT NULL COMMENT '최종 로그인 시간',
  `insert_dt` datetime DEFAULT NULL COMMENT '생성일자',
  `insert_user` bigint(20) DEFAULT NULL COMMENT '생성자',
  `update_dt` datetime DEFAULT NULL COMMENT '최종 수정일자',
  `update_user` bigint(20) DEFAULT NULL COMMENT '최종 수정사용자',
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `UQ_user_id` (`user_id`),
  KEY `FK_info_comp_TO_info_user` (`comp_id`),
  CONSTRAINT `FK_info_comp_TO_info_user` FOREIGN KEY (`comp_id`) REFERENCES `info_comp` (`comp_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�궗�슜�옄 �젙蹂� (怨꾩젙�젙蹂�)';

/*Table structure for table `info_user_token` */

DROP TABLE IF EXISTS `info_user_token`;

CREATE TABLE `info_user_token` (
  `idx` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'Token IDX',
  `user_id` bigint(20) NOT NULL COMMENT '사용자 ID',
  `token` varchar(512) NOT NULL COMMENT '발급 토큰',
  `expired_dt` datetime DEFAULT NULL COMMENT '만료일자',
  `issue_dt` datetime DEFAULT NULL COMMENT '작성일자',
  PRIMARY KEY (`idx`),
  UNIQUE KEY `UQ_idx` (`idx`),
  KEY `FK_info_user_TO_info_user_token` (`user_id`),
  CONSTRAINT `FK_info_user_TO_info_user_token` FOREIGN KEY (`user_id`) REFERENCES `info_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�궗�슜�옄 �넗�겙 �젙蹂�';

DROP TABLE IF EXISTS `info_update`;

CREATE TABLE `info_update` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `ver_module` varchar(20) DEFAULT NULL COMMENT '버전 정보',
  `ver_sp` varchar(20) DEFAULT NULL COMMENT '특정 Site 버전 (버전 추가정보)',
  `file_id` bigint(20) DEFAULT NULL COMMENT '업데이트 파일 ID (sys_system_file)',
  `major_update` longtext DEFAULT NULL COMMENT '업데이트 정보 (변경사항)',
  `comment` varchar(1024) DEFAULT NULL COMMENT '코멘트',
  `send_all` char(1) DEFAULT 'Y' COMMENT '전체 전송여부',
  `insert_dt` datetime DEFAULT NULL,
  `insert_user` bigint(20) DEFAULT NULL,
  `update_dt` datetime DEFAULT NULL,
  `update_user` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci

DROP TABLE IF EXISTS `info_update_gateway`;

CREATE TABLE `info_update_gateway` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `update_id` bigint(20) DEFAULT NULL COMMENT '업데이트 ID',
  `comp_id` bigint(20) DEFAULT NULL COMMENT '회사 ID',
  `gw_id` varchar(50) DEFAULT NULL COMMENT '게이트웨이 ID',
  `is_recv` char(1) DEFAULT 'N' COMMENT '수신여부',
  `is_updated` char(1) DEFAULT 'N' COMMENT '업데이트 여부',
  `recv_dt` datetime DEFAULT NULL,
  `updated_dt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_update_gw_id` (`update_id`),
  CONSTRAINT `idx_update_gw_id` FOREIGN KEY (`update_id`) REFERENCES `info_update` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci


DROP TABLE IF EXISTS `info_site`;

CREATE TABLE `info_site` (
  `site_id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `comp_id` bigint(20) NOT NULL COMMENT '회사 ID',
  `site_name` varchar(50) DEFAULT NULL COMMENT '사이트 명',
  `comment` varchar(512) DEFAULT NULL COMMENT '설명',
  `addr` varchar(256) DEFAULT NULL COMMENT '주소',
  `remarks` varchar(256) DEFAULT NULL COMMENT '비고',
  `insert_dt` datetime DEFAULT NULL,
  `insert_user` bigint(20) DEFAULT NULL,
  `update_dt` datetime DEFAULT NULL,
  `update_user` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`site_id`),
  KEY `FK_Site_Comp` (`comp_id`),
  CONSTRAINT `FK_Site_Comp` FOREIGN KEY (`comp_id`) REFERENCES `info_comp` (`comp_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci


/*Table structure for table `log_control` */

DROP TABLE IF EXISTS `log_control`;

CREATE TABLE `log_control` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '로그 ID',
  `cl_id` varchar(50) NOT NULL COMMENT '제어 ID',
  `dv_id` varchar(50) DEFAULT NULL COMMENT '수집장치 ID',
  `cd_id` varchar(50) DEFAULT NULL COMMENT '연결장치 ID',
  `type` varchar(6) NOT NULL COMMENT '제어 타입',
  `code` varchar(10) DEFAULT NULL COMMENT '제어 코드 (SL, SW)',
  `value` varchar(50) DEFAULT NULL COMMENT '제어 값 (TX, SL)',
  `control_dt` datetime DEFAULT NULL COMMENT '제어명령 일시',
  `control_user` bigint(20) DEFAULT NULL COMMENT '제어 사용자',
  `res_control` char(1) DEFAULT 'N' COMMENT '제어 결과 (Y/N)',
  `res_dt` datetime DEFAULT NULL COMMENT '제어 완료 일시',
  PRIMARY KEY (`id`,`cl_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


DROP TABLE IF EXISTS `log_alarm`;

CREATE TABLE `log_alarm` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `comp_id` bigint(20) DEFAULT NULL COMMENT '회사 ID',
  `user_id` bigint(20) DEFAULT NULL COMMENT '사용자 ID',
  `gw_id` varchar(50) DEFAULT NULL COMMENT '게이트웨이 ID',
  `cd_id` varchar(50) DEFAULT NULL COMMENT '연결장치 ID',
  `dv_id` varchar(50) DEFAULT NULL COMMENT 'Device ID',
  `sn_id` varchar(50) DEFAULT NULL COMMENT '센서 ID',
  `event_id` bigint(20) DEFAULT NULL COMMENT '참조 이벤트 ID',
  `alarm_type` char(6) DEFAULT NULL COMMENT '알람 타입 (syscode : ALAM)',
  `alarm_dt` datetime DEFAULT NULL COMMENT '알람 시간',
  `alarm_msg` varchar(200) DEFAULT NULL COMMENT '알람 메시지',
  `user_confirm` char(1) DEFAULT 'N' COMMENT '사용자 확인여부',
  `comp_alarm` char(1) DEFAULT 'N' COMMENT '회사 Alarm 여부',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci


DROP TABLE IF EXISTS `log_event`;

CREATE TABLE `log_event` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `comp_id` bigint(20) DEFAULT NULL COMMENT '회사 ID',
  `gw_id` varchar(50) DEFAULT NULL COMMENT '게이트웨이 ID',
  `cd_id` varchar(50) DEFAULT NULL COMMENT '연결장치 ID',
  `dv_id` varchar(50) DEFAULT NULL COMMENT 'Device ID',
  `sn_id` varchar(50) DEFAULT NULL COMMENT '센서 ID',
  `event_type` varchar(6) DEFAULT NULL COMMENT '이벤트 타입 (sys_code : EVNT)',
  `event_dt` datetime DEFAULT NULL COMMENT '발생시간',
  `event_msg` varchar(200) DEFAULT NULL COMMENT '메시지',
  `user_alarm` char(1) DEFAULT 'N' COMMENT '사용자 알람',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci


/*Table structure for table `sys_code` */

DROP TABLE IF EXISTS `sys_code`;

CREATE TABLE `sys_code` (
  `dis` varchar(6) NOT NULL COMMENT '코드 구분',
  `cd` varchar(6) NOT NULL COMMENT '코드',
  `p_cd` varchar(6) NOT NULL COMMENT '상위코드',
  `depth` int(11) DEFAULT NULL COMMENT 'Depth',
  `name` varchar(20) NOT NULL COMMENT '코드 명',
  `seq` int(11) DEFAULT NULL COMMENT '순번',
  `ext1` varchar(20) DEFAULT NULL COMMENT '추가정보 1',
  `ext2` varchar(20) DEFAULT NULL COMMENT '추가정보 2',
  `ext3` varchar(20) DEFAULT NULL COMMENT '추가정보 3',
  PRIMARY KEY (`dis`,`cd`,`p_cd`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='肄붾뱶 �젙蹂� �뀒�씠釉�';

/*Table structure for table `sys_file` */

DROP TABLE IF EXISTS `sys_file`;

CREATE TABLE `sys_file` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '파일 ID',
  `name` varchar(100) NOT NULL COMMENT '저장 파일 명',
  `path` varchar(255) NOT NULL COMMENT '저장 경로',
  `org_name` varchar(100) NOT NULL COMMENT '원본 파일 명',
  `insert_dt` datetime DEFAULT NULL COMMENT '작성일자',
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='�벑濡� �뙆�씪 �젙蹂�';


DROP TABLE IF EXISTS `sys_system_file`;

CREATE TABLE `sys_system_file` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '파일 ID',
  `name` varchar(100) NOT NULL COMMENT '저장 파일 명',
  `path` varchar(255) NOT NULL COMMENT '저장 경로',
  `org_name` varchar(100) NOT NULL COMMENT '원본 파일 명',
  `insert_dt` datetime DEFAULT NULL COMMENT '작성일자',
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='시스템 파일 정보 (외부 공개 X)';


DROP TABLE IF EXISTS `eqp_plugin`;

CREATE TABLE `eqp_plugin` (
  `pl_id` varchar(50) NOT NULL COMMENT '플러그인 ID',
  `gw_id` varchar(50) NOT NULL COMMENT '설치 Gateway',
  `comp_id` bigint(20) DEFAULT NULL COMMENT '설치 회사 ID',
  `name` varchar(50) DEFAULT NULL COMMENT '플러그인 장치 명',
  `type` varchar(6) DEFAULT NULL COMMENT '타입정보 (sys_code 연동)',
  `conn_type` varchar(6) DEFAULT NULL COMMENT '접속 타입 (RTSP 등)',
  `ip_addr` varchar(15) DEFAULT NULL COMMENT '접속 IP',
  `port` int(11) DEFAULT NULL COMMENT '접속 Port',
  `url` varchar(100) DEFAULT NULL COMMENT '접속 URL',
  `user_id` varchar(20) DEFAULT NULL COMMENT '접속 계정정보',
  `password` varchar(100) DEFAULT NULL COMMENT '접속 계정 패스워드 (암호화)',
  `ext_info` varchar(100) DEFAULT NULL COMMENT '추가정보',
  `remarks` varchar(1000) DEFAULT NULL,
  `col_interval` int(11) DEFAULT NULL COMMENT '수집주기 (초)',
  `insert_dt` datetime DEFAULT NULL,
  `insert_user` bigint(20) DEFAULT NULL,
  `update_dt` datetime DEFAULT NULL,
  `update_user` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`pl_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci


DROP TABLE IF EXISTS `eqp_plugin_log_file`;

CREATE TABLE `eqp_plugin_log_file` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '파일 ID',
  `pl_id` varchar(50) NOT NULL COMMENT '플러그인 ID',
  `name` varchar(100) NOT NULL COMMENT '저장 파일 명',
  `path` varchar(255) NOT NULL COMMENT '저장 경로',
  `org_name` varchar(100) NOT NULL COMMENT '원본 파일 명',
  `insert_dt` datetime DEFAULT NULL COMMENT '작성일자',
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_id` (`id`),
  KEY `IDX_Pl_id` (`pl_id`),
  CONSTRAINT `PK_plugin_file` FOREIGN KEY (`pl_id`) REFERENCES `eqp_plugin` (`pl_id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='이미지파일 정보 (CAM)'









/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;
