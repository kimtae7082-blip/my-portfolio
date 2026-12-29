# Kim Taeyun | AI Data Journalism Portfolio

> 데이터 속에서 이야기를 발견하고, AI와 시각화로 세상에 전달합니다.

![날씨와 가족 여행 콘셉트 포트폴리오 배경](public/images/hero-weather-travel.png)

## 1. 포트폴리오 소개

**김태윤(Kim Taeyun)**의 AI 데이터 저널리즘 개인 포트폴리오입니다.
AI 기반 데이터 저널리스트 양성 과정에서 학습하고 제작한 데이터 수집·분석, 웹 개발, 데이터 시각화, AI 영상 콘텐츠 작업을 한곳에서 소개하기 위해 만들었습니다.

복잡한 데이터를 누구나 이해할 수 있는 정보로 전달하는 것을 목표로 하며, 실제 웹 서비스와 영상 작업물을 연결해 제작 과정과 활용 기술을 보여 줍니다.

## 2. 웹사이트 디자인 및 기능

날씨와 가족 여행을 주제로 아이보리·올리브 계열 색상, 클래식 서체와 AI 생성 풍경 일러스트를 활용했습니다.

| 메뉴 | 설명 |
| --- | --- |
| Home | 자기소개와 주요 작업 분야 안내 |
| Skills | 데이터 분석, 웹 개발, 시각화, AI 콘텐츠 제작 기술 소개 |
| Projects | 프로젝트 카드, 웹·영상 카테고리 분류, 결과물 및 GitHub 링크 |
| Contact | GitHub 프로필 및 개발 기록 연결 |

- PC와 모바일 화면에 대응하는 반응형 레이아웃
- Node.js와 Express를 활용한 프로젝트 목록 API
- JavaScript를 이용한 프로젝트 카드 동적 표시 및 카테고리 필터
- YouTube 영상이 등록된 작업물의 팝업 재생 기능

## 3. 제작한 웹사이트 및 콘텐츠

현재 포트폴리오에 등록된 작업물은 다음과 같습니다.

| 프로젝트 | 주요 내용 | 사용 기술 | 결과물 |
| --- | --- | --- | --- |
| 전국 날씨 뉴스 · Weather News | 전국 17개 시·도 기상 데이터, 특이현상, 기후·대기질 분석 및 AI 뉴스 초안 | Python, FastAPI, MySQL, OpenWeather, Open-Meteo, OpenAI | [GitHub 코드](https://github.com/kimtae7082-blip/weather-news-fastapi) |
| 여행 한곳 · Travel Guide | 국내 지역별 현재 날씨, 관광지, 숙소, 음식점 검색 | Python, FastAPI, SQLite, OpenWeather, TourAPI, JavaScript | [GitHub 코드](https://github.com/kimtae7082-blip/travel-food-weather) |
| AI 뉴스 / AI 저널리즘 영상 | 생성형 AI를 활용한 뉴스 및 정보 전달 영상 기획·제작 | Runway, ElevenLabs, HeyGen, Premiere Pro | [YouTube 영상](https://www.youtube.com/watch?v=X66iLcSJcc8) |
| AI 제작 영상 콘텐츠 | AI 앵커와 영상 생성 도구를 활용한 뉴스 영상 제작 | Runway, Kling, HeyGen, Premiere Pro | 링크 등록 예정 |

※ 두 웹 프로젝트는 GitHub 소스 코드 링크를 제공합니다. 실제 서비스 배포 주소는 연결하지 않았으며, 외부 API와 데이터베이스의 정상 동작은 각 프로젝트의 환경 설정 및 별도 검증이 필요합니다.

## 4. 활용 기술

| 분야 | 기술 |
| --- | --- |
| 데이터 수집·분석 | Python, MySQL, OpenAPI |
| 웹 개발 | HTML, CSS, JavaScript, Node.js, Express, FastAPI |
| 데이터 시각화 | Power BI, Plotly |
| AI 콘텐츠 제작 | Runway, HeyGen, Kling, ElevenLabs, Premiere Pro |
| 개발 환경 | VS Code, Google Colab, GitHub |

포트폴리오 웹사이트 자체는 HTML, CSS, JavaScript 및 Node.js(Express)로 구현했습니다. 그 외 기술은 소개하는 개별 작업물에 활용한 학습·제작 기술입니다.

## 5. 실행 방법

Node.js와 npm이 설치된 환경에서 다음 명령을 실행합니다.

```bash
git clone https://github.com/kimtae7082-blip/my-portfolio.git
cd my-portfolio
npm install
npm start
```

브라우저에서 [http://localhost:3000](http://localhost:3000)에 접속합니다.

## 6. 프로젝트 파일 구조

```text
my-portfolio/
├── public/
│   ├── index.html
│   ├── projects.json
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── main.js
│   └── images/
│       ├── hero-fantasy.png
│       ├── project-realms.png
│       ├── hero-weather-travel.png
│       └── project-travel.png
├── server.js
├── package.json
├── package-lock.json
└── README.md
```

- `server.js`: Express 서버 및 `/api/projects` 프로젝트 목록 API
- `public/index.html`: 포트폴리오 화면 구성
- `public/css/style.css`: 날씨·여행 테마 및 반응형 디자인
- `public/projects.json`: 프로젝트 소개, 기술 및 결과물 링크
- `public/js/main.js`: 목록 로딩, 분류 필터 및 영상 팝업
- `public/images/`: 포트폴리오 테마용 AI 생성 이미지

## 7. 앞으로의 목표

데이터 분석과 시각화 역량을 지속적으로 발전시키고, AI를 활용한 취재·검증·콘텐츠 제작 과정과 새로운 프로젝트를 포트폴리오에 추가할 예정입니다.

## 제작자

**김태윤 (Kim Taeyun)**
AI 기반 데이터 저널리스트 양성 과정 · 데이터 분석 및 시각화

[GitHub 프로필](https://github.com/kimtae7082-blip)

> 날씨·여행 배경과 프로젝트 카드의 일러스트는 AI로 생성한 테마 이미지이며, 실제 프로젝트 실행 화면은 아닙니다.


## 작품 추가·수정하기

`manage-works.bat`을 더블클릭하거나 `npm run admin`을 실행하면 작품 관리 화면(http://localhost:3100/admin/)이 열립니다. 내 컴퓨터에서만 접속할 수 있고, 배포된 사이트에는 포함되지 않습니다.
