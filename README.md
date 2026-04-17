# cjkim-vibe-coding-shopping-mall-demo

React(Vite) + Node(Express) + MongoDB(Atlas) 기반 쇼핑몰 데모 프로젝트.

```
cjkim-shoping-mall-demo/
├── client/    # React + Vite 프런트엔드 (Vercel 배포 대상)
└── server/    # Express + Mongoose API 서버 (Heroku 배포 대상)
```

## 로컬 개발

### 사전 조건
- Node.js 20 LTS
- MongoDB (로컬 또는 Atlas)

### 서버
```bash
cd server
npm install
# .env.example 을 참고해 .env 작성
npm run dev
```
서버: http://localhost:5000

### 클라이언트
```bash
cd client
npm install
# .env 파일 작성 (아래 환경변수 참조)
npm run dev
```
프런트: http://localhost:5173

## 환경 변수

### server/.env
| Key | 설명 |
|---|---|
| `PORT` | 로컬 실행 포트(기본 5000). Heroku 에서는 자동 주입되므로 설정 금지 |
| `MONGODB_ATLAS_URL` | Atlas 연결 문자열. 있으면 최우선 사용 |
| `MONGODB_URI` | 로컬/대체 연결 문자열 (Atlas 미설정 시 사용) |
| `MONGODB_DNS_SERVERS` | 선택. SRV 조회용 DNS (예: `8.8.8.8,1.1.1.1`) |
| `JWT_SECRET` | JWT 서명 비밀키 (긴 랜덤 문자열) |
| `JWT_EXPIRES_IN` | JWT 만료 (예: `7d`) |
| `CORS_ORIGIN` | 허용할 프런트 Origin (쉼표 구분). 비우면 DEV 허용 |
| `EPOST_API_KEY` | 우편번호 검색 API 키 |
| `PORTONE_API_SECRET` | PortOne V2 시크릿 |
| `SWEETTRACKER_API_KEY` | 스마트택배 조회 API 키 |

### client/.env
| Key | 설명 |
|---|---|
| `VITE_API_BASE_URL` | 배포 시 백엔드 URL. 비우면 DEV 는 `http://localhost:5000`, PROD 는 상대 경로 |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary Cloud name |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Cloudinary Unsigned Upload Preset |
| `VITE_PORTONE_STORE_ID` | PortOne V2 Store ID |
| `VITE_PORTONE_CHANNEL_KEY` | PortOne V2 Channel Key |

## 배포 가이드 (웹 대시보드)

전체 흐름:
```
① GitHub 푸시 → ② Heroku(서버) → ③ Vercel(클라이언트) → ④ CORS 도메인 → ⑤ 외부 서비스 도메인 등록
```

### ② Heroku — server/ 배포
1. 앱 생성 후 GitHub 레포 연결 (Deploy 탭).
2. **Buildpacks (Settings 탭)** 순서대로 추가:
   1. `https://github.com/timanovsky/subdir-heroku-buildpack`
   2. `heroku/nodejs`
3. **Config Vars** 등록: `PROJECT_PATH=server`, `NODE_ENV=production`, `MONGODB_ATLAS_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `EPOST_API_KEY`, `PORTONE_API_SECRET`, `SWEETTRACKER_API_KEY`.
4. Deploy Branch → `https://<앱>.herokuapp.com/health` 로 `{ status: "ok" }` 확인.
5. Atlas → Network Access 에 `0.0.0.0/0` 허용.
6. Atlas 비밀번호에 특수문자(`*`, `@`, `:`, `/`, `?`, `#`)가 있으면 **URL 인코딩** 필수 (`*` → `%2A`).

### ③ Vercel — client/ 배포
1. New Project → GitHub 레포 Import.
2. **Root Directory = `client`** (모노레포라 필수).
3. Framework: Vite 자동 감지 / Build: `npm run build` / Output: `dist`.
4. Environment Variables:
   - `VITE_API_BASE_URL` = `https://<heroku-app>.herokuapp.com`
   - `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`
   - `VITE_PORTONE_STORE_ID`, `VITE_PORTONE_CHANNEL_KEY`
5. Deploy → `https://<프로젝트>.vercel.app` 접속 확인.

> `client/vercel.json` 에 SPA rewrite 가 들어 있어 `/admin/...` 같은 경로 새로고침 시 404 가 나지 않습니다.

### ④ CORS 도메인
Heroku Config Vars 에 `CORS_ORIGIN = https://<프로젝트>.vercel.app` 추가 → 자동 재시작.

### ⑤ 외부 서비스 콘솔
- **PortOne V2**: 허용 도메인 목록에 Vercel 도메인 등록. 결제 웹훅을 쓰면 Heroku URL 추가.
- **Cloudinary**: Upload Preset 의 Allowed origins 확인 (Unsigned 사용 중).
- **스마트택배 / EPost**: 서버 사이드 호출이라 별도 도메인 등록 불필요.

## 주요 스택

### Client
- React 19, React Router v7, Vite 8
- PortOne V2 결제 SDK
- Cloudinary 이미지 업로드

### Server
- Express 5, Mongoose 9, bcryptjs, jsonwebtoken
- PortOne V2 REST API (결제 검증)
- 스마트택배(SweetTracker) 배송조회 API
