// 지도 : 카카오 키가 있으면 카카오지도(한글·실시간 교통정보), 없으면 OpenStreetMap(Leaflet)
const MapX = (() => {
  let engine = "leaflet", map = null, meMk = null, meCircle = null, traffic = false;
  const layers = {};
  const lines = {};
  let moveCb = () => {};

  async function init(useKakao, center) {
    if (useKakao && (await Kakao.load())) {
      engine = "kakao";
      document.body.classList.add("kakao");
      map = new kakao.maps.Map($("#map"), { center: new kakao.maps.LatLng(center[0], center[1]), level: 5 });
      kakao.maps.event.addListener(map, "dragstart", () => moveCb("drag"));
      kakao.maps.event.addListener(map, "idle", () => moveCb("idle"));
    } else {
      engine = "leaflet";
      map = L.map("map", { zoomControl: false, attributionControl: true }).setView(center, 14);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
      map.on("dragstart", () => moveCb("drag"));
      map.on("moveend", () => moveCb("idle"));
    }
    return engine;
  }

  const kLevel = (z) => Math.max(1, Math.min(14, 19 - z));
  function setView(lat, lon, z) {
    if (engine === "kakao") { if (z) map.setLevel(kLevel(z)); map.panTo(new kakao.maps.LatLng(lat, lon)); }
    else map.setView([lat, lon], z || map.getZoom());
  }
  function getCenter() {
    if (engine === "kakao") { const c = map.getCenter(); return { lat: c.getLat(), lon: c.getLng() }; }
    const c = map.getCenter(); return { lat: c.lat, lon: c.lng };
  }
  function getBounds() {
    if (engine === "kakao") { const b = map.getBounds(), sw = b.getSouthWest(), ne = b.getNorthEast(); return { s: sw.getLat(), w: sw.getLng(), n: ne.getLat(), e: ne.getLng() }; }
    const b = map.getBounds(); return { s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() };
  }
  function fit(pts) {
    if (!pts.length) return;
    if (engine === "kakao") { const b = new kakao.maps.LatLngBounds(); pts.forEach((p) => b.extend(new kakao.maps.LatLng(p[0], p[1]))); map.setBounds(b, 120, 40, 260, 40); }
    else map.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [30, 140], paddingBottomRight: [30, 280], maxZoom: 16 });
  }

  // 표시 모음
  function layer(name) {
    if (layers[name]) return layers[name];
    const items = [];
    const api = {
      clear() { items.forEach((o) => (engine === "kakao" ? o.setMap(null) : o.remove())); items.length = 0; },
      add(p) {
        const el = document.createElement("div");
        if (p.label) { el.className = "blbl"; el.textContent = p.label; }
        else { el.className = "mk" + (p.big ? " big" : ""); el.style.setProperty("--c", p.color || "#64748b"); el.innerHTML = `<span><i>${p.icon}</i></span>`; }
        if (p.onClick) el.addEventListener("click", (e) => { e.stopPropagation(); p.onClick(); });
        let o;
        if (engine === "kakao") {
          o = new kakao.maps.CustomOverlay({ position: new kakao.maps.LatLng(p.lat, p.lon), content: el, xAnchor: 0.5, yAnchor: p.label ? 0.5 : 1, zIndex: p.z || 3, clickable: true });
          o.setMap(map);
        } else {
          const sz = p.label ? null : p.big ? [42, 42] : [34, 34];
          o = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: p.label ? "bl-wrap" : "", html: el, iconSize: sz, iconAnchor: sz ? [sz[0] / 2, sz[1]] : [30, 12] }), zIndexOffset: (p.z || 3) * 100 }).addTo(map);
        }
        items.push(o);
        return o;
      },
      get size() { return items.length; }
    };
    return (layers[name] = api);
  }

  // 경로 선 그리기 (pts: [[위도, 경도], ...])
  function line(name, pts, opt = {}) {
    clearLine(name);
    if (!pts || pts.length < 2) return;
    let o;
    if (engine === "kakao") {
      o = new kakao.maps.Polyline({ path: pts.map((p) => new kakao.maps.LatLng(p[0], p[1])), strokeWeight: opt.w || 6, strokeColor: opt.color || "#22c55e", strokeOpacity: opt.op ?? 0.9, strokeStyle: opt.dash ? "shortdash" : "solid", zIndex: opt.z || 2 });
      o.setMap(map);
    } else {
      o = L.polyline(pts, { color: opt.color || "#22c55e", weight: opt.w || 6, opacity: opt.op ?? 0.9, dashArray: opt.dash ? "2 12" : null, interactive: false }).addTo(map);
    }
    lines[name] = o;
  }
  function clearLine(name) { const o = lines[name]; if (!o) return; engine === "kakao" ? o.setMap(null) : o.remove(); delete lines[name]; }
  function clearLines(prefix) { Object.keys(lines).filter((k) => k.startsWith(prefix)).forEach(clearLine); }

  function setMe(lat, lon, acc) {
    if (engine === "kakao") {
      const pos = new kakao.maps.LatLng(lat, lon);
      if (!meMk) {
        const el = document.createElement("div"); el.className = "me";
        meMk = new kakao.maps.CustomOverlay({ position: pos, content: el, xAnchor: 0.5, yAnchor: 0.5, zIndex: 50 }); meMk.setMap(map);
        meCircle = new kakao.maps.Circle({ center: pos, radius: acc, strokeWeight: 1, strokeColor: "#3b82f6", strokeOpacity: 0.6, fillColor: "#3b82f6", fillOpacity: 0.12 }); meCircle.setMap(map);
      } else { meMk.setPosition(pos); meCircle.setPosition(pos); meCircle.setRadius(acc); }
    } else {
      if (!meMk) {
        meCircle = L.circle([lat, lon], { radius: acc, color: "#3b82f6", weight: 1, fillOpacity: 0.12, interactive: false }).addTo(map);
        meMk = L.marker([lat, lon], { icon: L.divIcon({ className: "", html: '<div class="me"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }), zIndexOffset: 5000, interactive: false }).addTo(map);
      } else { meMk.setLatLng([lat, lon]); meCircle.setLatLng([lat, lon]).setRadius(acc); }
    }
  }

  // 🚶 도보 안내: 내 위치 점에 휴대폰이 향한 방향 표시 (null이면 지움)
  function setHeading(deg) {
    const el = document.querySelector("#map .me"); if (!el) return;
    el.classList.toggle("hd", deg != null);
    if (deg != null) el.style.setProperty("--h", Math.round(deg) + "deg");
  }

  function setTraffic(on) {
    if (engine !== "kakao") return false;
    traffic = on;
    on ? map.addOverlayMapTypeId(kakao.maps.MapTypeId.TRAFFIC) : map.removeOverlayMapTypeId(kakao.maps.MapTypeId.TRAFFIC);
    return true;
  }
  const getZoom = () => (engine === "kakao" ? 19 - map.getLevel() : map.getZoom());

  return { init, setView, getCenter, getBounds, fit, layer, line, clearLine, clearLines, setMe, setHeading, setTraffic, getZoom, onMove: (cb) => (moveCb = cb), get engine() { return engine; } };
})();
