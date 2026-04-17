/// <reference types="vite/client" />

/** Vite 가 클라이언트 번들에 넣어 주는 환경 변수 (이름 참고용) */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  /** Cloudinary 대시보드 상단 Cloud name */
  readonly VITE_CLOUDINARY_CLOUD_NAME?: string
  /** Settings → Upload → Upload presets → unsigned 프리셋 이름 */
  readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
