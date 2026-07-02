/* =========================================================
 * 会員画面スクリプト
 * ========================================================= */

"use strict";

(function () {
  const me = hbGetMember(HB_DATA.currentMemberId);

  // 会員が入力した詳細情報（デモ用・メモリ内のみ）
  const weightDetails = {}; // date -> {bodyFat, condition, memo}
  if (me.weights.length) {
    const lastDate = me.weights[me.weights.length - 1].date;
    weightDetails[lastDate] = {
      bodyFat: me.lastWeightDetail.bodyFat,
      condition: me.lastWeightDetail.condition,
      memo: me.lastWeightDetail.memo,
    };
  }

  let chartRange = 30;
  let chartMetric = "weight"; // "weight" | "bodyFat"

  const METRICS = {
    weight: { key: "weight", unit: "kg", label: "体重" },
    bodyFat: { key: "bodyFat", unit: "%", label: "体脂肪率" },
  };

  /* ---------------- ヘッダー・挨拶 ---------------- */
  document.getElementById("memberNameChip").textContent = `${me.name}さん`;
  document.getElementById("greetingText").textContent =
    `${hbGreeting()}、${me.name.split(" ").pop()}さん。`;

  /* ---------------- ビュー切り替え（下部ナビ） ---------------- */
  const views = document.querySelectorAll(".view");
  const navItems = document.querySelectorAll(".mnav-item");

  function showView(name) {
    views.forEach((v) => (v.hidden = v.id !== "view-" + name));
    navItems.forEach((btn) =>
      btn.classList.toggle("is-active", btn.dataset.view === name)
    );
    window.scrollTo(0, 0);
  }

  navItems.forEach((btn) =>
    btn.addEventListener("click", () => showView(btn.dataset.view))
  );

  document.addEventListener("click", (e) => {
    const goto = e.target.closest("[data-goto]");
    if (goto) showView(goto.dataset.goto);
  });

  /* ---------------- 体重まわり ---------------- */
  function prevWeightOfToday() {
    // 今日以外で最新の記録
    const today = hbToday();
    const list = me.weights.filter((p) => p.date !== today);
    return list.length ? list[list.length - 1] : null;
  }

  function renderPrevWeightInfo() {
    const prev = prevWeightOfToday();
    document.getElementById("prevWeightInfo").textContent = prev
      ? `前回：${prev.weight.toFixed(1)}kg（${hbFormatDate(prev.date)} 測定）`
      : "はじめての記録です。";
  }

  function renderCharts() {
    const metric = METRICS[chartMetric];
    const points = hbFilterDays(me.weights, chartRange);
    hbRenderLineChart(document.getElementById("homeChart"), points, metric);
    hbRenderLineChart(document.getElementById("weightChart"), points, metric);

    document.getElementById("homeChartTitle").textContent = `${metric.label}推移`;
    document.getElementById("weightChartTitle").textContent = `${metric.label}の推移グラフ`;

    // 最新値と7日前との差（表示中の指標で計算）
    const withValue = me.weights.filter(
      (p) => typeof p[metric.key] === "number" && !isNaN(p[metric.key])
    );
    const latest = withValue[withValue.length - 1];
    const weekAgoList = hbFilterDays(withValue, 7);
    const base = weekAgoList.length ? weekAgoList[0] : null;
    const diff = latest && base ? latest[metric.key] - base[metric.key] : null;
    document.getElementById("homeWeightSummary").textContent = latest
      ? `最新 ${latest[metric.key].toFixed(1)}${metric.unit} ／ 7日前との差 ${hbDiffLabel(diff).replace("kg", metric.unit)}`
      : "";
  }

  function renderWeightHistory() {
    const rows = me.weights
      .slice(-14)
      .reverse()
      .map((p) => {
        const d = weightDetails[p.date] || {};
        const fat =
          typeof p.bodyFat === "number" && !isNaN(p.bodyFat)
            ? p.bodyFat
            : d.bodyFat;
        return `<tr>
          <td>${hbFormatDateFull(p.date)}</td>
          <td>${p.weight.toFixed(1)}kg</td>
          <td>${typeof fat === "number" && !isNaN(fat) ? fat.toFixed(1) + "%" : "—"}</td>
          <td>${hbEscape([d.condition, d.memo].filter(Boolean).join("／")) || "—"}</td>
        </tr>`;
      })
      .join("");
    document.getElementById("weightHistoryTable").innerHTML = rows;
  }

  function addWeight(value, bodyFat, detail) {
    const today = hbToday();
    const idx = me.weights.findIndex((p) => p.date === today);
    const entry = { date: today, weight: value };
    if (typeof bodyFat === "number" && !isNaN(bodyFat)) {
      entry.bodyFat = bodyFat;
    } else if (idx >= 0 && typeof me.weights[idx].bodyFat === "number") {
      entry.bodyFat = me.weights[idx].bodyFat; // 上書き時、未入力なら既存値を保持
    }
    if (idx >= 0) {
      me.weights[idx] = entry; // 同日再登録は上書き
    } else {
      me.weights.push(entry);
    }
    if (detail) weightDetails[today] = detail;
    renderCharts();
    renderWeightHistory();
    renderPrevWeightInfo();
    hbToast("記録しました。小さな積み重ねを確認していきましょう。");
  }

  function readWeightInput(input) {
    const v = parseFloat(input.value);
    if (isNaN(v) || v < 20 || v > 200) {
      hbToast("体重は20〜200の範囲の数値で入力してください。");
      return null;
    }
    return Math.round(v * 10) / 10;
  }

  function readBodyFatInput(input) {
    if (!input.value.trim()) return null; // 任意項目
    const v = parseFloat(input.value);
    if (isNaN(v) || v < 1 || v > 70) {
      hbToast("体脂肪率は1〜70の範囲の数値で入力してください。");
      return undefined; // 入力エラー
    }
    return Math.round(v * 10) / 10;
  }

  // ホームの登録フォーム
  document.getElementById("homeWeightForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("homeWeightInput");
    const v = readWeightInput(input);
    if (v === null) return;
    const fatInput = document.getElementById("homeBodyFat");
    const bodyFat = readBodyFatInput(fatInput);
    if (bodyFat === undefined) return;
    addWeight(v, bodyFat, {
      condition: document.getElementById("homeCondition").value,
      memo: document.getElementById("homeMemo").value.trim(),
    });
    input.value = "";
    fatInput.value = "";
    document.getElementById("homeMemo").value = "";
  });

  // 詳細項目の開閉
  const detailToggle = document.getElementById("detailToggle");
  const detailFields = document.getElementById("weightDetailFields");
  detailToggle.addEventListener("click", () => {
    const open = detailFields.hidden;
    detailFields.hidden = !open;
    detailToggle.setAttribute("aria-expanded", String(open));
    detailToggle.textContent = open ? "詳細項目を閉じる" : "詳細項目を開く";
  });

  // 体重画面のクイック登録
  document.getElementById("quickWeightForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("quickWeightInput");
    const v = readWeightInput(input);
    if (v === null) return;
    const fatInput = document.getElementById("quickBodyFat");
    const bodyFat = readBodyFatInput(fatInput);
    if (bodyFat === undefined) return;
    addWeight(v, bodyFat, null);
    input.value = "";
    fatInput.value = "";
  });

  // 期間・指標の切り替え（ホーム・体重画面の両方で状態を共有）
  document.querySelectorAll(".range-switch").forEach((group) => {
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".range-btn");
      if (!btn) return;
      if (btn.classList.contains("metric-btn")) {
        chartMetric = btn.dataset.metric;
        document.querySelectorAll(".metric-btn").forEach((b) =>
          b.classList.toggle("is-active", b.dataset.metric === chartMetric)
        );
      } else {
        chartRange = Number(btn.dataset.range);
        document.querySelectorAll(".range-btn:not(.metric-btn)").forEach((b) =>
          b.classList.toggle("is-active", Number(b.dataset.range) === chartRange)
        );
      }
      renderCharts();
    });
  });

  /* ---------------- トレーニング ---------------- */
  function trainingCard(log, withDetail) {
    const prevLog = me.logs[me.logs.indexOf(log) + 1] || null;

    const detailRows = log.exercises
      .map((ex) => {
        let compare = "";
        if (prevLog) {
          const prevEx = prevLog.exercises.find((p) => p.name === ex.name);
          if (prevEx) {
            const d = ex.weight - prevEx.weight;
            compare =
              d === 0
                ? "前回と同じ重量"
                : `前回 ${prevEx.weight}kg → 今回 ${ex.weight}kg`;
          }
        }
        return `<tr>
          <td>${hbEscape(ex.name)}</td>
          <td>${ex.weight ? ex.weight + "kg" : "自重"}</td>
          <td>${ex.reps}</td>
          <td>${ex.sets}</td>
          <td class="compare-note">${compare || "—"}</td>
        </tr>`;
      })
      .join("");

    return `
      <div class="training-card">
        <div class="tc-head">
          <span class="tc-date">${hbFormatDateFull(log.date)}</span>
          <span class="tc-count">${hbEscape(log.session)}・${log.exercises.length}種目</span>
        </div>
        ${
          log.sharedComment
            ? `<div class="trainer-comment"><span class="label">トレーナーより</span>${hbEscape(log.sharedComment)}</div>`
            : ""
        }
        ${
          withDetail
            ? `<details class="tc-detail">
                <summary>詳細を見る</summary>
                <div class="table-scroll">
                  <table class="data-table">
                    <thead><tr><th>種目</th><th>重量</th><th>回数</th><th>セット</th><th>前回との比較</th></tr></thead>
                    <tbody>${detailRows}</tbody>
                  </table>
                </div>
                <div class="trainer-comment" style="margin-top:10px;">
                  <span class="label">次回目標</span>${hbEscape(me.nextGoalShared)}
                </div>
              </details>`
            : `<button type="button" class="btn btn-ghost btn-sm" data-goto="training">詳細を見る</button>`
        }
      </div>`;
  }

  function renderTraining() {
    // ホームには直近1件
    const recent = me.logs[0];
    document.getElementById("homeRecentTraining").innerHTML = recent
      ? trainingCard(recent, false)
      : '<p class="text-muted text-small">まだトレーニング記録がありません。</p>';

    // 履歴画面には全件（詳細付き）
    document.getElementById("trainingList").innerHTML = me.logs.length
      ? me.logs.map((log) => trainingCard(log, true)).join("")
      : '<p class="text-muted">まだトレーニング記録がありません。</p>';
  }

  /* ---------------- 次回目標 ---------------- */
  document.getElementById("homeNextGoal").textContent = me.nextGoalShared;

  /* ---------------- 写真・動画 ---------------- */
  function sharedPhotos(type) {
    return me.photos.filter((p) => p.shared && p.type === type);
  }

  function sharedVideos() {
    return me.videos.filter((v) => v.shared);
  }

  function photoItem(p) {
    return `
      <div class="member-media-item">
        <div class="ph">写真<br>プレースホルダー</div>
        <div class="media-info">
          <span class="date">${hbFormatDate(p.date)} 撮影</span>
          ${hbEscape(p.caption)}
        </div>
      </div>`;
  }

  function videoCard(v) {
    return `
      <div class="video-card">
        <span class="video-title">▶ ${hbEscape(v.title)}</span>
        <span class="text-small text-muted">${hbFormatDate(v.date)} 共有</span>
        <span class="text-small">${hbEscape(v.caption)}</span>
        <a class="btn btn-secondary btn-sm" href="${hbEscape(v.url)}" target="_blank" rel="noopener">
          外部動画を見る
        </a>
      </div>`;
  }

  function renderMediaTab(tab) {
    const container = document.getElementById("mediaTabContent");
    const photos = sharedPhotos(tab);
    const videos = tab === "form" ? sharedVideos() : [];

    let html = "";

    html += photos.length
      ? `<div class="member-media-grid">${photos.map(photoItem).join("")}</div>`
      : '<p class="text-muted text-small">共有された写真はまだありません。</p>';

    if (tab === "body" && photos.length >= 2) {
      // 比較モック（2枚を横並び）
      const a = photos[photos.length - 1];
      const b = photos[0];
      html += `
        <div class="compare-block">
          <h3 class="mb-0">見比べてみる</h3>
          <p class="text-small text-muted mb-0">時期の違う2枚を並べています。変化はゆっくりで大丈夫です。</p>
          <div class="compare-row">
            <figure>
              <div class="ph">写真<br>プレースホルダー</div>
              <figcaption>${hbFormatDate(a.date)}</figcaption>
            </figure>
            <figure>
              <div class="ph">写真<br>プレースホルダー</div>
              <figcaption>${hbFormatDate(b.date)}</figcaption>
            </figure>
          </div>
        </div>`;
    }

    if (tab === "form") {
      html += videos.length
        ? `<div style="margin-top:16px;">${videos.map(videoCard).join("")}</div>`
        : "";
    }

    container.innerHTML = html;
  }

  document.querySelectorAll(".media-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      document.querySelectorAll(".media-tab").forEach((b) => {
        const active = b === tabBtn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderMediaTab(tabBtn.dataset.tab);
    });
  });

  // ホームの「最近共有された写真・動画」
  function renderHomeMedia() {
    const photos = me.photos.filter((p) => p.shared).slice(0, 2);
    const videos = sharedVideos().slice(0, 1);
    document.getElementById("homeRecentMedia").innerHTML =
      (photos.length
        ? `<div class="member-media-grid">${photos.map(photoItem).join("")}</div>`
        : "") +
      (videos.length ? `<div style="margin-top:12px;">${videos.map(videoCard).join("")}</div>` : "") ||
      '<p class="text-muted text-small">共有された写真・動画はまだありません。</p>';
  }

  /* ---------------- 設定 ---------------- */
  document.getElementById("settingAccount").innerHTML = `
    <dt>お名前</dt><dd>${hbEscape(me.name)}（${hbEscape(me.kana)}）</dd>
    <dt>契約プラン</dt><dd>${hbEscape(me.plan)}</dd>
    <dt>入会日</dt><dd>${hbFormatDateFull(me.joined)}</dd>
  `;

  /* ---------------- 初期描画 ---------------- */
  renderPrevWeightInfo();
  renderCharts();
  renderWeightHistory();
  renderTraining();
  renderMediaTab("body");
  renderHomeMedia();
})();
