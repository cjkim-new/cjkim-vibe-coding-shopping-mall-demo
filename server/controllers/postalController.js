// 우편번호 검색 API 프록시 — 우정사업본부 OpenAPI(XML) 응답을 JSON으로 변환
const EPOST_ENDPOINT =
  "http://openapi.epost.go.kr/postal/retrieveNewAdressAreaCdSearchAllService/retrieveNewAdressAreaCdSearchAllService/getNewAddressListAreaCdSearchAll";

const decodeXml = (value) =>
  String(value || "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const extractTag = (xml, tagName) => {
  const match = String(xml || "").match(new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`, "i"));
  return match ? decodeXml(match[1]).trim() : "";
};

const extractItems = (xml) => {
  const source = String(xml || "");
  const blocks = source.match(/<newAddressListAreaCdSearchAll>\s*[\s\S]*?<\/newAddressListAreaCdSearchAll>/gi) || [];
  return blocks
    .map((block) => ({
      zipNo: extractTag(block, "zipNo"),
      roadAddress: extractTag(block, "lnmAdres"),
      jibunAddress: extractTag(block, "rnAdres"),
    }))
    .filter((item) => item.roadAddress || item.jibunAddress);
};

// GET /api/postal/search?query=강남구
const searchPostalAddress = async (req, res) => {
  try {
    const query = String(req.query.query || "").trim();
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.perPage || 10);

    if (!query) {
      return res.status(400).json({
        message: "주소 검색어를 입력해주세요.",
        error: "Missing query",
      });
    }

    const currentPage = Number.isInteger(page) && page > 0 ? page : 1;
    const countPerPage = Number.isInteger(perPage) && perPage > 0 ? Math.min(perPage, 50) : 10;
    const serviceKey = String(process.env.EPOST_API_KEY || "").trim();
    if (!serviceKey) {
      return res.status(500).json({
        message: "우편번호 검색 API 키가 설정되지 않았습니다.",
        error: "Missing EPOST_API_KEY in server .env",
      });
    }

    const url = new URL(EPOST_ENDPOINT);
    url.searchParams.set("serviceKey", serviceKey);
    url.searchParams.set("srchwrd", query);
    url.searchParams.set("countPerPage", String(countPerPage));
    url.searchParams.set("currentPage", String(currentPage));

    const upstream = await fetch(url.toString());
    const xml = await upstream.text();

    if (!upstream.ok) {
      return res.status(502).json({
        message: "우편번호 검색 서비스 호출에 실패했습니다.",
        error: `Upstream status ${upstream.status}`,
      });
    }

    const successYN = extractTag(xml, "successYN");
    const returnCode = extractTag(xml, "returnCode");
    const errMsg = extractTag(xml, "errMsg");
    if (successYN && successYN.toUpperCase() !== "Y") {
      return res.status(502).json({
        message: "우편번호 검색 서비스가 요청을 처리하지 못했습니다.",
        error: errMsg || `Upstream return code ${returnCode || "unknown"}`,
      });
    }

    const items = extractItems(xml);
    const totalCount = Number(extractTag(xml, "totalCount") || 0);
    const totalPage = Number(extractTag(xml, "totalPage") || 1);

    return res.status(200).json({
      items,
      pagination: {
        currentPage,
        countPerPage,
        totalCount,
        totalPage,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "주소 검색 중 오류가 발생했습니다.",
      error: error.message,
    });
  }
};

module.exports = {
  searchPostalAddress,
};
