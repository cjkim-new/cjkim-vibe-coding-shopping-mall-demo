# Server

Node.js + Express + MongoDB 기반의 기본 서버 프로젝트입니다.

## Getting Started

1. 의존성 설치

```bash
npm install
```

2. 환경변수 파일 준비

`.env.example`를 참고해서 `.env` 파일을 설정하세요.

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/cjkim-shopping-mall
```

3. 개발 실행

```bash
npm run dev
```

4. 프로덕션 실행

```bash
npm start
```

## Endpoints

- `GET /` : 서버 동작 확인
- `GET /health` : 헬스 체크
