// 🌐 영어 통역 카드 (인터넷 없이 동작)
// 기사님 → 손님: 한국어 버튼을 누르면 큰 영어 글씨 + 영어 음성
// 손님 → 기사님: 영어 버튼을 손님이 누르면 큰 한국어 글씨 + 한국어 음성
// 문장 형식: [한국어, English, 손님 답(선택)]  답 형식: [English, 한국어]
const TALK_YN = [["Yes", "네"], ["No", "아니요"]];
const TALK = [
  { id: "ride", name: "🚕 탑승", list: [
    ["제가 영어 소통을 못해서 휴대폰으로 소통하고자 합니다. 양해 바랍니다. 이제부터 휴대폰으로 소통을 시작하겠습니다.", "I'm sorry, I can't speak English well, so I'd like to talk with you using my phone. Thank you for your understanding. Let's start talking with my phone now.", [["Okay, no problem!", "네, 괜찮아요!"], ["Sure, thank you.", "좋아요, 고마워요."]]],
    ["안녕하세요! 어디로 가세요?", "Hello! Where would you like to go?", [["I'll type the address.", "주소를 입력할게요.", "dest"], ["I'll show you on my phone.", "휴대폰으로 보여 드릴게요."]]],
    ["주소나 지도를 보여 주시겠어요?", "Could you show me the address or a map?"],
    ["목적지를 휴대폰에 입력해 주세요.", "Please type your destination here.", "dest"],
    ["안전벨트를 매 주세요.", "Please fasten your seat belt."],
    ["짐은 트렁크에 넣어 드릴게요.", "I'll put your luggage in the trunk."],
    ["온도 괜찮으세요?", "Is the temperature okay?", [["It's fine.", "괜찮아요."], ["A little cooler, please.", "조금 시원하게 해 주세요."], ["A little warmer, please.", "조금 따뜻하게 해 주세요."]]],
    ["창문을 열어도 될까요?", "May I open the window?", TALK_YN],
    ["일행이 몇 분이세요?", "How many people are in your group?", [["1", "1명"], ["2", "2명"], ["3", "3명"], ["4", "4명"]]],
  ]},
  { id: "road", name: "🗺️ 길·시간", list: [
    ["약 ○분 걸려요.", "It will take about {n} minutes.", null, "min"],
    ["지금 길이 많이 막혀요.", "The traffic is heavy right now."],
    ["고속도로로 갈까요? 통행료는 따로 내셔야 해요.", "Shall we take the expressway? The toll is extra.", [["Yes, take the expressway.", "네, 고속도로로 가 주세요."], ["No, take local roads.", "아니요, 일반도로로 가 주세요."]]],
    ["이 근처가 맞나요?", "Is it around here?", [["Yes, here.", "네, 여기예요."], ["Go a little further.", "조금 더 가 주세요."], ["Turn left.", "왼쪽으로 가 주세요."], ["Turn right.", "오른쪽으로 가 주세요."], ["Go straight.", "직진해 주세요."]]],
    ["어디에 세워 드릴까요?", "Where should I stop?", [["Right here.", "바로 여기요."], ["At the main entrance.", "정문 앞이요."], ["A little further.", "조금 더 가서요."], ["Across the street.", "길 건너편이요."]]],
    ["여기는 세울 수 없어요. 조금 앞에서 내려 드릴게요.", "I can't stop here. I'll drop you off a little further ahead."],
    ["잠깐 기다려야 하나요? 기다리는 동안에도 요금이 나와요.", "Do you want me to wait? The meter keeps running while I wait.", TALK_YN],
  ]},
  { id: "pay", name: "💳 요금", list: [
    ["요금은 ○원입니다.", "The fare is {n} won.", null, "won"],
    ["미터기 요금으로 가요.", "The fare is by the meter."],
    ["카드와 현금 모두 돼요.", "Both card and cash are okay."],
    ["교통카드(T-money)도 돼요.", "T-money cards are accepted too."],
    ["해외 카드는 결제가 안 될 수도 있어요.", "Some foreign cards may not work."],
    ["지금은 심야 할증 시간이에요.", "A late-night surcharge applies now."],
    ["통행료는 요금에 더해져요.", "The toll will be added to the fare."],
    ["영수증 필요하세요?", "Do you need a receipt?", TALK_YN],
    ["카드를 여기에 대 주세요.", "Please tap your card here."],
    ["거스름돈 여기 있습니다.", "Here is your change."],
  ]},
  { id: "end", name: "🏁 도착", list: [
    ["도착했습니다.", "We have arrived."],
    ["트렁크 열어 드릴게요.", "I'll open the trunk for you."],
    ["두고 내리는 물건이 없는지 확인해 주세요.", "Please check that you have all your belongings."],
    ["내리실 때 뒤에 오는 오토바이와 차를 조심하세요.", "Please watch out for bikes and cars when you get out."],
    ["오른쪽 문으로 내려 주세요.", "Please get out on the right side."],
    ["좋은 여행 되세요! 감사합니다.", "Have a nice trip! Thank you."],
  ]},
  { id: "etc", name: "🙏 기타", list: [
    ["잠시만 기다려 주세요.", "One moment, please."],
    ["영어를 잘 못해요. 이 화면으로 이야기할게요.", "I don't speak English well, so I'll use this screen."],
    ["화면에서 답을 골라 주세요.", "Please choose your answer on the screen."],
    ["화장실이 급하세요?", "Do you need a restroom?", TALK_YN],
    ["괜찮으세요? 병원으로 갈까요?", "Are you okay? Shall I take you to a hospital?", TALK_YN],
    ["경찰을 불러 드릴까요?", "Shall I call the police?", TALK_YN],
    ["차 안에서는 음식을 드시면 안 돼요.", "Please don't eat in the taxi."],
  ]},
];
// 손님이 직접 고르는 카드 (손님 → 기사님)
const TALK_GUEST = [
  ["Yes", "네"], ["No", "아니요"], ["Stop here, please.", "여기 세워 주세요."], ["Please wait here.", "여기서 기다려 주세요."],
  ["Go straight.", "직진해 주세요."], ["Turn left.", "왼쪽으로 가 주세요."], ["Turn right.", "오른쪽으로 가 주세요."], ["Please drive slowly.", "천천히 가 주세요."],
  ["I'm in a hurry.", "급해요. 빨리 가 주세요."], ["I'll pay by card.", "카드로 낼게요."], ["I'll pay by cash.", "현금으로 낼게요."], ["Receipt, please.", "영수증 주세요."],
  ["I need a restroom.", "화장실에 가고 싶어요."], ["It's too hot.", "너무 더워요."], ["It's too cold.", "너무 추워요."], ["Please open the trunk.", "트렁크 열어 주세요."],
  ["To the airport, please.", "공항으로 가 주세요."], ["To my hotel, please.", "제 호텔로 가 주세요."], ["I'll type the address.", "주소를 입력할게요.", "dest"], ["I don't understand.", "잘 모르겠어요."],
  ["I feel sick.", "몸이 안 좋아요."], ["Thank you!", "감사합니다!"],
];

const Talk = (() => {
  let tab = "ride", root;
  const el = (h) => { const d = document.createElement("div"); d.innerHTML = h; return d.firstElementChild; };
  function say(text, lang) {
    try {
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = lang === "en-US" ? 0.9 : 1;
      const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.replace("_", "-").startsWith(lang.slice(0, 2)));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function open() {
    if (!root) {
      root = el(`<section class="talk" id="talk" hidden><div class="tk-head"><h2>🌐 영어 통역 카드</h2><button class="x" data-tk-close aria-label="닫기">✕</button></div>
        <div class="tk-tabs" id="tkTabs"></div><div class="tk-body" id="tkBody"></div><div class="tk-show" id="tkShow" hidden></div></section>`);
      document.body.appendChild(root);
      root.addEventListener("click", onClick);
      try { speechSynthesis.getVoices(); } catch (e) {}
    }
    root.hidden = false; document.body.classList.add("talk-open");
    renderTabs(); renderList();
  }
  function close() { stopRec(); try { speechSynthesis.cancel(); } catch (e) {} root.hidden = true; $("#tkShow").hidden = true; document.body.classList.remove("talk-open"); }
  function renderTabs() {
    $("#tkTabs").innerHTML = `<button class="tk-tab voice ${tab === "voice" ? "on" : ""}" data-tk-tab="voice">🎤 말로 통역</button>` + TALK.map((g) => `<button class="tk-tab ${g.id === tab ? "on" : ""}" data-tk-tab="${g.id}">${g.name}</button>`).join("")
      + `<button class="tk-tab guest ${tab === "guest" ? "on" : ""}" data-tk-tab="guest">🙋 손님이 고르기</button>`;
  }
  function renderList() {
    const b = $("#tkBody");
    if (tab === "voice") { b.innerHTML = voiceHTML(); renderHist(); b.scrollTop = 0; return; }
    if (tab === "guest") {
      b.innerHTML = `<p class="tk-note">휴대폰을 손님께 건네 주세요. 손님이 누르면 <b>한국어로 크게</b> 보이고 소리도 나와요.</p>
        <div class="tk-ask">Please choose what you want to say. 👇</div>
        <div class="tk-grid">${TALK_GUEST.map((r, i) => `<button class="tk-g" data-tk-guest="${i}"><b>${esc(r[0])}</b><small>${esc(r[1])}</small></button>`).join("")}</div>`;
    } else {
      const g = TALK.find((x) => x.id === tab);
      b.innerHTML = `<p class="tk-note">한국어 문장을 누르면 <b>영어 글씨가 크게</b> 뜨고 <b>영어로 읽어</b> 줘요. 화면을 손님께 보여 주세요.</p>`
        + g.list.map((p, i) => `<button class="tk-p" data-tk-p="${i}"><b>${esc(p[0])}</b><small>${esc(p[1].replace("{n}", "○"))}</small></button>`).join("");
    }
    b.scrollTop = 0;
  }
  // 기사님 문장 보여주기
  function showPhrase(p, n) {
    if (p[3] && n == null) { askNumber(p); return; }
    let en = p[1];
    if (n != null) en = en.replace("{n}", p[3] === "won" ? Number(n).toLocaleString("en-US") : n);
    const ko = n != null ? p[0].replace("○", p[3] === "won" ? Number(n).toLocaleString("ko-KR") : n) : p[0];
    const rep = p[2] === "dest" ? [["Type the address", "주소 입력", "dest"]] : (p[2] || []);
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-big en" data-tk-say="en">${esc(en)}</div><div class="tk-ko">🇰🇷 ${esc(ko)}</div>
      ${rep.length ? `<div class="tk-ask">👇 Please choose your answer.</div><div class="tk-grid">${rep.map((r, i) => `<button class="tk-g" data-tk-rep="${i}"><b>${esc(r[0])}</b><small>${esc(r[1])}</small></button>`).join("")}</div>` : ""}
      ${p[2] === "dest" ? destForm() : ""}
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 목록</button><button class="btn" data-tk-say="en">🔊 다시 듣기</button></div>`;
    s.hidden = false; s.scrollTop = 0; s._rep = rep; s._en = en;
    say(en, "en-US");
    if (p[2] === "dest") setTimeout(() => { const i = $("#tkDest"); if (i) i.focus(); }, 300);
  }
  // 손님 답 보여주기 (기사님용 한국어)
  function showReply(r) {
    if (r[2] === "dest") { showDest(); return; }
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-who">🙋 손님이 고른 말</div><div class="tk-big ko" data-tk-say="ko">${esc(r[1])}</div><div class="tk-ko en">🇬🇧 ${esc(r[0])}</div>
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 목록</button><button class="btn" data-tk-say="ko">🔊 다시 듣기</button></div>`;
    s.hidden = false; s.scrollTop = 0; s._ko = r[1];
    say(r[1], "ko-KR");
  }
  function destForm() {
    return `<form class="tk-dest" id="tkDestForm"><input id="tkDest" type="search" placeholder="Hotel, place name, or address" autocomplete="off" enterkeyhint="search"><button class="btn" type="submit">Search 검색</button></form>
      <p class="tk-note">예: Lotte Hotel Seoul · Gyeongbokgung · 판교역 · 서울 중구 세종대로 110</p>`;
  }
  function showDest() {
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-big en">Please type your destination.<br><small>(hotel, place name, or address)</small></div><div class="tk-ko">🇰🇷 목적지를 입력해 주세요.</div>${destForm()}
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 목록</button></div>`;
    s.hidden = false; s._en = "Please type your destination.";
    say(s._en, "en-US");
    setTimeout(() => { const i = $("#tkDest"); if (i) i.focus(); }, 300);
  }
  function askNumber(p) {
    const won = p[3] === "won";
    const s = $("#tkShow");
    const chips = won ? [] : [5, 10, 15, 20, 30, 40, 50, 60, 90];
    s.innerHTML = `<div class="tk-who">${won ? "💳 요금을 숫자로 입력하세요" : "⏱️ 몇 분 걸리나요?"}</div>
      ${chips.length ? `<div class="tk-chips">${chips.map((n) => `<button class="tk-chip" data-tk-n="${n}">${n}분</button>`).join("")}</div>` : ""}
      <form class="tk-dest" id="tkNumForm"><input id="tkNum" type="number" inputmode="numeric" min="1" placeholder="${won ? "예: 12300" : "직접 입력 (분)"}"><button class="btn" type="submit">보여주기</button></form>
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 목록</button></div>`;
    s.hidden = false; s._p = p;
    if (won) setTimeout(() => { const i = $("#tkNum"); if (i) i.focus(); }, 300);
  }
  function onClick(e) {
    const t = e.target;
    if (t.closest("[data-tk-close]")) { close(); return; }
    const tb = t.closest("[data-tk-tab]"); if (tb) { stopRec(); tab = tb.dataset.tkTab; $("#tkShow").hidden = true; renderTabs(); renderList(); return; }
    if (t.closest("[data-tk-back]")) { stopRec(); try { speechSynthesis.cancel(); } catch (e) {} $("#tkShow").hidden = true; return; }
    const s = $("#tkShow");
    const sy = t.closest("[data-tk-say]"); if (sy) { if (sy.dataset.tkSay === "en") say(s._en, "en-US"); else say(s._ko, "ko-KR"); return; }
    const pb = t.closest("[data-tk-p]"); if (pb) { showPhrase(TALK.find((x) => x.id === tab).list[+pb.dataset.tkP]); return; }
    const gb = t.closest("[data-tk-guest]"); if (gb) { showReply(TALK_GUEST[+gb.dataset.tkGuest]); return; }
    const rb = t.closest("[data-tk-rep]"); if (rb) { showReply(s._rep[+rb.dataset.tkRep]); return; }
    const nb = t.closest("[data-tk-n]"); if (nb) { showPhrase(s._p, nb.dataset.tkN); return; }
    const vb = t.closest("[data-vc]"); if (vb) { listen(vb.dataset.vc); return; }
    if (t.closest("[data-vc-stop]")) { stopRec(); return; }
    const hb = t.closest("[data-vc-h]"); if (hb) { const h = hist[+hb.dataset.vcH]; if (h) showResult(h.from, h.q, h.t, false); return; }
    if (t.closest("[data-vc-clr]")) { hist = []; store.set("tm_talk_hist", hist); renderHist(); return; }
  }

  /* ---------- 🎤 말로 통역 (음성 인식 → 중간 서버 AI 번역 → 큰 글씨 + 음성) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recFrom = null, hist = store.get("tm_talk_hist", []);
  function voiceHTML() {
    return `<p class="tk-note">버튼을 누르고 말하면 번역해서 <b>크게 보여 주고 읽어</b> 줘요. 말이 끝나면 자동으로 번역해요.</p>
      ${SR ? "" : `<p class="tk-warn">⚠️ 이 휴대폰(브라우저)에서는 음성 인식이 안 돼요. 아래 칸에 글로 써 주세요. (안드로이드 크롬 추천)</p>`}
      <div class="vc-btns"><button class="vc ko" data-vc="ko"><i>🎤</i><b>기사님 말하기</b><small>한국어 → 영어</small></button>
        <button class="vc en" data-vc="en"><i>🎤</i><b>Passenger speaks</b><small>English → 한국어</small></button></div>
      <div class="vc-live" id="vcLive" hidden></div>
      <form class="tk-dest" id="vcForm"><select id="vcLang" aria-label="번역 방향"><option value="ko">한→영</option><option value="en">EN→한</option></select>
        <input id="vcInp" type="text" placeholder="글로 써도 돼요 / Type here" autocomplete="off" enterkeyhint="send"><button class="btn" type="submit">번역</button></form>
      <div class="tk-sec">🕘 최근 대화 <small>(누르면 다시 보기 · 번역 횟수 안 씀)</small></div><div id="vcHist"></div>`;
  }
  function renderHist() {
    const h = $("#vcHist"); if (!h) return;
    h.innerHTML = hist.length ? hist.map((x, i) => `<button class="tk-p vh ${x.from}" data-vc-h="${i}"><b>${esc(x.from === "ko" ? x.t : x.t)}</b><small>${x.from === "ko" ? "🚕 기사님" : "🙋 손님"} · ${esc(x.q)}</small></button>`).join("")
      + `<button class="btn ghost small" data-vc-clr style="margin-top:4px">최근 대화 지우기</button>` : `<p class="tk-note">아직 대화가 없어요.</p>`;
  }
  function live(html) { const l = $("#tkShow").hidden ? $("#vcLive") : $("#vcLive2"); if (!l) return; l.hidden = !html; l.innerHTML = html || ""; }
  function stopRec() { try { if (rec) rec.abort(); } catch (e) {} rec = null; live(""); }
  function listen(from) {
    if (!SR) { toast("음성 인식이 안 되는 브라우저예요. 글로 써 주세요."); const i = $("#vcInp"); if (i) i.focus(); return; }
    if (rec) { const same = recFrom === from; try { rec.stop(); } catch (e) {} if (same) return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    const r = new SR(); rec = r; recFrom = from;
    r.lang = from === "ko" ? "ko-KR" : "en-US"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let fin = "", tmp = "";
    const msg = from === "ko" ? "🎙️ 듣고 있어요… 한국어로 말씀하세요" : "🎙️ Listening… Please speak in English";
    const paint = () => live(`<div class="vc-on ${from}"><b>${msg}</b><p>${esc(fin + tmp) || "…"}</p><button class="btn ghost small" data-vc-stop>그만 듣기</button></div>`);
    paint();
    r.onresult = (e) => { tmp = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript; else tmp += x[0].transcript; } paint(); };
    r.onerror = (e) => {
      const m = { "not-allowed": "마이크 권한을 허용해 주세요. (주소창 왼쪽 자물쇠 → 권한 → 마이크)", "service-not-allowed": "마이크 권한을 허용해 주세요.", "no-speech": from === "ko" ? "말소리가 안 들렸어요. 다시 눌러 말해 주세요." : "No speech heard. Please try again.", "network": "음성 인식에 인터넷이 필요해요.", "audio-capture": "마이크를 찾을 수 없어요." }[e.error];
      if (m) toast(m, 3500);
    };
    r.onend = () => {
      if (rec !== r) return;
      rec = null; live("");
      const q = (fin || tmp).trim();
      if (q) translate(from, q);
    };
    try { r.start(); } catch (e) { rec = null; live(""); toast("음성 인식을 시작하지 못했어요. 다시 눌러 주세요."); }
  }
  async function translate(from, q) {
    if (typeof CONFIG === "undefined" || !CONFIG.ROUTE_API) { toast("중간 서버 주소가 없어요."); return; }
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-who">${from === "ko" ? "🚕 기사님 말" : "🙋 손님 말 (Passenger)"}</div><div class="tk-ko" style="text-align:left">${esc(q)}</div><div class="tk-wait">⏳ 번역 중… <small>Translating…</small></div>`;
    s.hidden = false;
    let j = null;
    try {
      Usage.add("ai"); Usage.add("cf");
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
      const r = await fetch(`${CONFIG.ROUTE_API}tr?from=${from}&q=${encodeURIComponent(q.slice(0, 300))}`, { signal: ctl.signal }); clearTimeout(tm);
      j = await r.json();
    } catch (e) { j = { ok: false, err: navigator.onLine === false ? "offline" : "net" }; }
    if (!j || !j.ok) {
      const m = { noai: "Cloudflare 중간 서버에 <b>AI 연결(바인딩)</b>이 아직 안 되어 있어요. 설명대로 연결해 주세요.", limit: "오늘 무료 번역 한도를 다 썼어요. <b>오전 9시</b>에 다시 돼요. 💬 문장 카드는 계속 쓸 수 있어요.", offline: "인터넷이 끊겼어요. 💬 문장 카드는 인터넷 없이도 돼요.", bad: "문장이 너무 길어요. 짧게 나눠서 말해 주세요." }[j && j.err] || "번역하지 못했어요. 잠시 뒤 다시 해 주세요. (중간 서버 코드가 최신인지 확인)";
      s.innerHTML = `<div class="tk-who">⚠️ 번역 실패</div><div class="tk-ko" style="text-align:left">${esc(q)}</div><p class="tk-warn">${m}</p><div class="tk-btns"><button class="btn ghost" data-tk-back>← 돌아가기</button></div>`;
      return;
    }
    hist.unshift({ from, q, t: j.text, at: Date.now() }); hist = hist.slice(0, 30); store.set("tm_talk_hist", hist);
    renderHist();
    showResult(from, q, j.text, true);
  }
  function showResult(from, q, t, speak) {
    const s = $("#tkShow"), ko = from === "ko";
    s.innerHTML = `<div class="tk-who">${ko ? "🚕 기사님 → 🙋 손님" : "🙋 Passenger → 🚕 기사님"}</div>
      <div class="tk-big ${ko ? "en" : "ko"}" data-tk-say="${ko ? "en" : "ko"}">${esc(t)}</div>
      <div class="tk-ko">${ko ? "🇰🇷" : "🇬🇧"} ${esc(q)}</div>
      <div class="vc-live" id="vcLive2" hidden></div>
      <div class="vc-btns">${ko ? `<button class="vc en" data-vc="en"><i>🎤</i><b>Your answer</b><small>손님 대답 듣기</small></button>` : `<button class="vc ko" data-vc="ko"><i>🎤</i><b>기사님 대답</b><small>한국어로 말하기</small></button>`}</div>
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 돌아가기</button><button class="btn" data-tk-say="${ko ? "en" : "ko"}">🔊 다시 듣기</button></div>
      <p class="tk-note" style="margin-top:12px">ℹ️ AI 번역이라 가끔 어색할 수 있어요. 요금·시간처럼 중요한 숫자는 💬 문장 카드로 한 번 더 확인하세요.</p>`;
    s.hidden = false; s.scrollTop = 0;
    if (ko) s._en = t; else s._ko = t;
    if (speak) say(t, ko ? "en-US" : "ko-KR");
  }
  document.addEventListener("submit", (e) => {
    if (e.target.id === "vcForm") {
      e.preventDefault(); const q = $("#vcInp").value.trim();
      if (!q) { toast("번역할 말을 써 주세요."); return; }
      $("#vcInp").value = ""; translate($("#vcLang").value, q);
    }
    if (e.target.id === "tkNumForm") {
      e.preventDefault(); const v = parseInt($("#tkNum").value, 10);
      if (v > 0) showPhrase($("#tkShow")._p, v); else toast("숫자를 입력해 주세요.");
    }
    if (e.target.id === "tkDestForm") {
      e.preventDefault(); const q = $("#tkDest").value.trim();
      if (!q) { toast("Please type a destination. 목적지를 입력해 주세요."); return; }
      close(); openGo(); $("#goInp").value = q; goSearch(q);
    }
  });
  return { open, close, say };
})();

$("#talkBtn").addEventListener("click", () => Talk.open());
