// 새 상품 등록 폼 — 이미지는 Cloudinary 위젯으로 업로드 후 URL 저장 + 미리보기
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createProduct } from '../../api/products.js'
import { getStoredAuthToken } from '../../api/users.js'
import {
  CLOUDINARY_WIDGET_ENV,
  getCloudinaryUploadWidgetOptions,
  getCloudinaryWidgetConfig,
  loadCloudinaryWidgetScript,
} from '../../lib/cloudinaryUploadWidget.js'
import './AdminProducts.css'

const CATEGORIES = [
  { value: '', label: '카테고리 선택' },
  { value: '상의', label: '상의' },
  { value: '하의', label: '하의' },
  { value: '악세사리', label: '악세사리' },
]

function AdminProductRegisterPage() {
  const navigate = useNavigate()
  const widgetRef = useRef(null)

  const [sku, setSku] = useState('')
  const [name, setName] = useState('')
  const [salePrice, setSalePrice] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [previewFailed, setPreviewFailed] = useState(false)
  const [widgetOpening, setWidgetOpening] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [skuError, setSkuError] = useState('')
  const [error, setError] = useState('')

  const cloudinaryConfigured = getCloudinaryWidgetConfig().isConfigured

  // 언마운트 시 위젯 인스턴스 정리
  useEffect(() => {
    return () => {
      try {
        widgetRef.current?.destroy()
      } catch {
        /* ignore */
      }
      widgetRef.current = null
    }
  }, [])

  // URL 이 바뀌면 미리보기 로드 상태 초기화
  useEffect(() => {
    setPreviewFailed(false)
  }, [imageUrl])

  // 개발 모드: .env 가 번들에 들어왔는지 콘솔로 확인 (값 본문은 출력하지 않음)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const c = getCloudinaryWidgetConfig()
    console.info(
      '[Cloudinary]',
      c.isConfigured
        ? '환경 변수 로드됨 → 업로드 버튼 사용 가능해야 합니다.'
        : '환경 변수 비어 있음 → client/.env 저장 후 dev 서버 재시작·하드 새로고침을 확인하세요.',
      { cloudNameLen: c.cloudName.length, uploadPresetLen: c.uploadPreset.length }
    )
  }, [])

  // Cloudinary 위젯 열기 — 업로드 성공 시 secure_url 을 imageUrl 에 반영
  const openCloudinaryWidget = async () => {
    setError('')
    const cfg = getCloudinaryWidgetConfig()
    if (!cfg.isConfigured) {
      setError(
        `Cloudinary 설정이 없습니다. client/.env 에 ${CLOUDINARY_WIDGET_ENV.CLOUD_NAME} 과 ${CLOUDINARY_WIDGET_ENV.UPLOAD_PRESET} 을 넣고, unsigned 업로드 프리셋을 만든 뒤 개발 서버를 다시 시작해 주세요.`
      )
      return
    }

    const widgetOptions = getCloudinaryUploadWidgetOptions()
    if (!widgetOptions) {
      setError('Cloudinary 위젯 옵션을 만들 수 없습니다. 환경 변수를 확인해 주세요.')
      return
    }

    setWidgetOpening(true)
    try {
      await loadCloudinaryWidgetScript()

      if (!widgetRef.current) {
        widgetRef.current = window.cloudinary.createUploadWidget(
          widgetOptions,
          (err, result) => {
            if (err) {
              setError(err.message || '업로드 중 오류가 발생했습니다.')
              return
            }
            if (result?.event === 'success' && result.info?.secure_url) {
              setImageUrl(result.info.secure_url)
            }
          }
        )
      }

      widgetRef.current.open()
    } catch (e) {
      setError(e.message || '위젯 스크립트를 불러오지 못했습니다.')
    } finally {
      setWidgetOpening(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSkuError('')

    const token = getStoredAuthToken()
    if (!token) {
      setError('로그인이 필요합니다. 관리자 계정으로 로그인해 주세요.')
      return
    }

    if (!sku.trim()) {
      setError('상품 SKU를 입력해 주세요.')
      return
    }
    if (!name.trim()) {
      setError('상품명을 입력해 주세요.')
      return
    }
    const priceNum = Number(salePrice)
    if (salePrice === '' || Number.isNaN(priceNum) || priceNum < 0) {
      setError('판매가격을 올바르게 입력해 주세요.')
      return
    }
    if (!category) {
      setError('카테고리를 선택해 주세요.')
      return
    }
    const imageTrimmed = imageUrl.trim()
    if (!imageTrimmed) {
      setError('이미지를 업로드하거나 이미지 URL을 입력해 주세요.')
      return
    }

    setSubmitting(true)
    try {
      await createProduct(
        {
          sku: sku.trim(),
          name: name.trim(),
          price: priceNum,
          category,
          image: imageTrimmed,
          ...(description.trim() ? { description: description.trim() } : {}),
        },
        token
      )

      navigate('/admin/products')
    } catch (err) {
      if (err?.status === 409 || /duplicate sku/i.test(String(err?.message || ''))) {
        setSkuError('SKU 번호가 이미 존재 합니다')
      }
      setError(err.message || '등록 중 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = () => {
    navigate('/admin/products')
  }

  const trimmedUrl = imageUrl.trim()
  const showPreview = trimmedUrl.length > 0 && !previewFailed

  return (
    <form className="ap-form-card" onSubmit={handleSubmit} noValidate>
      <h2 className="ap-form-title">새 상품 등록</h2>

      {error ? (
        <p className="ap-form-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="ap-form-grid">
        <div className="ap-col-left">
          <div className="ap-field">
            <label className="ap-label" htmlFor="ap-sku">
              상품 SKU
            </label>
            <input
              id="ap-sku"
              className="ap-input"
              type="text"
              value={sku}
              onChange={(ev) => {
                setSku(ev.target.value)
                if (skuError) setSkuError('')
              }}
              placeholder="예: CID-001"
              autoComplete="off"
            />
            {skuError ? (
              <p className="ap-field-error" role="alert">
                {skuError}
              </p>
            ) : null}
          </div>

          <div className="ap-field">
            <label className="ap-label" htmlFor="ap-name">
              상품명
            </label>
            <input
              id="ap-name"
              className="ap-input"
              type="text"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              placeholder="상품명을 입력하세요"
              autoComplete="off"
            />
          </div>

          <div className="ap-field">
            <label className="ap-label" htmlFor="ap-price">
              판매가격
            </label>
            <input
              id="ap-price"
              className="ap-input"
              type="number"
              min={0}
              step={1}
              value={salePrice}
              onChange={(ev) => setSalePrice(ev.target.value)}
              placeholder="0"
            />
          </div>

          <div className="ap-field">
            <label className="ap-label" htmlFor="ap-cat">
              카테고리
            </label>
            <select
              id="ap-cat"
              className="ap-select"
              value={category}
              onChange={(ev) => setCategory(ev.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.label} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="ap-col-right">
          <div className="ap-field">
            <label className="ap-label" htmlFor="ap-desc">
              상품 설명
            </label>
            <textarea
              id="ap-desc"
              className="ap-textarea"
              value={description}
              onChange={(ev) => setDescription(ev.target.value)}
              placeholder="상품에 대한 자세한 설명을 입력하세요"
            />
          </div>

          <div className="ap-field">
            <span className="ap-label" id="ap-image-label">
              상품 이미지
            </span>
            <div className="ap-image-upload-row">
              <button
                type="button"
                className="ap-btn-cloudinary"
                onClick={openCloudinaryWidget}
                disabled={widgetOpening || submitting || !cloudinaryConfigured}
                aria-describedby="ap-image-hint"
              >
                {widgetOpening ? '불러오는 중…' : 'Cloudinary에서 업로드'}
              </button>
            </div>
            <p className="ap-image-url-hint" id="ap-image-hint">
              Cloudinary 대시보드에서 <strong>unsigned</strong> 업로드 프리셋을 만든 뒤,{' '}
              <code style={{ fontSize: '0.7rem' }}>{CLOUDINARY_WIDGET_ENV.CLOUD_NAME}</code> ·{' '}
              <code style={{ fontSize: '0.7rem' }}>{CLOUDINARY_WIDGET_ENV.UPLOAD_PRESET}</code> 을
              client/.env 에 넣으세요. URL을 직접 붙여 넣을 수도 있습니다.
            </p>
            {!cloudinaryConfigured ? (
              <p className="ap-cloudinary-restart-hint" role="note">
                <strong>버튼이 비활성이면:</strong> .env 를 수정·추가한 뒤에는 Vite 가 값을 다시 읽지 않습니다. 터미널에서{' '}
                <code>npm run dev</code> 를 <strong>종료(Ctrl+C) 후 다시 실행</strong>하고 브라우저를 새로고침하세요.
              </p>
            ) : null}
            <label className="ap-label" htmlFor="ap-image-url" style={{ marginTop: '0.65rem' }}>
              이미지 URL
            </label>
            <input
              id="ap-image-url"
              className="ap-input"
              type="text"
              inputMode="url"
              value={imageUrl}
              onChange={(ev) => setImageUrl(ev.target.value)}
              placeholder="https://res.cloudinary.com/..."
              autoComplete="off"
              aria-labelledby="ap-image-label"
            />

            <div className="ap-image-preview-wrap">
              {trimmedUrl ? (
                showPreview ? (
                  <div className="ap-image-preview-box">
                    <img
                      src={trimmedUrl}
                      alt="상품 미리보기"
                      onError={() => setPreviewFailed(true)}
                    />
                  </div>
                ) : (
                  <p className="ap-image-preview-fallback" role="status">
                    이 URL에서는 미리보기를 불러올 수 없습니다. 주소를 확인해 주세요.
                  </p>
                )
              ) : (
                <p className="ap-image-url-hint" style={{ marginTop: 0 }}>
                  업로드하거나 URL을 입력하면 여기에 미리보기가 표시됩니다.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="ap-form-actions">
        <button type="submit" className="ap-btn-submit" disabled={submitting}>
          {submitting ? '등록 중…' : '상품 등록'}
        </button>
        <button type="button" className="ap-btn-cancel" onClick={handleCancel} disabled={submitting}>
          취소
        </button>
      </div>
      {!cloudinaryConfigured ? (
        <p className="ap-image-url-hint" style={{ marginTop: '0.75rem' }}>
          환경 변수가 비어 있으면 업로드 버튼만 비활성입니다. 이미지 URL만 입력해 등록할 수 있습니다.
        </p>
      ) : null}
    </form>
  )
}

export default AdminProductRegisterPage
