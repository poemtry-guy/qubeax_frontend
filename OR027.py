import traceback
import time
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.keys import Keys
from selenium.common.exceptions import TimeoutException
from datetime import datetime, date, timedelta
import sys
import ast

def run_test(driver, logger, env):
    """
    로그인 테스트를 수행합니다.

    :param driver: Selenium/Appium WebDriver 객체
    :param logger: 로그 기록을 위한 함수
    :param env: 테스트 환경 정보 (URL 등)
    :return: (결과(str), 로그(str))
    """
    log_messages = [] # 실행한 테스트케이스 테스트 결과 로그(디비에 저장)
    
    try:
        # env에서 데이터 추출
        base_url_from_env = env.get('base_url', 'https://hk.atomy.com')
        tc_id_from_env = env.get('tc_id', 'TC_ID') #log 출력시 테스트케이스 식별을 위해 사용(필수!)
        test_data_from_env = env.get('test_data', {})

        # 전법인(ALL) 테스트 데이터와 특정 법인/서버 테스트 데이터 분리
        common_data = test_data_from_env.get('common', {})
        specific_data = test_data_from_env.get('specific', {})

        # 테스트 데이터 사용: 특정 법인 데이터 우선, 없으면 전법인 데이터, 그것도 없으면 기본값 사용 
        nation = specific_data.get('branch', 'HK')
        base_url = specific_data.get('url', base_url_from_env)
        login_id = specific_data.get('id', common_data.get('id', '42514192'))
        login_pw = specific_data.get('password', common_data.get('password', 'atomy@1357'))
        stop_time = specific_data.get('stop_time', common_data.get('stop_time', ''))
        stop_time = ast.literal_eval(stop_time)
        visa_real_card_info = specific_data.get('visa_real_card_info', common_data.get('visa_real_card_info', ''))
        visa_real_card_info = ast.literal_eval(visa_real_card_info)
        master_real_card_info = specific_data.get('master_real_card_info', common_data.get('master_real_card_info', ''))
        master_real_card_info = ast.literal_eval(master_real_card_info)
        product_quantity = specific_data.get('HK_05_num_qu')
        name = specific_data.get('name', common_data.get('name', ''))
        phone = specific_data.get('phone', common_data.get('phone', ''))
        email_id = specific_data.get('email_id', common_data.get('email_id', ''))
        email_domain = specific_data.get('email_domain', common_data.get('email_domain', ''))
        pay_or_not = specific_data.get('card_pay_or_not', common_data.get('pay_or_not', '')) #카드 실결제 N
        payment_price_text = specific_data.get('payment_price_text', common_data.get('payment_price_text', ''))
        payment_shipping_fee_text = specific_data.get('payment_shipping_fee_text', common_data.get('payment_shipping_fee_text', ''))
        detail_price_text = specific_data.get('detail_price_text', common_data.get('detail_price_text', ''))
        detail_shipping_fee_text = specific_data.get('detail_shipping_fee_text', common_data.get('detail_shipping_fee_text', ''))
        detail_total_price_text = specific_data.get('detail_total_price_text', common_data.get('detail_total_price_text', ''))
        HK_05_address = specific_data.get('HK_05_address') #비회원 주소 > 주, 상세주소
        HK_05_address = ast.literal_eval(HK_05_address)
        HK_05_product_price = specific_data.get('HK_05_product_price')
        HK_05_shipping_fee = specific_data.get('HK_05_shipping_fee')
        HK_05_total_price = specific_data.get('HK_05_total_price')


        driver.get(base_url)
        wait = WebDriverWait(driver, 10)
        
        # 팝업이 있다면 닫기
        try:
            wait.until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, 'label[for="lyr-notice__ck_day"]'))
            ).click()
            logger(f"  - [{tc_id_from_env}]메인 팝업을 닫았습니다.")
            time.sleep(1)
        except Exception:
            logger(f"  - [{tc_id_from_env}]메인 팝업이 없어 넘어갑니다.")
            
        # 공지 레이어가 있다면 닫기
        def if_popup():
            try:
                WebDriverWait(driver, 1).until(
                    EC.element_to_be_clickable((By.CSS_SELECTOR, 'button[aria-label="공지 레이어 닫기"]'))
                ).click()
                logger(f"  - [{tc_id_from_env}]공지 레이어를 닫았습니다.")
            except Exception as e:
                logger(f"  - [{tc_id_from_env}]공지 레이어가 없어 넘어갑니다.")

        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 출하 시간 체크 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def time_check():
            global time_what
            logger(f"  - [{tc_id_from_env}]출하 시간을 체크합니다.")
            logger(f"  - [{tc_id_from_env}]{stop_time}")
            current_time = datetime.now().time()
            
            def time_change(x):
                time_obj = datetime.strptime(x, "%H:%M").time()
                return time_obj

            for i in range(0, len(stop_time) -1, 2):
                if current_time >= time_change(stop_time[i]) and current_time <= time_change(stop_time[i+1]):
                    logger(f"  - [{tc_id_from_env}]출하 시간입니다. 해당 결제 테스트를 종료합니다.")
                    log_messages.append('출하 시간입니다.')
                    time_what = 'o'
                    return "FAIL", "\n".join(log_messages) 
                else:
                    continue
            time_what = 'x'
            logger(f"  - [{tc_id_from_env}]출하 시간이 아닙니다. 결제를 진행합니다.")
        time_check()
        
        if time_what == 'o':
            sys.exit()
        else:
            pass
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 로그인 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def login():
            # 로그인 페이지로 이동
            logger(f"  - [{tc_id_from_env}]로그인 페이지로 이동합니다.")
            wait.until(
                EC.presence_of_element_located((By.CSS_SELECTOR, 'a[href="javascript:overpass.link.login.login();"]'))
            ).click()

            # 아이디/비밀번호 입력
            logger(f"  - [{tc_id_from_env}]아이디와 비밀번호를 입력합니다.")
            wait.until(
                    EC.visibility_of_element_located((By.CSS_SELECTOR, 'input[id="login_id"]'))
            ).send_keys(login_id) # 테스트 데이터 사용
            wait.until(
                    EC.visibility_of_element_located((By.CSS_SELECTOR, 'input[id="login_pw"]'))
            ).send_keys(login_pw) # 테스트 데이터 사용

            # 로그인 버튼 클릭
            logger(f"  - [{tc_id_from_env}]로그인 버튼을 클릭합니다.")
            wait.until(
                    EC.element_to_be_clickable((By.CSS_SELECTOR, 'button[login-role="login-button"]'))
            ).click()
            time.sleep(3)
            
            # 입고알림 팝업 확인
            try:
                WebDriverWait(driver, 1.5).until(
                        EC.element_to_be_clickable((By.CSS_SELECTOR, 'button[layer-role="close-button"]'))
                ).click()
                logger(f"  - [{tc_id_from_env}]입고알림 팝업 확인 버튼을 클릭합니다.")
            except Exception as e:
                pass
            
            if_popup()
        login()
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 장바구니에 상품 추가 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def add_cart():
            logger(f"  - [{tc_id_from_env}]상품을 검색합니다.")
            search_box = wait.until(
                    EC.presence_of_element_located((By.ID, 'hd_search'))
                )
            search_box.clear()  # 검색창 초기화
            search_box.send_keys(product_quantity.split('*')[0])
            search_box.send_keys(Keys.ENTER)

            # 상품명 저장
            global pr_name
            pr_name = wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'title'))
            )
            pr_name = pr_name.text
            
            # PLP 장바구니 버튼 클릭
            logger(f"  - [{tc_id_from_env}]상품 PLP에서 장바구니 버튼을 클릭합니다.")
            cart_button = wait.until(
                EC.presence_of_element_located((By.CLASS_NAME, 'bt_cart'))
            )
            cart_button.click()
            time.sleep(2)
            
            logger(f"  - [{tc_id_from_env}]상품의 수량을 입력합니다.")
            quantity = wait.until(
                    EC.element_to_be_clickable((By.CSS_SELECTOR, 'input[name="selected-qty"]'))
                )
            quantity.send_keys(Keys.BACK_SPACE)
            quantity.send_keys(product_quantity.split('*')[1])
            
            # 팝업 창 장바구니 추가 버튼 클릭
            logger(f"  - [{tc_id_from_env}]장바구니 추가 버튼을 클릭합니다.")
            cart_button2 = wait.until(
                EC.visibility_of_all_elements_located((By.CSS_SELECTOR, 'div.btn-set.full > button'))
            )
            cart_button2[0].click()
            time.sleep(3) 
            
            #-----------# 다음페이지 노출 확인(구매정보입력 페이지 타이틀)
            try:
                wait.until(
                    EC.element_to_be_clickable((By.CLASS_NAME, 'odrHead-title'))
                )
            except Exception as e:
                pass
        add_cart()
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@

        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 장바구니 구매 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def cart_buy():
            logger(f"  - [{tc_id_from_env}]장바구니 페이지에 진입 합니다.")
            # 장바구니 진입
            go_cart = wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'crt'))
            )
            go_cart.click()
            time.sleep(2)

            logger(f"  - [{tc_id_from_env}]전체 체크 박스를 클릭 합니다.")
            # 전체 체크 박스 클릭
            all_check = wait.until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, 'div.cart-topAll > span'))
            )
            all_check.click()
            time.sleep(1)

            # 구매하려는 상품만 체크
            logger(f"  - [{tc_id_from_env}]구매하려는 상품을 선택 합니다.")
            cart_info = wait.until(
                EC.visibility_of_all_elements_located((By.CSS_SELECTOR, 'div.pay-gds > span.info > a.tit'))
            )

            cart_info2 = wait.until(
                EC.visibility_of_all_elements_located((By.CSS_SELECTOR, 'div.pay-gds > span.chk'))
            )

            for info in cart_info:
                if info.text == pr_name:
                    cart_info2[cart_info.index(info)].click()
            time.sleep(1)
                    
            # 간편구매 버튼 클릭
            logger(f"  - [{tc_id_from_env}]간편구매 버튼을 클릭 합니다.")
            buy_button = wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'easy'))
            )
            buy_button.click()
            time.sleep(2)
            
            #-----------# 다음페이지 노출 확인(url 생성 버튼)
            wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'btn-area'))
            )
        cart_buy()
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@

        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 간편구매 url 생성 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def easy_buy_url():
            logger(f"  - [{tc_id_from_env}]간편구매 동의 체크박스를 클릭 합니다.")
            # 동의 체크박스 클릭
            time.sleep(2)
            checkbox = wait.until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, 'label[for="chk_make_url"]'))
            )
            checkbox.click()
            time.sleep(1.5)

            logger(f"  - [{tc_id_from_env}]간편구매 url 생성 버튼을 클릭 합니다.")
            # URL 생성 버튼 클릭
            url_button = wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'btn-area'))
            )
            url_button.click()
            time.sleep(1.5)

            logger(f"  - [{tc_id_from_env}]간편구매 url로 이동 합니다.")
            # 생성된 URL 가져오기
            url_input = wait.until(
                EC.visibility_of_element_located((By.ID, 'shortUrl'))
            )
            easy_url = url_input.get_attribute('value')
            
            # 새 URL로 이동
            driver.get(easy_url)
            time.sleep(1.5)
            
            #-----------# 다음페이지 노출 확인(회원으로 구매 버튼 확인)
            wait.until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, 'button[data-role="MEMBER"]'))
                )
        easy_buy_url()
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@

        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 비회원 간편구매 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@            
        def easy_buy(): 
            logger(f"  - [{tc_id_from_env}]비회원 간편구매 페이지로 이동 합니다.")
            # 비회원으로 구매 버튼 클릭
            wait.until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, 'button[data-role="NOMEMBER"]'))
            ).click()
            time.sleep(1.5)
            
            #-----------# 다음페이지 노출 확인(정보입력 페이지 타이틀 클릭)
            wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'odrHead-title'))
            ).click()
        easy_buy()
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 이름/모바일 입력 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def call_name_phone():
            # 이름
            logger(f"  - [{tc_id_from_env}]이름을 입력합니다.")
            sender_name = wait.until(
                        EC.presence_of_element_located((By.CSS_SELECTOR, 'input[id="psn-txt_0_0"]'))
                    )
            sender_name.clear()
            sender_name.send_keys(name)
            
            # 모바일
            logger(f"  - [{tc_id_from_env}]모바일 번호를 입력합니다.")
            sender_mobile = wait.until(
                        EC.presence_of_element_located((By.CSS_SELECTOR, 'input[id="psn-txt_1_0"]'))
                    )
            sender_mobile.clear()
            sender_mobile.send_keys(phone)        
        call_name_phone()           
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 이메일 입력 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def write_email():
            # 이메일 아이디 입력
            logger(f"  - [{tc_id_from_env}]이메일 아이디를 입력합니다.")
            email_id_field = wait.until(
                EC.presence_of_element_located((By.ID, 'psn-txt_3'))
            )
            email_id_field.clear()
            email_id_field.send_keys(email_id)

            # 이메일 도메인 입력
            logger(f"  - [{tc_id_from_env}]이메일 도메인을 입력합니다.")
            email_domain_field = wait.until(
                EC.presence_of_element_located((By.ID, 'psn-txt_3_2'))
            )
            email_domain_field.clear()
            email_domain_field.send_keys(email_domain)
        write_email()
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 비회원 주소 등록 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def nonmember_address_input():
            logger(f"  - [{tc_id_from_env}]주문자와 동일 체크박스를 클릭합니다.")
            ### 배송정보 same as orderer 체크
            wait.until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, 'label[for="nomem_ck_info"]'))
            ).click()

            # 주 선택
            logger(f"  - [{tc_id_from_env}]주를 선택합니다.")
            wait.until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, f'option[value="{HK_05_address[0]}"]'))
            ).click()
            time.sleep(0.2)
            
            # 상세 주소 입력
            logger(f"  - [{tc_id_from_env}]상세주소를 입력합니다.")
            wait.until(
                EC.visibility_of_element_located((By.ID, 'dtlAddr'))
            ).send_keys(HK_05_address[1])
        nonmember_address_input()
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 층 추가(HK 법인) #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        # def floor_add():
        #     # 층 체크박스 클릭
        #     logger(f"  - [{tc_id_from_env}]층 추가 체크박스를 선택합니다.")
        #     wait.until(
        #             EC.element_to_be_clickable((By.CSS_SELECTOR, 'label[for="hk-floor-check-1"]'))
        #         ).click()
        #     time.sleep(0.2)
            
        #     # 층 입력
        #     logger(f"  - [{tc_id_from_env}]층을 입력합니다.")
        #     wait.until(
        #             EC.element_to_be_clickable((By.CLASS_NAME, 'hk-floor-input-1.hk-floor-input-tag'))
        #         ).send_keys(HK_05_address[1])
        #     time.sleep(0.2)
        # floor_add()
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 건물 추가(HK 법인) #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        # def building_add():
        #     # 빌딩 체크박스 클릭
        #     logger(f"  - [{tc_id_from_env}]빌딩 체크박스를 선택합니다.")
        #     wait.until(
        #             EC.element_to_be_clickable((By.CSS_SELECTOR, 'label[for="hk-building-check-1"]'))
        #         ).click()
        #     time.sleep(0.2)
        # building_add()
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        # #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 방법 선택 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def select_pay(x):
            btn = ''
            # 결제 수단 선택
            logger(f"  - [{tc_id_from_env}]{x} 결제수단을 클릭합니다.")
            driver.execute_script("window.scrollTo(0,document.body.scrollHeight)")
            time.sleep(0.5)
            
            pay_button = wait.until(
                    EC.presence_of_all_elements_located((By.CSS_SELECTOR, '#mth-tabs > div > button'))
            )

            for button in pay_button:
                if button.text == x:
                    pay_button[pay_button.index(button)].click()
                    btn = 'ok'
                    break
            time.sleep(1)
            if btn == 'ok':
                pass
            else:
                raise Exception  
        select_pay('Fiserv/信用卡')  
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 주문서 정보 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def payment_info():
            global order_num, product_price, shipping_fee, total_price
            tit = wait.until(EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.odr-total > ul > li > div > span.tit')))
            prc = wait.until(EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.odr-total > ul > li > div > span.prc')))

            order_num = '-'
            product_price = '0'
            shipping_fee = '0'
            total_price = '0'
            
            for index, title in enumerate(tit):
                title_text = title.text
                value = prc[index].text
                if title_text == payment_price_text:
                    product_price = value.replace('\n', '')
                elif title_text == payment_shipping_fee_text:
                    shipping_fee = value.replace('\n', '')
                    
            total_price = wait.until(EC.presence_of_element_located((By.CLASS_NAME, 'bx_total > span.prc'))).text.replace('\n', '')
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@

        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 개인 정보 수집 동의 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        # def personal_agree():
        #     logger(f"  - [{tc_id_from_env}]개인정보 수집 동의를 클릭합니다.")
        #     agree = wait.until(
        #             EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.fxd-ntc > div > label'))
        #         )
        #     agree[0].click()
            
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 버튼 클릭 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def pay_button():
            logger(f"  - [{tc_id_from_env}]비회원 구매 동의 체크박스를 클릭 합니다.")
            # 전체 동의 클릭
            checkbox = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, 'label[for="nomem_ck_all"]')))
            checkbox.click()
            time.sleep(1.3)  

            # 결제 버튼 선택
            logger(f"  - [{tc_id_from_env}]결제 버튼을 클릭합니다.")
            pay_button = wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'fxd-btn'))
            )
            pay_button.click()
            
            try:
                #-----------# 다음페이지 노출 확인(Alert 노출 되는지 확인)
                WebDriverWait(driver, 2.5).until(
                    EC.presence_of_element_located((By.CSS_SELECTOR, 'button[layer-role="close-button"]'))
                )
                message = WebDriverWait(driver, 2.5).until(
                    EC.presence_of_element_located((By.CSS_SELECTOR, 'p[layer-role="message"]'))
                ).text
                logger(f"  - [{tc_id_from_env}]결제 버튼 클릭 시 Alert 노출 되었습니다. 확인 바랍니다.")
                logger(f"  - [{tc_id_from_env}]Alert : {message}")
                log_messages.append(f"[ERROR][HK-05] 결제 버튼 클릭 시 Alert 노출")
                raise Exception
            except TimeoutException:
                pass
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 카드정보 입력 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def fiserv_card_info_pay(x):
            if x == 'master':
                logger(f"  - [{tc_id_from_env}]Mastercard 결제를 선택 합니다.")
                ### 마스터카드 선택
                wait.until(
                    EC.element_to_be_clickable((By.CSS_SELECTOR, 'img[alt="Mastercard"]'))
                ).click()

                ### 카드번호 입력
                logger(f"  - [{tc_id_from_env}]카드 번호를 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'cardNumber'))
                ).send_keys(master_real_card_info[0])

                ### 카드 소유자 이름 입력
                logger(f"  - [{tc_id_from_env}]카드 소유자를 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'cardholderName'))
                ).send_keys(master_real_card_info[1])

                ### 만료 월 입력
                logger(f"  - [{tc_id_from_env}]만료 월을 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'expiryMonth'))
                ).send_keys(master_real_card_info[2])

                ### 만료 년 입력
                logger(f"  - [{tc_id_from_env}]만료 년을 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'expiryYear'))
                ).send_keys(master_real_card_info[3])

                ### CVC 입력
                logger(f"  - [{tc_id_from_env}]CVC를 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.NAME, 'cardCode_masked'))
                ).send_keys(master_real_card_info[4])
                
                ### 결제 비밀번호 페이지 이동
                logger(f"  - [{tc_id_from_env}]결제 비밀번호 페이지로 이동합니다.")
                wait.until(
                    EC.element_to_be_clickable((By.ID, 'nextBtn'))
                ).click()

                ### 해외안심결제 비밀번호 클릭
                try:
                    wait.until(
                        EC.element_to_be_clickable((By.CLASS_NAME, 'btn--line.btn--radius'))
                    ).click()
                except Exception as e:
                    pass
                
                try:
                    #-----------# 다음페이지 노출 확인(결제비밀번호 텍스트 박스 존재 확인)
                    wait.until(
                            EC.element_to_be_clickable((By.ID, 'strVbvotp'))
                        )  
                except Exception as e:
                    #-----------# 다음페이지 노출 확인(결제내역 페이지 이동 버튼 존재 확인)
                    wait.until(
                        EC.presence_of_all_elements_located(
                            (By.CSS_SELECTOR, 'div.btn-set.odrBtm > button')
                        )
                    )[0]
            
            
            elif x == 'visa':
                logger(f"  - [{tc_id_from_env}]VISA 결제를 선택 합니다.")
                wait.until(
                    EC.element_to_be_clickable((By.CSS_SELECTOR, 'img[alt="VISA"]'))
                ).click()

                # 카드 번호 입력
                logger(f"  - [{tc_id_from_env}]카드 번호를 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'cardNumber'))
                ).send_keys(visa_real_card_info[0])

                # 카드 소유자 입력
                logger(f"  - [{tc_id_from_env}]카드 소유자를 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'cardholderName'))
                ).send_keys(visa_real_card_info[1])

                # 만료 월 입력
                logger(f"  - [{tc_id_from_env}]만료 월을 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'expiryMonth'))
                ).send_keys(visa_real_card_info[2])

                # 만료 년 입력
                logger(f"  - [{tc_id_from_env}]만료 년을 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.ID, 'expiryYear'))
                ).send_keys(visa_real_card_info[3])

                # CVC 입력
                logger(f"  - [{tc_id_from_env}]CVC를 입력합니다.")
                wait.until(
                    EC.visibility_of_element_located((By.NAME, 'cardCode_masked'))
                ).send_keys(visa_real_card_info[4])
                
                # 결제 비밀번호 페이지 이동
                logger(f"  - [{tc_id_from_env}]결제 비밀번호 페이지로 이동합니다.")
                wait.until(
                    EC.element_to_be_clickable((By.ID, 'nextBtn'))
                ).click()

                ### 일반결제 클릭
                try:
                    wait.until(
                        EC.presence_of_all_elements_located((By.CLASS_NAME, 'payment_list'))
                    )[2].click()
                    
                    #-----------# 다음페이지 노출 확인(cvc 텍스트 박스 존재 확인)
                    wait.until(
                        EC.element_to_be_clickable((By.NAME, 'cvc_no'))
                    )
                except Exception as e:
                    pass
                
            elif x == 'pg':
                ### 마스터카드 선택
                wait.until(
                    EC.element_to_be_clickable((By.CSS_SELECTOR, 'img[alt="Mastercard"]'))
                ).click()
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 장바구니 목록 삭제 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def delete_cart():
            # 로그인 페이지로 이동하기 전에 먼저 홈페이지로 이동
            logger(f"  - [{tc_id_from_env}]홈페이지로 이동합니다.")
            driver.get(base_url)
            time.sleep(1)
            login()

            # 장바구니 진입
            go_cart = wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'crt'))
            )
            go_cart.click()
            time.sleep(2)

            # 장바구니 상품 전체 삭제
            logger(f"  - [{tc_id_from_env}]장바구니 목록을 삭제 합니다.")
            delete_all_button = wait.until(
                EC.element_to_be_clickable((By.CLASS_NAME, 'btn.ln.ssd'))
            )
            delete_all_button.click()
            time.sleep(1)
            
            confirm_buttons = wait.until(
                EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.layer-box.alert > div.btn-set > button'))
            )
            confirm_buttons[1].click()
            time.sleep(1)
            
            confirm_buttons = wait.until(
                EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.layer-box.alert > div.btn-set > button'))
            )
            confirm_buttons[0].click()
            time.sleep(1)
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@

        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ default 페이지 이동 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def default_page():
            logger(f"  - [{tc_id_from_env}]default 페이지로 진입합니다.")
            driver.switch_to.default_content()
        
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제여부 N #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        if pay_or_not == 'N':
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 주문서 정보 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            payment_info()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 개인 정보 수집 동의 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            # personal_agree()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 버튼 클릭 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            pay_button()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 카드정보 입력 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            fiserv_card_info_pay('master')
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 장바구니 목록 삭제 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            delete_cart()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
                
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제여부 Y #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        elif pay_or_not == 'Y':
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 주문서 정보 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            payment_info()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 개인 정보 수집 동의 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            # personal_agree()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 버튼 클릭 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            pay_button()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 카드정보 입력 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            fiserv_card_info_pay('master')
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 확인 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 
            def confirm():
                logger(f"  - [{tc_id_from_env}]최종 결제 버튼을 클릭합니다.")
                wait.until(
                    EC.element_to_be_clickable((By.ID, 'BTN_ID'))
                ).click()
                time.sleep(2)
                
                try:
                    #-----------# 다음페이지 노출 확인(결제비밀번호 텍스트 박스 존재 확인)
                    WebDriverWait(driver, 3).until(
                        EC.element_to_be_clickable((By.NAME, 'authPassword'))
                    )
                except Exception as e:
                    default_page()
                    
                    #-----------# 다음페이지 노출 확인(결제내역 페이지 이동 버튼 존재 확인)
                    wait.until(
                        EC.presence_of_all_elements_located(
                            (By.CSS_SELECTOR, 'div.btn-set.odrBtm > button')
                        )
                    )[0]
            confirm()       
        
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 내역 이동 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            def go_detail():
                # 상품번호 저장
                global complete_order_num
                complete_order_num = wait.until(
                    EC.element_to_be_clickable((By.CLASS_NAME, 'num'))
                ).text.split(' ')[-1]
                
                # 결제내역 페이지 이동 버튼
                payment_history_button = wait.until(
                    EC.presence_of_all_elements_located(
                        (By.CSS_SELECTOR, 'div.btn-set.odrBtm > button')
                    )
                )[0]
                
                # 결제내역 페이지 이동 버튼 클릭
                logger(f"  - [{tc_id_from_env}]결제 내역 페이지 이동 버튼을 클릭합니다.")
                payment_history_button.click()
                
                try:
                    #-----------# 다음페이지 노출 확인(결제상세 주문번호 존재 확인)
                    wait.until(
                        EC.presence_of_element_located((By.CLASS_NAME, 'm-no'))
                    )
                except Exception as e:
                    #-----------# 다음페이지 노출 확인(비회원 로그인 버튼 존재 확인)
                    wait.until(
                        EC.element_to_be_clickable((By.ID, 'btnNomemberLogin'))
                    )
            go_detail()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@

            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 비회원 주문 상세 이동 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            def nonmember_datail():                    
                # 비회원 로그인 버튼 클릭
                logger(f"  - [{tc_id_from_env}]비회원 주문 조회 버튼을 선택합니다.")
                login_button = wait.until(
                    EC.element_to_be_clickable((By.ID, 'btnNomemberLogin'))
                )
                login_button.click()
                time.sleep(2)
                
                # 주문번호 입력
                logger(f"  - [{tc_id_from_env}]비회원 주문번호를 입력합니다.")
                order_field = wait.until(
                    EC.element_to_be_clickable((By.ID, 'ordNo'))
                )
                order_field.send_keys(complete_order_num)
                
                # 이름 입력
                logger(f"  - [{tc_id_from_env}]비회원 주문자 이름을 입력합니다.")
                name_field = wait.until(
                    EC.element_to_be_clickable((By.ID, 'ordNm'))
                )
                header = wait.until(
                    EC.element_to_be_clickable((By.CLASS_NAME, 'mem_header'))
                )
                name_field.send_keys(name)
                time.sleep(1.5)
                
                # 주문 조회 버튼 클릭
                logger(f"  - [{tc_id_from_env}]주문 조회 버튼을 선택합니다.")
                submit_button = wait.until(
                    EC.element_to_be_clickable((By.ID, 'btnSubmit'))
                )
                submit_button.click()
                
                #-----------# 다음페이지 노출 확인(결제상세 주문번호 존재 확인)
                wait.until(
                    EC.presence_of_element_located((By.CLASS_NAME, 'm-no'))
                )
            nonmember_datail()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 상품 정보 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            def product_info():
                global order_num, product_price, shipping_fee, total_price
                
                # 금액 정보 추출을 위한 요소들 가져오기
                amount_titles = wait.until(
                    EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.my-amt > dl > dt'))
                )
                amount_values = wait.until(
                    EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.my-amt > dl > dd'))
                )
                
                order_num = wait.until(
                    EC.presence_of_element_located((By.CLASS_NAME, 'm-no'))
                ).text
                product_price = '0'
                shipping_fee = '0'
                total_price = '0'
                
                for index, title in enumerate(amount_titles):
                    title_text = title.text
                    value = amount_values[index].text
                    
                    if title_text == detail_price_text:
                        product_price = value
                    elif title_text == detail_shipping_fee_text:
                        shipping_fee = value
                    elif title_text == detail_total_price_text:
                        total_price = value
            product_info()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 취소 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            def order_cancel():
                try:
                    # 결제취소 버튼 클릭
                    logger(f"  - [{tc_id_from_env}]결제 취소 버튼을 클릭합니다.")
                    cancel_button = WebDriverWait(driver, 4).until(
                        EC.element_to_be_clickable((By.CLASS_NAME, 'btn.ln.btn-mys_odr_cnl'))
                    )
                    cancel_button.click()
                    time.sleep(1.5)  # 팝업 창 로딩 대기
                    
                    # 확인 버튼 클릭
                    logger(f"  - [{tc_id_from_env}]확인 버튼을 클릭합니다.")
                    submit_button = wait.until(
                        EC.element_to_be_clickable((By.ID, 'btnSubmit'))
                    )
                    submit_button.click()
                    time.sleep(2)
                    
                    # Alert 확인 버튼 클릭
                    logger(f"  - [{tc_id_from_env}]Alert 확인 버튼을 클릭합니다.")
                    alert_buttons = wait.until(
                        EC.presence_of_all_elements_located((By.CSS_SELECTOR, 'div.layer-box.alert > div.btn-set > button'))
                    )
                    
                    alert_buttons[1].click()
                    time.sleep(3)  # 취소 처리 대기
                    
                    #-----------# 다음페이지 노출 확인(주문상세 이동 버튼 존재 확인)
                    wait.until(
                        EC.presence_of_element_located((By.ID, 'btnMoveOrderView'))
                    )
                    
                except Exception as e:
                    pass
            order_cancel()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 결제 취소 확인 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            def cancel_confirm():
                global canceld
                logger(f"  - [{tc_id_from_env}]주문 상세 페이지로 이동합니다.")
                driver.get(base_url.replace('main', f'mypage/orderList/{order_num}'))
                
                cancel_text = wait.until(
                    EC.element_to_be_clickable((By.CLASS_NAME, 's-stat'))
                ).text

                if cancel_text == 'Canceled Order' or cancel_text == '取消訂單' or cancel_text == 'Cancelled Order'\
                    or cancel_text == '注文取消' or cancel_text == '주문취소' or cancel_text == 'ยกเลิกคำสั่งซื้อ'\
                    or cancel_text == 'Отмененный заказ' or cancel_text == 'Отменить заказ'\
                    or cancel_text == 'Sipariş İptali' or cancel_text == 'Pedido Cancelado':
                    canceld =  "취소완료"
                else:
                    canceld =  "취소실패"
            cancel_confirm()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@

            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 장바구니 목록 삭제 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            delete_cart()
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
            
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@ 기록 #~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@#~@
        def log():
            logger(f"  - [{tc_id_from_env}][RESULT][HK-05] 결제(실결제: {pay_or_not}) 완료")
            if pay_or_not == 'N':
                if product_price == HK_05_product_price and shipping_fee == HK_05_shipping_fee\
                    and total_price == HK_05_total_price:
                        logger(f"  - [{tc_id_from_env}][RESULT][HK-05] 결제 테스트 성공.")
                        log_messages.append(f"[PASS][RESULT][HK-05] 결제 테스트 성공.")
                else:
                    logger(f"  - [{tc_id_from_env}][RESULT][HK-05] 결제 테스트 실패.")
                    log_messages.append(f"[FAIL][HK-05] 결제 테스트 실패. 데이터값 비교 바람")
                    log_messages.append(f"[FAIL][HK-05] 상품 가격: {product_price}, 데이터 가격: {HK_05_product_price}\
                    , 배송비: {shipping_fee}, 데이터 배송비: {HK_05_shipping_fee}, 총 가격: {total_price}, 데이터 총 가격: {HK_05_total_price}")
                
            elif pay_or_not == 'Y':
                if product_price == HK_05_product_price and shipping_fee == HK_05_shipping_fee\
                    and total_price == HK_05_total_price and canceld == '취소완료':
                        logger(f"  - [{tc_id_from_env}][RESULT][HK-05] 결제 테스트 성공.")
                        log_messages.append(f"[PASS][RESULT][HK-05] 결제 테스트 성공.")
                else:
                    logger(f"  - [{tc_id_from_env}][RESULT][HK-05] 결제 테스트 실패.")
                    log_messages.append(f"[FAIL][HK-05] 결제 테스트 실패. 취소 여부 확인 및 데이터값 비교 바람")
                    log_messages.append(f"[FAIL][HK-05] 취소 여부: {canceld}, 상품 가격: {product_price}, 데이터 가격: {HK_05_product_price}\
                    , 배송비: {shipping_fee}, 데이터 배송비: {HK_05_shipping_fee}, 총 가격: {total_price}, 데이터 총 가격: {HK_05_total_price}")
        log()                   
                    
        re=[]
        for x in log_messages:
            if 'FAIL' in x or 'ERROR' in x:
                re.append(x)
            else:
                pass
        if len(re) > 0:
            return 'FAIL', '\n'.join(re)
        else:
            return 'PASS', '테스트 성공'
        
        
    except Exception as e:
        ############################################# 에러 예외 처리 #############################################
        def trace_back():
            global error_text
            if 'in login' in traceback.format_exc():
                error_text = '로그인 에러'
            elif 'in logout' in traceback.format_exc():
                error_text = '로그아웃 에러'
            elif 'in search' in traceback.format_exc():
                error_text = '상품 검색 에러'
            elif 'in how_buy' in traceback.format_exc():
                error_text = '바로구매 or 간편구매 버튼 클릭 에러'
            elif 'in quick_shop' in traceback.format_exc():
                error_text = '빠른구매 버튼 클릭 에러'
            elif 'in easy_buy' in traceback.format_exc():
                error_text = '회원/비회원 간편구매 버튼 클릭 에러'
            elif 'in easy_buy_url' in traceback.format_exc():
                error_text = '간편 구매 팝업 창 에러'
            elif 'in add_product' in traceback.format_exc():
                error_text = '상품 추가 에러'
            elif 'in add_cart' in traceback.format_exc():
                error_text = '장바구니 상품 추가 에러'
            elif 'in delete_cart' in traceback.format_exc():
                error_text = '장바구니 목록 삭제 에러'
            elif 'in write_email' in traceback.format_exc():
                error_text = '이메일 입력 에러'
            elif 'in nonmember_now' in traceback.format_exc():
                error_text = '비회원 바로구매 버튼 클릭 에러'
            elif 'in name_mobile_email' in traceback.format_exc():
                error_text = '비회원 - 이름 or 모바일 or 이메일 입력 에러'
            elif 'in invoice' in traceback.format_exc():
                error_text = '인보이스(invoice) 입력 에러'
            elif 'in nonmember_address_input' in traceback.format_exc():
                error_text = '비회원 - 주소 입력 에러'
            elif 'in reverse_address_input' in traceback.format_exc():
                error_text = '역직구 입력 에러'
            elif 'in center_button_click' in traceback.format_exc():
                error_text = '센터 or 기타 센터 버튼 클릭 에러'
            elif 'in center_name_mobile' in traceback.format_exc():
                error_text = '센터 이름 or 모바일 입력 에러'
            elif 'in floor_add' in traceback.format_exc():
                error_text = '층 추가 에러'
            elif 'in building_add' in traceback.format_exc():
                error_text = '건물 추가 에러'
            elif 'in convinience' in traceback.format_exc():
                error_text = '편의점 배송 입력 에러'
            elif 'in pickup_delivery' in traceback.format_exc():
                error_text = '픽업 배송 입력 에러'
            elif 'in pickup_name_mobile' in traceback.format_exc():
                error_text = '픽업 배송 이름/모바일 입력 에러'
            elif 'in jp_insert_consumer' in traceback.format_exc():
                error_text = '카드 선택 시 모바일/이메일/동의 체크 or 가상계좌 선택 시 입력 에러'
            elif 'in select_address' in traceback.format_exc():
                error_text = '주소 등록 에러'
            elif 'in multi_address' in traceback.format_exc():
                error_text = '여러곳 배송 등록 에러'
            elif 'in select_pay' in traceback.format_exc():
                error_text = '결제 방법 선택 에러'
            elif 'in personal_agree' in traceback.format_exc():
                error_text = '개인정보 수집 동의 클릭 에러'
            elif 'in fiserv_card_info_pay' in traceback.format_exc() or\
                'in eghl_card_info_pay' in traceback.format_exc() or\
                'in tw_card_info_pay' in traceback.format_exc() or\
                'in us_card_info_pay' in traceback.format_exc() or\
                'in ca_card_info_pay' in traceback.format_exc() or\
                'in eu_card_info_pay' in traceback.format_exc() or\
                'in th_card_info_pay' in traceback.format_exc() or\
                'in kg_card_info_pay' in traceback.format_exc() or\
                'in tr_card_info_pay' in traceback.format_exc() or\
                'in co_card_info_pay' in traceback.format_exc() or\
                'in br_card_info_pay' in traceback.format_exc():
                    error_text = '카드 정보 입력 에러'
            elif 'in pay_button' in traceback.format_exc():
                error_text = '결제 버튼 클릭 시 Alert 노출됨'
            elif 'in paypal_check' in traceback.format_exc():
                error_text = 'paypal 이메일 입력 페이지 에러'
            elif 'in paypal_card_info_pay' in traceback.format_exc():
                error_text = 'paypal 정보 입력 페이지 에러'
            elif 'in ca_card_submit' in traceback.format_exc() or\
                'in eu_card_click' in traceback.format_exc() or\
                'in kg_card_click' in traceback.format_exc() or\
                'in tr_card_click' in traceback.format_exc() or\
                'in br_card_click' in traceback.format_exc():
                    error_text = '카드 정보 입력 후 결제 버튼 클릭 에러(결제 되었을 수 있으니 확인 필요)'
            elif 'in kr_mypay' in traceback.format_exc():  
                error_text = '마이페이 결제 버튼 클릭 에러'
            elif 'in kr_mypay_password' in traceback.format_exc():
                error_text = '마이페이 결제 비밀번호 입력 에러(결제 되었을 수 있으니 확인 필요)'
            elif 'in kr_virtual' in traceback.format_exc():
                error_text = '가상계좌 입력 에러'
            elif 'in co_puntos' in traceback.format_exc():
                error_text = '지점 선택 및 신분증 번호 입력 에러'
            elif 'in billing_address' in traceback.format_exc():
                error_text = 'billing address 입력 에러'
            elif 'in save_screenshot' in traceback.format_exc():
                error_text = '스크린샷 에러'
            elif 'in img_select' in traceback.format_exc():
                error_text = '결제 비밀번호 클릭 에러'
            elif 'in confirm' in traceback.format_exc():
                error_text = '최종 결제 버튼 클릭 에러(결제 완료 되었을 수 있으니 메일 확인)'
            elif 'in virtual_account_pay' in traceback.format_exc():
                error_text = '가상계좌 에러'
            elif 'in go_detail' in traceback.format_exc():
                error_text = '결재내역 페이지 이동 버튼 클릭 에러'
            elif 'in nonmember_datail' in traceback.format_exc():
                error_text = '비회원 주문 상세 이동 에러'
            elif 'in spread_data' in traceback.format_exc():
                error_text = '구글 시트 입력 에러'
            elif 'in error_spread_data' in traceback.format_exc():
                error_text = '구글 시트 error 입력 에러'
            elif 'in order_cancel' in traceback.format_exc():
                error_text = '결제 취소 에러'
            elif 'in cancel_confirm' in traceback.format_exc():
                error_text = '결제 취소 확인 에러'
            return error_text
        logger(f"  - [{tc_id_from_env}][ERROR]테스트 중 예외 발생: {traceback.format_exc()}")        
        log_messages.append(trace_back())
        return "FAIL", "\n".join(log_messages)  # 테스트 결과(EXCEPTION) FAIL을 리턴
