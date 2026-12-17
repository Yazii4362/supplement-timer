/* ==========================================================================
   광고 설정 · 이 파일의 값만 채우면 광고가 바로 붙습니다.
   --------------------------------------------------------------------------
   1) Google AdSense
      - 애드센스 콘솔 > 광고 > 광고 단위별 > 디스플레이 광고에서 단위를 만들고
        data-ad-slot 에 해당하는 "슬롯 ID"(숫자 10자리)를 아래에 넣습니다.
      - 사이트(client) ID는 이미 연결되어 있습니다.
   2) 카카오 애드핏 (심사 대기 중)
      - 승인 후 매체 등록에서 받은 광고 단위 ID(DAN-xxxx)를 adfit.units 에 넣습니다.
   ========================================================================== */
window.LIFE_AD_CONFIG = {
  enabled: true,
  adsense: {
    client: "ca-pub-3376087818534224",
    slots: {
      top: "",     /* 목차 아래 (상단) */
      result: "",  /* 계산 결과 아래 */
      guide: ""    /* 가이드 본문 중간 */
    }
  },
  adfit: {
    script: "//t1.daumcdn.net/kas/static/ba.min.js",
    units: { top: "", result: "", guide: "" }
  }
};

(function () {
  var cfg = window.LIFE_AD_CONFIG || {};
  var preview = /(^|[?&])ads=preview/.test(location.search);
  var slots = [].slice.call(document.querySelectorAll(".ad-slot"));
  if (!cfg.enabled || (!slots.length)) return;

  function placeholder(el) {
    el.classList.add("is-on");
    el.setAttribute("data-ad-state", "reserved");
  }

  function fillAdsense(el, slotId) {
    var ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.style.width = "100%";
    ins.setAttribute("data-ad-client", cfg.adsense.client);
    ins.setAttribute("data-ad-slot", slotId);
    ins.setAttribute("data-ad-format", "auto");
    ins.setAttribute("data-full-width-responsive", "true");
    el.appendChild(ins);
    el.classList.add("is-on", "is-filled");
    el.setAttribute("data-ad-state", "adsense");
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  }

  function fillAdfit(el, unit) {
    var box = document.createElement("div");
    box.className = "kakao_ad_area";
    box.style.display = "none";
    box.setAttribute("data-ad-unit", unit);
    box.setAttribute("data-ad-width", "320");
    box.setAttribute("data-ad-height", "100");
    el.appendChild(box);
    if (!document.querySelector('script[src*="ba.min.js"]')) {
      var s = document.createElement("script");
      s.src = cfg.adfit.script;
      s.async = true;
      document.head.appendChild(s);
    }
    el.classList.add("is-on", "is-filled");
    el.setAttribute("data-ad-state", "adfit");
  }

  slots.forEach(function (el) {
    var key = el.getAttribute("data-slot") || "top";
    var aSlot = (cfg.adsense.slots || {})[key];
    var aUnit = (cfg.adfit.units || {})[key];
    if (aSlot) { fillAdsense(el, aSlot); return; }
    if (aUnit) { fillAdfit(el, aUnit); return; }
    if (preview) { placeholder(el); }
  });
})();
