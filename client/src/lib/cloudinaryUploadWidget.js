// Cloudinary 업로드 위젯 — 스크립트 로드 + Vite 환경 변수
// 브라우저에서는 VITE_ 접두사 변수만 import.meta.env 로 읽을 수 있음 (Vite 규칙)
const WIDGET_SCRIPT = 'https://upload-widget.cloudinary.com/latest/global/all.js'

/** .env 에 넣을 이름(문서·에러 메시지용) */
export const CLOUDINARY_WIDGET_ENV = {
  /** Cloudinary 대시보드의 Cloud name */
  CLOUD_NAME: 'VITE_CLOUDINARY_CLOUD_NAME',
  /** unsigned 업로드 프리셋 이름 */
  UPLOAD_PRESET: 'VITE_CLOUDINARY_UPLOAD_PRESET',
}

/**
 * 위젯에 필요한 값 2개 (unsigned 업로드 기준).
 * API Secret / API Key 는 브라우저에 넣지 않습니다.
 *
 * 주의: Vite 는 import.meta.env 의 동적 키 접근을 치환하지 않으므로
 * 아래는 반드시 VITE_* 리터럴 프로퍼티로 읽습니다.
 */
export function getCloudinaryWidgetConfig() {
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim()
  const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '').trim()
  return {
    cloudName,
    uploadPreset,
    isConfigured: Boolean(cloudName && uploadPreset),
  }
}

/**
 * createUploadWidget 첫 번째 인자로 그대로 넣을 옵션.
 * 환경 변수가 없으면 null.
 */
export function getCloudinaryUploadWidgetOptions() {
  const cfg = getCloudinaryWidgetConfig()
  if (!cfg.isConfigured) return null
  return {
    cloudName: cfg.cloudName,
    uploadPreset: cfg.uploadPreset,
    maxFiles: 1,
    clientAllowedFormats: ['image'],
  }
}

/** 전역 cloudinary.createUploadWidget 사용 전 스크립트 주입 */
export function loadCloudinaryWidgetScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('브라우저에서만 사용할 수 있습니다.'))
  }
  if (window.cloudinary?.createUploadWidget) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    let script = document.querySelector('script[data-cloudinary-widget="true"]')

    const finishOk = () => {
      if (window.cloudinary?.createUploadWidget) resolve()
      else reject(new Error('Cloudinary 위젯 API를 찾을 수 없습니다.'))
    }

    if (script) {
      if (script.dataset.loaded === 'true') {
        finishOk()
        return
      }
      script.addEventListener('load', () => {
        script.dataset.loaded = 'true'
        finishOk()
      })
      script.addEventListener('error', () => {
        reject(new Error('Cloudinary 위젯 스크립트를 불러오지 못했습니다.'))
      })
      return
    }

    script = document.createElement('script')
    script.src = WIDGET_SCRIPT
    script.async = true
    script.dataset.cloudinaryWidget = 'true'
    script.onload = () => {
      script.dataset.loaded = 'true'
      finishOk()
    }
    script.onerror = () => reject(new Error('Cloudinary 위젯 스크립트를 불러오지 못했습니다.'))
    document.body.appendChild(script)
  })
}
