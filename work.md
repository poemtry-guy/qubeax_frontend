# 프로젝트 개요
- CIPROX 프로그램은 설치된 게이트웨이를 통하여 수집된 센서 정보를 바탕으로 데이터를 표시하고 필요에 따라 데이터를 제어한다. 
- 모델구성
  1. 회사 - 게이트웨이를 구매하여 설치한 회사
  2. 사이트 - 게이트웨이기 설치된 물리적인 위치 ex. 공장1, 공장2, 생산라인1, 생산라인2
  3. 게이트웨이 - 통신(TCP, UART, MODBUS 등)이 가능한 기기와 연결을 통하여 센싱데이터를 수집하고 서버로 전송하는 기기
  4. 연결장치 - 센서데이터를 수집하고 이를 게이트웨이와 연결하여 상호 데이터를 처리하는 클라이언트 장비 ex. PLC 등
  5. 장비 - 실제 동작되는 기기 (연결장치가 포함되어 있을 수 있으며 실제 데이터를 수집해야 하는 대상 장치)
  6. 센서 - 데이터를 수집하는 최소된위 (실시간, 진단, 상태 데이터등으로 관리)
  7. 제어 - 장비의 제어 또는 센서를 제어한다. ex. 상태센서 전원 - 전원제어
* schema.sql 파일을 통하여 database schema와 연계된 모델정보를 확인하여 구축

# 메뉴 페이지별 설명
** src/app/pages 에 기본 구성되어 있음
- dashboard : 사용자가 포함된 회사의 모든 장비를 한눈에 파악하기 용이하도록 설정한다.
- info.ciprox : 전체 구성도를 기반으로 개별 노드에 대한 추가, 수정, 삭제
- info.company : 회사 정보관리
- info.control : 제어기능만을 관리
- info.plugin : 플러그인 (카메라등)에 대한 추가 관리
- info.site : 사이트 관리
- info.update : 업데이트 모듈 관리 (게이트웨이 모듈에 대한 버전 및 배포관리)
- info.user : 사용자 관리
- log.alarm : 알람 로그
- log.control : 제어 이력
- log.data : 데이터 이력
- log.error : 오류 이력
- log.event : 이벤트 발생 이력
- log.threshold : 임계치에 대한 이력
- log.useralarm : 사용자 알람 페이지

# 시스템 구성
- front page는 react를 사용하여 구현하고 있다. (npm version 11.5.2)
- backend는 spring-boot로 되어 있으며 JWT token을 사용하여 auth를 진행하고 token과 refresh token을 이용하여 통신을 한다.
- UI/UX는 bootstrap을 기본으로 metronic에서 구매한 css와 js를 활용하고 있다.
- PUSH 시스템은 현재 구현되어 있지 않지만, alarm과 최종 데이터 수신을 위해 추후 Server Push 형식으로 추가할 예정이다.
- 서버의 Database는 Mariadb를 사용하며 influxdb를 활용하여 데이터를 저장하고 있다.

- 메뉴별 directory 구성은 다음과 같다.
  1. src/app/pages 에 메뉴 폴더를 생성한다.
  2. core 폴더를 만들고 _models.ts 파일을 통하여 모델을 정의하고 _requests.ts 파일을 통하여 API 호출을 담당한다.
  3. 공통으로 사용될 부분은 src/app/components 또는 modules에 정의한다.
  4. [메뉴명]Page.tsx 파일을 생성하여 페이지별 기능을 구현한다.
  5. 해당 기능의 URL은 [메뉴명]Wrapper.tsx 파일을 통하여 연결을 설정한다.


* 이미지 다운로드 URL 나중에 Web site에 추가할 항목 (아래 내용은 개발용이 아님)
<a href="https://www.flaticon.com/free-icons/access-point" title="access point icons">Access point icons created by RanuKumbolo.lab - Flaticon</a>
<a href="https://www.flaticon.com/free-icons/plc" title="plc icons">Plc icons created by Three musketeers - Flaticon</a>
<a href="https://www.flaticon.com/free-icons/sensor" title="sensor icons">Sensor icons created by Iconjam - Flaticon</a>
<a href="https://www.flaticon.com/free-icons/robotics" title="robotics icons">Robotics icons created by Freepik - Flaticon</a>
<a href="https://www.flaticon.com/free-icons/remote-control" title="remote control icons">Remote control icons created by Freepik - Flaticon</a>
<a href="https://www.flaticon.com/free-icons/server" title="server icons">Server icons created by zero_wing - Flaticon</a>
