(function () {
  const regionByCurrency = {
    UZS: "UZ",
    AED: "AE",
    AFN: "AF",
    AMD: "AM",
    ARS: "AR",
    AUD: "AU",
    AZN: "AZ",
    BDT: "BD",
    BGN: "BG",
    BHD: "BH",
    BND: "BN",
    BRL: "BR",
    BYN: "BY",
    CAD: "CA",
    CHF: "CH",
    CNY: "CN",
    CUP: "CU",
    CZK: "CZ",
    DKK: "DK",
    DZD: "DZ",
    EGP: "EG",
    EUR: "EU",
    GBP: "GB",
    GEL: "GE",
    HKD: "HK",
    HUF: "HU",
    IDR: "ID",
    ILS: "IL",
    INR: "IN",
    IQD: "IQ",
    IRR: "IR",
    ISK: "IS",
    JOD: "JO",
    JPY: "JP",
    KGS: "KG",
    KHR: "KH",
    KRW: "KR",
    KWD: "KW",
    KZT: "KZ",
    LAK: "LA",
    LBP: "LB",
    LYD: "LY",
    MAD: "MA",
    MDL: "MD",
    MMK: "MM",
    MNT: "MN",
    MXN: "MX",
    MYR: "MY",
    NOK: "NO",
    NZD: "NZ",
    OMR: "OM",
    PHP: "PH",
    PKR: "PK",
    PLN: "PL",
    QAR: "QA",
    RON: "RO",
    RSD: "RS",
    RUB: "RU",
    SAR: "SA",
    SDG: "SD",
    SEK: "SE",
    SGD: "SG",
    SYP: "SY",
    THB: "TH",
    TJS: "TJ",
    TMT: "TM",
    TND: "TN",
    TRY: "TR",
    UAH: "UA",
    USD: "US",
    UYU: "UY",
    VES: "VE",
    VND: "VN",
    YER: "YE",
    ZAR: "ZA"
  };

  const style = document.createElement("style");
  style.textContent = `
    .currency-flag.currency-flag-image {
      display: block !important;
      object-fit: cover !important;
      background: var(--surface-soft);
      font-size: 0 !important;
      line-height: 0 !important;
    }
  `;
  document.head.appendChild(style);

  function makeFallback(code) {
    const fallback = document.createElement("span");
    fallback.className = "currency-flag-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = code || "";
    return fallback;
  }

  function makeFlagImage(code, region) {
    const img = document.createElement("img");
    img.className = "currency-flag currency-flag-image";
    img.dataset.flagFixed = "1";
    img.setAttribute("aria-hidden", "true");
    img.alt = "";
    img.decoding = "async";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.src = `https://flagcdn.com/w40/${region.toLowerCase()}.png`;
    img.onerror = function () {
      if (img.parentNode) {
        img.parentNode.replaceChild(makeFallback(code), img);
      }
    };
    return img;
  }

  function upgradeFlagNode(node) {
    if (!(node instanceof Element)) return;
    if (node.dataset.flagFixed === "1") return;

    const option = node.closest(".currency-option");
    if (!option) return;

    const code = option.querySelector("strong")?.textContent?.trim();
    if (!code) return;

    const region = regionByCurrency[code];
    if (!region) return;

    node.replaceWith(makeFlagImage(code, region));
  }

  function scan(root) {
    root.querySelectorAll(".currency-option .currency-flag").forEach(upgradeFlagNode);
  }

  let rafId = 0;
  function scheduleScan() {
    if (rafId) return;
    rafId = window.requestAnimationFrame(function () {
      rafId = 0;
      scan(document);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleScan, { once: true });
  } else {
    scheduleScan();
  }

  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
