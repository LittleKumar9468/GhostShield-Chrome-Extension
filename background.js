const DEFAULT_SETTINGS = {
  adBlock: true,
  adultScamBlock: true,
  blockFloating: true,
  strictWipe: true,
  hardwareLock: true,
  privacyShield: true,
  stats: {
    adsBlocked: 0,
    tabsKilled: 0
  },
  googleLogins: []
};

const SAFE_WHITELIST = ["localhost", "127.0.0.1", "gemini.google.com"];

// Browser-level Hardware & Permission Lock (Toggleable ON/OFF)
function applyHardwareLocks(enabled) {
  if (!chrome.contentSettings) return;

  const apis = [
    chrome.contentSettings.camera,
    chrome.contentSettings.microphone,
    chrome.contentSettings.location,
    chrome.contentSettings.popups,
    chrome.contentSettings.notifications
  ];

  apis.forEach((api) => {
    try {
      if (!api) return;
      if (enabled && typeof api.set === "function") {
        api.set({ primaryPattern: "<all_urls>", setting: "block" }, () => {
          void chrome.runtime.lastError;
        });
      } else if (!enabled && typeof api.clear === "function") {
        api.clear({}, () => {
          void chrome.runtime.lastError;
        });
      }
    } catch (e) {}
  });
}

async function syncHardwareLocksFromStorage() {
  const data = await chrome.storage.local.get("hardwareLock");
  applyHardwareLocks(data.hardwareLock !== false);
}

const BAD_URL_PATTERNS = [
  "1xbet", "bet365", "betway", "parimatch", "stake.com", "mostbet", "melbet", "888casino",
  "pornhub", "xvideos", "xnxx", "xhamster", "xhaccess", "xhtotal", "kamababa",
  "redtube", "youporn", "spankbang", "eporner", "hqporner", "brazzers", "faphouse",
  "chaturbate", "stripchat", "bongacams", "livejasmin", "onlyfans", "hentai",
  "desisex", "sexvideo", "nudechat", "livesex", "porn", "xxx",
  "popads", "popcash", "propellerads", "adsterra", "exoclick", "juicyads", "admaven",
  "hilltopads", "clickadu", "monetag",
  "free-iphone", "claim-prize", "casino-bonus", "adult-dating",
  "kyc-update", "update-kyc", "verify-bank", "upi-reward", "lottery-winner",
  "urgent-account-verify", "win-cash-prize", "free-recharge-offer"
];

const BAD_SEARCH_REGEX = /\b(porn|pornhub|xxx|nude|nudes|naked|sex|sexy|xvideos|xhamster|xnxx|brazzers|hentai|kamababa|pornstar|live\s*sex|sex\s*video|adult\s*video|hot\s*girl\s*xxx|camgirl|stripchat|chaturbate|faphouse|onlyfans)\b/i;

const BAD_TITLE_REGEX = /\b(porn|pornhub|xxx|xvideos|xhamster|xnxx|brazzers|redtube|youporn|spankbang|chaturbate|stripchat|faphouse|live\s*sex|nude\s*chat|sex\s*videos?|porn\s*videos?|adult\s*videos?|kamababa|hentai|pornstars?)\b/i;

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(null);
  const merged = { ...DEFAULT_SETTINGS, ...existing };
  await chrome.storage.local.set(merged);
  updateBadge(merged.stats.adsBlocked + merged.stats.tabsKilled);
  applyHardwareLocks(merged.hardwareLock !== false);
});

chrome.runtime.onStartup.addListener(syncHardwareLocksFromStorage);
syncHardwareLocksFromStorage();

function updateBadge(count) {
  chrome.action.setBadgeText({ text: count > 0 ? String(count) : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#e11d48" });
}

async function incrementStat(key) {
  const data = await chrome.storage.local.get("stats");
  const stats = data.stats || { adsBlocked: 0, tabsKilled: 0 };
  stats[key] = (stats[key] || 0) + 1;
  await chrome.storage.local.set({ stats });
  updateBadge(stats.adsBlocked + stats.tabsKilled);
}

async function killBadTab(tabId, url) {
  chrome.tabs.remove(tabId).catch(() => {});
  if (url && url.startsWith("http")) {
    chrome.history.deleteUrl({ url }).catch(() => {});
  }
  await incrementStat("tabsKilled");
}

if (chrome.declarativeNetRequest.onRuleMatchedDebug) {
  chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
    if (info.rule && info.rule.ruleId >= 3) {
      incrementStat("adsBlocked");
    }
  });
}

async function saveTabUrl(tabId, url) {
  if (!url || !url.startsWith("http")) return;
  await chrome.storage.session.set({ [`tab_${tabId}`]: url });
}

function hasBadSearchQuery(url) {
  try {
    const parsed = new URL(url);
    const query =
      parsed.searchParams.get("q") ||
      parsed.searchParams.get("p") ||
      parsed.searchParams.get("search_query") ||
      parsed.searchParams.get("query") ||
      "";
    if (query && BAD_SEARCH_REGEX.test(decodeURIComponent(query))) {
      return true;
    }
  } catch (e) {}
  return false;
}

async function checkTab(tabId, url, title = "") {
  if (!url || !url.startsWith("http")) return;

  let hostname = "";
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch (e) {
    return;
  }

  if (SAFE_WHITELIST.some((d) => hostname === d || hostname.endsWith("." + d))) {
    await saveTabUrl(tabId, url);
    return;
  }

  const settings = await chrome.storage.local.get(["adultScamBlock"]);
  const lowerUrl = url.toLowerCase();

  // Adult, Scam & Bad Tabs Killer
  if (settings.adultScamBlock !== false) {
    const badByUrl = BAD_URL_PATTERNS.some((pattern) => lowerUrl.includes(pattern));
    const badBySearch = hasBadSearchQuery(url);
    const badByTitle = title ? BAD_TITLE_REGEX.test(title) : false;

    if (badByUrl || badBySearch || badByTitle) {
      await killBadTab(tabId, url);
      return;
    }
  }

  // Google OAuth Tracker
  if (lowerUrl.includes("accounts.google.com") && (lowerUrl.includes("oauth2") || lowerUrl.includes("gsi"))) {
    try {
      const parsed = new URL(url);
      const redirectUri = parsed.searchParams.get("redirect_uri") || parsed.searchParams.get("origin");
      if (redirectUri) {
        const domain = new URL(redirectUri).hostname;
        await addGoogleLoginDomain(domain);
      }
    } catch (e) {}
  }

  await saveTabUrl(tabId, url);
}

async function addGoogleLoginDomain(domain) {
  if (!domain || domain.includes("google.com")) return;
  const data = await chrome.storage.local.get("googleLogins");
  const list = data.googleLogins || [];
  if (!list.includes(domain)) {
    list.unshift(domain);
    await chrome.storage.local.set({ googleLogins: list.slice(0, 30) });
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const url = changeInfo.url || tab.url;
  const title = changeInfo.title || tab.title || "";
  if (url) checkTab(tabId, url, title);
});

chrome.tabs.onCreated.addListener((tab) => {
  const url = tab.pendingUrl || tab.url;
  if (url) checkTab(tab.id, url, tab.title || "");
});

// Auto-Wipe on Tab Close
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const key = `tab_${tabId}`;
  const stored = await chrome.storage.session.get(key);
  const closedUrl = stored[key];
  await chrome.storage.session.remove(key);

  if (!closedUrl || !closedUrl.startsWith("http")) return;

  const { strictWipe } = await chrome.storage.local.get("strictWipe");
  if (!strictWipe) return;

  try {
    const origin = new URL(closedUrl).origin;
    await chrome.history.deleteUrl({ url: closedUrl });

    const openTabs = await chrome.tabs.query({});
    const stillOpen = openTabs.some((t) => {
      try {
        return t.url && new URL(t.url).origin === origin;
      } catch {
        return false;
      }
    });

    if (!stillOpen) {
      await chrome.browsingData.remove(
        { origins: [origin] },
        { cookies: true, localStorage: true, cacheStorage: true, indexedDB: true }
      );
    }
  } catch (e) {}
});

// Messages from Popup & Content Script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "KILL_THIS_TAB" && sender.tab && sender.tab.id) {
    killBadTab(sender.tab.id, sender.tab.url).then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === "GOOGLE_LOGIN_DETECTED" && msg.domain) {
    addGoogleLoginDomain(msg.domain).then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === "TOGGLE_ADBLOCK") {
    const update = msg.enabled
      ? { enableRulesetIds: ["ruleset_1"] }
      : { disableRulesetIds: ["ruleset_1"] };
    chrome.declarativeNetRequest.updateEnabledRulesets(update).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === "TOGGLE_HARDWARE_LOCK") {
    applyHardwareLocks(msg.enabled);
    sendResponse({ ok: true });
    return true;
  }

  if (msg.type === "KILL_SITE_SESSION") {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const activeTab = tabs[0];
      if (!activeTab || !activeTab.url || !activeTab.url.startsWith("http")) {
        sendResponse({ ok: false, error: "Valid website open nahi hai" });
        return;
      }
      try {
        const origin = new URL(activeTab.url).origin;
        await chrome.browsingData.remove(
          { origins: [origin] },
          { cookies: true, localStorage: true, cacheStorage: true, indexedDB: true }
        );
        await chrome.history.deleteUrl({ url: activeTab.url });
        await chrome.tabs.reload(activeTab.id);
        sendResponse({ ok: true, origin });
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      }
    });
    return true;
  }

  // RED PANIC: Wipe last 24h data & close ALL tabs (No Wikipedia!)
  if (msg.type === "PANIC_MODE") {
    (async () => {
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      await chrome.browsingData.remove(
        { since: oneDayAgo },
        { history: true, cookies: true, cache: true, localStorage: true }
      );
      const allTabs = await chrome.tabs.query({});
      const tabIds = allTabs.map((t) => t.id);
      if (tabIds.length > 0) {
        await chrome.tabs.remove(tabIds).catch(() => {});
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg.type === "RESET_STATS") {
    chrome.storage.local.set({ stats: { adsBlocked: 0, tabsKilled: 0 } }).then(() => {
      updateBadge(0);
      sendResponse({ ok: true });
    });
    return true;
  }
});