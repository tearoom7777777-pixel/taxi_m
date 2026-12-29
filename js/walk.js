// 🚶 걸어서 화장실: 주차한 곳 저장 → 가까운 화장실 검색 → 도보 길안내 → 내 차로 돌아가기
// 도보 길: ① 카카오맵 도보 길찾기(중간 서버 /walk)  ② 안 되면 OpenStreetMap 도보 길찾기  ③ 그것도 안 되면 직선 방향만
const Walk = (() => {
  const OSRM = "https://routing.openstreetmap.de/routed-foot";
  const MAX_AGE = 3 * 3600e3;                              // 주차 위치는 3시간까지만 기억
  let st = null;                                           // 안내 중 상태
  let list = [], job = 0, voice = store.get("tm_walk_voice", true), ui = null, viewT = null;

  const mins = (m) => Math.max(1, Math.round(m / 67));     // 걷는 속도 약 4km/h
  const clock = (m) => { const t = new Date(Date.now() + m * 60000); return `${t.getHours()}:${String(t.getMinutes()).padStart(2, "0")}`; };   // m분 뒤의 시각
  const far = (a, b) => distanceM(a.lat, a.lon, b.lat, b.lon);
  const ll = (p) => `${(+p.lon).toFixed(6)},${(+p.lat).toFixed(6)}`;
  const near10 = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`);
  const say = (t) => { if (voice) Talk.say(t, "ko-KR"); };
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
  const car = () => { const c = store.get("tm_car", null); return c && Date.now() - c.at < MAX_AGE ? c : null; };
  async function getJSON(url, ms) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try { return await (await fetch(url, { signal: ctl.signal })).json(); } catch { return null; } finally { clearTimeout(t); }
  }

  /* ---------- 1. 버튼 → 지금 위치 확인 ---------- */
  function getFix() {
    return new Promise((ok) => {
      const old = () => ok(S.me && Date.now() - S.me.at < 60000 ? S.me : null);
      if (!navigator.geolocation) return old();
      navigator.geolocation.getCurrentPosition((p) => { onPos(p); ok(S.me); }, (e) => { onErr(e); old(); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 3000 });
    });
  }
  const TITLE = "🚶 걸어서 화장실";
  const alive = (my) => my === job && !$("#sheet").hidden && $("#shTitle").textContent.startsWith("🚶");   // 그사이 창을 닫았으면 그만
  async function open() {
    const my = ++job;
    Compass.ask();
    openSheet(TITLE, `<div class="empty">📍 지금 위치를 확인하는 중…</div>`); $("#sheet").classList.remove("min");
    const me = await getFix();
    if (!alive(my)) return;
    if (!me) {
      openSheet(TITLE, `<div class="empty">📵 지금 위치를 알 수 없어서 걸어가는 길을 안내할 수 없어요.<br>휴대폰의 위치(GPS)를 켜고 다시 눌러 주세요.</div><button class="btn wide" id="wkRe">⟳ 다시 찾기</button>`);
      $("#shBody").onclick = (e) => { if (e.target.closest("#wkRe")) open(); };
      return;
    }
    const c = car(), d = c ? far(me, c) : 0;
    if (c && c.out && d > 40 && d < 2000) {                // 걸어서 나와 있는 중이면 주차 위치를 덮어쓰지 않고 먼저 물어보기
      openSheet(TITLE, `<div class="note">🚕 아까 주차한 곳에서 <b>직선 ${fmtDist(d)}</b> 떨어져 있어요. 무엇을 할까요?</div>
        <button class="btn wide" data-wq="back">🚕 내 차로 돌아가기</button>
        <button class="btn ghost wide" data-wq="wc">🚻 여기서 가까운 다른 화장실</button>
        <button class="btn ghost wide" data-wq="new">🅿️ 여기에 새로 주차했어요 → 화장실 찾기</button>`);
      $("#shBody").onclick = (e) => {
        const b = e.target.closest("[data-wq]"); if (!b) return;
        if (b.dataset.wq === "back") goBack(); else find(me, b.dataset.wq === "new");
      };
      return;
    }
    find(me, true);
  }

  /* ---------- 2. 가까운 화장실 찾기 (직선으로 추린 뒤 실제 걷는 거리로 순서 정하기) ---------- */
  async function toilets(me, r) {
    const area = { lat: me.lat, lon: me.lon, radius: r, pages: 1 };
    const tag = (a, t) => a.map((p) => ({ ...p, sub: t }));
    let out;
    if (Kakao.ready()) {
      const [a, b, c, d] = await Promise.all([
        Kakao.search([{ kw: "공중화장실" }, { kw: "개방화장실" }], area), Kakao.search([{ cat: "SW8" }], area),
        Kakao.search([{ cat: "OL7" }], area), Kakao.search([{ kw: "LPG충전소" }], area)
      ].map((p) => p.catch(() => [])));
      out = [...tag(a.filter((p) => !/(인테리어|리모델링|청소|설비|누수|렌탈|칸막이)/.test(p.name + p.cat)), "🚻 공중·개방화장실"),
        ...tag(b.filter((p) => !/출구/.test(p.name)), "🚇 지하철역 화장실"), ...tag(c, "⛽ 주유소 화장실"), ...tag(d, "⛽ LPG충전소 화장실")];
    } else {
      const [a, b] = await Promise.all([osmSearch('nwr["amenity"="toilets"]', area).catch(() => null), osmSearch('nwr["amenity"="fuel"]', area).catch(() => [])]);
      if (!a && !b.length) throw new Error("search");
      out = [...tag(a || [], "🚻 공중화장실").map((p) => ({ ...p, name: p.name || "공중화장실" })), ...tag(b, "⛽ 주유소 화장실").map((p) => ({ ...p, name: p.name || "주유소" }))];
    }
    out.push(...My.of("wc"));
    out.forEach((p) => (p.d = far(me, p)));
    const stn = (p) => (/🚇/.test(p.sub) ? p.name.split(" ")[0] : null);     // 환승역은 노선별로 여러 개라 하나만
    return out.filter((p) => p.d <= r).sort((a, b) => a.d - b.d)
      .filter((p, i, A) => !A.slice(0, i).some((q) => far(p, q) < 25 || (stn(p) && stn(p) === stn(q))));
  }
  async function find(me, parked) {
    const my = ++job;
    if (parked) store.set("tm_car", { lat: me.lat, lon: me.lon, at: Date.now(), out: false });
    openSheet(TITLE, `<div class="empty">🚻 걸어갈 수 있는 화장실을 찾는 중…</div>`);
    let arr = [];
    try { arr = await toilets(me, 1000); if (!arr.length) arr = await toilets(me, 2000); }
    catch { if (alive(my)) { openSheet(TITLE, `<div class="empty">지금은 화장실 정보를 불러오지 못했어요.<br>인터넷을 확인하고 다시 눌러 주세요.</div><button class="btn wide" id="wkRe">⟳ 다시 찾기</button>`); $("#shBody").onclick = (e) => { if (e.target.closest("#wkRe")) find(me, parked); }; } return; }
    if (!alive(my)) return;
    arr = arr.slice(0, 10);
    if (arr.length) {                                      // 한 번의 요청으로 모든 곳까지 걷는 거리 구하기
      const j = await getJSON(`${OSRM}/table/v1/foot/${[me, ...arr].map(ll).join(";")}?sources=0&annotations=distance`, 4000);
      const row = j && j.code === "Ok" && j.distances && j.distances[0];
      arr.forEach((p, i) => { const m = row && row[i + 1]; p.est = m == null; p.wm = p.est ? p.d * 1.3 : Math.max(m, p.d); });
      arr.sort((a, b) => a.wm - b.wm);
    }
    if (!alive(my)) return;
    list = arr;
    renderList(me, parked);
  }
  function renderList(me, parked) {
    const L = MapX.layer("walk"); L.clear();
    const c = car();
    if (c) L.add({ lat: c.lat, lon: c.lon, icon: "🚕", color: "#f5b700", big: true, z: 9, onClick: () => toast("🚕 내 차를 세운 곳이에요") });
    list.forEach((p) => L.add({ lat: p.lat, lon: p.lon, icon: "🚻", color: "#ef4444", big: true, z: 8, onClick: () => start(p) }));
    setFollow(false);
    MapX.fit([[me.lat, me.lon], ...list.slice(0, 4).map((p) => [p.lat, p.lon])]);
    let h = parked ? `<div class="note">🚕 지금 위치를 <b>내 차 세운 곳</b>으로 기억했어요. 볼일을 본 뒤 돌아오는 길도 안내해 드려요.${me.acc > 60 ? `<br>⚠️ GPS 오차가 ±${Math.round(me.acc)}m예요. 건물 밖에서 더 정확해요.` : ""}</div>` : "";
    if (!list.length) h += `<div class="empty">걸어서 갈 만한 거리(2km) 안에서 화장실을 찾지 못했어요.<br>차로 이동하려면 🚻 <b>급해요!</b>를 눌러 주세요.</div>`;
    else {
      const t = list[0];
      h += `<button class="wk-first" data-w="0"><span class="wk-fi">🚶</span><span style="min-width:0"><small>걸어서 가장 가까운 화장실</small><b>${esc(t.name)}</b><small>${esc(t.sub)} · 걸어서 약 ${mins(t.wm)}분 (${near10(t.wm)})</small></span><span class="wk-go">안내<br>시작</span></button>`;
      if (list.length > 1) h += `<div class="sec">다른 화장실 · 누르면 바로 안내해요</div>` + list.slice(1).map((p, i) => `<button class="item" data-w="${i + 1}" style="--c:#ef4444"><span class="ic">🚻</span>
        <span style="min-width:0"><b>${esc(p.name)}</b><small>${esc(p.sub)}${p.addr ? " · " + esc(p.addr) : ""}</small></span><span class="dist">약 ${mins(p.wm)}분<small>걸어서 ${near10(p.wm)}</small></span></button>`).join("");
      h += `<p class="small muted">⚠️ 개방화장실은 건물 운영 시간에만, 주유소는 허락을 받고 이용하세요. 걷는 거리: © OpenStreetMap 기여자${list.some((p) => p.est) ? " (일부는 직선거리로 어림한 값)" : ""}</p>`;
    }
    openSheet(`${TITLE} · ${list.length}곳`, h);
    $("#shBody").onclick = (e) => { const b = e.target.closest("[data-w]"); if (b) start(list[+b.dataset.w]); };
  }

  /* ---------- 3. 도보 길 가져오기 → {path:[[위도,경도]], at:[{lat,lon,g}], src} ---------- */
  async function kakaoRoute(a, b) {
    if (!CONFIG.ROUTE_API) return null;
    Usage.add("walk"); Usage.add("cf");
    const j = await getJSON(`${CONFIG.ROUTE_API}walk?o=${ll(a)}&d=${ll(b)}`, 6000);
    // 중간 서버가 옛날 코드면 '자동차 거리'만 오므로 path가 있는지 꼭 확인
    return j && j.ok && Array.isArray(j.path) && j.path.length > 1 ? { path: j.path, at: j.steps || [], src: "카카오맵" } : null;
  }
  async function osmRoute(a, b) {
    const j = await getJSON(`${OSRM}/route/v1/foot/${ll(a)};${ll(b)}?overview=full&geometries=geojson&steps=true`, 7000);
    const r = j && j.code === "Ok" && j.routes && j.routes[0];
    if (!r || r.geometry.coordinates.length < 2) return null;
    const at = [];
    r.legs.forEach((l) => l.steps.forEach((s) => { if (!/depart|arrive/.test(s.maneuver.type)) at.push({ lat: s.maneuver.location[1], lon: s.maneuver.location[0], g: "" }); }));
    return { path: r.geometry.coordinates.map((c) => [c[1], c[0]]), at, src: "© OpenStreetMap 기여자" };
  }
  async function getRoute(a, b, skipKakao) {
    return (!skipKakao && (await kakaoRoute(a, b))) || (await osmRoute(a, b)) || { path: [[a.lat, a.lon], [b.lat, b.lon]], at: [], src: "", line: true };
  }

  /* 길 위에서의 위치 계산 */
  const brg = (a, b) => (Math.atan2((b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180), b[0] - a[0]) * 180) / Math.PI;
  function project(R, p, hint) {                           // 내 위치를 길 위로 옮기기 → {off: 길에서 벗어난 거리, s: 출발점부터 걸은 거리}
    const kx = 111320 * Math.cos((p.lat * Math.PI) / 180), ky = 110540;
    let best = null;
    for (let i = 0; i + 1 < R.path.length; i++) {
      const ax = (R.path[i][1] - p.lon) * kx, ay = (R.path[i][0] - p.lat) * ky, bx = (R.path[i + 1][1] - p.lon) * kx, by = (R.path[i + 1][0] - p.lat) * ky;
      const dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy;
      const t = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0;
      const off = Math.hypot(ax + t * dx, ay + t * dy), s = R.cum[i] + t * (R.cum[i + 1] - R.cum[i]);
      const cost = off + (hint == null ? 0 : Math.max(0, Math.abs(s - hint) - 40) * 0.2);   // 갑자기 먼 구간으로 튀지 않게
      if (!best || cost < best.cost) best = { off, s, cost };
    }
    return best;
  }
  function pointAt(R, s) {
    s = Math.max(0, Math.min(R.total, s));
    let i = 0; while (i + 2 < R.path.length && R.cum[i + 1] < s) i++;
    const len = R.cum[i + 1] - R.cum[i], t = len ? (s - R.cum[i]) / len : 0, a = R.path[i], b = R.path[i + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function turn(deg) {
    const a = Math.abs(deg), side = deg < 0 ? "왼쪽" : "오른쪽";
    if (a < 30) return { ic: "⬆", t: "" };
    if (a < 55) return { ic: deg < 0 ? "↖" : "↗", t: `${side} 대각선으로 가세요` };
    if (a < 140) return { ic: deg < 0 ? "⬅" : "➡", t: `${side}으로 도세요` };
    return { ic: "↩", t: "뒤로 돌아 가세요" };
  }
  function prepare(r, dest) {                              // 누적 거리와 방향 바꾸는 곳 계산
    const R = { ...r, path: r.path.slice() };
    const end = R.path[R.path.length - 1];
    if (distanceM(end[0], end[1], dest.lat, dest.lon) > 3) R.path.push([dest.lat, dest.lon]);   // 길 끝 → 화장실 문 앞
    R.cum = [0];
    for (let i = 1; i < R.path.length; i++) R.cum.push(R.cum[i - 1] + distanceM(R.path[i - 1][0], R.path[i - 1][1], R.path[i][0], R.path[i][1]));
    R.total = R.cum[R.cum.length - 1];
    R.mv = []; let last = 0;
    r.at.forEach((p) => {
      const s = project(R, p, last).s; last = s;
      const w = pointAt(R, s), k = turn(((brg(w, pointAt(R, s + 8)) - brg(pointAt(R, s - 8), w) + 540) % 360) - 180);
      const g = /^\s*(약\s*)?[\d.,]+\s*(m|km|미터)\s*(이동|직진|도보)?\s*$/.test(p.g || "") ? "" : (p.g || "").trim();   // "76m 이동"처럼 방향이 없는 말은 빼기
      if (s < 6) { if (g) R.first = g; return; }
      if (!k.t && !g) return;
      const ic = /좌회전|왼쪽/.test(g) ? "⬅" : /우회전|오른쪽/.test(g) ? "➡" : k.ic;
      R.mv.push({ s, ic, t: !g ? k.t : !k.t || /회전|왼쪽|오른쪽|방향|방면/.test(g) ? g : `${k.t} · ${g}` });
    });
    return R;
  }

  /* ---------- 4. 안내 시작 · 진행 · 도착 ---------- */
  async function start(dest, back = false) {
    if (!dest) return;
    end(true); job++;
    const me = S.me; if (!me) { toast("📍 내 위치를 아직 못 찾았어요. 잠시 뒤 다시 눌러 주세요."); return; }
    const my = (st = { dest, back, s: 0, off: 0, re: Date.now(), n: 1, said: {}, watch: null, R: null });
    closeSheet(); buildUI();
    document.body.classList.add("walking");
    const c = car(); if (c) { c.out = true; store.set("tm_car", c); }
    const L = MapX.layer("walk-on"); L.clear();
    if (c || back) L.add({ lat: (back ? dest : c).lat, lon: (back ? dest : c).lon, icon: "🚕", color: "#f5b700", big: true, z: 8 });
    if (!back) L.add({ lat: dest.lat, lon: dest.lon, icon: "🚻", color: "#ef4444", big: true, z: 9 });
    head("⏳", "", "걸어가는 길을 찾는 중…"); foot();
    say("걸어가는 길을 찾고 있어요.");                       // 누른 순간 한 번 말해 두어야 아이폰에서도 음성이 나와요
    wake(true); Compass.on();
    const r = await getRoute(me, dest);
    if (st !== my) return;
    useRoute(r);
    overview();
    clearTimeout(viewT); viewT = setTimeout(() => { if (st === my && !my.done) follow(); }, 4000);   // 전체 길을 잠깐 보여 준 뒤 따라가기
    say(r.line ? `길 정보를 불러오지 못해서 직선 방향만 보여 드려요.` : `${back ? "내 차" : dest.name}까지 걸어서 약 ${mins(my.R.total)}분이에요. 지도의 파란 길을 따라가세요.${my.R.first ? " " + my.R.first : ""}`);
    my.watch = navigator.geolocation.watchPosition((p) => { if (st !== my || my.done) return; onPos(p); tick(); }, (e) => { if (st === my && e.code === 1) onErr(e); }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 30000 });
    tick();
  }
  function useRoute(r) {
    st.R = prepare(r, st.dest); st.s = 0; st.off = 0; st.said = {};
    MapX.clearLines("wk");
    MapX.line("wk0", st.R.path, { color: "#ffffff", w: 11, op: 0.9, z: 3 });
    MapX.line("wk1", st.R.path, { color: "#2563eb", w: 7, op: 1, z: 4, dash: !!r.line });
  }
  function tick() {
    const R = st && st.R, me = S.me; if (!R || !me || st.done) return;
    const d = far(me, st.dest), good = me.acc <= 50, pr = project(R, me, st.s);
    st.s = pr.s;
    const left = Math.max(R.total - pr.s, d);
    const reach = /🚇/.test(st.dest.sub || "") ? 40 : 18;     // 역은 넓어서 조금 일찍 도착으로 봄
    if (good && (d <= reach || (R.total - pr.s <= 12 && d <= 30))) { arrive(); return; }
    // 길에서 벗어남: 3번 연속이면 다시 찾기 (20초에 한 번까지)
    st.off = good && !R.line && pr.off > Math.max(30, me.acc * 1.3) ? st.off + 1 : 0;
    if (st.off >= 3 && Date.now() - st.re > 20000) { reroute(); return; }
    const i = R.mv.findIndex((m) => m.s > pr.s + 4), m = R.mv[i];
    if (m) {
      const gap = m.s - pr.s;
      head(m.ic, gap <= 12 ? "지금" : near10(gap) + " 앞", m.t, me.acc > 60);
      const key = "n" + i;
      if (gap <= 12 && !st.said[key]) { st.said[key] = st.said["f" + i] = 1; say(m.t); buzz([180, 80, 180]); }
      else if (gap <= 45 && !st.said["f" + i]) { st.said["f" + i] = 1; say(`${near10(gap).replace("m", "미터")} 앞에서 ${m.t}`); }
    } else head("⬆", near10(left), R.line ? `${st.back ? "🚕" : "🚻"} 이 방향으로 가세요 (직선 안내)` : `길을 따라 가면 ${st.back ? "🚕 내 차" : "🚻 화장실"}이에요`, me.acc > 60);
    foot(left);
  }
  async function reroute() {
    const my = st; my.re = Date.now(); my.off = 0; my.n++;
    head("⟳", "", "길에서 벗어나 다시 찾는 중…"); say("길을 다시 찾을게요.");
    const r = await getRoute(S.me, my.dest, my.n > 6);      // 너무 자주 벗어나면 카카오 무료 횟수를 아끼기
    if (st !== my || my.done) return;
    if (!r.line) useRoute(r);
    tick();
  }
  function arrive() {
    st.done = true; navigator.geolocation.clearWatch(st.watch); st.watch = null;
    MapX.clearLines("wk"); wake(false); buzz([300, 120, 300, 120, 300]);
    const back = st.back;
    if (back) { const c = store.get("tm_car", null); if (c) { c.out = false; store.set("tm_car", c); } }
    head("🏁", "도착", back ? "🚕 내 차에 도착했어요" : `🚻 ${st.dest.name}`);
    say(back ? "내 차에 도착했어요. 안전운전 하세요." : /🚇/.test(st.dest.sub || "") ? "역에 도착했어요. 역 안의 화장실 표지판을 따라가세요." : "화장실에 도착했어요. 바로 근처에 있어요.");
    foot();
  }
  function goBack() {
    const c = car(); if (!c) { toast("🚕 기억해 둔 주차 위치가 없어요."); return; }
    if (S.me && S.me.acc <= 50 && far(S.me, c) <= 18) { toast("🚕 내 차가 바로 옆에 있어요."); return; }   // 출발하자마자 잘못 눌러도 안내가 끊기지 않게
    start({ name: "내 차 세운 곳", lat: c.lat, lon: c.lon, sub: "" }, true);
  }
  function other() { const me = S.me; end(); if (me) find(me, false); else open(); }
  function end(quiet) {
    if (!st) return;
    if (st.watch != null) navigator.geolocation.clearWatch(st.watch);
    st = null; clearTimeout(viewT); wake(false); Compass.off();
    MapX.clearLines("wk"); MapX.layer("walk-on").clear();
    document.body.classList.remove("walking");
    try { if (!quiet) speechSynthesis.cancel(); } catch {}
  }
  function wake(on) {                                      // 안내 중에는 화면이 꺼지지 않게
    if (on) keepAwake(); else if (!store.get("tm_wake", false)) { try { S.wake && S.wake.release(); } catch {} }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && st && !st.done) wake(true); });

  /* ---------- 5. 안내 화면 ---------- */
  function buildUI() {
    if (ui) return;
    ui = document.createElement("div"); ui.id = "walkUI";
    ui.innerHTML = `<div class="wk-top"><span class="wk-ic" id="wkIc"></span><div><b id="wkD"></b><p id="wkT"></p><small id="wkG" hidden>⚠️ GPS 신호가 약해요</small></div></div><div class="wk-bot" id="wkBot"></div>`;
    document.body.appendChild(ui);
    ui.addEventListener("click", (e) => {
      const b = e.target.closest("[data-wk]"); if (!b) return;
      const k = b.dataset.wk;
      if (k === "voice") { voice = !voice; store.set("tm_walk_voice", voice); if (!voice) { try { speechSynthesis.cancel(); } catch {} } b.classList.toggle("on", voice); b.innerHTML = voiceBtn(); toast(voice ? "🔊 음성 안내 켬" : "🔇 음성 안내 끔"); }
      if (k === "me") follow();
      if (k === "all") overview();
      if (k === "other") other();
      if (k === "back") goBack();
      if (k === "end") { end(); setFollow(true); if (S.me) MapX.setView(S.me.lat, S.me.lon, 16); }
    });
    $("#map").addEventListener("pointerdown", () => clearTimeout(viewT));
  }
  const voiceBtn = () => `<i>${voice ? "🔊" : "🔇"}</i>음성`;
  function follow() { clearTimeout(viewT); setFollow(true); if (S.me) MapX.setView(S.me.lat, S.me.lon, 17); }
  function overview() { clearTimeout(viewT); setFollow(false); if (st && st.R) MapX.fit([[S.me.lat, S.me.lon], ...st.R.path]); }
  function head(ic, d, t, weak) { $("#wkIc").textContent = ic; $("#wkD").textContent = d; $("#wkD").hidden = !d; $("#wkT").textContent = t; $("#wkG").hidden = !weak; }
  function foot(left) {
    const b = $("#wkBot"), mode = st.done ? (st.back ? "home" : "wc") : "go";
    if (b.dataset.m !== mode + st.dest.lat + st.dest.lon) {  // 버튼은 상태가 바뀔 때만 다시 그림
      b.dataset.m = mode + st.dest.lat + st.dest.lon;
      const m = S.me, k = `https://map.kakao.com/link/by/walk/${encodeURIComponent("내 위치")},${m.lat.toFixed(6)},${m.lon.toFixed(6)}/${encodeURIComponent(st.dest.name)},${st.dest.lat},${st.dest.lon}`;
      b.innerHTML = `<div class="wk-name"><b>${st.back ? "🚕" : "🚻"} ${esc(st.dest.name)}</b><span id="wkLeft"></span></div>` + (mode === "go"
        ? `<div class="wk-tools"><button data-wk="voice" class="${voice ? "on" : ""}">${voiceBtn()}</button><button data-wk="me"><i>◎</i>내 위치</button><button data-wk="all"><i>🗺️</i>전체 길</button><a href="${k}" target="_blank" rel="noopener"><i>🟡</i>카카오맵</a></div>
          <div class="wk-row go">${st.back ? "" : `${car() ? `<button class="btn" data-wk="back">🚕 내 차로</button>` : ""}<button class="btn ghost" data-wk="other">다른 화장실</button>`}<button class="btn ghost" data-wk="end">✕ ${st.back ? "안내 끝내기" : "끝내기"}</button></div><small class="muted" id="wkSrc"></small>`
        : mode === "wc" ? `<p class="small muted">잠겨 있거나 안 보이면 다른 화장실을 찾아 드려요.</p>${car() ? `<button class="btn wide" data-wk="back">🚕 내 차로 돌아가기</button>` : ""}<div class="wk-row"><button class="btn ghost" data-wk="other">🚻 다른 화장실</button><button class="btn ghost" data-wk="end">✕ 끝내기</button></div>`
          : `<button class="btn wide" data-wk="end">✅ 확인</button>`);
    }
    const w = $("#wkLeft"); if (w) w.innerHTML = left ? `${near10(left)} · 약 ${mins(left)}분<small>🕐 ${clock(mins(left))} 도착 예정</small>` : "";
    const s = $("#wkSrc"); if (s) s.textContent = st.R && st.R.src ? `도보 길: ${st.R.src} · 신호등과 차를 꼭 확인하세요` : "신호등과 차를 꼭 확인하세요";
  }

  /* 나침반: 내 위치 점에 휴대폰이 향한 방향 표시 */
  const Compass = (() => {
    let on = false, t = 0;
    const h = (e) => {
      const deg = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
      if (deg == null || Date.now() - t < 120) return;
      t = Date.now(); MapX.setHeading(deg);
    };
    const ev = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    return {
      ask() { try { const D = window.DeviceOrientationEvent; if (D && D.requestPermission) D.requestPermission().catch(() => {}); } catch {} },   // 아이폰은 허락이 필요
      on() { if (!on) { on = true; window.addEventListener(ev, h); } },
      off() { on = false; window.removeEventListener(ev, h); MapX.setHeading(null); }
    };
  })();

  return { open, end };
})();

$("#walkBtn").addEventListener("click", () => Walk.open());
