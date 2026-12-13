// 🌐 외국어 통역 카드 (영어·일본어·중국어) — 문장 카드는 인터넷 없이 동작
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

// 일본어·중국어 문장 (영어 문장을 열쇠로 찾아요). 없으면 영어가 그대로 나와요.
const TALK_TR = {
  ja: {
    "I'm sorry, I can't speak English well, so I'd like to talk with you using my phone. Thank you for your understanding. Let's start talking with my phone now.": "申し訳ありません。日本語が話せないので、スマートフォンでお話しさせてください。ご理解ありがとうございます。それでは、スマートフォンで会話を始めます。",
    "Okay, no problem!": "はい、大丈夫です！", "Sure, thank you.": "はい、ありがとうございます。",
    "Hello! Where would you like to go?": "こんにちは！どちらまで行かれますか？",
    "I'll type the address.": "住所を入力します。", "I'll show you on my phone.": "スマホで見せます。",
    "Could you show me the address or a map?": "住所か地図を見せていただけますか？",
    "Please type your destination here.": "ここに目的地を入力してください。",
    "Please fasten your seat belt.": "シートベルトをお締めください。",
    "I'll put your luggage in the trunk.": "お荷物はトランクにお入れします。",
    "Is the temperature okay?": "車内の温度は大丈夫ですか？", "It's fine.": "大丈夫です。",
    "A little cooler, please.": "少し涼しくしてください。", "A little warmer, please.": "少し暖かくしてください。",
    "May I open the window?": "窓を開けてもいいですか？", "Yes": "はい", "No": "いいえ",
    "How many people are in your group?": "何名様ですか？", "1": "1名", "2": "2名", "3": "3名", "4": "4名",
    "It will take about {n} minutes.": "約{n}分かかります。",
    "The traffic is heavy right now.": "今、道がかなり混んでいます。",
    "Shall we take the expressway? The toll is extra.": "高速道路を使いましょうか？通行料金は別になります。",
    "Yes, take the expressway.": "はい、高速道路でお願いします。", "No, take local roads.": "いいえ、一般道でお願いします。",
    "Is it around here?": "このあたりですか？", "Yes, here.": "はい、ここです。", "Go a little further.": "もう少し先です。",
    "Turn left.": "左に曲がってください。", "Turn right.": "右に曲がってください。", "Go straight.": "まっすぐ行ってください。",
    "Where should I stop?": "どこで止めましょうか？", "Right here.": "ここでお願いします。",
    "At the main entrance.": "正面玄関の前でお願いします。", "A little further.": "もう少し先でお願いします。",
    "Across the street.": "道の向かい側でお願いします。",
    "I can't stop here. I'll drop you off a little further ahead.": "ここには停められません。少し先で降ろします。",
    "Do you want me to wait? The meter keeps running while I wait.": "お待ちしましょうか？お待ちする間もメーターは上がります。",
    "The fare is {n} won.": "料金は{n}ウォンです。", "The fare is by the meter.": "料金はメーター通りです。",
    "Both card and cash are okay.": "カードも現金も使えます。", "T-money cards are accepted too.": "T-moneyカードも使えます。",
    "Some foreign cards may not work.": "海外のカードは使えない場合があります。",
    "A late-night surcharge applies now.": "今は深夜割増料金の時間です。",
    "The toll will be added to the fare.": "通行料金は運賃に加算されます。",
    "Do you need a receipt?": "領収書は必要ですか？", "Please tap your card here.": "こちらにカードをタッチしてください。",
    "Here is your change.": "おつりです。", "We have arrived.": "到着しました。",
    "I'll open the trunk for you.": "トランクをお開けします。",
    "Please check that you have all your belongings.": "お忘れ物がないかご確認ください。",
    "Please watch out for bikes and cars when you get out.": "降りる際は、後ろから来るバイクや車にご注意ください。",
    "Please get out on the right side.": "右側のドアからお降りください。",
    "Have a nice trip! Thank you.": "良いご旅行を！ありがとうございました。",
    "One moment, please.": "少々お待ちください。",
    "I don't speak English well, so I'll use this screen.": "日本語があまり話せないので、この画面でお話しします。",
    "Please choose your answer on the screen.": "画面で答えを選んでください。",
    "Do you need a restroom?": "お手洗いに行きたいですか？",
    "Are you okay? Shall I take you to a hospital?": "大丈夫ですか？病院へお連れしましょうか？",
    "Shall I call the police?": "警察を呼びましょうか？", "Please don't eat in the taxi.": "車内での飲食はご遠慮ください。",
    "Stop here, please.": "ここで止めてください。", "Please wait here.": "ここで待っていてください。",
    "Please drive slowly.": "ゆっくり走ってください。", "I'm in a hurry.": "急いでいます。",
    "I'll pay by card.": "カードで払います。", "I'll pay by cash.": "現金で払います。", "Receipt, please.": "領収書をください。",
    "I need a restroom.": "トイレに行きたいです。", "It's too hot.": "暑すぎます。", "It's too cold.": "寒すぎます。",
    "Please open the trunk.": "トランクを開けてください。", "To the airport, please.": "空港までお願いします。",
    "To my hotel, please.": "ホテルまでお願いします。", "I don't understand.": "よくわかりません。",
    "I feel sick.": "気分が悪いです。", "Thank you!": "ありがとうございます！", "Type the address": "住所を入力"
  },
  zh: {
    "I'm sorry, I can't speak English well, so I'd like to talk with you using my phone. Thank you for your understanding. Let's start talking with my phone now.": "很抱歉，我不会说中文，所以想用手机和您沟通。感谢您的理解。现在开始用手机交流吧。",
    "Okay, no problem!": "好的，没问题！", "Sure, thank you.": "好的，谢谢。",
    "Hello! Where would you like to go?": "您好！请问您要去哪里？",
    "I'll type the address.": "我来输入地址。", "I'll show you on my phone.": "我用手机给您看。",
    "Could you show me the address or a map?": "能给我看一下地址或地图吗？",
    "Please type your destination here.": "请在这里输入您的目的地。",
    "Please fasten your seat belt.": "请系好安全带。",
    "I'll put your luggage in the trunk.": "我帮您把行李放进后备箱。",
    "Is the temperature okay?": "车内温度可以吗？", "It's fine.": "可以的。",
    "A little cooler, please.": "请稍微凉快一点。", "A little warmer, please.": "请稍微暖和一点。",
    "May I open the window?": "我可以开窗吗？", "Yes": "好的", "No": "不用了",
    "How many people are in your group?": "请问一共几位？", "1": "1位", "2": "2位", "3": "3位", "4": "4位",
    "It will take about {n} minutes.": "大约需要{n}分钟。",
    "The traffic is heavy right now.": "现在路上很堵。",
    "Shall we take the expressway? The toll is extra.": "要走高速公路吗？过路费需要另付。",
    "Yes, take the expressway.": "好的，走高速吧。", "No, take local roads.": "不用，走普通道路吧。",
    "Is it around here?": "是这附近吗？", "Yes, here.": "对，就是这里。", "Go a little further.": "再往前开一点。",
    "Turn left.": "请左转。", "Turn right.": "请右转。", "Go straight.": "请直走。",
    "Where should I stop?": "我在哪里停车？", "Right here.": "就在这里。",
    "At the main entrance.": "在正门口。", "A little further.": "再往前一点。", "Across the street.": "在马路对面。",
    "I can't stop here. I'll drop you off a little further ahead.": "这里不能停车，我在前面一点让您下车。",
    "Do you want me to wait? The meter keeps running while I wait.": "需要我等您吗？等候期间计价器会继续计费。",
    "The fare is {n} won.": "车费是{n}韩元。", "The fare is by the meter.": "按计价器收费。",
    "Both card and cash are okay.": "刷卡和现金都可以。", "T-money cards are accepted too.": "也可以用T-money交通卡。",
    "Some foreign cards may not work.": "部分外国银行卡可能无法使用。",
    "A late-night surcharge applies now.": "现在是深夜加价时段。",
    "The toll will be added to the fare.": "过路费会加在车费里。",
    "Do you need a receipt?": "需要收据吗？", "Please tap your card here.": "请在这里刷卡。",
    "Here is your change.": "这是找您的零钱。", "We have arrived.": "我们到了。",
    "I'll open the trunk for you.": "我帮您打开后备箱。",
    "Please check that you have all your belongings.": "请检查随身物品，不要落下东西。",
    "Please watch out for bikes and cars when you get out.": "下车时请注意后方的摩托车和汽车。",
    "Please get out on the right side.": "请从右侧车门下车。",
    "Have a nice trip! Thank you.": "祝您旅途愉快！谢谢。",
    "One moment, please.": "请稍等。",
    "I don't speak English well, so I'll use this screen.": "我中文不太好，所以用这个屏幕和您交流。",
    "Please choose your answer on the screen.": "请在屏幕上选择您的回答。",
    "Do you need a restroom?": "您需要去洗手间吗？",
    "Are you okay? Shall I take you to a hospital?": "您还好吗？要送您去医院吗？",
    "Shall I call the police?": "需要我帮您报警吗？", "Please don't eat in the taxi.": "请不要在车内吃东西。",
    "Stop here, please.": "请在这里停车。", "Please wait here.": "请在这里等我。",
    "Please drive slowly.": "请开慢一点。", "I'm in a hurry.": "我很赶时间。",
    "I'll pay by card.": "我用卡支付。", "I'll pay by cash.": "我用现金支付。", "Receipt, please.": "请给我收据。",
    "I need a restroom.": "我想去洗手间。", "It's too hot.": "太热了。", "It's too cold.": "太冷了。",
    "Please open the trunk.": "请打开后备箱。", "To the airport, please.": "请去机场。",
    "To my hotel, please.": "请去我的酒店。", "I don't understand.": "我不太明白。",
    "I feel sick.": "我身体不舒服。", "Thank you!": "谢谢！", "Type the address": "输入地址"
  }
};
// 화면 안내 글 (언어별)
const TALK_LG = {
  en: { flag: "🇬🇧", name: "English", ko: "영어", sp: "en-US", ask: "Please choose your answer.", gAsk: "Please choose what you want to say.",
    dTitle: "Please type your destination.", dSub: "(hotel, place name, or address)", dPh: "Hotel, place name, or address", search: "Search", dEmpty: "Please type a destination.",
    speak: "Passenger speaks", listen: "Listening… Please speak in English", noSp: "No speech heard. Please try again.", ans: "Your answer", wait: "Translating…", pax: "Passenger" },
  ja: { flag: "🇯🇵", name: "日本語", ko: "일본어", sp: "ja-JP", ask: "お答えを選んでください。", gAsk: "言いたいことを選んでください。",
    dTitle: "目的地を入力してください。", dSub: "（ホテル名・場所の名前・住所）", dPh: "ホテル名・場所・住所", search: "検索", dEmpty: "目的地を入力してください。",
    speak: "お客様が話す", listen: "聞いています… 日本語でどうぞ", noSp: "声が聞こえませんでした。もう一度どうぞ。", ans: "お答え", wait: "翻訳中…", pax: "お客様" },
  zh: { flag: "🇨🇳", name: "中文", ko: "중국어", sp: "zh-CN", ask: "请选择您的回答。", gAsk: "请选择您想说的话。",
    dTitle: "请输入您的目的地。", dSub: "（酒店、地名或地址）", dPh: "酒店、地名或地址", search: "搜索", dEmpty: "请输入目的地。",
    speak: "乘客说话", listen: "正在听… 请说中文", noSp: "没有听到声音，请再试一次。", ans: "您的回答", wait: "翻译中…", pax: "乘客" }
};

const Talk = (() => {
  let tab = "ride", root, lang = store.get("tm_talk_lang", "en");
  if (!TALK_LG[lang]) lang = "en";
  const L = () => TALK_LG[lang];
  const F = (en) => (lang === "en" ? en : (TALK_TR[lang] && TALK_TR[lang][en]) || en);   // 손님 언어로 바꾸기
  const el = (h) => { const d = document.createElement("div"); d.innerHTML = h; return d.firstElementChild; };
  function say(text, sp) {
    try {
      if (!("speechSynthesis" in window) || !text) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = sp; u.rate = sp === "ko-KR" ? 1 : 0.9;
      const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.replace("_", "-").startsWith(sp.slice(0, 2)));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  const sayFx = (t) => say(t, L().sp);
  function open() {
    if (!root) {
      root = el(`<section class="talk" id="talk" hidden><div class="tk-head"><h2>🌐 외국어 통역 카드</h2><button class="x" data-tk-close aria-label="닫기">✕</button></div>
        <div class="tk-langs" id="tkLangs"></div><div class="tk-tabs" id="tkTabs"></div><div class="tk-body" id="tkBody"></div><div class="tk-show" id="tkShow" hidden></div></section>`);
      document.body.appendChild(root);
      root.addEventListener("click", onClick);
      try { speechSynthesis.getVoices(); } catch (e) {}
    }
    root.hidden = false; document.body.classList.add("talk-open");
    renderAll();
  }
  function renderAll() { renderLangs(); renderTabs(); renderList(); }
  function close() { stopRec(); try { speechSynthesis.cancel(); } catch (e) {} root.hidden = true; $("#tkShow").hidden = true; document.body.classList.remove("talk-open"); }
  function renderLangs() {
    $("#tkLangs").innerHTML = `<span>손님 언어</span>` + Object.entries(TALK_LG).map(([k, v]) => `<button class="tk-lg ${k === lang ? "on" : ""}" data-tk-lang="${k}">${v.flag} ${v.name}</button>`).join("");
  }
  function renderTabs() {
    $("#tkTabs").innerHTML = `<button class="tk-tab voice ${tab === "voice" ? "on" : ""}" data-tk-tab="voice">🎤 말로 통역</button>` + TALK.map((g) => `<button class="tk-tab ${g.id === tab ? "on" : ""}" data-tk-tab="${g.id}">${g.name}</button>`).join("")
      + `<button class="tk-tab guest ${tab === "guest" ? "on" : ""}" data-tk-tab="guest">🙋 손님이 고르기</button>`;
  }
  function renderList() {
    const b = $("#tkBody");
    if (tab === "voice") { b.innerHTML = voiceHTML(); renderHist(); b.scrollTop = 0; return; }
    if (tab === "guest") {
      b.innerHTML = `<p class="tk-note">휴대폰을 손님께 건네 주세요. 손님이 누르면 <b>한국어로 크게</b> 보이고 소리도 나와요.</p>
        <div class="tk-ask">${esc(L().gAsk)} 👇</div>
        <div class="tk-grid">${TALK_GUEST.map((r, i) => `<button class="tk-g" data-tk-guest="${i}"><b>${esc(F(r[0]))}</b><small>${esc(r[1])}</small></button>`).join("")}</div>`;
    } else {
      const g = TALK.find((x) => x.id === tab);
      b.innerHTML = `<p class="tk-note">한국어 문장을 누르면 <b>${L().ko} 글씨가 크게</b> 뜨고 <b>${L().ko}로 읽어</b> 줘요. 화면을 손님께 보여 주세요.</p>`
        + g.list.map((p, i) => `<button class="tk-p" data-tk-p="${i}"><b>${esc(p[0])}</b><small>${esc(F(p[1]).replace("{n}", "○"))}</small></button>`).join("");
    }
    b.scrollTop = 0;
  }
  // 기사님 문장 보여주기
  function showPhrase(p, n) {
    if (p[3] && n == null) { askNumber(p); return; }
    let fx = F(p[1]);
    if (n != null) fx = fx.replace("{n}", p[3] === "won" ? Number(n).toLocaleString("en-US") : n);
    const ko = n != null ? p[0].replace("○", p[3] === "won" ? Number(n).toLocaleString("ko-KR") : n) : p[0];
    const rep = p[2] === "dest" ? [["Type the address", "주소 입력", "dest"]] : (p[2] || []);
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-big en" data-tk-say="fx">${esc(fx)}</div><div class="tk-ko">🇰🇷 ${esc(ko)}</div>
      ${rep.length ? `<div class="tk-ask">👇 ${esc(L().ask)}</div><div class="tk-grid">${rep.map((r, i) => `<button class="tk-g" data-tk-rep="${i}"><b>${esc(F(r[0]))}</b><small>${esc(r[1])}</small></button>`).join("")}</div>` : ""}
      ${p[2] === "dest" ? destForm() : ""}
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 목록</button><button class="btn" data-tk-say="fx">🔊 다시 듣기</button></div>`;
    s.hidden = false; s.scrollTop = 0; s._rep = rep; s._fx = fx; s._sp = null;
    sayFx(fx);
    if (p[2] === "dest") setTimeout(() => { const i = $("#tkDest"); if (i) i.focus(); }, 300);
  }
  // 손님 답 보여주기 (기사님용 한국어)
  function showReply(r) {
    if (r[2] === "dest") { showDest(); return; }
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-who">🙋 손님이 고른 말</div><div class="tk-big ko" data-tk-say="ko">${esc(r[1])}</div><div class="tk-ko en">${L().flag} ${esc(F(r[0]))}</div>
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 목록</button><button class="btn" data-tk-say="ko">🔊 다시 듣기</button></div>`;
    s.hidden = false; s.scrollTop = 0; s._ko = r[1];
    say(r[1], "ko-KR");
  }
  function destForm() {
    return `<form class="tk-dest" id="tkDestForm"><input id="tkDest" type="search" placeholder="${esc(L().dPh)}" autocomplete="off" enterkeyhint="search"><button class="btn" type="submit">${esc(L().search)} 검색</button></form>
      <p class="tk-note">예: Lotte Hotel Seoul · Gyeongbokgung · 판교역 · 서울 중구 세종대로 110</p>`;
  }
  function showDest() {
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-big en">${esc(L().dTitle)}<br><small>${esc(L().dSub)}</small></div><div class="tk-ko">🇰🇷 목적지를 입력해 주세요.</div>${destForm()}
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 목록</button></div>`;
    s.hidden = false; s._fx = L().dTitle; s._sp = null;
    sayFx(s._fx);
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
    const lb = t.closest("[data-tk-lang]");
    if (lb) { stopRec(); lang = lb.dataset.tkLang; store.set("tm_talk_lang", lang); $("#tkShow").hidden = true; renderAll(); toast(`손님 언어: ${L().flag} ${L().ko}`); return; }
    const tb = t.closest("[data-tk-tab]"); if (tb) { stopRec(); tab = tb.dataset.tkTab; $("#tkShow").hidden = true; renderTabs(); renderList(); return; }
    if (t.closest("[data-tk-back]")) { stopRec(); try { speechSynthesis.cancel(); } catch (e) {} $("#tkShow").hidden = true; return; }
    const s = $("#tkShow");
    const sy = t.closest("[data-tk-say]"); if (sy) { if (sy.dataset.tkSay === "fx") say(s._fx, s._sp || L().sp); else say(s._ko, "ko-KR"); return; }
    const pb = t.closest("[data-tk-p]"); if (pb) { showPhrase(TALK.find((x) => x.id === tab).list[+pb.dataset.tkP]); return; }
    const gb = t.closest("[data-tk-guest]"); if (gb) { showReply(TALK_GUEST[+gb.dataset.tkGuest]); return; }
    const rb = t.closest("[data-tk-rep]"); if (rb) { showReply(s._rep[+rb.dataset.tkRep]); return; }
    const nb = t.closest("[data-tk-n]"); if (nb) { showPhrase(s._p, nb.dataset.tkN); return; }
    const vb = t.closest("[data-vc]"); if (vb) { listen(vb.dataset.vc); return; }
    if (t.closest("[data-vc-stop]")) { stopRec(); return; }
    const hb = t.closest("[data-vc-h]"); if (hb) { const h = hist[+hb.dataset.vcH]; if (h) showResult(h.from, h.q, h.t, false, h.lg || "en"); return; }
    if (t.closest("[data-vc-clr]")) { hist = []; store.set("tm_talk_hist", hist); renderHist(); return; }
  }

  /* ---------- 🎤 말로 통역 (음성 인식 → 중간 서버 AI 번역 → 큰 글씨 + 음성) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recFrom = null, hist = store.get("tm_talk_hist", []);
  function voiceHTML() {
    return `<p class="tk-note">버튼을 누르고 말하면 번역해서 <b>크게 보여 주고 읽어</b> 줘요. 말이 끝나면 자동으로 번역해요. 지금 손님 언어: <b>${L().flag} ${L().ko}</b></p>
      ${SR ? "" : `<p class="tk-warn">⚠️ 이 휴대폰(브라우저)에서는 음성 인식이 안 돼요. 아래 칸에 글로 써 주세요. (안드로이드 크롬 추천)</p>`}
      <div class="vc-btns"><button class="vc ko" data-vc="ko"><i>🎤</i><b>기사님 말하기</b><small>한국어 → ${L().name}</small></button>
        <button class="vc en" data-vc="fx"><i>🎤</i><b>${esc(L().speak)}</b><small>${L().name} → 한국어</small></button></div>
      <div class="vc-live" id="vcLive" hidden></div>
      <form class="tk-dest" id="vcForm"><select id="vcLang" aria-label="번역 방향"><option value="ko">한→${L().flag}</option><option value="fx">${L().flag}→한</option></select>
        <input id="vcInp" type="text" placeholder="글로 써도 돼요 / Type here" autocomplete="off" enterkeyhint="send"><button class="btn" type="submit">번역</button></form>
      <div class="tk-sec">🕘 최근 대화 <small>(누르면 다시 보기 · 번역 횟수 안 씀)</small></div><div id="vcHist"></div>`;
  }
  function renderHist() {
    const h = $("#vcHist"); if (!h) return;
    h.innerHTML = hist.length ? hist.map((x, i) => `<button class="tk-p vh ${x.from === "ko" ? "ko" : "en"}" data-vc-h="${i}"><b>${esc(x.t)}</b><small>${x.from === "ko" ? "🚕 기사님" : "🙋 손님 " + ((TALK_LG[x.lg || "en"] || {}).flag || "")} · ${esc(x.q)}</small></button>`).join("")
      + `<button class="btn ghost small" data-vc-clr style="margin-top:4px">최근 대화 지우기</button>` : `<p class="tk-note">아직 대화가 없어요.</p>`;
  }
  function live(html) { const l = $("#tkShow").hidden ? $("#vcLive") : $("#vcLive2"); if (!l) return; l.hidden = !html; l.innerHTML = html || ""; }
  function stopRec() { const r = rec; rec = null; try { if (r) r.abort(); } catch (e) {} live(""); }
  // who: "ko"(기사님) 또는 "fx"(손님)
  function listen(who) {
    if (!SR) { toast("음성 인식이 안 되는 브라우저예요. 글로 써 주세요."); const i = $("#vcInp"); if (i) i.focus(); return; }
    if (rec) { const same = recFrom === who; try { rec.stop(); } catch (e) {} if (same) return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    const r = new SR(); rec = r; recFrom = who;
    r.lang = who === "ko" ? "ko-KR" : L().sp; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let fin = "", tmp = "";
    const msg = who === "ko" ? "🎙️ 듣고 있어요… 한국어로 말씀하세요" : "🎙️ " + L().listen;
    const paint = () => live(`<div class="vc-on ${who === "ko" ? "ko" : "en"}"><b>${esc(msg)}</b><p>${esc(fin + tmp) || "…"}</p><button class="btn ghost small" data-vc-stop>그만 듣기</button></div>`);
    paint();
    r.onresult = (e) => { tmp = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript; else tmp += x[0].transcript; } paint(); };
    r.onerror = (e) => {
      const m = { "not-allowed": "마이크 권한을 허용해 주세요. (주소창 왼쪽 자물쇠 → 권한 → 마이크)", "service-not-allowed": "마이크 권한을 허용해 주세요.", "no-speech": who === "ko" ? "말소리가 안 들렸어요. 다시 눌러 말해 주세요." : L().noSp, "network": "음성 인식에 인터넷이 필요해요.", "audio-capture": "마이크를 찾을 수 없어요.", "language-not-supported": `이 휴대폰은 ${L().ko} 음성 인식을 지원하지 않아요. 글로 써 주세요.` }[e.error];
      if (m) toast(m, 3500);
    };
    r.onend = () => {
      if (rec !== r) return;
      rec = null; live("");
      const q = (fin || tmp).trim();
      if (q) translate(who === "ko" ? "ko" : lang, q);
    };
    try { r.start(); } catch (e) { rec = null; live(""); toast("음성 인식을 시작하지 못했어요. 다시 눌러 주세요."); }
  }
  // from: "ko" 또는 손님 언어(en·ja·zh)
  async function translate(from, q) {
    if (typeof CONFIG === "undefined" || !CONFIG.ROUTE_API) { toast("중간 서버 주소가 없어요."); return; }
    const lg = lang, to = from === "ko" ? lg : "ko";
    const s = $("#tkShow");
    s.innerHTML = `<div class="tk-who">${from === "ko" ? "🚕 기사님 말" : "🙋 손님 말 (" + esc(TALK_LG[lg].pax) + ")"}</div><div class="tk-ko" style="text-align:left">${esc(q)}</div><div class="tk-wait">⏳ 번역 중… <small>${esc(TALK_LG[lg].wait)}</small></div>`;
    s.hidden = false;
    let j = null;
    try {
      Usage.add("ai"); Usage.add("cf");
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
      const r = await fetch(`${CONFIG.ROUTE_API}tr?from=${from}&to=${to}&q=${encodeURIComponent(q.slice(0, 300))}`, { signal: ctl.signal }); clearTimeout(tm);
      j = await r.json();
    } catch (e) { j = { ok: false, err: navigator.onLine === false ? "offline" : "net" }; }
    if (!j || !j.ok) {
      const m = { noai: "Cloudflare 중간 서버에 <b>AI 연결(바인딩)</b>이 아직 안 되어 있어요. 설명대로 연결해 주세요.", limit: "오늘 무료 번역 한도를 다 썼어요. <b>오전 9시</b>에 다시 돼요. 💬 문장 카드는 계속 쓸 수 있어요.", offline: "인터넷이 끊겼어요. 💬 문장 카드는 인터넷 없이도 돼요.", bad: "문장이 너무 길어요. 짧게 나눠서 말해 주세요." }[j && j.err] || "번역하지 못했어요. 잠시 뒤 다시 해 주세요. (중간 서버 코드가 최신인지 확인)";
      s.innerHTML = `<div class="tk-who">⚠️ 번역 실패</div><div class="tk-ko" style="text-align:left">${esc(q)}</div><p class="tk-warn">${m}</p><div class="tk-btns"><button class="btn ghost" data-tk-back>← 돌아가기</button></div>`;
      return;
    }
    hist.unshift({ from: from === "ko" ? "ko" : "fx", lg, q, t: j.text, at: Date.now() }); hist = hist.slice(0, 30); store.set("tm_talk_hist", hist);
    renderHist();
    showResult(from === "ko" ? "ko" : "fx", q, j.text, true, lg);
  }
  function showResult(from, q, t, speak, lg) {
    const s = $("#tkShow"), ko = from === "ko", X = TALK_LG[lg] || TALK_LG.en;
    s.innerHTML = `<div class="tk-who">${ko ? "🚕 기사님 → 🙋 손님 " + X.flag : "🙋 " + esc(X.pax) + " " + X.flag + " → 🚕 기사님"}</div>
      <div class="tk-big ${ko ? "en" : "ko"}" data-tk-say="${ko ? "fx" : "ko"}">${esc(t)}</div>
      <div class="tk-ko">${ko ? "🇰🇷" : X.flag} ${esc(q)}</div>
      <div class="vc-live" id="vcLive2" hidden></div>
      ${lg === lang ? `<div class="vc-btns">${ko ? `<button class="vc en" data-vc="fx"><i>🎤</i><b>${esc(X.ans)}</b><small>손님 대답 듣기</small></button>` : `<button class="vc ko" data-vc="ko"><i>🎤</i><b>기사님 대답</b><small>한국어로 말하기</small></button>`}</div>` : ""}
      <div class="tk-btns"><button class="btn ghost" data-tk-back>← 돌아가기</button><button class="btn" data-tk-say="${ko ? "fx" : "ko"}">🔊 다시 듣기</button></div>
      <p class="tk-note" style="margin-top:12px">ℹ️ AI 번역이라 가끔 어색할 수 있어요. 요금·시간처럼 중요한 숫자는 💬 문장 카드로 한 번 더 확인하세요.</p>`;
    s.hidden = false; s.scrollTop = 0;
    if (ko) { s._fx = t; s._sp = X.sp; } else s._ko = t;
    if (speak) say(t, ko ? X.sp : "ko-KR");
  }

  document.addEventListener("submit", (e) => {
    if (e.target.id === "vcForm") {
      e.preventDefault(); const q = $("#vcInp").value.trim();
      if (!q) { toast("번역할 말을 써 주세요."); return; }
      $("#vcInp").value = ""; translate($("#vcLang").value === "ko" ? "ko" : lang, q);
    }
    if (e.target.id === "tkNumForm") {
      e.preventDefault(); const v = parseInt($("#tkNum").value, 10);
      if (v > 0) showPhrase($("#tkShow")._p, v); else toast("숫자를 입력해 주세요.");
    }
    if (e.target.id === "tkDestForm") {
      e.preventDefault(); const q = $("#tkDest").value.trim();
      if (!q) { toast(L().dEmpty + " 목적지를 입력해 주세요."); return; }
      close(); openGo(); $("#goInp").value = q; goSearch(q);
    }
  });
  return { open, close, say };
})();

$("#talkBtn").addEventListener("click", () => Talk.open());
