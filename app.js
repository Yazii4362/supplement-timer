/* 영양제타임 · 상극 조합 + 복용 시간표 */
(function () {
  "use strict";

  var SLOTS = [
    { key: "empty", label: "기상 직후 · 공복", offset: 0 },
    { key: "breakfast", label: "아침 식후", offset: 1.5 },
    { key: "lunch", label: "점심 식후", offset: 5 },
    { key: "dinner", label: "저녁 식후", offset: 11.5 },
    { key: "bed", label: "취침 전", offset: 16.5 }
  ];

  var SUPPS = {
    iron: { name: "철분", emoji: "🩸", prefs: ["empty", "lunch"], why: "공복 흡수가 좋지만 위장이 예민하면 식후로", note: "비타민C와 함께 먹으면 흡수에 도움이 됩니다." },
    calcium: { name: "칼슘", emoji: "🦴", prefs: ["dinner", "breakfast"], why: "한 번에 500mg 넘지 않게 나눠 식후에" },
    magnesium: { name: "마그네슘", emoji: "🌙", prefs: ["bed", "dinner"], why: "신경·근육 이완을 위해 취침 전" },
    zinc: { name: "아연", emoji: "🛡️", prefs: ["bed", "empty"], why: "공복 또는 취침 전, 철분·칼슘과 떨어뜨려" },
    vitd: { name: "비타민D", emoji: "☀️", prefs: ["breakfast", "dinner"], why: "지방이 있는 식사와 함께 흡수↑" },
    omega3: { name: "오메가3", emoji: "🐟", prefs: ["breakfast", "dinner"], why: "식후에 먹어야 트림·위 불편이 적음" },
    probiotic: { name: "유산균", emoji: "🦠", prefs: ["empty", "bed"], why: "위산이 적은 공복·취침 전에 생존율↑", note: "뜨거운 물과 함께 먹지 마세요." },
    vitb: { name: "비타민B", emoji: "⚡", prefs: ["breakfast", "lunch"], why: "에너지 대사 관여, 늦은 시간엔 피하기" },
    vitc: { name: "비타민C", emoji: "🍊", prefs: ["breakfast", "lunch"], why: "식후 복용이 위 부담이 적음" },
    folate: { name: "엽산", emoji: "🌱", prefs: ["breakfast", "empty"], why: "아침에 규칙적으로" },
    caffeine: { name: "카페인", emoji: "☕", prefs: ["empty", "breakfast"], why: "취침 최소 8시간 전까지" }
  };

  // 서로 흡수를 방해해 시간을 띄워야 하는 조합
  var CONFLICTS = [
    { a: "iron", b: "calcium", level: "warn", title: "철분 + 칼슘", text: "칼슘이 철분 흡수를 경쟁적으로 방해합니다. 최소 2시간, 가능하면 4시간 이상 간격을 두세요." },
    { a: "iron", b: "zinc", level: "warn", title: "철분 + 아연", text: "같은 수송체를 두고 경쟁해 흡수율이 함께 떨어집니다. 2시간 이상 떨어뜨려 복용하세요." },
    { a: "iron", b: "caffeine", level: "warn", title: "철분 + 카페인", text: "커피·차의 탄닌이 철분과 결합해 흡수를 크게 낮춥니다. 철분은 카페인 1~2시간 뒤에 드세요." },
    { a: "calcium", b: "zinc", level: "warn", title: "칼슘 + 아연", text: "고용량 칼슘이 아연 흡수를 감소시킵니다. 다른 구간에 나눠 드세요." },
    { a: "calcium", b: "magnesium", level: "warn", title: "칼슘 + 마그네슘", text: "고용량을 함께 먹으면 흡수가 서로 방해됩니다. 칼슘은 낮, 마그네슘은 밤으로 나누면 좋습니다." },
    { a: "iron", b: "vitd", level: "info", title: "철분 + 비타민D", text: "함께 먹어도 되지만, 비타민D는 지방이 있는 식사와 함께 먹는 편이 흡수에 좋습니다." },
    { a: "calcium", b: "vitd", level: "good", title: "칼슘 + 비타민D", text: "좋은 조합입니다. 비타민D가 칼슘 흡수를 돕습니다." },
    { a: "vitc", b: "iron", level: "good", title: "비타민C + 철분", text: "좋은 조합입니다. 비타민C가 철분 흡수를 돕습니다." },
    { a: "vitd", b: "omega3", level: "good", title: "비타민D + 오메가3", text: "지용성끼리 식후에 함께 먹기 좋은 조합입니다." },
    { a: "omega3", b: "magnesium", level: "info", title: "오메가3 + 마그네슘", text: "함께 먹어도 되지만 오메가3는 식후, 마그네슘은 취침 전이 각각 흡수에 유리합니다." }
  ];

  var state = { selected: ["vitd", "omega3", "probiotic", "magnesium", "calcium"] };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ".";
  }

  function timePlus(hhmm, hours) {
    var p = hhmm.split(":").map(Number);
    var total = p[0] * 60 + p[1] + Math.round(hours * 60);
    total = ((total % 1440) + 1440) % 1440;
    var h = Math.floor(total / 60), m = total % 60;
    var ampm = h < 12 ? "오전" : "오후";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return ampm + " " + h12 + ":" + String(m).padStart(2, "0");
  }

  function assign(items) {
    var placed = {};   // slotKey -> [keys]
    var where = {};    // key -> slotKey
    SLOTS.forEach(function (s) { placed[s.key] = []; });

    function conflictsWith(slotKey, key) {
      return placed[slotKey].some(function (other) {
        return CONFLICTS.some(function (c) {
          return ((c.a === key && c.b === other) || (c.b === key && c.a === other)) && c.level !== "good" && c.level !== "info";
        });
      });
    }

    // 제약이 많은 성분(선호 구간이 좁은)부터 배치
    var order = items.slice().sort(function (a, b) { return SUPPS[a].prefs.length - SUPPS[b].prefs.length; });
    order.forEach(function (key) {
      var prefs = SUPPS[key].prefs;
      var target = prefs.find(function (s) { return !conflictsWith(s, key); });
      if (!target) target = prefs[0];
      placed[target].push(key);
      where[key] = target;
    });
    return { placed: placed, where: where };
  }

  function render() {
    var selected = state.selected;
    $("#countLabel").textContent = "(" + selected.length + "개 선택)";
    $("#resPill").className = "pill pill--rx";
    $("#resPill").textContent = selected.length + "개 성분";

    if (!selected.length) {
      $("#resTitle").textContent = "오늘의 복용 시간표";
      $("#resBody").innerHTML = '<p class="result__sub">먹고 있는 영양제를 하나 이상 선택해 주세요.</p>';
      $("#resDo").innerHTML = "";
      $("#resNote").innerHTML = "";
      $("#resFoot").textContent = "";
      return;
    }

    var res = assign(selected);
    var wake = $("#wake").value || "07:00";

    // 시간표
    var used = SLOTS.filter(function (slot) { return res.placed[slot.key].length; });
    var table = used.map(function (slot, i) {
      var keys = res.placed[slot.key];
      return '<li><span class="rows__label"><i>' + (i + 1) + "</i>" + slot.label + "</span>" +
        '<span class="rows__value"><span style="color:var(--muted);font-weight:600">' + timePlus(wake, slot.offset) + "</span><br>" +
        keys.map(function (k) { return SUPPS[k].emoji + " " + SUPPS[k].name; }).join("<br>") + "</span></li>";
    }).join("");

    // 충돌/꿀조합
    var found = CONFLICTS.filter(function (c) {
      return selected.indexOf(c.a) !== -1 && selected.indexOf(c.b) !== -1;
    }).sort(function (a, b) {
      var rank = { warn: 0, info: 1, good: 2 };
      return rank[a.level] - rank[b.level];
    });

    var warnCount = found.filter(function (c) { return c.level === "warn"; }).length;

    var conflictHtml = found.length
      ? found.map(function (c) {
          var cls = c.level === "warn" ? "pill--warn" : c.level === "good" ? "pill--ok" : "pill--brand";
          var label = c.level === "warn" ? "간격 필요" : c.level === "good" ? "좋은 조합" : "참고";
          return '<div class="box' + (c.level === "warn" ? " box--warn" : c.level === "good" ? " box--ok" : "") + '">' +
            '<span class="pill ' + cls + '">' + label + "</span> <strong>" + c.title + "</strong><br>" + c.text + "</div>";
        }).join("")
      : '<div class="box box--ok"><strong>겹치는 상극 조합이 없습니다.</strong> 선택한 성분끼리는 시간을 크게 띄우지 않아도 됩니다.</div>';

    $("#resTitle").textContent = "오늘의 복용 시간표";
    $("#resMeta").textContent = "발행 " + todayLabel() + " · 기상 " + wake + " · " + selected.length + "개 성분";
    $("#resBody").innerHTML =
      '<div class="result__big">' + selected.length + "<small>개 성분</small></div>" +
      '<p class="result__sub">' + (warnCount ? "간격이 필요한 조합 " + warnCount + "개를 다른 구간으로 나눠 배치했습니다." : "상극 조합 없이 한 번에 정리했습니다.") + "</p>" +
      '<ul class="rows">' + table + "</ul>" +
      '<div class="divider" style="margin:18px 0 10px"></div>' +
      '<h3 style="font-size:13px;font-weight:850;margin:0 0 2px;color:#15803D;letter-spacing:-.01em">조합 점검</h3>' +
      conflictHtml;

    var doItems = [];
    doItems.push("<li>기상 직후 공복은 <b>" + timePlus(wake, 0) + "</b>, 취침 전은 <b>" + timePlus(wake, 16.5) + "</b>로 기억하세요</li>");
    found.filter(function (c) { return c.level === "warn"; }).slice(0, 3).forEach(function (c) {
      doItems.push("<li><b>" + c.title + "</b>은 서로 다른 구간에 넣었어요 — 최소 2시간 간격</li>");
    });
    if (selected.indexOf("iron") !== -1) {
      doItems.push("<li>속이 쓰리면 철분은 <em>식후 30분</em>으로 옮겨도 됩니다</li>");
    }
    doItems.push("<li>구간 시각을 휴대폰 <b>알람</b>으로 맞춰 두고, 요일별 약통에 나눠 담으세요</li>");
    $("#resDo").innerHTML = doItems.join("");

    $("#resNote").innerHTML = "<b>성분별 원칙</b> — " + selected.map(function (k) {
      return SUPPS[k].emoji + " <b>" + SUPPS[k].name + "</b> · " + SUPPS[k].why;
    }).join("<br>");

    $("#resFoot").innerHTML = "기상 " + wake + " · 취침 " + ($("#sleep").value || "23:30") + " 기준<br>일반적인 성인 기준의 참고 시간표입니다. 처방약 복용 중이면 약사와 상담하세요.";
  }

  function toggle(key) {
    var i = state.selected.indexOf(key);
    if (i === -1) state.selected.push(key);
    else state.selected.splice(i, 1);
    $$("#suppChips .chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(state.selected.indexOf(b.getAttribute("data-supp")) !== -1));
    });
    render();
  }

  function init() {
    $$("#suppChips .chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(state.selected.indexOf(b.getAttribute("data-supp")) !== -1));
      b.addEventListener("click", function () { toggle(b.getAttribute("data-supp")); });
    });
    $("#wake").addEventListener("change", render);
    $("#wake").addEventListener("input", render);
    $("#sleep").addEventListener("change", render);
    $("#suppForm").addEventListener("submit", function (e) {
      e.preventDefault();
      render();
      $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
