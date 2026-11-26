(async function () {
  if (!location.href.startsWith("http")) return;

  const host = location.hostname.toLowerCase();

  // Web apps & AI tools jahan modals/popups kabhi block nahi hone chahiye
  const APP_WHITELIST = [
    "localhost",
    "127.0.0.1",
    "web.whatsapp.com",
    "gemini.google.com",
    "chatgpt.com",
    "chat.openai.com",
    "claude.ai",
    "perplexity.ai",
    "deepseek.com",
    "copilot.microsoft.com",
    "poe.com",
    "github.com",
    "stackoverflow.com",
    "wikipedia.org",
    "mail.google.com",
    "docs.google.com",
    "drive.google.com",
    "meet.google.com",
    "myaccount.google.com",
    "discord.com",
    "web.telegram.org",
    "notion.so",
    "figma.com",
    "canva.com"
  ];
  const isWhitelisted = APP_WHITELIST.some(
    (d) => host === d || host.endsWith("." + d)
  );

  const VIDEO_SITES = [
    "youtube.com",
    "netflix.com",
    "primevideo.com",
    "hotstar.com",
    "vimeo.com",
    "twitch.tv"
  ];
  const isVideoSite = VIDEO_SITES.some(
    (d) => host === d || host.endsWith("." + d)
  );

  const settings = await chrome.storage.local.get([
    "adBlock",
    "adultScamBlock",
    "blockFloating",
    "hardwareLock",
    "privacyShield"
  ]);

  const config = {
    adBlock: settings.adBlock !== false,
    adultScamBlock: settings.adultScamBlock !== false,
    blockFloating: settings.blockFloating !== false,
    hardwareLock: settings.hardwareLock !== false,
    privacyShield: settings.privacyShield !== false
  };

  // ==========================================
  // 1. ADULT & MIRROR SITE KILLER
  // ==========================================
  const ADULT_TITLE_REGEX = /\b(porn|pornhub|xxx|xvideos|xhamster|xnxx|brazzers|redtube|youporn|spankbang|chaturbate|stripchat|faphouse|live\s*sex|nude\s*chat|sex\s*videos?|porn\s*videos?|adult\s*videos?|kamababa|hentai|pornstars?)\b/i;

  const ADULT_PAGE_SIGNALS = [
    /\bporn\s*videos?\b/i,
    /\bxxx\s*videos?\b/i,
    /\bfree\s*porn\b/i,
    /\bpornstars?\b/i,
    /\blive\s*sex\b/i,
    /\bnude\s*chat\b/i,
    /\bsex\s*videos?\b/i,
    /\bxhamster\b/i,
    /\bxvideos\b/i,
    /\bfaphouse\b/i,
    /\bcamgirls?\b/i,
    /\bdesisex\b/i
  ];

  let tabKilled = false;

  function killBadPageNow(reasonText = "Blocked by GhostShield") {
    if (tabKilled) return;
    tabKilled = true;
    try {
      document.documentElement.innerHTML =
        `<body style="background:#0f172a;color:#f8fafc;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;margin:0;"><h2>🛡️ ${reasonText}</h2></body>`;
    } catch (e) {}
    chrome.runtime.sendMessage({ type: "KILL_THIS_TAB" }).catch(() => {});
  }

  function scanForAdultSite() {
    if (!config.adultScamBlock || isWhitelisted || tabKilled) return;

    const metaRating = document.querySelector('meta[name="rating" i], meta[name="RATING"]');
    if (metaRating) {
      const content = (metaRating.getAttribute("content") || "").toLowerCase();
      if (content.includes("rta-5042") || content.includes("adult") || content.includes("mature")) {
        killBadPageNow("Adult Content Blocked by GhostShield");
        return;
      }
    }

    if (document.title && ADULT_TITLE_REGEX.test(document.title)) {
      killBadPageNow("Adult Content Blocked by GhostShield");
      return;
    }

    const metaDesc = document.querySelector('meta[name="description" i]')?.getAttribute("content") || "";
    const sampleText = (metaDesc + " " + (document.body ? document.body.innerText.slice(0, 3000) : "")).trim();
    if (sampleText) {
      let matches = 0;
      for (const regex of ADULT_PAGE_SIGNALS) {
        if (regex.test(sampleText)) {
          matches++;
          if (matches >= 2) {
            killBadPageNow("Adult Content Blocked by GhostShield");
            return;
          }
        }
      }
    }
  }

  // ==========================================
  // 2. AD CLEANER + TOGGLEABLE FLOATING/POPUP CLEANER
  // ==========================================
  const AD_SELECTORS = [
    "ins.adsbygoogle",
    "iframe[src*='doubleclick']",
    "iframe[src*='googlesyndication']",
    "iframe[src*='adsterra']",
    "iframe[src*='taboola']",
    "iframe[src*='outbrain']",
    "iframe[src*='snigel']",
    "iframe[src*='primis']",
    "iframe[src*='connatix']",
    "iframe[src*='vdo.ai']",
    "iframe[src*='teads']",
    "iframe[id*='google_ads']",
    "iframe[title*='Advertisement' i]",
    "[id^='google_ads_']",
    "[id*='adngin']",
    "[class*='adngin']",
    "[id*='snigel']",
    "[class*='snigel']",
    "[id*='primis']",
    "[class*='primis']",
    "[id*='connatix']",
    "[class*='connatix']",
    "[id*='vdo_ai']",
    "[class*='vdo-ai']",
    "[id*='ad-banner' i]",
    "[class*='ad-banner' i]",
    "[id*='ad_banner' i]",
    "[class*='ad-container' i]",
    "[class*='ad-wrapper' i]",
    "[class*='ad-slot' i]",
    "[class*='ad-box' i]",
    "[class*='ad_box' i]",
    "[class*='advertisement' i]",
    "[id*='advertisement' i]",
    "[class*='sponsored' i]",
    "[id*='sponsored' i]",
    "[data-ad-slot]",
    "[data-ad-client]",
    "[data-google-query-id]",
    ".taboola-container",
    ".outbrain-container",
    "#adngin-sidebar_top-0",
    "#adngin-sidebar_sticky-0",
    "#adngin-bottom_left-0",
    "#adngin-bottom_right-0",
    "#midcontentadcontainer",
    "#mainLeaderboard",
    ".sidesection[id*='ad']",
    ".video-ad-container"
  ];

  const FLOATING_SELECTORS = [
    "[class*='sticky-ad' i]",
    "[id*='sticky-ad' i]",
    "[class*='floating-ad' i]",
    "[class*='popup-ad' i]",
    "[class*='floating-video' i]",
    "[id*='floating-video' i]",
    "[class*='sticky-video' i]",
    "[id*='sticky-video' i]",
    "[class*='sticky_video' i]",
    "[class*='pip-player' i]",
    "[class*='mini-player' i]",
    "[class*='floating-player' i]",
    "[class*='docked-player' i]",
    "[class*='cookie-banner' i]",
    "[id*='cookie-banner' i]",
    "[class*='newsletter-popup' i]"
  ];

  if (!isWhitelisted) {
    const activeSelectors = [
      ...(config.adBlock ? AD_SELECTORS : []),
      ...(config.blockFloating ? FLOATING_SELECTORS : [])
    ];
    if (activeSelectors.length > 0) {
      const style = document.createElement("style");
      style.id = "ghostshield-adblock-css";
      style.textContent = `
        ${activeSelectors.join(",\n")} {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          height: 0 !important;
          min-height: 0 !important;
          max-height: 0 !important;
          width: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
          pointer-events: none !important;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    }
  }

  function isAppModalOrMenu(el) {
    if (!el) return true;
    const role = (el.getAttribute("role") || "").toLowerCase();
    if (
      role === "dialog" ||
      role === "alertdialog" ||
      role === "menu" ||
      role === "listbox" ||
      role === "tooltip" ||
      el.getAttribute("aria-modal") === "true"
    ) {
      return true;
    }
    if (el.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [aria-modal="true"]')) {
      return true;
    }
    if (el.querySelector('[role="dialog"], [role="alertdialog"], [aria-modal="true"]')) {
      return true;
    }
    return false;
  }

  function nukeElement(el) {
    if (!el || el === document.body || el === document.documentElement) return;
    if (el.id && el.id.startsWith("ghostshield-")) return;
    if (isAppModalOrMenu(el)) return;
    try {
      el.querySelectorAll("video, audio").forEach((m) => {
        m.pause();
        m.muted = true;
        m.removeAttribute("src");
        m.load();
      });
      el.style.setProperty("display", "none", "important");
      el.style.setProperty("visibility", "hidden", "important");
      el.style.setProperty("height", "0px", "important");
      el.style.setProperty("min-height", "0px", "important");
    } catch (e) {}
  }

  function cleanAdsAndFloating() {
    if (isWhitelisted || !document.body) return;

    // A. Standard Ad Removal
    if (config.adBlock) {
      try {
        document.querySelectorAll(AD_SELECTORS.join(",")).forEach((el) => {
          nukeElement(el);
          el.remove();
        });
      } catch (e) {}

      const smallNodes = document.querySelectorAll("div, section, aside, span, a, p, h2, h3, h4");
      smallNodes.forEach((el) => {
        if (el.children.length > 5 || isAppModalOrMenu(el)) return;
        const text = (el.innerText || "").trim().toUpperCase();
        if (
          text === "ADVERTISEMENT" ||
          text === "ADVERTISEMENTS" ||
          text === "REMOVE ADS" ||
          text === "SPONSORED" ||
          text === "PROMOTED" ||
          text === "COMING SOON" ||
          text === "BOOK NOW"
        ) {
          const card = el.closest("aside, section, article, div");
          if (card && card !== document.body && card.innerText.trim().length < 220) {
            nukeElement(card);
          } else {
            nukeElement(el);
          }
        }
      });
    }

    // B. Floating Video Players & Sticky Promo Widgets (Only when blockFloating is ON)
    if (config.blockFloating && !isVideoSite) {
      try {
        document.querySelectorAll(FLOATING_SELECTORS.join(",")).forEach((el) => {
          nukeElement(el);
          el.remove();
        });
      } catch (e) {}

      // Only target fixed/sticky boxes that contain video/ad iframe or look like floating media widgets
      document.querySelectorAll("div, section, aside, iframe, figure").forEach((el) => {
        if (el.id && el.id.startsWith("ghostshield-")) return;
        if (isAppModalOrMenu(el)) return;
        const tag = el.tagName;
        if (tag === "HEADER" || tag === "NAV" || el.closest("header, nav")) return;

        const style = window.getComputedStyle(el);
        if (style.position !== "fixed" && style.position !== "sticky") return;

        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const isTopNavbar = rect.top <= 15 && rect.height <= 125 && rect.width >= window.innerWidth * 0.7;
        if (isTopNavbar) return;

        const hasMedia = el.querySelector("video, iframe, object, embed") || tag === "IFRAME";
        const clsId = ((el.className || "") + " " + (el.id || "")).toLowerCase();
        const looksLikePromoOrPlayer = /(ad|promo|float|sticky|player|pip|video|banner|widget)/i.test(clsId);
        const isBottomStickyAd =
          rect.bottom >= window.innerHeight - 30 && rect.height <= 180 && looksLikePromoOrPlayer;

        if (hasMedia || isBottomStickyAd) {
          nukeElement(el);
        }
      });

      // News/article sites par auto-playing embedded video players band karo
      document.querySelectorAll("video").forEach((v) => {
        if (isAppModalOrMenu(v)) return;
        try {
          v.pause();
          v.muted = true;
          v.autoplay = false;
          v.removeAttribute("src");
          const container = v.closest("[class*='player' i], [class*='video' i], [class*='live' i], aside, section, div");
          if (container && container !== document.body && container.innerText.trim().length < 250) {
            nukeElement(container);
          } else {
            nukeElement(v);
          }
        } catch (e) {}
      });
    }
  }

  // ==========================================
  // 3. HARDWARE LOCK + PRIVACY SHIELD + POPUP BLOCKER
  // ==========================================
  function injectHardcoreProtections(cfg) {
    const denyError = (msg) => Promise.reject(new DOMException(msg, "NotAllowedError"));

    // A. Camera, Mic, Screen Share & Location Lock (Toggleable)
    if (cfg.hardwareLock) {
      try {
        if (navigator.mediaDevices) {
          const blockMedia = () => {
            window.dispatchEvent(new CustomEvent("GHOSTSHIELD_ALERT", {
              detail: "Camera/Mic/Screen access blocked!"
            }));
            return denyError("Blocked by GhostShield Hardware Lock");
          };
          navigator.mediaDevices.getUserMedia = blockMedia;
          navigator.mediaDevices.getDisplayMedia = blockMedia;
          navigator.mediaDevices.enumerateDevices = () => Promise.resolve([]);
        }

        const legacyBlock = function (constraints, success, error) {
          window.dispatchEvent(new CustomEvent("GHOSTSHIELD_ALERT", {
            detail: "Camera/Mic access blocked!"
          }));
          if (typeof error === "function") {
            error(new DOMException("Blocked by GhostShield", "NotAllowedError"));
          }
        };
        if (navigator.getUserMedia) navigator.getUserMedia = legacyBlock;
        if (navigator.webkitGetUserMedia) navigator.webkitGetUserMedia = legacyBlock;
        if (navigator.mozGetUserMedia) navigator.mozGetUserMedia = legacyBlock;
      } catch (e) {}

      if (navigator.geolocation) {
        const denyLocation = function (success, error) {
          window.dispatchEvent(new CustomEvent("GHOSTSHIELD_ALERT", {
            detail: "Location access blocked!"
          }));
          if (typeof error === "function") {
            setTimeout(() => {
              error({
                code: 1,
                PERMISSION_DENIED: 1,
                POSITION_UNAVAILABLE: 2,
                TIMEOUT: 3,
                message: "Location access blocked by GhostShield"
              });
            }, 50);
          }
        };
        try {
          navigator.geolocation.getCurrentPosition = denyLocation;
          navigator.geolocation.watchPosition = function (success, error) {
            denyLocation(success, error);
            return 0;
          };
        } catch (e) {}
      }
    }

    // B. Anti-Fingerprinting + Clipboard Guard (Toggleable)
    if (cfg.privacyShield) {
      try {
        Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 4 });
        Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
      } catch (e) {}

      const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
      HTMLCanvasElement.prototype.toDataURL = function (...args) {
        try {
          const ctx = this.getContext("2d");
          if (ctx && this.width > 0 && this.height > 0) {
            const imgData = ctx.getImageData(0, 0, 1, 1);
            imgData.data[0] = (imgData.data[0] + 1) % 256;
            ctx.putImageData(imgData, 0, 0);
          }
        } catch (e) {}
        return originalToDataURL.apply(this, args);
      };

      if (navigator.clipboard) {
        const blockRead = () => {
          window.dispatchEvent(new CustomEvent("GHOSTSHIELD_ALERT", {
            detail: "Suspicious clipboard read blocked!"
          }));
          return denyError("Blocked by GhostShield Clipboard Guard");
        };
        try {
          navigator.clipboard.readText = blockRead;
          navigator.clipboard.read = blockRead;

          const originalWriteText = navigator.clipboard.writeText.bind(navigator.clipboard);
          navigator.clipboard.writeText = function (text) {
            if (navigator.userActivation && !navigator.userActivation.isActive) {
              window.dispatchEvent(new CustomEvent("GHOSTSHIELD_ALERT", {
                detail: "Silent clipboard hijack blocked!"
              }));
              return denyError("Silent clipboard hijack blocked");
            }
            return originalWriteText(text);
          };
        } catch (e) {}
      }
    }

    // C. Ad-Popup window.open Blocker (Toggleable via blockFloating)
    if (cfg.blockFloating) {
      const originalOpen = window.open;
      window.open = function (url, ...rest) {
        const strUrl = String(url || "").toLowerCase();
        if (
          !strUrl ||
          strUrl.includes("popads") ||
          strUrl.includes("adsterra") ||
          strUrl.includes("bet") ||
          strUrl.includes("casino") ||
          strUrl.includes("porn") ||
          strUrl.includes("xxx")
        ) {
          return null;
        }
        return originalOpen.call(window, url, ...rest);
      };
    }
  }

  try {
    const script = document.createElement("script");
    script.textContent = `(${injectHardcoreProtections.toString()})(${JSON.stringify(config)});`;
    (document.head || document.documentElement).appendChild(script);
    script.remove();
  } catch (e) {}

  window.addEventListener("GHOSTSHIELD_ALERT", (e) => {
    showToast(e.detail || "GhostShield blocked an unauthorized access attempt!");
  });

  function showToast(message) {
    if (!document.body) return;
    const old = document.getElementById("ghostshield-toast");
    if (old) old.remove();

    const toast = document.createElement("div");
    toast.id = "ghostshield-toast";
    toast.textContent = "🛡️ " + message;
    toast.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; z-index: 2147483647;
      background: #111827; color: #f8fafc; border: 1px solid #ef4444;
      padding: 12px 16px; border-radius: 8px; font-family: sans-serif;
      font-size: 13px; box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  // ==========================================
  // 4. PASSWORD STEALER & AUTOFILL TRAP SHIELD
  // ==========================================
  function protectPasswords() {
    if (!config.privacyShield || isWhitelisted || !document.body) return;

    const passInputs = document.querySelectorAll('input[type="password"]');
    passInputs.forEach((input) => {
      const style = window.getComputedStyle(input);
      const rect = input.getBoundingClientRect();

      const isHiddenTrap =
        style.display !== "none" &&
        (parseFloat(style.opacity) === 0 ||
          (rect.width > 0 && rect.width <= 2) ||
          (rect.height > 0 && rect.height <= 2) ||
          rect.left < -500);

      if (isHiddenTrap) {
        input.value = "";
        input.setAttribute("autocomplete", "off");
        input.disabled = true;
        input.remove();
        showToast("Blocked a hidden password autofill trap!");
        return;
      }

      const form = input.closest("form");
      if (form && !form.dataset.gsGuarded) {
        form.dataset.gsGuarded = "true";
        form.addEventListener("submit", (e) => {
          try {
            const actionUrl = new URL(form.action || location.href, location.href);
            const isInsecure = actionUrl.protocol === "http:" && host !== "localhost";
            const isCrossOrigin = actionUrl.hostname !== host && !actionUrl.hostname.endsWith("." + host);

            if (isInsecure || isCrossOrigin) {
              e.preventDefault();
              e.stopImmediatePropagation();
              showPhishingBanner(
                isInsecure
                  ? "Blocked password submit over unencrypted HTTP!"
                  : `Blocked password submission to external domain (${actionUrl.hostname})!`
              );
            }
          } catch (err) {}
        }, true);
      }
    });
  }

  // ==========================================
  // 5. PHISHING & SCAM DETECTOR
  // ==========================================
  function detectPhishing() {
    if (!config.adultScamBlock || isWhitelisted) return;

    const fullUrl = location.href.toLowerCase();
    const reasons = [];

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      reasons.push("Website uses a raw IP address instead of a real domain.");
    }

    if (fullUrl.includes("@") && !fullUrl.includes("/@")) {
      reasons.push("Suspicious '@' redirect trick detected in URL.");
    }

    const protectedBrands = [
      { keyword: "sbi", official: ["onlinesbi.sbi", "sbi.co.in"] },
      { keyword: "hdfc", official: ["hdfcbank.com"] },
      { keyword: "icici", official: ["icicibank.com"] },
      { keyword: "paytm", official: ["paytm.com"] },
      { keyword: "phonepe", official: ["phonepe.com"] },
      { keyword: "paypal", official: ["paypal.com"] },
      { keyword: "amazon", official: ["amazon.in", "amazon.com", "amazonaws.com"] },
      { keyword: "flipkart", official: ["flipkart.com"] },
      { keyword: "netflix", official: ["netflix.com"] },
      { keyword: "instagram", official: ["instagram.com"] }
    ];

    for (const brand of protectedBrands) {
      if (host.includes(brand.keyword)) {
        const isOfficial = brand.official.some(
          (d) => host === d || host.endsWith("." + d)
        );
        if (!isOfficial) {
          reasons.push(`Fake "${brand.keyword.toUpperCase()}" scam/impersonation site detected!`);
        }
      }
    }

    const scamPatterns = [
      "kyc-update", "update-kyc", "verify-bank", "upi-reward", "claim-prize",
      "free-iphone", "free-gift", "lottery-winner", "urgent-account-verify"
    ];
    if (scamPatterns.some((p) => fullUrl.includes(p))) {
      reasons.push("High-risk scam/phishing keywords found in URL.");
    }

    const hasPasswordInput = document.querySelector('input[type="password"]');
    if (location.protocol === "http:" && hasPasswordInput) {
      reasons.push("Unsecured HTTP page asking for a password!");
    }

    if (reasons.length > 0) {
      showPhishingBanner(reasons[0]);
    }
  }

  function showPhishingBanner(reason) {
    if (document.getElementById("ghostshield-phishing-banner")) return;

    const banner = document.createElement("div");
    banner.id = "ghostshield-phishing-banner";
    banner.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; z-index: 2147483647;
      background: #dc2626; color: #ffffff; padding: 14px 18px;
      font-family: Arial, sans-serif; font-size: 14px; display: flex;
      justify-content: space-between; align-items: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4); box-sizing: border-box;
    `;

    banner.innerHTML = `
      <div>
        <strong>⚠️ GHOSTSHIELD WARNING:</strong> ${reason}
      </div>
      <div style="display:flex; gap:10px;">
        <button id="gs-leave-btn" style="background:#ffffff; color:#dc2626; border:none; padding:6px 12px; border-radius:4px; font-weight:bold; cursor:pointer;">Leave Safely</button>
        <button id="gs-dismiss-btn" style="background:transparent; color:#ffffff; border:1px solid #ffffff; padding:6px 10px; border-radius:4px; cursor:pointer;">Ignore</button>
      </div>
    `;

    document.body.prepend(banner);

    document.getElementById("gs-leave-btn").onclick = () => {
      window.location.href = "https://www.google.com";
    };
    document.getElementById("gs-dismiss-btn").onclick = () => {
      banner.remove();
    };
  }

  // ==========================================
  // 6. GOOGLE LOGIN BUTTON TRACKER
  // ==========================================
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a, button, div[role='button']");
    if (!el) return;
    const text = (el.innerText || el.getAttribute("aria-label") || "").toLowerCase();
    const href = (el.getAttribute("href") || "").toLowerCase();

    if (
      href.includes("accounts.google.com") ||
      (text.includes("google") && (text.includes("sign in") || text.includes("log in") || text.includes("continue")))
    ) {
      chrome.runtime.sendMessage({
        type: "GOOGLE_LOGIN_DETECTED",
        domain: location.hostname
      }).catch(() => {});
    }
  }, true);

  // ==========================================
  // 7. RUN + LIVE OBSERVER
  // ==========================================
  function runShields() {
    scanForAdultSite();
    cleanAdsAndFloating();
    protectPasswords();
    detectPhishing();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runShields);
  } else {
    runShields();
  }

  let cleanTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(cleanTimer);
    cleanTimer = setTimeout(() => {
      scanForAdultSite();
      cleanAdsAndFloating();
      protectPasswords();
    }, 300);
  });

  if (document.documentElement) {
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (config.blockFloating && !isWhitelisted && !isVideoSite) {
    let scrollTimer = null;
    window.addEventListener("scroll", () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(cleanAdsAndFloating, 250);
    }, { passive: true });
  }
})();