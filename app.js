const canvas = document.getElementById("flowChart");
const ctx = canvas.getContext("2d");
const state = {
  demo: true,
  serialPort: null,
  reader: null,
  volumeA: 182.4,
  volumeB: 179.1,
  dataA: [],
  dataB: [],
  leakage: [],
  maxPoints: 60
};

function seededHistory() {
  for (let i = 0; i < 60; i++) {
    const trend = i > 38 ? 0.12 : 0;
    state.dataA.push(4.65 + Math.sin(i / 4) * 0.14 + Math.random() * 0.08);
    state.dataB.push(state.dataA[i] - (0.08 + trend + Math.random() * 0.05));
    state.leakage.push(state.dataA[i] - state.dataB[i]);
  }
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawChart();
}

function drawChart() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  ctx.clearRect(0, 0, width, height);

  const pad = { left: 38, right: 12, top: 8, bottom: 25 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const count = Math.min(state.maxPoints, state.dataA.length);
  const start = state.dataA.length - count;
  const a = state.dataA.slice(start);
  const b = state.dataB.slice(start);
  const leak = state.leakage.slice(start);

  ctx.font = "9px Segoe UI";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue("--line");
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--muted");
  for (let i = 0; i <= 5; i++) {
    const y = pad.top + (plotH / 5) * i;
    const label = (6 - i * 1.2).toFixed(1);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
    ctx.fillText(label, pad.left - 8, y);
  }

  function x(i) { return pad.left + (count === 1 ? 0 : i / (count - 1) * plotW); }
  function y(value) { return pad.top + (6 - value) / 6 * plotH; }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--muted");
  for (let i = 0; i < count; i += Math.max(1, Math.floor(count / 6))) {
    ctx.fillText(String(count - i), x(i), height - 17);
  }

  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const px = x(i), py = y(leak[i]);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.strokeStyle = "#f3a44a";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  drawLine(a, "#16856a", 2);
  drawLine(b, "#66b9b3", 2);

  function drawLine(values, color, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(x(0), y(values[0]));
    for (let i = 1; i < count; i++) ctx.lineTo(x(i), y(values[i]));
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  const lastX = x(count - 1);
  ctx.fillStyle = "#16856a";
  ctx.beginPath(); ctx.arc(lastX, y(a[count - 1]), 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#66b9b3";
  ctx.beginPath(); ctx.arc(lastX, y(b[count - 1]), 3, 0, Math.PI * 2); ctx.fill();
}

function updateDisplay(a, b) {
  const difference = Math.max(0, a - b);
  const percent = a > 0 ? difference / a * 100 : 0;
  document.getElementById("flowA").textContent = a.toFixed(2);
  document.getElementById("flowB").textContent = b.toFixed(2);
  document.getElementById("difference").textContent = difference.toFixed(2);
  document.getElementById("leakPercent").textContent = percent.toFixed(1) + "%";

  const card = document.getElementById("leakCard");
  card.classList.toggle("warning", percent >= 5 && percent < 15);
  card.classList.toggle("danger", percent >= 15);
  document.getElementById("leakStatus").textContent = percent >= 15 ? "Critical" : percent >= 5 ? "Warning" : "Normal";
  document.getElementById("systemStatus").textContent = percent >= 5 ? "Leak warning detected" : "All systems normal";
  document.getElementById("lastSync").textContent = new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});

  const health = Math.max(40, Math.round(100 - percent * 1.8));
  document.getElementById("healthValue").textContent = health;
  document.getElementById("healthScore").textContent = health + "%";
  document.getElementById("healthRing").style.background = `conic-gradient(var(--green) ${health * 3.6}deg, #edf2f0 0)`;
  document.getElementById("healthText").textContent = percent >= 15 ? "Inspect pipe immediately" : percent >= 5 ? "Possible leak in network" : "Network operating normally";

  state.volumeA += a / 60;
  state.volumeB += b / 60;
  document.getElementById("volumeA").textContent = state.volumeA.toFixed(1) + " L today";
  document.getElementById("volumeB").textContent = state.volumeB.toFixed(1) + " L today";
}

function addSample(a, b) {
  state.dataA.push(a);
  state.dataB.push(b);
  state.leakage.push(Math.max(0, a - b));
  if (state.dataA.length > 120) {
    state.dataA.shift(); state.dataB.shift(); state.leakage.shift();
  }
  updateDisplay(a, b);
  drawChart();
}

async function connectSerial() {
  if (!("serial" in navigator)) {
    alert("Web Serial is not supported here. Use Chrome or Edge on desktop.");
    return;
  }
  try {
    state.serialPort = await navigator.serial.requestPort();
    await state.serialPort.open({ baudRate: 115200 });
    state.demo = false;
    state.reader = state.serialPort.readable.getReader();
    document.getElementById("connectionLabel").innerHTML = "<i></i> RP2040 connected";
    document.getElementById("connectionLabel").classList.add("connected");
    document.getElementById("connectButton").textContent = "Disconnect";
    document.getElementById("connectedSensorCount").textContent = "2 live";
    readSerial();
  } catch (error) {
    console.error(error);
  }
}

async function readSerial() {
  const decoder = new TextDecoder();
  let buffer = "";
  while (state.serialPort && state.reader) {
    const { value, done } = await state.reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      try {
        const packet = JSON.parse(line);
        if ("flowA" in packet && "flowB" in packet) addSample(packet.flowA, packet.flowB);
      } catch (_) {}
    }
  }
}

async function disconnectSerial() {
  if (state.reader) await state.reader.cancel();
  state.reader = null;
  if (state.serialPort) await state.serialPort.close();
  state.serialPort = null;
  state.demo = true;
  document.getElementById("connectionLabel").innerHTML = "<i></i> Demo mode";
  document.getElementById("connectionLabel").classList.remove("connected");
  document.getElementById("connectButton").textContent = "Connect RP2040";
  document.getElementById("connectedSensorCount").textContent = "2 demo";
}

seededHistory();
resizeCanvas();
window.addEventListener("resize", resizeCanvas);
document.getElementById("rangeSelect").addEventListener("change", e => {
  state.maxPoints = Number(e.target.value);
  drawChart();
});
document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  drawChart();
});
document.getElementById("connectButton").addEventListener("click", () => {
  state.serialPort ? disconnectSerial() : connectSerial();
});
document.getElementById("clearAlerts").addEventListener("click", () => {
  document.getElementById("alertsList").innerHTML = "";
  document.getElementById("alertCount").textContent = "0";
});
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
}));

setInterval(() => {
  if (!state.demo) return;
  const a = 4.65 + Math.sin(Date.now() / 7000) * 0.13 + (Math.random() - 0.5) * 0.08;
  let b = a - (0.08 + Math.random() * 0.04);
  if (Math.random() > 0.94) b = a - (0.28 + Math.random() * 0.18);
  addSample(a, b);
}, 1500);
