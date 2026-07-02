/* =========================================================
 * heart&body 記録管理アプリ（UIモック） 共通スクリプト
 * ========================================================= */

"use strict";

/** トースト表示 */
function hbToast(message) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), 3200);
}

/** 時間帯に応じた挨拶（朝・昼・夜） */
function hbGreeting(date) {
  const h = (date || new Date()).getHours();
  if (h >= 5 && h < 11) return "おはようございます";
  if (h >= 11 && h < 18) return "こんにちは";
  return "こんばんは";
}

/** "YYYY-MM-DD" → "M月D日" */
function hbFormatDate(str) {
  const [y, m, d] = str.split("-").map(Number);
  return `${m}月${d}日`;
}

/** "YYYY-MM-DD" → "YYYY年M月D日" */
function hbFormatDateFull(str) {
  const [y, m, d] = str.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/** 今日からの残り日数（負なら経過） */
function hbDaysUntil(str) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(str + "T00:00:00");
  return Math.round((target - today) / 86400000);
}

/** 差分を「+0.4kg / -0.4kg / 変化なし」形式で返す（評価語は付けない） */
function hbDiffLabel(diff) {
  if (diff === null || diff === undefined || isNaN(diff)) return "—";
  const r = Math.round(diff * 10) / 10;
  if (r === 0) return "変化なし";
  return (r > 0 ? "+" : "") + r.toFixed(1) + "kg";
}

/**
 * 折れ線グラフ（SVG）を描画する。
 * @param {HTMLElement} container 描画先
 * @param {Array<Object>} points データ（昇順）
 * @param {{key?:string, unit?:string, label?:string}} [opts] 描画する指標（既定：体重kg）
 */
function hbRenderLineChart(container, points, opts) {
  if (!container) return;
  const key = (opts && opts.key) || "weight";
  const unit = (opts && opts.unit) || "kg";
  const metricLabel = (opts && opts.label) || "体重";

  const data = (points || []).filter(
    (p) => typeof p[key] === "number" && !isNaN(p[key])
  );
  if (!data.length) {
    container.innerHTML =
      '<p class="text-muted text-small mb-0">まだ記録がありません。最初の記録を残しましょう。</p>';
    return;
  }

  const W = 640;
  const H = 220;
  const pad = { top: 20, right: 20, bottom: 30, left: 44 };

  const values = data.map((p) => p[key]);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max - min < 1) { max += 0.5; min -= 0.5; }
  const range = max - min;

  const x = (i) =>
    data.length === 1
      ? W / 2
      : pad.left + (i * (W - pad.left - pad.right)) / (data.length - 1);
  const y = (v) => pad.top + ((max - v) * (H - pad.top - pad.bottom)) / range;

  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    `${metricLabel}推移グラフ。${hbFormatDate(data[0].date)}から${hbFormatDate(
      data[data.length - 1].date
    )}まで、${min.toFixed(1)}${unit}から${max.toFixed(1)}${unit}の範囲。`
  );

  // 横グリッド 3本 + 値ラベル
  for (let g = 0; g <= 2; g++) {
    const v = min + (range * g) / 2;
    const gy = y(v);
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", pad.left);
    line.setAttribute("x2", W - pad.right);
    line.setAttribute("y1", gy);
    line.setAttribute("y2", gy);
    line.setAttribute("class", "chart-grid");
    svg.appendChild(line);

    const label = document.createElementNS(ns, "text");
    label.setAttribute("x", pad.left - 6);
    label.setAttribute("y", gy + 4);
    label.setAttribute("text-anchor", "end");
    label.setAttribute("class", "chart-label");
    label.textContent = v.toFixed(1);
    svg.appendChild(label);
  }

  // 折れ線
  const poly = document.createElementNS(ns, "polyline");
  poly.setAttribute(
    "points",
    data.map((p, i) => `${x(i)},${y(p[key])}`).join(" ")
  );
  poly.setAttribute("class", "chart-line");
  svg.appendChild(poly);

  // 点（最新のみアクセント色）
  data.forEach((p, i) => {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", x(i));
    c.setAttribute("cy", y(p[key]));
    c.setAttribute("r", i === data.length - 1 ? 5 : 3);
    c.setAttribute(
      "class",
      i === data.length - 1 ? "chart-dot-last" : "chart-dot"
    );
    svg.appendChild(c);
  });

  // 最新値ラベル
  const last = data[data.length - 1];
  const lastLabel = document.createElementNS(ns, "text");
  const lx = Math.min(x(data.length - 1), W - pad.right - 4);
  lastLabel.setAttribute("x", lx);
  lastLabel.setAttribute("y", Math.max(y(last[key]) - 10, 12));
  lastLabel.setAttribute("text-anchor", "end");
  lastLabel.setAttribute("class", "chart-value");
  lastLabel.textContent = `${last[key].toFixed(1)}${unit}`;
  svg.appendChild(lastLabel);

  // 日付ラベル（最初・最後）
  const first = data[0];
  const d1 = document.createElementNS(ns, "text");
  d1.setAttribute("x", pad.left);
  d1.setAttribute("y", H - 8);
  d1.setAttribute("class", "chart-label");
  d1.textContent = hbFormatDate(first.date);
  svg.appendChild(d1);

  const d2 = document.createElementNS(ns, "text");
  d2.setAttribute("x", W - pad.right);
  d2.setAttribute("y", H - 8);
  d2.setAttribute("text-anchor", "end");
  d2.setAttribute("class", "chart-label");
  d2.textContent = hbFormatDate(last.date);
  svg.appendChild(d2);

  container.innerHTML = "";
  container.appendChild(svg);
}

/** 直近N日分に絞る */
function hbFilterDays(points, days) {
  const limit = new Date();
  limit.setDate(limit.getDate() - days);
  limit.setHours(0, 0, 0, 0);
  return points.filter((p) => new Date(p.date + "T00:00:00") >= limit);
}

/** 今日の日付 YYYY-MM-DD */
function hbToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/** メンバー取得 */
function hbGetMember(id) {
  return HB_DATA.members.find((m) => m.id === id) || null;
}

/** ステータスバッジのクラス */
function hbStatusBadgeClass(status) {
  if (status === "在籍") return "badge badge-active";
  if (status === "体験") return "badge badge-trial";
  return "badge badge-paused";
}

/** テキストを安全にHTMLへ */
function hbEscape(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}
