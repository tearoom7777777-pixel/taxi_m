// 🌐 영어 통역 카드 (인터넷 없이 동작)
// 기사님 → 손님: 한국어 버튼을 누르면 큰 영어 글씨 + 영어 음성
// 손님 → 기사님: 영어 버튼을 손님이 누르면 큰 한국어 글씨 + 한국어 음성
// 문장 형식: [한국어, English, 손님 답(선택)]  답 형식: [English, 한국어]
const TALK_YN = [["Yes", "네"], ["No", "아니요"]];
const TALK = [
  { id: "ride", name: "🚕 탑승", list: [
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
  function close() { try { speechSynthesis.cancel(); } catch (e) {} root.hidden = true; $("#tkShow").hidden = true; document.body.classList.remove("talk-open"); }
  function renderTabs() {
    $("#tkTabs").innerHTML = TALK.map((g) => `<button class="tk-tab ${g.id === tab ? "on" : ""}" data-tk-tab="${g.id}">${g.name}</button>`).join("")
      + `<button class="tk-tab guest ${tab === "guest" ? "on" : ""}" data-tk-tab="guest">🙋 손님이 고르기</button>`;
  }
  function renderList() {
    const b = $("#tkBody");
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
    const tb = t.closest("[data-tk-tab]"); if (tb) { tab = tb.dataset.tkTab; $("#tkShow").hidden = true; renderTabs(); renderList(); return; }
    if (t.closest("[data-tk-back]")) { try { speechSynthesis.cancel(); } catch (e) {} $("#tkShow").hidden = true; return; }
    const s = $("#tkShow");
    const sy = t.closest("[data-tk-say]"); if (sy) { if (sy.dataset.tkSay === "en") say(s._en, "en-US"); else say(s._ko, "ko-KR"); return; }
    const pb = t.closest("[data-tk-p]"); if (pb) { showPhrase(TALK.find((x) => x.id === tab).list[+pb.dataset.tkP]); return; }
    const gb = t.closest("[data-tk-guest]"); if (gb) { showReply(TALK_GUEST[+gb.dataset.tkGuest]); return; }
    const rb = t.closest("[data-tk-rep]"); if (rb) { showReply(s._rep[+rb.dataset.tkRep]); return; }
    const nb = t.closest("[data-tk-n]"); if (nb) { showPhrase(s._p, nb.dataset.tkN); return; }
  }
  document.addEventListener("submit", (e) => {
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
