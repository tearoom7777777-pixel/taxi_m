// 공통 도우미
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
function distanceM(a, b, c, d) {
  const R = 6371000, t = Math.PI / 180;
  const x = Math.sin(((c - a) * t) / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(((d - b) * t) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const fmtDist = (m) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)}km`);
// 시내 주행 대략 시간 (평균 약 27km/h + 출발 1분, 실제는 교통 상황에 따라 다름)
const fmtDrive = () => `실제 소요시간은 카카오맵·T맵에서 확인`;
const fmtLine = (m) => `직선 ${fmtDist(m)}`;
const won = (n) => n.toLocaleString("ko-KR") + "원";
const hhmmss = (d = new Date()) => d.toTimeString().slice(0, 8);

function toast(msg, ms = 2600) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), ms);
}

// 내비 앱 연결 (카카오맵 · T맵 · 네이버지도)
// 카카오맵은 좌표만 주면 "가장 가까운 차도"로 목적지를 옮겨 엉뚱한 주소가 나올 수 있어
// 카카오에 등록된 장소는 장소 번호(ID)로, 그 밖에는 이름+좌표로 길안내를 요청합니다.
function navLinks(p) {
  const n = encodeURIComponent(p.name), la = p.lat, lo = p.lon;
  const m = isMobile();
  // 출발지(내 위치)와 도착지 이름·좌표를 함께 넘겨서 카카오맵이 바로 경로를 계산하게 함
  const me = typeof S !== "undefined" && S.me;
  const kakaoTo = me ? `https://map.kakao.com/link/by/car/${encodeURIComponent("내 위치")},${me.lat.toFixed(6)},${me.lon.toFixed(6)}/${n},${la},${lo}`
    : `https://map.kakao.com/link/to/${n},${la},${lo}`;
  return {
    kakao: kakaoTo,
    kakaoWeb: `https://map.kakao.com/link/to/${n},${la},${lo}`,
    // T맵: 안드로이드는 intent 방식(앱이 없으면 플레이스토어), 두 가지 파라미터 이름을 함께 보냄
    tmap: /Android/i.test(navigator.userAgent)
      ? `intent://route?rGoName=${n}&rGoX=${lo}&rGoY=${la}&goalname=${n}&goalx=${lo}&goaly=${la}#Intent;scheme=tmap;package=com.skt.tmap.ku;end`
      : `tmap://route?goalname=${n}&goalx=${lo}&goaly=${la}&rGoName=${n}&rGoX=${lo}&rGoY=${la}`,
    naver: m ? `nmap://route/car?dlat=${la}&dlng=${lo}&dname=${n}&appname=taxi.mate` : `https://map.naver.com/p/search/${n}`
  };
}
