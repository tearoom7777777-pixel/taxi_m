// 화면 동작
const REGIONS = [
  ["서울", 37.5663, 126.9779], ["인천", 37.4563, 126.7052], ["성남·분당", 37.3838, 127.1230], ["수원", 37.2636, 127.0286],
  ["용인", 37.2800, 127.1200], ["일산", 37.6584, 126.7700], ["평촌", 37.3943, 126.9568], ["안양", 37.4013, 126.9227]
];
const S = {
  me: null, follow: true, active: store.get("tm_active", ["taxi"]), results: {}, lastCat: null,
  gpsMode: store.get("tm_gps", "30"), timer: null, watchId: null, wake: null
};

/* ---------- 시작 ---------- */
(async function start() {
  if (store.get("tm_night", true)) document.body.classList.add("night"); else document.body.classList.remove("night");
  const last = store.get("tm_last", [37.5663, 126.9779]);
  const eng = await MapX.init(true, last);
  MapX.onMove((t) => { if (t === "drag" && S.follow) setFollow(false); });
  buildUI();
  if (eng !== "kakao" && Kakao.key()) toast("카카오 지도를 불러오지 못했어요. 키·도메인 등록을 확인해 주세요.", 4000);
  startGPS();
  // 켜 둔 장소 버튼은 앱을 켤 때 '한 번만' 다시 찾아요 (GPS가 잡히면 그 위치로, 5초 안에 안 잡히면 지도 기준으로)
  setTimeout(() => { if (!S.bootDone) { S.bootDone = true; refreshActive(); } }, 5000);
})();

function buildUI() {
  $("#regions").innerHTML = `<button class="rg me" data-me>📍 내 위치</button>` + REGIONS.map((r, i) => `<button class="rg" data-r="${i}">${r[0]}</button>`).join("")
    + `<button class="rg go" data-go>🔎 기타 지역</button>`;
  $("#regions").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.go != null) { openGo(); return; }
    if (b.dataset.me != null) { setFollow(true); if (S.me) MapX.setView(S.me.lat, S.me.lon, 16); else locateOnce(); return; }
    const r = REGIONS[+b.dataset.r]; setFollow(false); MapX.setView(r[1], r[2], 14);
    setTimeout(refreshActive, 700);
  };
  $("#cats").innerHTML = CATS.map((c) => `<button class="cat ${c.special ? "special" : ""} ${S.active.includes(c.id) ? "on" : ""}" data-c="${c.id}" style="--c:${c.color}"><i>${c.icon}</i><span>${c.name}</span></button>`).join("");
  $("#cats").insertAdjacentHTML("beforeend", `<button class="cat special" data-corp style="--c:#0ea5e9"><i>🏢</i><span>법인택시</span></button>`);
  $("#cats").insertAdjacentHTML("beforeend", `<button class="cat special" data-usage style="--c:#14b8a6"><i>📊</i><span>오늘 사용량</span></button>`);
  $("#cats").onclick = (e) => {
    if (e.target.closest("[data-usage]")) { showUsage(); return; }
    if (e.target.closest("[data-corp]")) { showCorp(); return; }
    const b = e.target.closest("[data-c]"); if (!b) return;
    const c = catById(b.dataset.c);
    if (S.active.includes(c.id) && S.lastCat === c.id) { // 두 번째 누르면 끄기
      S.active = S.active.filter((x) => x !== c.id); b.classList.remove("on"); MapX.layer(c.id).clear(); closeSheet();
    } else {
      if (!S.active.includes(c.id)) S.active.push(c.id);
      b.classList.add("on"); showCat(c, true);
    }
    store.set("tm_active", S.active);
  };
  $("#urgentBtn").onclick = urgent;
  $("#followBtn").onclick = () => { setFollow(!S.follow); if (S.follow && S.me) MapX.setView(S.me.lat, S.me.lon, 16); };
  $("#refreshBtn").onclick = () => { locateOnce(true); refreshActive(); };
  $("#addBtn").onclick = startAdd;
  $("#pinBtn").onclick = togglePin;
  $("#destBtn").onclick = toggleDest;
  $("#addCancel").onclick = endAdd;
  $("#addTypes").onclick = (e) => { const b = e.target.closest("[data-t]"); if (!b) return; $$("#addTypes button").forEach((x) => x.classList.toggle("on", x === b)); };
  $("#addSave").onclick = saveAdd;
  $("#searchHereBtn").onclick = () => { refreshActive(); toast("🔍 지금 보이는 지역에서 다시 찾았어요"); };
  $("#trafficBtn").onclick = () => {
    const on = !$("#trafficBtn").classList.contains("on");
    if (MapX.setTraffic(on)) { $("#trafficBtn").classList.toggle("on", on); toast(on ? "🚦 실시간 교통정보 켬 (초록 원활 · 노랑 서행 · 빨강 정체)" : "교통정보 끔"); }
    else toast("🚦 실시간 교통정보는 카카오 지도 키가 있어야 보여요. ⚙️ 설정에서 넣어 주세요.", 4000);
  };
  $("#shClose").onclick = closeSheet;
  $("#grab").onclick = () => $("#sheet").classList.toggle("min");
  initSettings();
  setFollow(S.follow);
}

/* ---------- 📌 핀: 지도를 옮긴 곳을 급해요 기준으로 ---------- */
function setPin(p) {
  S.pin = p;
  const L = MapX.layer("pin"); L.clear();
  $("#pinBtn").classList.toggle("on", !!p);
  $("#urgentBtn small").textContent = p ? "📌 핀 주변 찾기" : "화장실 + 세울 곳";
  $("#urgentBtn").classList.toggle("pinned", !!p);
  if (p) L.add({ lat: p.lat, lon: p.lon, icon: "📌", color: "#a855f7", big: true, z: 9, onClick: () => toast("📌 내 차가 있다고 가정한 위치예요. 오른쪽 📌 버튼을 다시 누르면 OFF돼요.") });
}
// 📌 버튼 = 누름 스위치(ON/OFF): 한 번 누르면 지도 가운데에 핀 꽂기, 또 누르면 핀 빼고 내 GPS 위치로 복귀
function togglePin() {
  if (S.pin) {
    setPin(null);
    setFollow(true); if (S.me) MapX.setView(S.me.lat, S.me.lon, 16);
    toast("📌 핀 OFF · 내 GPS 위치로 돌아왔어요. 🚻 급해요는 다시 내 위치 기준이에요.");
    return;
  }
  const c = MapX.getCenter();
  setFollow(false); setPin({ lat: c.lat, lon: c.lon });
  toast("📌 핀 ON · 지도 가운데에 꽂았어요. 🚻 급해요는 핀 주변을 찾아요. (다시 누르면 OFF)");
}
function setFollow(on) { S.follow = on; $("#followBtn").classList.toggle("on", on); }

/* ---------- 위치 (30초 · 1분 · 실시간) ---------- */
function startGPS() {
  clearInterval(S.timer); if (S.watchId != null) navigator.geolocation?.clearWatch(S.watchId); S.watchId = null;
  if (!navigator.geolocation) { $("#gpsInfo").textContent = "이 기기는 위치 기능이 없어요"; return; }
  if (S.gpsMode === "live") {
    S.watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 });
  } else {
    locateOnce();
    S.timer = setInterval(() => locateOnce(), +S.gpsMode * 1000);
  }
}
function locateOnce(manual) {
  if (manual) $("#refreshBtn").classList.add("spin");
  navigator.geolocation?.getCurrentPosition((p) => { onPos(p); if (manual) { setFollow(true); MapX.setView(S.me.lat, S.me.lon, 16); } }, onErr, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
function onPos(p) {
  $("#refreshBtn").classList.remove("spin");
  const first = !S.me;
  S.me = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, at: new Date(), speed: p.coords.speed };
  store.set("tm_last", [S.me.lat, S.me.lon]);
  MapX.setMe(S.me.lat, S.me.lon, Math.min(S.me.acc, 300));
  if (S.follow) MapX.setView(S.me.lat, S.me.lon, first ? 16 : undefined);
  const g = $("#gpsInfo"); g.classList.add("live");
  g.textContent = `${hhmmss(S.me.at)} 갱신 · ±${Math.round(S.me.acc)}m · ${S.gpsMode === "live" ? "실시간" : S.gpsMode === "60" ? "1분마다" : "30초마다"}`;
  if (first && !S.bootDone) { S.bootDone = true; setTimeout(refreshActive, 600); }
}
function onErr(e) {
  $("#refreshBtn").classList.remove("spin");
  $("#gpsInfo").classList.remove("live");
  $("#gpsInfo").textContent = e.code === 1 ? "위치 권한이 꺼져 있어요" : "GPS 신호를 찾는 중…";
  if (e.code === 1) toast("📵 휴대폰 설정과 크롬에서 위치 권한을 허용해 주세요.", 4000);
}

/* ---------- 분류별 찾기 ---------- */
// 기준점: 📌 핀(내 차가 있다고 가정) > 내 위치(지도가 내 근처일 때) > 지도 가운데
function baseRef() {
  if (S.pin) return { pt: S.pin, kind: "pin" };
  const c = MapX.getCenter();
  if (S.me && (S.follow || distanceM(S.me.lat, S.me.lon, c.lat, c.lon) < 1500)) return { pt: S.me, kind: "me" };
  return { pt: c, kind: "map" };
}
function searchArea(near) {
  const z = MapX.getZoom();
  const nb = near ? { near: { lat: near.lat, lon: near.lon } } : {};
  if (z >= 13) return { rect: MapX.getBounds(), pages: 2, ...nb };
  const c = MapX.getCenter(); return { lat: c.lat, lon: c.lon, radius: 4000, pages: 2, ...nb };
}
function refreshActive() { S.active.forEach((id) => showCat(catById(id), false)); }

async function showCat(c, openList) {
  if (!c) return;
  S.lastCat = c.id;
  if (openList) openSheet(`${c.icon} ${c.name}`, `<div class="empty"><span class="fab spin" style="display:inline-grid;width:auto;height:auto;background:none;box-shadow:none;border:0">⟳</span> 찾는 중…</div>`);
  let list;
  const base = baseRef();
  try { list = await findPlaces(c, c.local && !c.kakao ? {} : searchArea(base.pt)); }
  catch { if (openList) openSheet(`${c.icon} ${c.name}`, `<div class="empty">지금은 장소 정보를 불러오지 못했어요.<br>잠시 뒤 다시 누르거나, ⚙️ 설정에서 카카오 키를 넣으면 더 잘 찾아요.</div>`); return; }
  const ref = base.pt;
  list.forEach((p) => { p.d = distanceM(ref.lat, ref.lon, p.lat, p.lon); if (base.kind === "pin") p.from = { lat: ref.lat, lon: ref.lon }; else delete p.from; });
  list.sort((a, b) => a.d - b.d);
  S.results[c.id] = list;
  const L = MapX.layer(c.id); L.clear();
  list.slice(0, c.id === "bridge" ? 99 : 80).forEach((p) => {
    if (c.id === "bridge") L.add({ lat: p.lat, lon: p.lon, label: "🌉 " + p.name, z: 2, onClick: () => openDetail(c, p) });
    else L.add({ lat: p.lat, lon: p.lon, icon: p.my ? "⭐" : c.icon, color: p.raw && p.raw.cap != null ? "#ffc629" : c.color, big: c.special || p.my || (p.raw && p.raw.cap != null), z: c.special || p.my ? 6 : 3, onClick: () => openDetail(c, p) });
  });
  if (openList) {
    if (c.special) { MapX.fit(list.map((p) => [p.lat, p.lon])); }
    renderList(c, list, base.kind);
  }
}

function itemHTML(c, p, i) {
  const extra = "";
  return `<button class="item" data-i="${i}" style="--c:${c.color}"><span class="ic">${c.icon}</span>
    <span style="min-width:0"><b>${esc(p.name)}</b><small>${esc(p.sub || "")}${p.sub && p.addr ? " · " : ""}${esc(p.addr || "")}${extra}</small></span>
    <span class="dist">${fmtDist(p.d)}<small>${S.listBase === "pin" ? "핀에서 직선" : S.listBase === "map" || !S.me ? "지도 가운데에서" : "직선거리"}</small><small class="rd" data-road="${p.lat},${p.lon}"></small></span></button>`;
}
function renderList(c, list, kind = "me") {
  const note = c.id === "taxi" ? `<div class="note">서울·인천은 공공데이터 승차대, 그 밖의 지역은 ${Kakao.ready() ? "카카오맵·OpenStreetMap" : "OpenStreetMap"} 검색 결과예요. 아는 승차대가 안 보이면 오른쪽 <b>➕</b> 버튼으로 직접 등록하세요.</div>`
    : c.id === "bdpark" ? `<div class="note">🌙 <b>퇴근 후 택시 주차</b>: 모두 24시간 운영 · 1일권 대부분 6,000원 · 월정기권 60,000원(가능한 곳). 실시간 빈자리는 각 주차장에서 <b>카카오맵/T맵</b> 버튼으로 확인하세요.</div>`
    : c.id === "wc" ? `<div class="note">공중·개방화장실 외에 <b>지하철역·주유소·LPG충전소</b> 화장실도 쓸 수 있어요. 🚻 급해요 버튼은 이것까지 한꺼번에 찾아줘요.</div>` : "";
  S.listBase = kind === "pin" ? "pin" : kind === "map" ? "map" : null;
  const where = kind === "pin" ? `<div class="note pinnote">📌 <b>핀 주변</b>(내 차가 있다고 가정한 곳) 기준이에요. 직선거리와 🚗 도로 시간 모두 핀에서 출발 기준이에요.</div>`
    : kind === "map" ? `<div class="note">🗺️ 지금 <b>지도 화면</b>에 보이는 곳 기준이에요. 직선거리는 지도 가운데에서, 🚗 도로 시간은 내 위치에서 출발 기준이에요.<div class="row"><button class="btn ghost" id="nearMe">📍 내 주변에서 다시 찾기</button></div></div>` : "";
  openSheet(`${c.icon} ${c.name} · ${kind === "pin" ? "📌 핀 주변 " : kind === "map" ? "지도 화면 " : "내 주변 "}${list.length}곳`, where + note + (list.length ? list.slice(0, 60).map((p, i) => itemHTML(c, p, i)).join("") : `<div class="empty">이 지역에는 찾은 곳이 없어요.<br>지도를 옮기고 🔍 버튼을 눌러 보세요.</div>`));
  $("#shBody").onclick = (e) => {
    if (e.target.closest("#nearMe")) { setFollow(true); if (S.me) MapX.setView(S.me.lat, S.me.lon, 15); setTimeout(() => showCat(c, true), 600); return; }
    const b = e.target.closest("[data-i]"); if (b) openDetail(c, list[+b.dataset.i]);
  };
  fillRoads($("#shBody"), kind === "pin" ? S.pin : S.me);
}
/* 목록 항목에 실제 도로 시간 채우기 — 화면에 보이는 항목만, 한 목록에 최대 30곳 (무료 사용량 아끼기) */
function fillRoads(root, from) {
  const org = from || S.me;
  if (!org || !root) return;
  const me = { lat: org.lat, lon: org.lon }; let n = 0;
  const go = (el) => {
    if (n++ >= 30) return;
    const [la, lo] = el.dataset.road.split(",").map(Number);
    el.textContent = "🚗 …";
    Road.get(me, { lat: la, lon: lo }).then((v) => { el.textContent = v ? `🚗 도로 약 ${Road.min(v.s)}분` : ""; });
  };
  const els = root.querySelectorAll("[data-road]");
  if (!("IntersectionObserver" in window)) { els.forEach(go); return; }
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); go(en.target); } }));
  els.forEach((el) => io.observe(el));
}

/* ---------- 상세 ---------- */
function openDetail(c, p) {
  MapX.setView(p.lat, p.lon, 17); setFollow(false);
  const n = navLinks(p);
  const org = p.from || S.me;                        // 핀 주변 검색에서 열었으면 핀 기준
  const d = org ? distanceM(org.lat, org.lon, p.lat, p.lon) : null;
  let body = `<div class="detail"><h3>${c.icon} ${esc(p.name)}</h3><p>${esc(p.sub || "")}</p><p>${esc(p.addr || "")}</p>
    ${d != null ? `<p style="color:var(--taxi);font-weight:900;font-size:1.05rem">${p.from ? "📌 핀에서 " : "📍 "}${fmtLine(d)}</p><p id="roadInfo" class="road">🚗 실제 도로 거리·시간 계산 중…</p>` : ""}</div>
    ${p.note ? `<div class="note">${p.note}</div>` : ""}
    <div class="navs"><a class="nav kakao" href="${n.kakao}" target="_blank" rel="noopener"><i>🟡</i>카카오맵</a><a class="nav tmap" href="${n.tmap}"><i>🚗</i>T맵</a><a class="nav naver" href="${n.naver}"><i>🟢</i>네이버</a></div>`;
  const isSub = c.id === "sub" || /지하철|전철/.test(p.cat || "");
  if (isSub) {                                       // 🚇 전철역: 실시간 열차 도착정보 (양방향)
    const su = p.url || `https://map.kakao.com/link/search/${encodeURIComponent(p.name)}`;
    body += `<div class="note subnote">🚇 <b>실시간 열차 도착</b> <small class="muted" id="arrAt"></small>
      <div id="arr" class="arr">불러오는 중…</div>
      <div id="arrPause" class="arrp" hidden></div>
      <div class="row"><button class="btn ghost" id="arrRe">⟳ 새로고침</button><a class="btn ghost" href="${esc(su)}" target="_blank" rel="noopener">🚇 카카오맵 역 화면</a></div>
      <small class="muted">서울 열린데이터광장 실시간 자료 · 30초마다 자동 갱신 (5분 뒤 저절로 멈춤) · 실제와 1~2분 차이가 날 수 있어요.</small></div>`;
  }
  const isBd = p.raw && p.raw.cap != null;
  if (isBd) body += parkHTML(p.raw);
  if (p.my) body += `<div class="note">⭐ 기사님이 직접 등록한 장소예요. ${esc(p.addr || "")}</div>`;
  body += `<div class="row">${p.my ? `<button class="btn ghost" id="delMy">🗑️ 내 장소 삭제</button>` : ""}${p.tel ? `<a class="btn ghost" href="tel:${esc(p.tel)}">📞 ${esc(p.tel)}</a>` : ""}
    ${p.url ? `<a class="btn ghost" href="${esc(p.url)}" target="_blank" rel="noopener">ℹ️ 카카오맵 상세·후기</a>` : `<a class="btn ghost" href="${n.kakaoWeb}" target="_blank" rel="noopener">🗺️ 카카오맵에서 보기</a>`}
    <button class="btn ghost" id="backList">← 목록</button></div>`;
  openSheet(`${c.icon} ${c.name}`, body);
  $("#sheet").classList.remove("min");
  if ($("#arr")) Subway.start(p);
  if (p.my) $("#delMy").onclick = () => { My.del(p.id); toast("삭제했어요"); closeSheet(); refreshActive(); };
  $("#backList").onclick = () => (c.back ? c.back() : S.urgentList && c.urgent ? renderUrgent(S.urgentList) : renderList(c, S.results[c.id] || [p]));
  if (isBd) bindCalc(p.raw);
  if (d != null) {
    const me = { lat: org.lat, lon: org.lon };
    Road.get(me, p).then((v) => {
      const el = $("#roadInfo"); if (!el) return;
      el.innerHTML = v ? `${Road.text(v)} <small>(${p.from ? "📌 핀에서 출발 · " : ""}카카오 길찾기 · 실제 도로·교통 기준)</small>`
        : `<small>실제 도로 시간을 불러오지 못했어요. 카카오맵·T맵에서 확인하세요.</small>`;
    });
  }
}

// 분당 공영주차장 요금
function parkFee(r, min) {
  if (r.bf === 0 && r.af === 0) return 0;
  let cost = min <= r.bt ? r.bf : r.bf + Math.ceil((min - r.bt) / r.at) * r.af;
  if (r.day > 0) { const days = Math.floor(min / 1440), rest = min - days * 1440; cost = days * r.day + Math.min(rest ? (rest <= r.bt ? r.bf : r.bf + Math.ceil((rest - r.bt) / r.at) * r.af) : 0, r.day); }
  return cost;
}
function parkHTML(r) {
  const q = encodeURIComponent(r.n);
  return `<div class="kv">
      <div class="hl"><small>주차 면수</small><b>${r.cap}면</b></div>
      <div class="hl"><small>운영</small><b>${r.hr === "00:00-23:59" ? "24시간" : esc(r.hr)}</b></div>
      <div><small>기본</small><b>${r.bt}분 ${won(r.bf)}</b></div>
      <div><small>추가</small><b>${r.at}분당 ${won(r.af)}</b></div>
      <div class="hl"><small>1일 주차권</small><b>${r.day ? won(r.day) : "없음"}</b></div>
      <div class="hl"><small>월 정기권</small><b>${r.mon ? won(r.mon) : "문의"}</b></div>
    </div>
    <div class="calc"><div class="res"><span>🧮 <span id="calcH">10시간</span> 세우면</span><b id="calcFee"></b></div>
      <input type="range" id="calcR" min="1" max="48" value="20" step="1"><small class="muted">30분 단위 · 1일권 자동 적용 · 할인: ${esc(r.note)}</small></div>
    <div class="note">🔄 <b>실시간 빈자리</b>는 공개된 무료 자료가 없어 앱에서 바로 보여 드리지 못해요. 아래 버튼으로 카카오맵·T맵에서 확인하세요 (주차장 연동 시 남은 면수 표시).
      <div class="row"><a class="btn" href="https://map.kakao.com/link/search/${q}" target="_blank" rel="noopener">🟡 카카오맵 빈자리</a><a class="btn ghost" href="${/Android/i.test(navigator.userAgent) ? `intent://search?name=${q}#Intent;scheme=tmap;package=com.skt.tmap.ku;end` : `tmap://search?name=${q}`}">🚗 T맵 빈자리</a></div></div>
    <p class="small muted">결제 ${esc(r.pay)} · ${esc(r.org)} · 자료 기준일 ${esc(r.d)}</p>`;
}
function bindCalc(r) {
  const upd = () => { const half = +$("#calcR").value, min = half * 30; $("#calcH").textContent = `${Math.floor(min / 60)}시간${min % 60 ? " 30분" : ""}`; $("#calcFee").textContent = won(parkFee(r, min)); };
  $("#calcR").oninput = upd; upd();
}

/* ---------- 🚻 급해요 ---------- */
async function urgent() {
  const usePin = !!S.pin;
  openSheet("🚻 급해요! 가까운 곳 찾는 중…", `<div class="empty">${usePin ? "📌 핀 주변을 찾는 중…" : "📍 내 위치 확인 중…"}</div>`);
  if (!usePin && !S.me) {
    try { await new Promise((ok, no) => navigator.geolocation.getCurrentPosition((p) => { onPos(p); ok(); }, no, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 })); }
    catch { openSheet("🚻 급해요!", `<div class="empty">위치를 알 수 없어 지도 가운데를 기준으로 찾을게요.</div>`); }
  }
  const ref = usePin ? S.pin : (S.me || MapX.getCenter());
  setFollow(!usePin); MapX.setView(ref.lat, ref.lon, 16);
  const area = (r) => ({ lat: ref.lat, lon: ref.lon, radius: r, pages: 1 });
  const wcCat = { icon: "🚻", name: "화장실", color: "#ef4444", id: "wc", urgent: true };
  const pkCat = { icon: "🅿️", name: "세울 곳", color: "#3b82f6", id: "park", urgent: true };
  let wc = [], pk = [];
  if (Kakao.ready()) {
    const tag = (arr, t) => arr.map((p) => ({ ...p, sub: t + (p.sub ? " · " + p.sub : "") }));
    const [a, b, c2, d, e, pub, tx, st] = await Promise.all([
      Kakao.search([{ kw: "공중화장실" }, { kw: "개방화장실" }], area(1500)),
      Kakao.search([{ cat: "SW8" }], area(1500)),
      Kakao.search([{ cat: "OL7" }], area(1500)),
      Kakao.search([{ kw: "LPG충전소" }], area(2500)),
      Kakao.search([{ cat: "PK6" }], area(1000)),
      Kakao.search([{ kw: "공영주차장" }], area(1500)),
      Kakao.search([{ kw: "택시승강장" }, { kw: "택시승차장" }, { kw: "택시정류장" }], area(1500)),
      Kakao.search([{ kw: "노상주차장" }, { kw: "노상공영주차장" }], area(1200))
    ].map((p) => p.catch(() => [])));
    wc = [...tag(a, "🚻 공중·개방"), ...tag(b.filter((p) => !/출구/.test(p.name)), "🚇 역 화장실"), ...tag(c2, "⛽ 주유소"), ...tag(d, "⛽ LPG충전소")];
    pk = [...tag(st, "🛣️ 도로변(노상)"), ...tag(pub.filter((p) => !st.some((q) => q.id === p.id)), "🅿️ 공영주차장"), ...tag(e.filter((p) => !pub.some((q) => q.id === p.id) && !st.some((q) => q.id === p.id)), "🅿️ 주차장"),
      ...tag(tx.filter((p) => /택시/.test(p.name) && !/(회사|운수|콜|대리|정비)/.test(p.name)), "🚕 택시승차대")];
  } else {
    const [a, b, c2] = await Promise.all([
      osmSearch('nwr["amenity"="toilets"]', area(1500)).catch(() => []),
      osmSearch('nwr["amenity"="fuel"]', area(1500)).catch(() => []),
      osmSearch('nwr["amenity"="parking"]["access"!~"private|no|customers"]', area(1000)).catch(() => [])
    ]);
    c2.forEach((p) => { if (/street_side|lane|on_street/.test(JSON.stringify(p.tags || p.raw || ""))) p.name = (p.name || "") + " 노상"; });
    wc = [...a.map((p) => ({ ...p, name: p.name || "공중화장실", sub: "🚻 공중화장실" })), ...b.map((p) => ({ ...p, name: p.name || "주유소", sub: "⛽ 주유소" }))];
    pk = c2.map((p) => ({ ...p, name: p.name || "주차장", sub: "🅿️ 주차장" }));
  }
  const myOf = (t) => My.of(t).filter((p) => distanceM(ref.lat, ref.lon, p.lat, p.lon) < 3000);
  wc.push(...myOf("wc"));
  pk.push(...myOf("taxi"), ...myOf("park"));
  const stands = TAXI_STANDS.filter((s) => distanceM(ref.lat, ref.lon, s.la, s.lo) < 1200).map((s, i) => ({ id: "ts" + i, name: s.n, lat: s.la, lon: s.lo, addr: s.a, sub: "🚕 택시승차대" }));
  const bd = BUNDANG_PARKING.filter((s) => distanceM(ref.lat, ref.lon, s.la, s.lo) < 2000).map((s, i) => ({ id: "bd" + i, name: s.n, lat: s.la, lon: s.lo, addr: s.a, raw: s, sub: "🅿️ 공영 · " + s.cap + "면" }));
  pk.push(...stands, ...bd);
  [wc, pk].forEach((arr) => arr.forEach((p) => (p.d = distanceM(ref.lat, ref.lon, p.lat, p.lon))));
  pk.forEach((p) => { p.kind = parkKind(p); const o = p.sub || ""; p.sub = PARK_BADGE[p.kind] + (o.includes("·") ? " ·" + o.split("·").slice(1).join("·") : ""); });
  const dedupe = (arr, cost) => arr.sort((a, b) => cost(a) - cost(b)).filter((p, i, A) => !A.slice(0, i).some((q) => distanceM(q.lat, q.lon, p.lat, p.lon) < 25));
  wc = dedupe(wc, (p) => p.d);
  pk = dedupe(pk, (p) => p.d + PARK_PEN[p.kind]);          // 승차대·공영을 민영보다 먼저
  const pairs = makePairs(wc, pk), pubPairs = makePublicPairs(wc, pk);
  wc = wc.slice(0, 10); pk = pk.slice(0, 8);
  const Lw = MapX.layer("urgent-wc"), Lp = MapX.layer("urgent-pk"); Lw.clear(); Lp.clear();
  wc.forEach((p) => Lw.add({ lat: p.lat, lon: p.lon, icon: "🚻", color: "#ef4444", big: true, z: 8, onClick: () => openDetail(wcCat, p) }));
  pk.forEach((p) => Lp.add({ lat: p.lat, lon: p.lon, icon: "🅿️", color: "#3b82f6", z: 7, onClick: () => openDetail(pkCat, p) }));
  if (wc[0]) MapX.fit([[ref.lat, ref.lon], ...wc.slice(0, 3).map((p) => [p.lat, p.lon]), ...pk.slice(0, 2).map((p) => [p.lat, p.lon])]);
  if (usePin) { const f = { lat: ref.lat, lon: ref.lon }; [...wc, ...pk].forEach((p) => (p.from = f)); [...pairs, ...pubPairs].forEach((x) => { x.park.from = f; }); }
  S.urgentList = { wc, pk, wcCat, pkCat, pairs, pubPairs, base: usePin ? "pin" : "me" };
  renderUrgent(S.urgentList);
}
/* ---------- 세우고 → 다녀오기 (주차 + 화장실 짝 추천) ---------- */
const PARK_PEN = { stand: -80, public: 0, street: 10, my: -50, gas: 60, private: 250 };   // 거리(m)에 더하는 불리함
const PARK_BADGE = { stand: "🚕 승차대", public: "🅿️ 공영", street: "🛣️ 도로변(노상)", my: "⭐ 내 장소", gas: "⛽ 주유소 안", private: "🅿️ 민영" };
const PRIME = new Set(["stand", "public", "street", "my"]);   // 1km 안에 있으면 무조건 먼저
function parkKind(p) {
  if (p.my) return /승차대/.test(p.sub) ? "stand" : "my";
  const t = p.name + " " + (p.sub || "") + " " + (p.cat || "");
  if (/택시승차대/.test(p.sub || "") || (/택시/.test(p.name) && /(승강장|승차장|정류장|승차대|타는곳)/.test(p.name))) return "stand";
  if (/노상|도로변/.test(t)) return "street";
  if ((p.raw && p.raw.cap != null) || /공영/.test(t)) return "public";
  return "private";
}
const walkMin = (m) => Math.max(1, Math.round((m * 1.3) / 70));
// ⭐ 기존 추천: 화장실 300m 안에서 세울 곳 짝짓기 (가까운 순)
function makePairs(wc, pk) {
  const out = [];
  for (const t of wc.slice(0, 20)) {
    if (/⛽/.test(t.sub || "")) {                   // 주유소·충전소: 차 세운 채 바로 이용
      out.push({ park: { ...t, kind: "gas" }, toilet: t, walk: 0, cost: t.d + PARK_PEN.gas });
      continue;
    }
    let best = null;
    for (const p of pk) {
      const w = distanceM(p.lat, p.lon, t.lat, t.lon);
      if (w > 300) continue;
      const cost = p.d + w * 3 + PARK_PEN[p.kind];
      if (!best || cost < best.cost) best = { park: p, toilet: t, walk: w, cost };
    }
    if (best) out.push(best);
  }
  out.sort((a, b) => a.cost - b.cost);
  const seen = new Set();
  return out.filter((x) => { const k = x.park.id + "|" + x.toilet.id; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 3).map((x) => ({ ...x, walkMin: walkMin(x.walk) }));
}
// 🅿️ 공영 추천(별도): 내 위치 1km 안 승차대·공영·도로변·내 장소
//  - 공영주차장(노외): 주차장 안·바로 옆(100m) 화장실이 있으면 "확인됨", 없으면 "주차장 안 화장실 확인 필요"
//  - 승차대·도로변·내 장소: 차 세우고 150m(약 2분) 안에 화장실이 있어야만 추천
function makePublicPairs(wc, pk) {
  const out = [];
  for (const p of pk) {
    if (!PRIME.has(p.kind) || p.d > 1000) continue;
    let best = null;
    for (const t of wc) {
      if (/⛽/.test(t.sub || "")) continue;
      const w = distanceM(p.lat, p.lon, t.lat, t.lon);
      if (!best || w < best.walk) best = { toilet: t, walk: w };
    }
    if (p.kind === "public") {
      if (best && best.walk <= 100) out.push({ park: p, ...best, inside: true, cost: p.d });
      else out.push({ park: p, toilet: null, walk: 0, inside: false, cost: p.d + 200 });
    } else if (best && best.walk <= 150) {
      out.push({ park: p, ...best, cost: p.d + best.walk * 2 + PARK_PEN[p.kind] });
    }
  }
  out.sort((a, b) => a.cost - b.cost);
  return out.slice(0, 3).map((x) => ({ ...x, walkMin: walkMin(x.walk) }));
}
function pairHTML(x, i, pre = "r") {
  const pk = x.park, t = x.toilet;
  const how = pk.kind === "gas" ? `차 세운 채 바로 이용`
    : !t ? `주차장 안 화장실 (확인 필요)`
    : x.inside ? `주차장 안·바로 옆 화장실 ✅` : `🚶 걸어서 약 ${x.walkMin}분 (${fmtDist(x.walk)})`;
  return `<button class="pair" data-i="${pre}${i}"><span class="pn">${i + 1}</span>
    <span class="pbody"><b>${PARK_BADGE[pk.kind]} · ${esc(pk.name)}</b>
    <small>${t ? `세우고 → 🚻 ${esc(t.name)} · ${how}` : `세우고 → 🚻 ${how}`}</small></span>
    <span class="dist">${fmtDist(pk.d)}<small>${S.listBase === "pin" ? "핀에서 직선" : "세울 곳까지 직선"}</small><small class="rd" data-rd="${pre}${i}"></small></span></button>`;
}

function renderUrgent({ wc, pk, wcCat, pkCat, pairs = [], pubPairs = [], base = "me" }) {
  const top = wc[0];
  S.listBase = base;
  let h = base === "pin" ? `<div class="note pinnote">📌 <b>핀 주변</b>을 기준으로 찾았어요. 직선거리와 🚗 도로 시간 모두 <b>📌 핀에서 출발</b> 기준이에요. (카카오맵·네이버 길안내도 핀에서 출발해요. T맵은 항상 실제 내 위치에서 출발해요)
      <div class="row"><button class="btn ghost" id="toMe">📍 내 위치 기준으로 다시 찾기</button></div></div>` : "";
  if (pairs.length) {
    h += `<div class="sec">⭐ 추천: 세우고 → 다녀오기 <span class="muted small">(가까운 순)</span></div>` + pairs.map((x, i) => pairHTML(x, i, "r")).join("");
  }
  h += `<div class="sec">🅿️ 공영 추천: 세우고 → 다녀오기 <span class="muted small">(1km 안 · 가까운 순)</span></div>`
    + (pubPairs.length ? pubPairs.map((x, i) => pairHTML(x, i, "q")).join("")
      : `<p class="small muted" style="margin:0 0 10px">1km 안에서 공영주차장이나, 화장실이 바로 옆(150m 안)에 있는 승차대·도로변 주차장을 찾지 못했어요.</p>`);
  if (top) {
    const n = navLinks(top);
    h += `<div class="note" style="border-color:rgba(255,77,94,.5);background:rgba(255,77,94,.12)"><b style="font-size:1.05rem">가장 가까운 화장실: ${esc(top.name)}</b><br>${esc(top.sub)} · <b style="color:var(--taxi)">${fmtLine(top.d)}</b><span id="topRoad" class="road-inline"></span>
      <div class="navs" style="margin-bottom:0"><a class="nav kakao" href="${n.kakao}" target="_blank" rel="noopener"><i>🟡</i>카카오맵</a><a class="nav tmap" href="${n.tmap}"><i>🚗</i>T맵</a><a class="nav naver" href="${n.naver}"><i>🟢</i>네이버</a></div></div>`;
  }
  h += `<div class="sec">🚻 화장실 (가까운 순)</div>` + (wc.length ? wc.map((p, i) => itemHTML(wcCat, p, "w" + i)).join("") : `<div class="empty">1.5km 안에서 찾지 못했어요. 지하철역·주유소·편의점 큰 건물 화장실을 이용해 보세요.</div>`);
  h += `<div class="sec">🅿️ 택시 잠깐 세울 곳</div>` + (pk.length ? pk.map((p, i) => itemHTML(pkCat, p, "p" + i)).join("") : `<div class="empty">가까운 주차장을 찾지 못했어요.</div>`);
  h += `<p class="small muted">⚠️ 정차·주차 금지 구역과 버스정류장·횡단보도 앞은 피하세요. 개방화장실은 건물 운영 시간에만 열려요.</p>`;
  openSheet(`${base === "pin" ? "📌 핀 주변" : "🚻 급해요!"} · 화장실 ${wc.length} · 세울 곳 ${pk.length}`, h);
  const org = base === "pin" && S.pin ? S.pin : S.me;  // 핀 모드면 핀에서 출발 기준
  fillRoads($("#shBody"), org);
  if (org) {                                          // 추천 카드에 실제 도로 시간 채우기
    const me = { lat: org.lat, lon: org.lon };
    [["r", pairs], ["q", pubPairs]].forEach(([pre, arr]) => arr.forEach((x, i) => {
      Road.get(me, x.park).then((v) => { const el = document.querySelector(`[data-rd="${pre}${i}"]`); if (el && v) el.textContent = `🚗 도로 약 ${Road.min(v.s)}분`; });
    }));
    if (top) Road.get(me, top).then((v) => { const el = $("#topRoad"); if (el && v) el.textContent = " · " + Road.text(v); });
  }
  $("#sheet").classList.remove("min");
  $("#shBody").onclick = (e) => {
    if (e.target.closest("#toMe")) { setPin(null); urgent(); return; }
    const b = e.target.closest("[data-i]"); if (!b) return;
    const k = b.dataset.i;
    if (k[0] === "r" || k[0] === "q") {              // 짝 추천: 세울 곳으로 길안내
      const x = (k[0] === "q" ? pubPairs : pairs)[+k.slice(1)];
      const note = x.park.kind === "gas" ? `⛽ 여기서 차를 세운 채 화장실을 이용할 수 있어요 (주유·충전소 화장실).`
        : !x.toilet ? `🅿️ 공영주차장 안 화장실을 이용하세요. (화장실이 없는 곳도 있으니 관리소에 확인)`
        : x.inside ? `🅿️ 여기 세우고 → 주차장 안·바로 옆 <b>🚻 ${esc(x.toilet.name)}</b>`
        : `🅿️ 여기 세우고 → 🚶 약 ${x.walkMin}분 걸어서 <b>🚻 ${esc(x.toilet.name)}</b>`;
      openDetail({ ...pkCat, name: "세우고 → 다녀오기" }, { ...x.park, note });
      return;
    }
    k[0] === "w" ? openDetail(wcCat, wc[+k.slice(1)]) : openDetail(pkCat, pk[+k.slice(1)]);
  };
}

/* ---------- ➕ 내 장소 등록 (지도 가운데 + 위치에 저장) ---------- */
function startAdd() {
  closeSheet(); setFollow(false);
  if (S.me) MapX.setView(S.me.lat, S.me.lon, 17);
  document.body.classList.add("adding");
  $("#addName").value = "";
  toast("지도를 움직여 + 표시를 승차대(장소) 위에 맞추세요", 3500);
}
function endAdd() { document.body.classList.remove("adding"); }
function saveAdd() {
  const type = $("#addTypes .on")?.dataset.t || "taxi";
  const c = MapX.getCenter();
  const name = $("#addName").value.trim() || MY_TYPES[type].split(" ").slice(1).join(" ") + " (내가 등록)";
  My.add({ type, name, lat: +c.lat.toFixed(6), lon: +c.lon.toFixed(6), memo: $("#addMemo").value.trim() });
  endAdd();
  toast(`⭐ "${name}" 저장! ${MY_TYPES[type]} 버튼과 🚻 급해요에 나와요`, 3500);
  if (!S.active.includes(type) && catById(type)) { S.active.push(type); store.set("tm_active", S.active); $(`[data-c=${type}]`)?.classList.add("on"); }
  showCat(catById(type), false);
}

/* ---------- 시트 ---------- */
function openSheet(title, html) { $("#shTitle").textContent = title; $("#shBody").innerHTML = html; $("#sheet").hidden = false; $("#shBody").scrollTop = 0; document.body.classList.add("sheet-open"); }
function closeSheet() { MapX.layer("corp").clear(); MapX.layer("walk").clear(); $("#sheet").hidden = true; document.body.classList.remove("sheet-open"); MapX.layer("urgent-wc").clear(); MapX.layer("urgent-pk").clear(); S.urgentList = null; }

/* ---------- 🏁 목적지 깃발: 내 위치 → 목적지 경로 비교 (ON/OFF) ---------- */
const RT_COLOR = { rec: "#22c55e", time: "#3b82f6", dist: "#f59e0b", free: "#a855f7", local: "#ef4444" };
function toggleDest() {
  if (S.dest) {                                           // OFF
    S.dest = null; S.routes = null;
    MapX.layer("dest").clear(); MapX.clearLines("rt");
    $("#destBtn").classList.remove("on");
    if (($("#shTitle").textContent || "").startsWith("🏁")) closeSheet();
    setFollow(true); if (S.me) MapX.setView(S.me.lat, S.me.lon, 16);
    toast("🏁 목적지 OFF · 내 GPS 위치로 돌아왔어요.");
    return;
  }
  if (!S.me) { toast("📍 내 위치를 아직 못 찾았어요. 잠시 후 다시 눌러 주세요."); locateOnce(); return; }
  const c = MapX.getCenter();
  if (distanceM(S.me.lat, S.me.lon, c.lat, c.lon) < 50) { toast("🏁 지도를 목적지로 옮긴 다음 눌러 주세요. (지역 버튼·🔎 기타 지역도 돼요)"); return; }
  setFollow(false);
  S.dest = { lat: c.lat, lon: c.lon, name: "목적지" };
  $("#destBtn").classList.add("on");
  const L = MapX.layer("dest"); L.clear();
  L.add({ lat: c.lat, lon: c.lon, icon: "🏁", color: "#16a34a", big: true, z: 9, onClick: showRoutes });
  toast("🏁 목적지 ON · 내 위치에서 가는 경로를 계산해요. (다시 누르면 OFF)");
  showRoutes();
}
async function destName(d) {                              // 목적지 주소 알아내기
  if (typeof kakao === "undefined" || !kakao.maps.services) return "";
  Usage.add("addr");
  return new Promise((ok) => new kakao.maps.services.Geocoder().coord2Address(d.lon, d.lat, (r, st) => {
    if (st !== kakao.maps.services.Status.OK || !r[0]) return ok("");
    ok((r[0].road_address && r[0].road_address.address_name) || (r[0].address && r[0].address.address_name) || "");
  }));
}
async function showRoutes() {
  const d = S.dest; if (!d) return;
  openSheet("🏁 목적지까지 경로", `<div class="empty">🚗 여러 경로를 계산하는 중…</div>`);
  $("#sheet").classList.remove("min");
  const me = { lat: S.me.lat, lon: S.me.lon };
  const [addr, data] = await Promise.all([destName(d).catch(() => ""), (async () => {
    try { Usage.add("road", 5); Usage.add("cf"); const r = await fetch(`${CONFIG.ROUTE_API}routes?o=${me.lon.toFixed(6)},${me.lat.toFixed(6)}&d=${d.lon.toFixed(6)},${d.lat.toFixed(6)}`); return await r.json(); } catch { return null; }
  })()]);
  if (!S.dest) return;
  d.addr = addr;
  const line = distanceM(me.lat, me.lon, d.lat, d.lon);
  let list = (data && data.list || []).filter((x) => x.ok);
  const seen = [];                                        // 같은 경로는 하나로 합치기
  list = list.filter((x) => { const s = seen.find((y) => Math.abs(y.m - x.m) < 30 && Math.abs(y.s - x.s) < 30); if (s) { s.also = (s.also || []).concat(x.name); return false; } seen.push(x); return true; });
  S.routes = list;
  const fast = Math.min(...list.map((x) => x.s)), short = Math.min(...list.map((x) => x.m));
  const n = navLinks({ name: addr || "목적지", lat: d.lat, lon: d.lon });
  let h = `<div class="detail"><p class="small muted">📍 내 위치 → 🏁 ${esc(addr || "목적지")}</p>
    <p style="color:var(--taxi);font-weight:900;font-size:1.05rem">📏 직선 ${fmtDist(line)}</p></div>`;
  if (!list.length) {
    const code = data && data.list && data.list[0] && data.list[0].code;
    h += `<div class="note">${code === 104 ? "출발지와 목적지가 너무 가까워요." : "경로를 계산하지 못했어요. 인터넷을 확인하거나, 아래 길안내 버튼으로 확인하세요."}</div>`;
  } else {
    h += `<div class="sec">🚗 경로 비교 · 누르면 지도에 그 경로를 진하게 보여줘요</div>` + list.map((x, i) => {
      const tags = [x.s === fast ? `<em class="tg fast">가장 빠름</em>` : "", x.m === short ? `<em class="tg short">가장 짧음</em>` : "", x.toll > 0 ? `<em class="tg toll">유료도로</em>` : `<em class="tg free">무료</em>`].join("");
      return `<button class="route" data-r="${i}" style="--rc:${RT_COLOR[x.k] || "#64748b"}"><span class="dot"></span>
        <span class="rt"><b>${esc(x.name)}</b>${tags}${x.also ? `<small class="muted"> (= ${x.also.map(esc).join(", ")})</small>` : ""}
        <small>🚗 ${fmtDist(x.m)} · <b class="mn">약 ${Math.max(1, Math.round(x.s / 60))}분</b> · 통행료 ${x.toll ? won(x.toll) : "없음"}${x.taxi ? ` · 택시요금 약 ${won(x.taxi)}` : ""}</small>
        ${x.roads && x.roads.length ? `<small class="muted">🛣️ ${x.roads.map(esc).join(" → ")}</small>` : ""}</span></button>`;
    }).join("");
  }
  h += `<div class="navs"><a class="nav kakao" href="${n.kakao}" target="_blank" rel="noopener"><i>🟡</i>카카오맵</a><a class="nav tmap" href="${n.tmap}"><i>🚗</i>T맵</a><a class="nav naver" href="${n.naver}"><i>🟢</i>네이버</a></div>
    <div class="row"><button class="btn ghost" id="rtRe">⟳ 지금 위치에서 다시 계산</button><button class="btn ghost" id="rtOff">🏁 목적지 OFF</button></div>
    <p class="small muted">카카오 길찾기 기준 · 실제 교통 상황에 따라 달라질 수 있어요. 길안내 버튼은 실제로 고른 경로와 조금 다를 수 있어요.</p>`;
  openSheet(`🏁 목적지까지 경로${list.length ? ` · ${list.length}가지` : ""}`, h);
  $("#sheet").classList.remove("min");
  drawRoutes(0);
  $("#shBody").onclick = (e) => {
    if (e.target.closest("#rtRe")) { showRoutes(); return; }
    if (e.target.closest("#rtOff")) { toggleDest(); return; }
    const b = e.target.closest("[data-r]"); if (b) drawRoutes(+b.dataset.r);
  };
}
function drawRoutes(sel) {
  const list = S.routes || []; MapX.clearLines("rt");
  list.forEach((x, i) => { if (i !== sel) MapX.line("rt" + i, x.path, { color: RT_COLOR[x.k] || "#64748b", w: 4, op: 0.45, z: 1 }); });
  const x = list[sel];
  if (x) { MapX.line("rt" + sel, x.path, { color: RT_COLOR[x.k] || "#22c55e", w: 8, op: 0.95, z: 3 }); MapX.fit(x.path.concat([[S.me.lat, S.me.lon], [S.dest.lat, S.dest.lon]])); }
  else if (S.dest && S.me) MapX.fit([[S.me.lat, S.me.lon], [S.dest.lat, S.dest.lon]]);
  $$(".route").forEach((b) => b.classList.toggle("on", +b.dataset.r === sel));
}

/* ---------- 🏢 법인택시 회사 (서울 · 성남 · 용인, 가나다순) ---------- */
const CORP_CAT = { id: "corp", icon: "🏢", name: "법인택시", color: "#0ea5e9", back: () => showCorp(S.corp.r, S.corp.q, false) };
function corpList(r) {
  const key = (n) => n.replace(/^\(주\)|^주식회사\s*/, "").trim();
  return CORP_TAXI[r].map((x, i) => ({ id: "corp-" + r + i, gu: r === "seoul" ? x[0] : (x[2].split(" ")[1] || x[0]), name: x[1], addr: x[2] ? (r === "seoul" ? "서울 " : "경기 ") + x[2] : "", tel: x[3], cars: x[4], lat: x[5], lon: x[6],
      sub: `${r === "seoul" ? "서울 " + x[0] : x[2].split(" ").slice(0, 2).join(" ")}${x[4] ? ` · 🚕 ${r === "seoul" ? "보유" : "면허"} ${x[4]}대` : ""}` }))
    .sort((a, b) => key(a.name).localeCompare(key(b.name), "ko"));
}
function showCorp(r = (S.corp && S.corp.r) || "seoul", q = (S.corp && S.corp.q) || "", fit = true) {
  S.corp = { r, q };
  const all = corpList(r);
  const ql = q.trim();
  const isGu = r === "seoul" && all.some((x) => x.gu === ql);
  const list = !ql ? all : isGu ? all.filter((x) => x.gu === ql) : all.filter((x) => (x.name + x.gu + x.addr + x.tel).includes(ql));
  const ref = S.me;
  list.forEach((x) => (x.d = ref && x.lat ? distanceM(ref.lat, ref.lon, x.lat, x.lon) : null));
  const info = CORP_INFO[r];
  const total = all.reduce((s, x) => s + (x.cars || 0), 0);
  // 지도 표시
  const L = MapX.layer("corp"); L.clear();
  list.filter((x) => x.lat).forEach((x) => L.add({ lat: x.lat, lon: x.lon, icon: "🏢", color: "#0ea5e9", z: 4, onClick: () => openDetail(CORP_CAT, x) }));
  if (fit) { const pts = list.filter((x) => x.lat).map((x) => [x.lat, x.lon]); if (pts.length) MapX.fit(pts); setFollow(false); }
  const tabs = Object.keys(CORP_TAXI).map((k) => `<button class="ctab${k === r ? " on" : ""}" data-cr="${k}">${CORP_INFO[k].name} <small>${CORP_TAXI[k].length}</small></button>`).join("");
  // 서울은 구별로 고르기 (회사가 있는 구만, 가나다순)
  const gus = r === "seoul" ? [...new Set(all.map((x) => x.gu))].sort((a, b) => a.localeCompare(b, "ko")) : [];
  const guRow = gus.length ? `<div class="gurow"><button class="guc${!ql ? " on" : ""}" data-gu="">전체 ${all.length}</button>` + gus.map((g) => `<button class="guc${ql === g ? " on" : ""}" data-gu="${g}">${g} ${all.filter((x) => x.gu === g).length}</button>`).join("") + `</div>` : "";
  let h = `<div class="ctabs">${tabs}</div>${guRow}
    <input id="corpQ" class="cq" type="search" placeholder="회사명·구 이름으로 찾기 (예: 운수, 강서구)" value="${esc(q)}" autocomplete="off">
    <p class="small muted" style="margin:6px 0 8px">🏢 ${info.name} 법인택시 <b>${all.length}곳</b> · 차량 합계 <b>${total.toLocaleString("ko-KR")}대</b><br>출처: ${esc(info.src)} · ${info.date} 기준 · 가나다순</p>`;
  h += list.length ? list.map((x, i) => `<button class="item" data-k="${i}" style="--c:#0ea5e9"><span class="ic">🏢</span>
      <span style="min-width:0"><b>${esc(x.name)}</b><small>${esc(x.gu)}${x.cars ? ` · <span class="cc">🚕 ${x.cars}대</span>` : ""} · ☎ ${esc(x.tel || "번호 없음")}</small><small class="muted">${esc(x.addr || "주소 정보 없음")}</small></span>
      <span class="dist">${x.d != null ? fmtDist(x.d) : "-"}<small>${x.d != null ? "직선거리" : ""}</small>${x.lat ? `<small class="rd" data-road="${x.lat},${x.lon}"></small>` : ""}</span></button>`).join("")
    : `<div class="empty">"${esc(ql)}"에 맞는 회사가 없어요.</div>`;
  openSheet(`🏢 법인택시 · ${info.name} ${list.length}곳`, h);
  $("#sheet").classList.remove("min");
  fillRoads($("#shBody"), S.me);                    // 화면에 보이는 회사만 🚗 도로 시간 계산
  const gon = $(".guc.on"); if (gon) gon.scrollIntoView({ block: "nearest", inline: "center" });
  const inp = $("#corpQ");
  if (document.activeElement !== inp && ql) { inp.focus(); inp.setSelectionRange(ql.length, ql.length); }
  inp.oninput = () => { clearTimeout(S.corpT); S.corpT = setTimeout(() => { showCorp(r, inp.value, false); const n = $("#corpQ"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 350); };
  $("#shBody").onclick = (e) => {
    const t = e.target.closest("[data-cr]"); if (t) { showCorp(t.dataset.cr, "", true); return; }
    const gb = e.target.closest("[data-gu]"); if (gb) { showCorp(r, gb.dataset.gu, true); return; }
    const b = e.target.closest("[data-k]"); if (b) { const x = list[+b.dataset.k]; if (x.lat) openDetail(CORP_CAT, x); else toast("이 회사는 위치 정보가 없어요."); }
  };
}

/* ---------- 📊 오늘 사용량 (무료 한도 대비) ---------- */
function showUsage() {
  const u = Usage.get(), c = u.c;
  const rows = [
    ["map", "카카오 지도 불러오기", 300000, "앱을 켤 때"],
    ["kw", "카카오 키워드 장소 검색", 100000, "장소 버튼 · 급해요 · 기타 지역"],
    ["cat", "카카오 카테고리 장소 검색", 100000, "주차장 · 주유소 · 전철역 등"],
    ["addr", "카카오 주소·좌표 변환", 100000, "기타 지역 · 🏁 목적지 주소"],
    ["road", "카카오 자동차 길찾기", 10000, "🚗 도로 시간 · 🏁 경로(1번에 5건)"],
    ["walk", "카카오 도보 길찾기", 1000, "🚶 걸어서 화장실 (안내 1번에 1건, 길을 벗어나면 추가)"],
    ["cf", "Cloudflare 중간 서버", 100000, "도로 시간 · 열차 · 경로 요청", "매일 오전 9시 초기화"],
    ["sub", "서울 실시간 지하철", 1000, "🚇 열차 도착 (최대치)"],
    ["ai", "Cloudflare AI 번역 (대략)", 1400, "🎤 말로 통역 · 1문장 1건", "매일 오전 9시 초기화"]
  ];
  const pct = (n, lim) => (n / lim) * 100;
  const fmtP = (p) => (p === 0 ? "0%" : p < 0.1 ? "0.1% 미만" : p.toFixed(p < 10 ? 1 : 0) + "%");
  const now = new Date();
  let h = `<div class="note">📅 <b>${u.day}</b> · ${hhmmss(now)} 기준 · <b>이 휴대폰</b>에서 오늘 보낸 요청 수예요.</div>
    <div class="usage">` + rows.map(([k, name, lim, where, reset]) => {
      const n = c[k] || 0, p = pct(n, lim);
      const col = p >= 80 ? "#ef4444" : p >= 50 ? "#f59e0b" : "#22c55e";
      return `<div class="ug"><div class="ugh"><b>${name}</b><span><b style="color:${col}">${n.toLocaleString("ko-KR")}</b> / ${lim.toLocaleString("ko-KR")}건 · ${fmtP(p)}</span></div>
        <div class="bar"><i style="width:${Math.min(100, Math.max(p, n ? 1.5 : 0))}%;background:${col}"></i></div>
        <small class="muted">${where}${reset ? " · " + reset : ""}</small></div>`;
    }).join("") + `</div>`;
  const act = S.active.map(catById).filter(Boolean);
  h += `<div class="note">🔁 <b>켜 둔 장소 버튼 ${act.length}개</b> ${act.map((x) => x.icon).join(" ")}<br>
      ${act.length ? `켜진 버튼은 아래 버튼 줄에서 <b style="color:#22c55e">초록 테두리 + ON</b>으로 보여요. ` : "지금은 켜 둔 버튼이 없어서 앱을 켤 때 자동 검색이 <b>0건</b>이에요. "}앱을 켤 때마다 켜 둔 버튼의 마커를 그리려고 <b>자동으로 한 번씩</b> 검색해요 (버튼 1개당 약 5~30건).
      안 쓰는 버튼은 <b>두 번 눌러 끄면</b> 아껴져요.
      ${act.length ? `<div class="row" style="margin-top:6px"><button class="btn ghost" id="ugOff">🧹 켜 둔 장소 버튼 모두 끄기</button></div>` : ""}</div>`;
  const mb = (c.bytes || 0) / 1048576;
  h += `<div class="ug"><div class="ugh"><b>📶 받은 데이터 (잴 수 있는 만큼)</b><span><b>${mb < 0.1 ? "0.1MB 미만" : mb.toFixed(1) + "MB"}</b></span></div>
      <small class="muted">카카오 지도 그림처럼 휴대폰이 크기를 알려주지 않는 것은 빠져서 실제보다 적어요. 정확한 양은 휴대폰 설정 → 연결 → 데이터 사용 → Chrome</small></div>
    <div class="note small">ℹ️ <b>다른 기기(PC 등)에서 쓴 양은 빠져 있어요.</b> 카카오·서울은 매일 자정, Cloudflare는 매일 오전 9시에 0으로 돌아가요. 서울 지하철은 서버가 같은 역을 30초 동안 다시 묻지 않아서 실제 사용은 이보다 적어요.</div>
    <div class="sec">정확한 공식 사용량 보기 (PC 추천)</div>
    <div class="row">
      <a class="btn ghost" href="https://dash.cloudflare.com" target="_blank" rel="noopener">☁️ Cloudflare</a>
      <a class="btn ghost" href="https://developers.kakao.com/console/app/1689935" target="_blank" rel="noopener">🟡 카카오 (쿼터)</a>
      <a class="btn ghost" href="https://data.seoul.go.kr/together/mypage/actkeyMng_ss.do" target="_blank" rel="noopener">🚇 서울 (이용내역)</a>
    </div>
    <div class="row"><button class="btn ghost" id="ugRe">⟳ 새로고침</button></div>`;
  openSheet("📊 오늘 사용량 · 무료 한도 대비", h);
  $("#sheet").classList.remove("min");
  $("#shBody").onclick = (e) => {
    if (e.target.closest("#ugRe")) showUsage();
    if (e.target.closest("#ugOff")) {
      S.active.forEach((id) => { MapX.layer(id).clear(); $(`[data-c=${id}]`)?.classList.remove("on"); });
      S.active = []; store.set("tm_active", S.active); toast("켜 둔 장소 버튼을 모두 껐어요. 필요할 때 다시 누르세요."); showUsage();
    }
  };
}

/* ---------- 🔎 기타 지역으로 이동 (주소·건물 이름 검색) ---------- */
function openGo() {
  const m = $("#goModal");
  m.hidden = false;
  m.onclick = (e) => { if (e.target === m || e.target.closest("[data-close]")) m.hidden = true; };
  $("#goInp").value = "";
  showRecent();
  setTimeout(() => $("#goInp").focus(), 150);
  $("#goForm").onsubmit = (e) => { e.preventDefault(); goSearch($("#goInp").value.trim()); };
}
function showRecent() {
  const r = store.get("tm_go_recent", []);
  $("#goList").innerHTML = r.length ? `<div class="sec">🕘 최근 이동한 곳</div>` + r.map((x, i) => goItem(x, "r" + i)).join("")
    + `<button class="btn ghost small" id="goClr" style="margin-top:6px">최근 기록 지우기</button>` : "";
  bindGo(r);
}
function goItem(x, k) {
  return `<button class="item goi" data-g="${k}"><span class="ic" style="--c:#0ea5e9">${x.t === "addr" ? "📍" : "🏢"}</span>
    <span style="min-width:0"><b>${esc(x.name)}</b><small>${esc(x.addr || "")}${x.cat ? " · " + esc(x.cat) : ""}</small></span></button>`;
}
function bindGo(list) {
  $("#goList").onclick = (e) => {
    if (e.target.closest("#goClr")) { store.set("tm_go_recent", []); showRecent(); return; }
    const b = e.target.closest("[data-g]"); if (!b) return;
    goTo(list[+b.dataset.g.slice(1)]);
  };
}
async function goSearch(q) {
  if (!q) { toast("주소나 건물 이름을 입력해 주세요"); return; }
  $("#goList").innerHTML = `<div class="empty">🔎 "${esc(q)}" 찾는 중…</div>`;
  let out = [];
  if (await Kakao.load() && typeof kakao !== "undefined" && kakao.maps.services) {
    const sv = kakao.maps.services;
    Usage.add("addr"); Usage.add("kw");
    const addr = await new Promise((ok) => new sv.Geocoder().addressSearch(q, (r, st) => ok(st === sv.Status.OK ? r : []), { size: 10 }));
    addr.forEach((a) => out.push({ t: "addr", name: (a.road_address && a.road_address.address_name) || a.address_name,
      addr: a.road_address && a.address && a.address.address_name !== a.road_address.address_name ? "지번 " + a.address.address_name : "", lat: +a.y, lon: +a.x }));
    const opt = S.me ? { location: new kakao.maps.LatLng(S.me.lat, S.me.lon) } : {};
    const pl = await new Promise((ok) => new sv.Places().keywordSearch(q, (r, st) => ok(st === sv.Status.OK ? r : []), { size: 15, ...opt }));
    pl.forEach((p) => out.push({ t: "place", name: p.place_name, addr: p.road_address_name || p.address_name,
      cat: (p.category_name || "").split(">").slice(-1)[0].trim(), lat: +p.y, lon: +p.x }));
  } else {
    try {   // 카카오를 못 쓸 때: OpenStreetMap 주소 검색
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=kr&limit=10&accept-language=ko&q=${encodeURIComponent(q)}`);
      (await r.json()).forEach((p) => out.push({ t: "place", name: p.display_name.split(",")[0], addr: p.display_name, lat: +p.lat, lon: +p.lon }));
    } catch {}
  }
  if (!out.length) { $("#goList").innerHTML = `<div class="empty">"${esc(q)}"을(를) 찾지 못했어요.<br><small>띄어쓰기나 동·번지를 바꿔서 다시 입력해 보세요. (예: 정자동 11 → 분당구 정자동 11)</small></div>`; return; }
  $("#goList").innerHTML = `<div class="sec">검색 결과 ${out.length}곳 · 누르면 지도가 그곳으로 이동해요</div>` + out.map((x, i) => goItem(x, "s" + i)).join("");
  bindGo(out);
}
function goTo(x) {
  if (!x) return;
  $("#goModal").hidden = true;
  setFollow(false);
  MapX.setView(x.lat, x.lon, 17);
  const L = MapX.layer("go"); L.clear();
  L.add({ lat: x.lat, lon: x.lon, icon: "🎯", color: "#0ea5e9", big: true, z: 8, onClick: () => toast(`🎯 ${x.name}`) });
  const r = store.get("tm_go_recent", []).filter((y) => y.name !== x.name);
  r.unshift({ t: x.t, name: x.name, addr: x.addr, cat: x.cat, lat: x.lat, lon: x.lon });
  store.set("tm_go_recent", r.slice(0, 8));
  toast(`🎯 ${x.name}(으)로 이동했어요. 여기에 📌 핀을 꽂으려면 오른쪽 📌를 누르세요.`);
  setTimeout(refreshActive, 700);
}

/* ---------- 설정 ---------- */
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; $("#installBtn").hidden = false; });
function initSettings() {
  const m = $("#settings");
  $("#setBtn").onclick = () => { m.hidden = false; $("#keyInp").value = store.get("tm_kakao_key", "") || ""; keyState(); };
  m.onclick = (e) => { if (e.target === m || e.target.closest("[data-close]")) m.hidden = true; };
  $$("#gpsMode button").forEach((b) => b.classList.toggle("on", b.dataset.v === S.gpsMode));
  $("#gpsMode").onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; S.gpsMode = b.dataset.v; store.set("tm_gps", S.gpsMode); $$("#gpsMode button").forEach((x) => x.classList.toggle("on", x === b)); startGPS(); toast("위치 갱신: " + b.textContent); };
  $("#nightChk").checked = document.body.classList.contains("night");
  $("#nightChk").onchange = (e) => { document.body.classList.toggle("night", e.target.checked); store.set("tm_night", e.target.checked); };
  $("#wakeChk").checked = store.get("tm_wake", false);
  $("#wakeChk").onchange = (e) => { store.set("tm_wake", e.target.checked); e.target.checked ? keepAwake() : S.wake?.release(); };
  if (store.get("tm_wake", false)) keepAwake();
  $("#keySave").onclick = () => { store.set("tm_kakao_key", $("#keyInp").value.trim()); toast("저장했어요. 앱을 다시 불러옵니다."); setTimeout(() => location.reload(), 900); };
  $("#installBtn").onclick = async () => { if (!deferredInstall) return; deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; $("#installBtn").hidden = true; };
}
function keyState() {
  $("#keyState").textContent = MapX.engine === "kakao" ? "✅ 카카오 지도 사용 중" : Kakao.key() ? "⚠️ 키는 있지만 불러오지 못했어요 (도메인 등록·카카오맵 사용 설정 확인)" : "키가 없어 OpenStreetMap으로 보여 드리는 중";
}
async function keepAwake() {
  try { S.wake = await navigator.wakeLock?.request("screen"); } catch {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { if (store.get("tm_wake", false)) keepAwake(); if (S.gpsMode !== "live") locateOnce(); }
});

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));


/* ---------- 🚇 실시간 열차 도착정보 (양방향) ---------- */
const Subway = (() => {
  const LINES = { "1001": "1호선", "1002": "2호선", "1003": "3호선", "1004": "4호선", "1005": "5호선", "1006": "6호선", "1007": "7호선", "1008": "8호선", "1009": "9호선",
    "1061": "중앙선", "1063": "경의중앙선", "1065": "공항철도", "1067": "경춘선", "1075": "수인분당선", "1077": "신분당선", "1081": "경강선", "1092": "우이신설선", "1093": "서해선", "1094": "신림선", "1032": "GTX-A" };
  let timer = null;
  // "정자역 신분당선" → 역 이름 "정자", 노선 "신분당선"
  function parse(p) {
    const words = (p.name || "").replace(/\(.*?\)/g, "").trim().split(/\s+/);
    let st = words[0].replace(/역$/, "");
    if (st === "서울") st = "서울";
    const lineWord = words.slice(1).join(" ") || "";
    const id = Object.keys(LINES).find((k) => lineWord && (lineWord.includes(LINES[k]) || LINES[k].includes(lineWord.replace(/선$/, ""))));
    return { st, id };
  }
  function when(x) {
    const at = x.at ? new Date(x.at.replace(" ", "T") + "+09:00").getTime() : Date.now();
    const lag = Math.max(0, (Date.now() - at) / 1000);
    if (x.sec > 0) {
      const left = x.sec - lag;
      return left <= 40 ? "곧 도착" : `${Math.ceil(left / 60)}분 후`;
    }
    const m = { "0": "진입 중", "1": "도착", "2": "출발", "3": "전역 출발", "4": "전역 진입", "5": "전역 도착" }[x.cd];
    if (x.cd === "99" || !m) return (x.m2 || "").replace(/\s+/g, " ");
    return m;
  }
  function render(p, data) {
    const el = $("#arr"); if (!el) return false;
    const { id } = parse(p);
    if (!data || !data.ok || !data.list.length) {
      el.innerHTML = `<p class="small muted">${data && data.code === "INFO-200" ? "지금은 도착 예정 열차가 없어요 (운행 종료이거나 자료가 없는 역이에요)." : "도착정보를 불러오지 못했어요. 아래 카카오맵 역 화면에서 확인하세요."}</p>`;
      return true;
    }
    let list = data.list;
    if (id && list.some((x) => x.id === id)) list = list.filter((x) => x.id === id);   // 이 노선만
    const groups = {};
    list.forEach((x) => { const k = x.id + "|" + x.ud; (groups[k] = groups[k] || []).push(x); });
    const keys = Object.keys(groups).sort();
    el.innerHTML = keys.map((k) => {
      const arr = groups[k].sort((a, b) => (a.ord || "").localeCompare(b.ord || "")).slice(0, 2);
      const [lid, ud] = k.split("|");
      const up = /상행|외선/.test(ud);
      const way = (arr[0].way || "").split("-").map((t) => t.trim());
      return `<div class="arrg"><div class="arrh"><span class="ln">${LINES[lid] || "전철"}</span> ${up ? "⬆" : "⬇"} <b>${esc(way[0] || arr[0].dest + "행")}</b> <small class="muted">${esc(way[1] || "")} · ${esc(ud)}</small></div>`
        + arr.map((x, i) => `<div class="arrr"><span>${i === 0 ? "이번" : "다음"} · ${esc(x.dest)}행${x.kind && x.kind !== "일반" ? ` <em>${esc(x.kind)}</em>` : ""}${x.last ? ` <em>막차</em>` : ""}</span><b>${esc(when(x))}</b></div>`
          + (x.sec > 0 && x.m3 ? `<div class="arrm small muted">지금 ${esc(x.m3)} 부근</div>` : "")).join("") + `</div>`;
    }).join("");
    const t = $("#arrAt"); if (t) t.textContent = `· ${hhmmss(new Date())} 기준`;
    return true;
  }
  async function load(p) {
    const { st } = parse(p);
    if (!CONFIG.ROUTE_API) return null;
    try {
      Usage.add("sub"); Usage.add("cf");
      const r = await fetch(`${CONFIG.ROUTE_API}subway?st=${encodeURIComponent(st)}`);
      return await r.json();
    } catch { return null; }
  }
  // 30초마다 자동 새로고침 → 5분이 지나면 저절로 멈춤 (▶ 다시 시작으로 5분 더)
  const AUTO_MS = window.__subAuto || 300000, TICK_MS = window.__subTick || 30000;
  function start(p) {
    clearInterval(timer);
    const t0 = Date.now();
    const go = async () => { if (!$("#arr")) { clearInterval(timer); return; } render(p, await load(p)); };
    go();
    timer = setInterval(() => {
      if (!$("#arr")) { clearInterval(timer); return; }
      if (Date.now() - t0 >= AUTO_MS - 1000) { clearInterval(timer); pause(p); return; }
      go();
    }, TICK_MS);
    const re = $("#arrRe"); if (re) re.onclick = go;
    const ps = $("#arrPause"); if (ps) { ps.hidden = true; ps.innerHTML = ""; }
  }
  function pause(p) {
    const ps = $("#arrPause"); if (!ps) return;
    ps.innerHTML = `<span>⏸ 자동 새로고침을 멈췄어요 <small class="muted">(5분 지남)</small></span><button class="btn small" id="arrGo">▶ 다시 시작</button>`;
    ps.hidden = false;
    $("#arrGo").onclick = () => start(p);
  }
  return { start, parse, when };
})();
