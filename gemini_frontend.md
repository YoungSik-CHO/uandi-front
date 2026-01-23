# U&I (uandi) 프로젝트 분석

## 1. 프로젝트 개요
**U&I**는 육아를 돕기 위해 설계된 크로스 플랫폼 모바일 애플리케이션입니다. 일상 활동을 기록하고 유아용품 핫딜 정보를 제공함으로써 육아 스트레스를 줄이는 것을 목표로 합니다.

- **타겟 사용자:** 부모 (구체적으로는 이찬이를 키우는 유경님을 언급).
- **핵심 기능:**
    - **육아 일기:** 캘린더에 매일의 일상을 기록.
    - **식사 기록:** 식사 내역 추적.
    - **핫딜 알림:** 특정 유아용품(기저귀, 분유, 물티슈, 장난감 등)의 최저가 정보 찾기.

## 2. 프론트엔드 아키텍처 (`app/uandi`)
프론트엔드는 **Expo** 프레임워크를 사용하여 **React Native**로 구축되었습니다.

### **기술 스택**
- **프레임워크:** Expo (Managed Workflow) ~54.0.32
- **언어:** JavaScript / TypeScript
- **네비게이션:** `expo-router` (파일 기반 라우팅)
- **상태 관리:** React Hooks (내부 상태), 데이터 지속성을 위해 Async Storage 또는 Supabase 활용 가능성 있음.

### **주요 라이브러리**
- **UI/네비게이션:**
    - `expo-router`: 라우팅 및 네비게이션 (Tabs, Stack).
    - `@react-navigation/bottom-tabs`, `@react-navigation/native`.
    - `react-native-safe-area-context`, `react-native-screens`.
    - `@expo/vector-icons`: 아이콘.
- **기능:**
    - `react-native-calendars`: 일기 작성을 위한 달력 인터페이스.
    - `expo-image-picker`: 기기 갤러리에서 이미지 선택.
    - `expo-file-system`: 파일 시스템 접근.
    - `expo-web-browser`: 핫딜 링크 확인을 위한 인앱 브라우저.
    - `expo-haptics`: 햅틱 피드백.
- **데이터 & 저장소:**
    - `@supabase/supabase-js`: Supabase 클라이언트 (데이터베이스/인증).
    - `@react-native-async-storage/async-storage`: 로컬 키-값 저장소.
    - `react-native-dotenv`: 환경 변수 관리 (`.env` 지원).

### **디렉토리 구조**
- `app/`: Expo Router 페이지 (화면).
    - `(tabs)`: 탭 네비게이션 (홈, 핫딜, 식사 등).
    - `_layout.tsx`: 루트 레이아웃 설정.
- `src/`: 소스 코드.
    - `components/`: 재사용 가능한 UI 컴포넌트.
    - `screens/`: 화면 로직 (주 진입점은 `app/`의 Expo Router가 담당).
    - `lib/`: 설정 파일 (예: `supabase.js`).
- `assets/`: 이미지 및 정적 리소스.

## 3. 백엔드 아키텍처 (`server`)
백엔드는 **FastAPI**로 구축된 경량 **Python** 서버입니다.

### **기술 스택**
- **프레임워크:** FastAPI
- **서버:** Uvicorn
- **언어:** Python

### **주요 기능**
- **웹 크롤링:**
    - **출처:** 뽐뿌 (국내 핫딜 커뮤니티).
    - **라이브러리:** `requests`, `beautifulsoup4`.
    - **로직:** "핫딜" 게시판에서 "기저귀", "분유", "물티슈" 등과 같은 키워드를 크롤링.
- **API 엔드포인트:**
    - `GET /`: 헬스 체크 (서버 상태 확인).
    - `GET /hotdeals`: 크롤링된 핫딜 아이템 목록(제목, 가격, 쇼핑몰, 링크, 이미지)을 JSON 형태로 반환.

## 4. 데이터베이스
- **공급자:** **Supabase** (PostgreSQL 기반).
- **용도:**
    - `@supabase/supabase-js`를 통해 연결.
    - 애플리케이션 데이터(육아 일기 및 식사 기록 등)를 저장하고 기기 간 동기화에 사용.
- **설정:**
    - 자격 증명(`SUPABASE_URL`, `SUPABASE_ANON_KEY`)은 `.env` 파일과 `react-native-dotenv`를 통해 관리.

## 5. 배포 및 빌드
- **모바일 (Android/iOS):**
    - **도구:** EAS (Expo Application Services).
    - **설정:** `eas.json`에 빌드 프로필 정의 (`development`, `preview`, `production`).
    - **명령어:**
        - `eas build --platform android` (또는 ios).
- **웹:**
    - **명령어:** `npm run build` (`expo export` 사용).
- **백엔드:**
    - 현재 로컬 실행 환경으로 설정됨 (`python server.py`).
    - `0.0.0.0:8000` 포트에서 수신 대기.

## 6. 설치 및 실행 가이드
1.  **프론트엔드:**
    ```bash
    cd app/uandi
    npm install
    # SUPABASE_URL 및 SUPABASE_ANON_KEY가 포함된 .env 파일 생성
    npx expo start
    ```
2.  **백엔드:**
    ```bash
    cd server
    pip install -r requirements.txt
        python server.py
        ```
    
    ## 7. Vercel 배포 가이드 (웹)
    이 프로젝트를 웹사이트로 배포하여 누구나 접속할 수 있게 만드는 방법입니다. **Vercel**을 사용하면 무료로 쉽게 배포할 수 있습니다.
    
    ### **준비물**
    1.  **Vercel 계정:** [vercel.com](https://vercel.com)에서 회원가입 하세요.
    2.  **Vercel CLI:** 터미널에서 아래 명령어로 설치합니다.
        ```bash
        npm install -g vercel
        ```
    
    ### **배포 순서**
    
    1.  **프로젝트 폴더로 이동**
        터미널을 열고 프로젝트 폴더(`app/uandi`)로 들어갑니다.
        ```bash
        cd app/uandi
        ```
    
    2.  **Vercel 로그인 (최초 1회)**
        ```bash
        vercel login
        ```
        이메일 입력 후 도착한 메일의 링크를 클릭하면 로그인이 완료됩니다.
    
    3.  **배포 명령어 실행**
        ```bash
        vercel
        ```
        위 명령어를 입력하면 몇 가지 질문이 나옵니다. 대부분 엔터(Enter)만 누르면 됩니다.
    
        *   `Set up and deploy “path/to/uandi”?` **[Y]** (Enter)
        *   `Which scope do you want to deploy to?` **(Enter)**
        *   `Link to existing project?` **[N]** (Enter)
        *   `What’s your project’s name?` **(uandi)** (Enter)
        *   `In which directory is your code located?` **(./)** (Enter)
        *   `Want to modify these settings?` **[N]** (Enter)
    
        > 🚀 **완료되면 `Production: https://uandi-xxx.vercel.app` 형태의 주소가 나옵니다.**
    
    4.  **환경 변수 설정 (중요!)**
        앱이 Supabase 데이터베이스와 통신하려면 배포된 사이트에도 키 값을 알려줘야 합니다.
        
        1. [Vercel 대시보드](https://vercel.com/dashboard)로 접속해서 방금 만든 `uandi` 프로젝트를 클릭합니다.
        2. 상단 메뉴 **Settings** -> 왼쪽 메뉴 **Environment Variables**로 이동합니다.
        3. 로컬의 `.env` 파일에 있는 내용을 똑같이 추가합니다.
            *   **Key:** `SUPABASE_URL` / **Value:** (값 복사/붙여넣기) -> **Add** 클릭
            *   **Key:** `SUPABASE_ANON_KEY` / **Value:** (값 복사/붙여넣기) -> **Add** 클릭
        4. 변수를 추가했다면 다시 한 번 배포해야 적용됩니다.
            ```bash
            vercel --prod
            ```
    
    ### **문제 해결**
    *   **"로그인이 안 돼요":** `vercel login` 후 이메일 확인을 꼭 해주세요.
    *   **"데이터가 안 나와요":** 위 4번(환경 변수 설정)을 제대로 했는지 확인하고 재배포(`vercel --prod`) 해보세요.
    