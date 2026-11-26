const TOGGLE_LABELS = {
  adBlock: "Ads & Trackers",
  adultScamBlock: "Adult & Scam Block",
  blockFloating: "Floating & Popups",
  strictWipe: "Auto-Wipe",
  hardwareLock: "Hardware Lock",
  privacyShield: "Privacy Shield"
};

const TOGGLE_KEYS = Object.keys(TOGGLE_LABELS);

const statusMsg = document.getElementById("statusMsg");
let statusTimer = null;

function showStatus(text, isError = false) {
  statusMsg.textContent = text;
  statusMsg.style.color = isError ? "#f87171" : "#34d399";
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    statusMsg.textContent = "";
  }, 2500);
}

async function loadDashboard() {
  const data = await chrome.storage.local.get(null);

  const stats = data.stats || { adsBlocked: 0, tabsKilled: 0 };
  document.getElementById("adsCount").textContent = stats.adsBlocked || 0;
  document.getElementById("tabsCount").textContent = stats.tabsKilled || 0;

  TOGGLE_KEYS.forEach((key) => {
    const checkbox = document.getElementById(`toggle-${key}`);
    if (checkbox) {
      checkbox.checked = data[key] !== false;
    }
  });

  renderGoogleLogins(data.googleLogins || []);
}

function renderGoogleLogins(domains) {
  const container = document.getElementById("googleLoginsList");
  if (!domains || domains.length === 0) {
    container.innerHTML = `<div class="empty-text">No Google sign-ins tracked yet.</div>`;
    return;
  }

  const ul = document.createElement("ul");
  domains.forEach((domain) => {
    const li = document.createElement("li");
    const nameSpan = document.createElement("span");
    nameSpan.textContent = domain;

    const tagSpan = document.createElement("span");
    tagSpan.textContent = "Google";
    tagSpan.style.color = "#38bdf8";

    li.appendChild(nameSpan);
    li.appendChild(tagSpan);
    ul.appendChild(li);
  });

  container.innerHTML = "";
  container.appendChild(ul);
}

TOGGLE_KEYS.forEach((key) => {
  const checkbox = document.getElementById(`toggle-${key}`);
  if (!checkbox) return;

  checkbox.addEventListener("change", async () => {
    const enabled = checkbox.checked;
    await chrome.storage.local.set({ [key]: enabled });

    if (key === "adBlock") {
      chrome.runtime.sendMessage({ type: "TOGGLE_ADBLOCK", enabled });
    }
    if (key === "hardwareLock") {
      chrome.runtime.sendMessage({ type: "TOGGLE_HARDWARE_LOCK", enabled });
    }

    showStatus(`${TOGGLE_LABELS[key]} ${enabled ? "ON" : "OFF"} (Reload tab)`);
  });
});

document.getElementById("resetStatsBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "RESET_STATS" }, (res) => {
    if (res && res.ok) {
      document.getElementById("adsCount").textContent = "0";
      document.getElementById("tabsCount").textContent = "0";
      showStatus("Stats reset!");
    }
  });
});

document.getElementById("killSessionBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "KILL_SITE_SESSION" }, (res) => {
    if (res && res.ok) {
      showStatus(`Session wiped for ${res.origin}`);
    } else {
      showStatus(res?.error || "Could not wipe this tab", true);
    }
  });
});

document.getElementById("googleAppsBtn").addEventListener("click", () => {
  chrome.tabs.create({ url: "https://myaccount.google.com/connections" });
});

document.getElementById("panicBtn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "PANIC_MODE" });
});

document.addEventListener("DOMContentLoaded", loadDashboard);