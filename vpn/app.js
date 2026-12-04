const API = "/cgi-bin/vpn";

const state = {
  enabled: false,
  activeServerName: "",
  wifi: { ssid: "", up: false, ip: "", signal: null },
  wifiNetworks: [],
  wifiConnecting: false,
  internalWifi: { ssid: "", password: "", hasPassword: false, open: false },
  internalEditing: false,
  updater: { version: "локальная", message: "", running: false, available: false },
  selectedKey: "",
  selectedKeyName: "",
  subscriptions: [],
  serverId: "",
  servers: [],
  busy: false
};

const wifiNetworkSelect = document.querySelector("#wifi-network");
const wifiPassword = document.querySelector("#wifi-password");
const wifiScanButton = document.querySelector("#wifi-scan");
const wifiConnectButton = document.querySelector("#wifi-connect");
const wifiStatus = document.querySelector("#wifi-status");
const wifiMeta = document.querySelector("#wifi-meta");
const internalSsid = document.querySelector("#internal-ssid");
const internalPassword = document.querySelector("#internal-password");
const internalOpen = document.querySelector("#internal-open");
const internalEditButton = document.querySelector("#internal-edit");
const internalApplyButton = document.querySelector("#internal-apply");
const internalMeta = document.querySelector("#internal-meta");
const updateVersionButton = document.querySelector("#update-version");
const updateStatusText = document.querySelector("#update-status");
const keySelect = document.querySelector("#key");
const useKeyButton = document.querySelector("#use-key");
const selectedKeyName = document.querySelector("#selected-key-name");
const serverSelect = document.querySelector("#server");
const connectButton = document.querySelector("#connect");
const disconnectButton = document.querySelector("#disconnect");
const pingButton = document.querySelector("#ping");
const refreshButton = document.querySelector("#refresh");
const status = document.querySelector("#status");
const statusText = document.querySelector("#status-text");
const lead = document.querySelector("#lead");
const meta = document.querySelector("#meta");
const toast = document.querySelector("#toast");

function showToast(text) {
  if (!text) {
    toast.hidden = true;
    toast.textContent = "";
    return;
  }
  toast.hidden = false;
  toast.textContent = text;
}

function render() {
  status.dataset.on = state.enabled ? "1" : "0";
  statusText.textContent = state.enabled ? "VPN включён" : "VPN выключен";
  wifiStatus.classList.toggle("is-up", state.wifi.up);
  wifiStatus.textContent = state.wifi.up
    ? `Подключено: ${state.wifi.ssid || "Wi‑Fi"}`
    : (state.wifiConnecting ? "Подключение…" : "Нет подключения");
  wifiMeta.textContent = state.wifi.up
    ? [state.wifi.ip, typeof state.wifi.signal === "number" ? `${state.wifi.signal} dBm` : ""].filter(Boolean).join(" · ")
    : "Выберите внешнюю сеть и введите пароль";
  wifiNetworkSelect.disabled = state.busy || state.wifiNetworks.length === 0;
  wifiPassword.disabled = state.busy;
  wifiScanButton.disabled = state.busy;
  wifiConnectButton.disabled = state.busy || state.wifiNetworks.length === 0;
  internalSsid.readOnly = !state.internalEditing || state.busy;
  internalPassword.readOnly = !state.internalEditing || state.busy || internalOpen.checked;
  internalOpen.disabled = !state.internalEditing || state.busy;
  internalEditButton.disabled = state.busy || state.internalEditing;
  internalApplyButton.disabled = state.busy || !state.internalEditing;
  if (!state.internalEditing) {
    internalSsid.value = state.internalWifi.ssid || "";
    internalOpen.checked = Boolean(state.internalWifi.open);
    internalPassword.value = state.internalWifi.open ? "" : (state.internalWifi.password || "");
    internalPassword.placeholder = state.internalWifi.open ? "Сеть без пароля" : "Пароль не задан";
  }
  internalMeta.textContent = state.internalEditing
    ? (internalOpen.checked
      ? "Сеть будет открытой, без пароля."
      : "Введите новые значения. Пустой пароль оставит прежний.")
    : (state.internalWifi.open
      ? "Открытая сеть · настройки сохранены на роутере"
      : "WPA2 · настройки сохранены на роутере");
  updateVersionButton.disabled = state.busy || state.updater.running || !state.updater.available;
  updateVersionButton.textContent = state.updater.running ? "Обновление…" : "Обновить версию";
  updateStatusText.textContent = `Текущая версия: ${state.updater.version || "локальная"}${
    state.updater.message ? ` · ${state.updater.message}` : ""
  }`;
  selectedKeyName.textContent = state.selectedKeyName || "не выбран";
  keySelect.disabled = state.busy || state.subscriptions.length === 0;
  useKeyButton.disabled = state.busy || state.subscriptions.length === 0;
  connectButton.disabled = state.busy || state.servers.length === 0;
  disconnectButton.disabled = state.busy || !state.enabled;
  pingButton.disabled = state.busy || state.servers.length === 0;
  refreshButton.disabled = state.busy || !state.selectedKey;
  serverSelect.disabled = state.busy || state.servers.length === 0;

  if (state.enabled && state.activeServerName) {
    lead.textContent = `Сеть роутера выходит через:\u00A0\u00A0${state.activeServerName}.`;
  } else if (state.subscriptions.length === 0) {
    lead.textContent = "В PassWall пока нет ключей подписки.";
  } else if (state.servers.length === 0) {
    lead.textContent = "В выбранном ключе пока нет серверов. Обновите ключ.";
  } else {
    lead.textContent = "Выберите сервер и нажмите «Подключить».";
  }

  meta.textContent = state.servers.length
    ? `В ключе ${state.servers.length} серверов`
    : "Серверы выбранного ключа ещё не загружены";
}

function wifiLabel(item) {
  const parts = [item.ssid];
  if (typeof item.signal === "number") {
    parts.push(`${item.signal} dBm`);
  }
  parts.push(item.encryption || "Открытая");
  return parts.join(" · ");
}

function fillWifiNetworks() {
  const selected = wifiNetworkSelect.value;
  wifiNetworkSelect.replaceChildren();
  if (state.wifiNetworks.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Нажмите «Найти сети»";
    wifiNetworkSelect.append(option);
    return;
  }
  state.wifiNetworks.forEach((item, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = wifiLabel(item);
    option.selected = selected === String(index)
      || (!selected && item.ssid === state.wifi.ssid)
      || (!selected && index === 0);
    wifiNetworkSelect.append(option);
  });
}

function fillSubscriptions() {
  keySelect.replaceChildren();
  if (state.subscriptions.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Нет ключей";
    keySelect.append(option);
    return;
  }
  state.subscriptions.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    option.selected = item.id === state.selectedKey;
    keySelect.append(option);
  });
}

function serverLabel(item) {
  if (item.ping === undefined) {
    return item.name;
  }
  if (item.ping === null) {
    return `${item.name} · нет ответа`;
  }
  return `${item.name} · ${item.ping} мс`;
}

function fillServers() {
  const selected = state.serverId;
  const measured = state.servers.some((item) => item.ping !== undefined);
  const ordered = state.servers.slice().sort((a, b) => {
    if (!measured) {
      return a.name.localeCompare(b.name, "ru");
    }
    const aFail = typeof a.ping !== "number";
    const bFail = typeof b.ping !== "number";
    if (aFail !== bFail) {
      return aFail ? 1 : -1;
    }
    if (!aFail && a.ping !== b.ping) {
      return a.ping - b.ping;
    }
    return a.name.localeCompare(b.name, "ru");
  });
  serverSelect.replaceChildren();
  if (ordered.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Нет серверов";
    serverSelect.append(option);
    return;
  }
  ordered.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = serverLabel(item);
    option.selected = item.id === selected;
    serverSelect.append(option);
  });
}

function applyPayload(data, updateMessage = true) {
  const previous = {};
  state.servers.forEach((item) => {
    previous[item.id] = item.ping;
  });
  state.enabled = Boolean(data.enabled);
  state.activeServerName = data.activeServerName || "";
  state.wifi = data.wifi || state.wifi;
  state.internalWifi = data.internalWifi || state.internalWifi;
  state.updater = data.updater || state.updater;
  if (Array.isArray(data.wifiNetworks)) {
    state.wifiNetworks = data.wifiNetworks;
  }
  state.selectedKey = data.selectedKey || "";
  state.selectedKeyName = data.selectedKeyName || "";
  state.subscriptions = Array.isArray(data.subscriptions) ? data.subscriptions : [];
  state.servers = (Array.isArray(data.servers) ? data.servers : []).map((item) => ({
    id: item.id,
    name: item.name,
    protocol: item.protocol,
    ping: Object.prototype.hasOwnProperty.call(item, "ping") ? item.ping : previous[item.id]
  }));
  const known = state.servers.some((item) => item.id === data.node);
  state.serverId = known ? data.node : (state.servers[0] ? state.servers[0].id : "");
  fillWifiNetworks();
  fillSubscriptions();
  fillServers();
  render();
  if (updateMessage) {
    showToast(data.message || "");
  }
}

async function call(action, extra) {
  const body = new URLSearchParams({ action });
  if (extra) {
    Object.keys(extra).forEach((key) => body.set(key, extra[key]));
  }
  const response = await fetch(API, {
    method: "POST",
    body,
    cache: "no-store"
  });
  const data = await response.json();
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || "Роутер не выполнил команду");
  }
  return data;
}

async function run(action, extra, pendingText) {
  if (state.busy) {
    return false;
  }
  let succeeded = false;
  state.busy = true;
  render();
  showToast(pendingText);
  try {
    applyPayload(await call(action, extra));
    succeeded = true;
  } catch (error) {
    showToast(error.message || "Не удалось связаться с роутером");
  } finally {
    state.busy = false;
    render();
  }
  return succeeded;
}

function pollWifi(attempt = 0) {
  if (attempt >= 10) {
    state.wifiConnecting = false;
    render();
    showToast("Подключение не установлено. Проверьте пароль и тип защиты сети.");
    return;
  }
  window.setTimeout(async () => {
    if (state.busy) {
      pollWifi(attempt);
      return;
    }
    try {
      const data = await call("status");
      applyPayload(data, false);
      if (state.wifi.up) {
        state.wifiConnecting = false;
        render();
        showToast(`Подключено к «${state.wifi.ssid}»`);
        return;
      }
    } catch (error) {
      // Следующая попытка повторит проверку.
    }
    pollWifi(attempt + 1);
  }, 4000);
}

function pollUpdate(attempt = 0) {
  if (attempt >= 90) {
    showToast("Обновление выполняется слишком долго. Проверьте /tmp/vpnsonic-update.log.");
    return;
  }
  window.setTimeout(async () => {
    try {
      const data = await call("update_status");
      applyPayload(data, false);
      if (state.updater.running) {
        pollUpdate(attempt + 1);
        return;
      }
      showToast(state.updater.message || "Обновление завершено");
    } catch (error) {
      pollUpdate(attempt + 1);
    }
  }, 2000);
}

serverSelect.addEventListener("change", () => {
  state.serverId = serverSelect.value;
  render();
});

wifiScanButton.addEventListener("click", () => {
  wifiScanButton.textContent = "Ищу…";
  run("wifi_scan", null, "Сканирую сети 5 ГГц…").finally(() => {
    wifiScanButton.textContent = "Найти сети";
  });
});

wifiConnectButton.addEventListener("click", () => {
  const network = state.wifiNetworks[Number(wifiNetworkSelect.value)];
  if (!network) {
    showToast("Сначала выберите Wi‑Fi сеть");
    return;
  }
  state.wifiConnecting = true;
  render();
  run("wifi_connect", {
    ssid: network.ssid,
    security: network.security,
    channel: network.channel || "",
    password: wifiPassword.value
  }, `Подключаюсь к ${network.ssid}…`).then((succeeded) => {
    if (succeeded) {
      wifiPassword.value = "";
      pollWifi();
    } else {
      state.wifiConnecting = false;
      render();
    }
  });
});

internalEditButton.addEventListener("click", () => {
  state.internalEditing = true;
  internalSsid.value = state.internalWifi.ssid || "";
  internalOpen.checked = Boolean(state.internalWifi.open);
  internalPassword.value = state.internalWifi.open ? "" : (state.internalWifi.password || "");
  internalPassword.placeholder = state.internalWifi.open ? "Сеть без пароля" : "Введите пароль";
  render();
  internalSsid.focus();
  internalSsid.select();
});

internalApplyButton.addEventListener("click", () => {
  const ssid = internalSsid.value.trim();
  const password = internalPassword.value;
  run("internal_wifi_update", {
    ssid,
    password,
    open: internalOpen.checked ? "1" : "0"
  }, "Сохраняю внутреннюю Wi‑Fi сеть…")
    .then((succeeded) => {
      if (succeeded) {
        state.internalEditing = false;
        render();
        showToast(`Настройки сохранены. Подключитесь к сети «${ssid}» заново.`);
      }
    });
});

internalOpen.addEventListener("change", () => {
  if (internalOpen.checked) {
    internalPassword.value = "";
    internalPassword.placeholder = "Сеть без пароля";
  } else {
    internalPassword.value = state.internalWifi.password || "";
    internalPassword.placeholder = "Введите пароль";
  }
  render();
});

updateVersionButton.addEventListener("click", () => {
  run("update_version", null, "Запускаю проверку обновлений…").then((succeeded) => {
    if (succeeded) {
      pollUpdate();
    }
  });
});

useKeyButton.addEventListener("click", () => {
  run("use_key", { key: keySelect.value }, "Загружаю серверы выбранного ключа…");
});

connectButton.addEventListener("click", () => {
  run("on", { node: serverSelect.value }, "Включаю VPN…");
});

disconnectButton.addEventListener("click", () => {
  run("off", null, "Выключаю VPN…");
});

pingButton.addEventListener("click", () => {
  pingButton.textContent = "Измеряю…";
  run("ping", null, "Проверяю доступность серверов…").finally(() => {
    pingButton.textContent = "Пинг серверов";
  });
});

refreshButton.addEventListener("click", () => {
  refreshButton.textContent = "Обновляем…";
  run("update", null, "Обновляю выбранный ключ…").finally(() => {
    refreshButton.textContent = "Обновить ключ";
  });
});

render();
run("status", null, "Загружаю серверы…");
