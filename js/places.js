// 장소 찾기 : 카카오 장소검색(키가 있을 때) → 없으면 OpenStreetMap(Overpass)
// 앱에 들어 있는 자료: 서울·인천 택시승차대, 한강 다리, 분당구 공영주차장

const CATS = [
  { id: "taxi", icon: "🚕", name: "승차대", color: "#f5b700", local: () => TAXI_STANDS, kakao: [{ kw: "택시승강장" }, { kw: "택시승차장" }, { kw: "택시정류장" }, { kw: "택시타는곳" }], osm: 'nwr["amenity"="taxi"]', alsoOsm: true, widen: true, filter: (p) => /택시/.test(p.name + p.sub) && !/(회사|운수|콜|대리|기사식당|정비|카센터|협동조합|공업사)/.test(p.name) },
  { id: "food", icon: "🍚", name: "기사식당", color: "#fb923c", widen: true, kakao: [{ kw: "기사식당" }], osm: 'nwr["amenity"="restaurant"]["name"~"기사"]' },
  { id: "park", icon: "🅿️", name: "주차장", color: "#3b82f6", widen: true, local: () => BUNDANG_PARKING, kakao: [{ cat: "PK6" }, { kw: "공영주차장" }, { kw: "노상주차장" }], osm: 'nwr["amenity"="parking"]["access"!~"private|no|customers"]' },
  { id: "wc", icon: "🚻", name: "화장실", color: "#ef4444", widen: true, kakao: [{ kw: "공중화장실" }, { kw: "개방화장실" }], osm: 'nwr["amenity"="toilets"]' },
  { id: "lpg", icon: "⛽", name: "LPG충전", color: "#10b981", widen: true, kakao: [{ kw: "LPG충전소" }], osm: 'nwr["amenity"="fuel"]["fuel:lpg"="yes"]' },
  { id: "bridge", icon: "🌉", name: "한강 다리", color: "#eab308", local: () => BRIDGES },
  { id: "hotel", icon: "🏨", name: "호텔", color: "#a855f7", kakao: [{ kw: "호텔", cat: "AD5" }], osm: 'nwr["tourism"="hotel"]' },
  { id: "univ", icon: "🎓", name: "대학교", color: "#0ea5e9", kakao: [{ kw: "대학교", cat: "SC4" }], osm: 'nwr["amenity"="university"]', filter: (p) => /대학교|대학$/.test(p.name) && !/(학과|학부|기숙사|주차|정문|후문|도서관|연구)/.test(p.name) },
  { id: "hosp", icon: "🏥", name: "큰 병원", color: "#f43f5e", kakao: [{ kw: "종합병원", cat: "HP8" }, { kw: "대학병원", cat: "HP8" }, { kw: "응급실", cat: "HP8" }], osm: 'nwr["amenity"="hospital"]' },
  { id: "term", icon: "🚌", name: "터미널", color: "#14b8a6", kakao: [{ kw: "버스터미널" }, { kw: "고속버스터미널" }], osm: 'nwr["amenity"="bus_station"]', filter: (p) => /터미널/.test(p.name) },
  { id: "sub", icon: "🚇", name: "전철역", color: "#6366f1", kakao: [{ cat: "SW8" }], osm: 'nwr["railway"="station"]', filter: (p) => !/출구|입구|화장실/.test(p.name) },
  { id: "tour", icon: "📸", name: "관광명소", color: "#ec4899", kakao: [{ cat: "AT4" }], osm: 'nwr["tourism"~"attraction|museum"]' },
  { id: "gov", icon: "🏛️", name: "관공서", color: "#64748b", kakao: [{ kw: "시청", cat: "PO3" }, { kw: "구청", cat: "PO3" }, { kw: "행정복지센터", cat: "PO3" }, { kw: "주민센터", cat: "PO3" }, { kw: "보건소" }], osm: 'nwr["amenity"~"townhall|clinic"]["name"~"청|센터|보건소"]', filter: (p) => /(시청|구청|군청|행정복지센터|주민센터|보건소)$/.test(p.name.replace(/\s|\(.*\)/g, "")) },
  { id: "police", icon: "👮", name: "경찰", color: "#2563eb", kakao: [{ kw: "경찰서" }, { kw: "지구대" }, { kw: "파출소" }], osm: 'nwr["amenity"="police"]', filter: (p) => /(경찰서|지구대|파출소|경찰청)$/.test(p.name.replace(/\s|\(.*\)/g, "")) },
  { id: "law", icon: "⚖️", name: "법원·세무서", color: "#78716c", kakao: [{ kw: "법원" }, { kw: "세무서" }, { kw: "지방국세청" }], osm: 'nwr["amenity"="courthouse"]', filter: (p) => /(법원|세무서|국세청|등기소)/.test(p.name) && !/(법무사|변호사|세무사|회계)/.test(p.name) },
  { id: "bdpark", icon: "🅿️", name: "분당 공영", color: "#ffc629", special: true, local: () => BUNDANG_PARKING }
];
const catById = (id) => CATS.find((c) => c.id === id);

/* ---------- 카카오 ---------- */
const Kakao = (() => {
  let p = null;
  const key = () => store.get("tm_kakao_key", "") || CONFIG.KAKAO_JS_KEY;
  function load() {
    if (!key()) return Promise.resolve(false);
    if (p) return p;
    p = new Promise((ok) => {
      const s = document.createElement("script");
      s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key()}&libraries=services&autoload=false`;
      s.onload = () => { try { kakao.maps.load(() => { Usage.add("map"); ok(true); }); } catch { ok(false); } };
      s.onerror = () => ok(false);
      document.head.appendChild(s);
      setTimeout(() => ok(false), 10000);
    });
    return p;
  }
  const ready = () => typeof kakao !== "undefined" && kakao.maps?.services;
  function run(q, opt) {
    return new Promise((ok) => {
      const ps = new kakao.maps.services.Places();
      const cb = (r, st) => ok(st === kakao.maps.services.Status.OK ? r : []);
      Usage.add(q.kw ? "kw" : "cat");
      if (q.kw) ps.keywordSearch(q.kw, cb, { ...opt, ...(q.cat ? { category_group_code: q.cat } : {}) });
      else ps.categorySearch(q.cat, cb, opt);
    });
  }
  // 지도 화면 안(rect) 또는 내 위치 주변(radius)에서 찾기
  const memo = new Map();                       // 같은 곳·같은 단어 검색은 3분 동안 다시 묻지 않음
  async function search(qs, area) {
    const mk = JSON.stringify([qs, area.rect ? [area.rect.w, area.rect.s, area.rect.e, area.rect.n].map((v) => (+v).toFixed(3)) : [(+area.lat).toFixed(3), (+area.lon).toFixed(3), area.radius], area.pages]);
    const hit = memo.get(mk);
    if (hit && Date.now() - hit.t < 180000) return hit.v;
    const v = await search0(qs, area);
    if (memo.size > 120) memo.clear();
    memo.set(mk, { t: Date.now(), v });
    return v;
  }
  async function search0(qs, area) {
    const opt = area.rect
      ? { rect: `${area.rect.w},${area.rect.s},${area.rect.e},${area.rect.n}` }
      : { location: new kakao.maps.LatLng(area.lat, area.lon), radius: area.radius || 2000, sort: kakao.maps.services.SortBy.DISTANCE };
    const all = [];
    for (const q of qs) {
      for (let page = 1; page <= (area.pages || 2); page++) {
        const r = await run(q, { ...opt, page, size: 15 });
        all.push(...r);
        if (r.length < 15) break;
      }
    }
    const seen = new Set();
    return all.filter((x) => !seen.has(x.id) && seen.add(x.id)).map((x) => ({
      id: "k" + x.id, kid: x.id, cat: x.category_name || "", name: x.place_name, lat: +x.y, lon: +x.x, addr: x.road_address_name || x.address_name,
      tel: x.phone, url: x.place_url, sub: /노상|도로변/.test(x.place_name) ? "🛣️ 도로변(노상) 주차장" : (/주차장/.test(x.category_name || "") && /공영/.test(x.place_name + (x.category_name || ""))) ? "🅿️ 공영주차장" : (x.category_name || "").split(">").slice(-1)[0].trim()
    }));
  }
  return { load, ready, search, key };
})();

/* ---------- OpenStreetMap (키가 없을 때) ---------- */
const OSM_EP = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.osm.jp/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpass(q) {
  let err;
  for (const u of OSM_EP) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(u, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: ctl.signal });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      // 서버가 바쁠 때는 "remark"와 함께 빈 결과를 주므로 다른 서버로 넘어감
      if (j.elements && !(j.remark && !j.elements.length)) return j.elements;
      throw new Error(j.remark || "empty");
    } catch (e) { err = e; } finally { clearTimeout(t); }
  }
  throw err || new Error("overpass");
}
const OsmCache = {
  key: (sel) => "tm_osm_" + sel.replace(/[^\w가-힣]/g, "").slice(0, 60),
  get: (sel) => store.get(OsmCache.key(sel), []),
  put(sel, list) {
    const old = OsmCache.get(sel), ids = new Set(list.map((p) => p.id));
    store.set(OsmCache.key(sel), [...list, ...old.filter((p) => !ids.has(p.id))].slice(0, 1500));
  },
  near(sel, area) {
    const all = OsmCache.get(sel);
    if (area.rect) { const r = area.rect; return all.filter((p) => p.lat > r.s && p.lat < r.n && p.lon > r.w && p.lon < r.e); }
    return all.filter((p) => distanceM(area.lat, area.lon, p.lat, p.lon) < (area.radius || 2000));
  }
};
async function osmSearch(sel, area) {
  try {
    const res = await osmFetch(sel, area);
    OsmCache.put(sel, res);
    return res;
  } catch (e) {
    const c = OsmCache.near(sel, area);
    if (c.length) { c.cached = true; return c; }
    throw e;
  }
}
async function osmFetch(sel, area) {
  const where = area.rect ? `(${area.rect.s},${area.rect.w},${area.rect.n},${area.rect.e})` : `(around:${area.radius || 2000},${area.lat},${area.lon})`;
  const els = await overpass(`[out:json][timeout:20];${sel}${where};out center tags 80;`);
  return els.map((e) => ({
    id: "o" + e.type[0] + e.id, name: e.tags?.name || e.tags?.["name:ko"] || "", lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon,
    addr: [e.tags?.["addr:city"], e.tags?.["addr:street"], e.tags?.["addr:housenumber"]].filter(Boolean).join(" "), tel: e.tags?.phone || "",
    sub: e.tags?.opening_hours ? "운영 " + e.tags.opening_hours : ""
  })).filter((p) => p.lat);
}

/* ---------- 통합 ---------- */
/* ---------- 내 장소 (기사님이 직접 등록) ---------- */
const MY_TYPES = { taxi: "🚕 승차대", park: "🅿️ 세울 곳", wc: "🚻 화장실", food: "🍚 식당", lpg: "⛽ 충전소" };
const My = {
  all: () => store.get("tm_my", []),
  add(p) { const a = My.all(); a.push({ ...p, id: "my" + Date.now() }); store.set("tm_my", a); },
  del(id) { store.set("tm_my", My.all().filter((x) => x.id !== id)); },
  of: (type) => My.all().filter((x) => x.type === type).map((x) => ({ id: x.id, name: x.name, lat: x.lat, lon: x.lon, addr: x.memo || "", sub: "⭐ 내 장소 · " + MY_TYPES[x.type], my: true }))
};

async function findPlaces(cat, area) {
  let list = [];
  if (cat.local) {
    list = cat.local().map((x, i) => ({ id: cat.id + i, name: x.n, lat: x.la, lon: x.lo, addr: x.a || "", raw: x,
      sub: x.g || (x.cap != null ? `분당 공영 · ${x.cap}면 · 1일 ${won(x.day)}` : "") }));
    if (area.rect) {
      const r = area.rect, pad = 0.02;
      list = list.filter((p) => p.lat > r.s - pad && p.lat < r.n + pad && p.lon > r.w - pad && p.lon < r.e + pad);
    }
  }
  const addUniq = (arr) => list.push(...arr.filter((p) => !list.some((q) => distanceM(q.lat, q.lon, p.lat, p.lon) < 40)));
  if (cat.kakao && Kakao.ready()) {
    let k = await Kakao.search(cat.kakao, area).catch(() => []);
    // 화면 안 검색은 '정확도 순 30곳'까지만 와서 가까운 곳이 빠질 수 있음 → 기준점에서 '가까운 순'으로도 한 번 더 찾기
    if (area.near) {
      const kn = await Kakao.search(cat.kakao, { lat: area.near.lat, lon: area.near.lon, radius: 3000, pages: 2 }).catch(() => []);
      k.push(...kn.filter((p) => !k.some((q) => q.id === p.id)));
    }
    if (cat.filter) k = k.filter(cat.filter);
    // 화면 안에 결과가 적으면 주변 3km까지 넓혀서 다시 찾기
    if (cat.widen && area.rect && list.length + k.length < 5) {
      const c = { lat: (area.rect.s + area.rect.n) / 2, lon: (area.rect.w + area.rect.e) / 2 };
      let k2 = await Kakao.search(cat.kakao, { ...c, radius: 3000, pages: 2 }).catch(() => []);
      if (cat.filter) k2 = k2.filter(cat.filter);
      k.push(...k2.filter((p) => !k.some((q) => q.id === p.id)));
    }
    addUniq(k);
    if (cat.alsoOsm) addUniq(await osmSearch(cat.osm, area).then((o) => o.map((p) => ({ ...p, name: p.name || "택시승강장", sub: "OpenStreetMap" }))).catch(() => []));
  } else if (cat.osm && !cat.special) {
    let o = await osmSearch(cat.osm, area).catch(() => null);
    if (o && cat.widen && area.rect && list.length + o.length < 3) {
      const c = { lat: (area.rect.s + area.rect.n) / 2, lon: (area.rect.w + area.rect.e) / 2 };
      const o2 = await osmSearch(cat.osm, { ...c, radius: 1500 }).catch(() => []);
      o = [...o, ...o2.filter((p) => !o.some((q) => q.id === p.id))];
    }
    if (o) { if (o.cached) toast("📶 지도 서버가 바빠서 저장해 둔 결과를 보여드려요"); addUniq(o.map((p) => ({ ...p, name: p.name || cat.name }))); }
    else if (!list.length) throw new Error("osm");
  }
  if (cat.filter && !(cat.kakao && Kakao.ready())) list = list.filter((p) => p.raw || /OpenStreetMap/.test(p.sub) || cat.filter(p));
  if (MY_TYPES[cat.id]) list.unshift(...My.of(cat.id));
  return list;
}
