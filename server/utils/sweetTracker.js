/**
 * 스마트택배(스윗트래커) 배송조회 API — https://info.sweettracker.co.kr/apidoc
 * 실시간 조회: GET /api/v1/trackingInfo (t_key, t_code, t_invoice)
 */

const TRACKING_INFO_URL = "https://info.sweettracker.co.kr/api/v1/trackingInfo";

/** 주문 상태별 데모 운송장(요청하신 롯데/CJ 매핑) */
const DEMO_QUERY_BY_ORDER_STATUS = {
  shipping_started: { tCode: "08", invoice: "410777296112", carrier: "롯데택배" },
  shipped: { tCode: "08", invoice: "410777296112", carrier: "롯데택배" },
  delivered: { tCode: "04", invoice: "697337317735", carrier: "CJ대한통운" },
};

const getDemoTrackingQuery = (orderStatus) => DEMO_QUERY_BY_ORDER_STATUS[orderStatus] || null;

/**
 * @param {{ apiKey: string, tCode: string, tInvoice: string }}
 * @returns {Promise<{ ok: true, data: object } | { ok: false, error: string }>}
 */
const fetchSweetTrackerTrackingInfo = async ({ apiKey, tCode, tInvoice }) => {
  const url = new URL(TRACKING_INFO_URL);
  url.searchParams.set("t_key", apiKey);
  url.searchParams.set("t_code", String(tCode || "").trim());
  url.searchParams.set("t_invoice", String(tInvoice || "").trim());

  try {
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(15000) });
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== "object") {
      return { ok: false, error: "배송 조회 응답을 해석하지 못했습니다." };
    }
    if (!res.ok) {
      return { ok: false, error: data.msg || data.message || `HTTP ${res.status}` };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err.message || "배송 조회 API 호출에 실패했습니다." };
  }
};

const parseDetailTime = (detail) => {
  if (detail?.timeString) {
    const normalized = String(detail.timeString).trim().replace(" ", "T");
    const fromString = new Date(normalized);
    if (!Number.isNaN(fromString.getTime())) return fromString;
  }
  if (typeof detail?.time === "number" && Number.isFinite(detail.time)) {
    const fromNum = new Date(detail.time);
    if (!Number.isNaN(fromNum.getTime())) return fromNum;
  }
  return new Date();
};

/**
 * 스마트택배 trackingDetails → Order.tracking.history 형태
 * @param {Array<{ kind?: string, where?: string, timeString?: string, time?: number, manName?: string, telno?: string, telno2?: string }>} details
 */
const mapSweetTrackerDetailsToHistory = (details) => {
  if (!Array.isArray(details) || details.length === 0) return [];

  return details.map((d) => {
    const ts = parseDetailTime(d);
    const parts = [];
    if (d.manName) parts.push(`담당: ${d.manName}`);
    if (d.telno) parts.push(String(d.telno));
    if (d.telno2) parts.push(String(d.telno2));
    const description = parts.join(" · ");

    return {
      location: String(d.where || "").trim(),
      timestamp: ts,
      status: String(d.kind || "").trim(),
      description,
    };
  });
};

/**
 * @param {object} data API 본문
 * @returns {Array<object>} history 스냅샷
 */
const buildHistoryFromSweetTrackerPayload = (data) => {
  if (!data || typeof data !== "object") return [];

  const details = Array.isArray(data.trackingDetails) ? data.trackingDetails : [];
  if (details.length > 0) {
    return mapSweetTrackerDetailsToHistory(details);
  }

  if (data.lastStateDetail) {
    return mapSweetTrackerDetailsToHistory([data.lastStateDetail]);
  }

  if (data.lastDetail) {
    return mapSweetTrackerDetailsToHistory([data.lastDetail]);
  }

  return [];
};

module.exports = {
  getDemoTrackingQuery,
  fetchSweetTrackerTrackingInfo,
  mapSweetTrackerDetailsToHistory,
  buildHistoryFromSweetTrackerPayload,
};
