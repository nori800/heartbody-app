/* =========================================================
 * 管理者画面スクリプト
 * ========================================================= */

"use strict";

(function () {
  /* ---------------- ビュー切り替え ---------------- */
  const views = document.querySelectorAll(".view");
  const navItems = document.querySelectorAll(".nav-item");
  const adminNav = document.getElementById("adminNav");
  const menuToggle = document.getElementById("menuToggle");
  const navBackdrop = document.getElementById("navBackdrop");

  function showView(name) {
    views.forEach((v) => {
      v.hidden = v.id !== "view-" + name;
    });
    // ナビのハイライト（詳細・新規登録は「会員」を現在位置にする）
    const navName =
      name === "member-detail" || name === "member-new" ? "members" : name;
    navItems.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.view === navName);
    });
    closeMenu();
    window.scrollTo(0, 0);
  }

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.view));
  });

  document.addEventListener("click", (e) => {
    const goto = e.target.closest("[data-goto]");
    if (goto) showView(goto.dataset.goto);
  });

  /* ---------------- モバイルメニュー ---------------- */
  function openMenu() {
    adminNav.classList.add("open");
    navBackdrop.hidden = false;
    menuToggle.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    adminNav.classList.remove("open");
    navBackdrop.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
  }

  menuToggle.addEventListener("click", () => {
    adminNav.classList.contains("open") ? closeMenu() : openMenu();
  });
  navBackdrop.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });

  /* ---------------- 共通ヘルパー ---------------- */
  function initials(name) {
    return hbEscape(name.trim().charAt(0));
  }

  function latestWeight(m) {
    return m.weights.length ? m.weights[m.weights.length - 1] : null;
  }

  function lastLogDate(m) {
    return m.logs.length ? m.logs[0].date : null;
  }

  /* ---------------- ダッシュボード ---------------- */
  function renderDashboard() {
    const t = new Date();
    document.getElementById("dashboardToday").textContent =
      `${t.getFullYear()}年${t.getMonth() + 1}月${t.getDate()}日の状況です。`;

    const s = HB_DATA.summary;
    const cards = [
      { label: "在籍会員数", value: s.totalMembers, unit: "名" },
      { label: "今月更新予定", value: s.renewalsThisMonth, unit: "名", note: "面談日程の確認を" },
      { label: "今日の体重登録", value: s.weighToday, unit: "名" },
      { label: "7日以上体重未登録", value: s.weighMissing7d, unit: "名", note: "様子うかがいの目安に", attention: true },
    ];
    document.getElementById("summaryGrid").innerHTML = cards
      .map(
        (c) => `
        <div class="summary-card${c.attention ? " attention" : ""}">
          <span class="summary-label">${c.label}</span>
          <span class="summary-value">${c.value}<small>${c.unit}</small></span>
          ${c.note ? `<span class="summary-note">${c.note}</span>` : ""}
        </div>`
      )
      .join("");

    // 更新が近い会員（30日以内・在籍/体験のみ）
    const soon = HB_DATA.members
      .filter((m) => m.status !== "休会中")
      .map((m) => ({ m, days: hbDaysUntil(m.renewal) }))
      .filter((x) => x.days >= 0 && x.days <= 30)
      .sort((a, b) => a.days - b.days);

    document.getElementById("renewalSoonList").innerHTML = soon.length
      ? soon
          .map(
            (x) => `
          <div class="renewal-item">
            <div>
              <strong>${hbEscape(x.m.name)}</strong>
              <span class="text-small text-muted">　更新日 ${hbFormatDate(x.m.renewal)}</span>
            </div>
            <span class="renewal-days${x.days <= 7 ? " soon" : ""}">あと${x.days}日</span>
            <button type="button" class="btn btn-secondary btn-sm" data-member="${x.m.id}">詳細</button>
          </div>`
          )
          .join("")
      : '<p class="text-muted text-small">30日以内に更新を迎える会員はいません。</p>';

    // 最近の記録
    const byLog = HB_DATA.members
      .filter((m) => m.logs.length)
      .sort((a, b) => (a.logs[0].date < b.logs[0].date ? 1 : -1))
      .slice(0, 3);
    const byWeight = HB_DATA.members
      .filter((m) => m.weights.length)
      .sort((a, b) =>
        latestWeight(a).date < latestWeight(b).date ? 1 : -1
      )
      .slice(0, 3);
    const byPhoto = HB_DATA.members
      .filter((m) => m.photos.length)
      .sort((a, b) => (a.photos[0].date < b.photos[0].date ? 1 : -1))
      .slice(0, 3);

    function activityRows(list, textFn) {
      return list
        .map(
          (m) => `
        <div class="activity-item">
          <div><strong>${hbEscape(m.name)}</strong>
            <span class="text-small text-muted">　${textFn(m)}</span></div>
          <button type="button" class="btn btn-secondary btn-sm" data-member="${m.id}">詳細</button>
        </div>`
        )
        .join("");
    }

    document.getElementById("recentActivity").innerHTML =
      `<p class="activity-group-title">最近トレーニングした会員</p>` +
      activityRows(byLog, (m) => `${hbFormatDate(m.logs[0].date)}　${hbEscape(m.logs[0].session)}`) +
      `<p class="activity-group-title">最近体重を登録した会員</p>` +
      activityRows(byWeight, (m) => `${hbFormatDate(latestWeight(m).date)}　${latestWeight(m).weight.toFixed(1)}kg`) +
      `<p class="activity-group-title">最近写真が追加された会員</p>` +
      activityRows(byPhoto, (m) => `${hbFormatDate(m.photos[0].date)}　${hbEscape(m.photos[0].caption)}`);

    // 今日の確認ポイント
    const checks = [];
    if (soon.length) {
      checks.push(`更新が近い会員が${soon.length}名います。面談・意向確認の日程を決めましょう。`);
    }
    checks.push(`体重が7日以上未登録の会員が${s.weighMissing7d}名います。次回来館時に声をかけてみましょう。`);
    const cautionMembers = HB_DATA.members.filter((m) => m.caution && m.status === "在籍");
    if (cautionMembers.length) {
      checks.push(
        `注意事項のある会員：${cautionMembers.map((m) => hbEscape(m.name)).join("、")}。セッション前に内容を確認してください。`
      );
    }
    document.getElementById("todayChecklist").innerHTML = checks
      .map((c) => `<li>${c}</li>`)
      .join("");
  }

  /* ---------------- 会員一覧 ---------------- */
  const memberSearch = document.getElementById("memberSearch");
  const statusFilter = document.getElementById("statusFilter");
  const sortSelect = document.getElementById("sortSelect");

  function renderMemberList() {
    const q = memberSearch.value.trim();
    const st = statusFilter.value;
    const sort = sortSelect.value;

    let list = HB_DATA.members.filter((m) => {
      const hitQ = !q || m.name.includes(q) || m.kana.includes(q);
      const hitS = !st || m.status === st;
      return hitQ && hitS;
    });

    if (sort === "name") list.sort((a, b) => a.kana.localeCompare(b.kana, "ja"));
    if (sort === "renewal") list.sort((a, b) => hbDaysUntil(a.renewal) - hbDaysUntil(b.renewal));
    if (sort === "joined") list.sort((a, b) => (a.joined < b.joined ? 1 : -1));

    document.getElementById("memberCount").textContent = `${list.length}名を表示しています。`;

    document.getElementById("memberList").innerHTML = list.length
      ? list
          .map((m) => {
            const w = latestWeight(m);
            const log = lastLogDate(m);
            return `
        <button type="button" class="member-card" data-member="${m.id}">
          <span class="ph ph-avatar" aria-hidden="true">${initials(m.name)}</span>
          <span>
            <span class="member-name">${hbEscape(m.name)}<span class="member-kana">${hbEscape(m.kana)}</span></span>
            <span class="text-small text-muted">　${m.ageGroup}</span>
          </span>
          <span class="${hbStatusBadgeClass(m.status)}">${m.status}</span>
          <span class="detail-hint">詳細 →</span>
          <span class="member-meta">
            <span>入会 <strong>${hbFormatDate(m.joined)}</strong></span>
            <span>更新 <strong>${hbFormatDate(m.renewal)}</strong></span>
            <span>最終トレーニング <strong>${log ? hbFormatDate(log) : "—"}</strong></span>
            <span>最新体重 <strong>${w ? w.weight.toFixed(1) + "kg" : "—"}</strong></span>
          </span>
        </button>`;
          })
          .join("")
      : '<p class="text-muted">該当する会員が見つかりませんでした。検索条件を変えてお試しください。</p>';
  }

  memberSearch.addEventListener("input", renderMemberList);
  statusFilter.addEventListener("change", renderMemberList);
  sortSelect.addEventListener("change", renderMemberList);

  /* ---------------- 会員詳細 ---------------- */
  let detailChartRange = 30;

  function openMemberDetail(id) {
    const m = hbGetMember(id);
    if (!m) return;

    const w = latestWeight(m);
    const prev = m.weights.length > 1 ? m.weights[m.weights.length - 2] : null;
    const diff = w && prev ? w.weight - prev.weight : null;

    const logsHtml = m.logs.length
      ? m.logs
          .map(
            (log) => `
        <div class="log-entry">
          <div class="log-head">
            <span class="log-date">${hbFormatDateFull(log.date)}　${hbEscape(log.session)}</span>
            <span class="text-small text-muted">体調：${hbEscape(log.condition)}／痛み：${hbEscape(log.pain || "なし")}</span>
          </div>
          <table class="exercise-table">
            <thead><tr><th>種目</th><th>重量</th><th>回数</th><th>セット</th></tr></thead>
            <tbody>
              ${log.exercises
                .map(
                  (ex) => `<tr>
                    <td>${hbEscape(ex.name)}</td>
                    <td>${ex.weight ? ex.weight + "kg" : "自重"}</td>
                    <td>${ex.reps}</td>
                    <td>${ex.sets}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
          ${log.sharedComment ? `<div class="shared-comment"><span class="label">会員共有コメント</span>${hbEscape(log.sharedComment)}</div>` : ""}
          ${log.adminMemo ? `<div class="admin-only" style="margin-top:8px;"><span class="admin-only-label">管理者専用メモ</span>${hbEscape(log.adminMemo)}</div>` : ""}
        </div>`
          )
          .join("")
      : '<p class="text-muted text-small mb-0">まだトレーニング記録がありません。</p>';

    const photosHtml = m.photos.length
      ? `<div class="media-grid">${m.photos
          .map(
            (p) => `
          <div class="media-item">
            <div class="ph">写真<br>プレースホルダー</div>
            <div class="media-info">
              <span class="date">${hbFormatDate(p.date)}</span>
              ${hbEscape(p.caption)}<br>
              <span class="${p.shared ? "badge badge-shared" : "badge badge-private"}">${p.shared ? "共有中" : "非共有"}</span>
            </div>
          </div>`
          )
          .join("")}</div>`
      : '<p class="text-muted text-small">写真はまだ登録されていません。</p>';

    const videosHtml = m.videos.length
      ? m.videos
          .map(
            (v) => `
        <div class="video-card">
          <span class="video-title">▶ ${hbEscape(v.title)}</span>
          <span class="video-url">${hbEscape(v.url)}</span>
          <span class="text-small">${hbEscape(v.caption)}</span>
          <span class="${v.shared ? "badge badge-shared" : "badge badge-private"}" style="align-self:flex-start;">${v.shared ? "共有中" : "非共有"}</span>
        </div>`
          )
          .join("")
      : '<p class="text-muted text-small mb-0">動画はまだ登録されていません。</p>';

    document.getElementById("memberDetail").innerHTML = `
      <div class="detail-header">
        <span class="ph ph-avatar" aria-hidden="true">${initials(m.name)}</span>
        <div>
          <h1>${hbEscape(m.name)}</h1>
          <span class="kana">${hbEscape(m.kana)}　${m.ageGroup}</span>
        </div>
        <span class="${hbStatusBadgeClass(m.status)}">${m.status}</span>
        <div class="detail-actions">
          <button type="button" class="btn btn-primary btn-sm" data-log-for="${m.id}">この会員の記録を登録</button>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">基本情報</h2>
        <dl class="def-list">
          <dt>入会日</dt><dd>${hbFormatDateFull(m.joined)}</dd>
          <dt>更新日</dt><dd>${hbFormatDateFull(m.renewal)}（あと${hbDaysUntil(m.renewal)}日）</dd>
          <dt>契約プラン</dt><dd>${hbEscape(m.plan)}</dd>
          <dt>目的</dt><dd>${hbEscape(m.goal)}</dd>
          <dt>在籍状態</dt><dd>${m.status}</dd>
        </dl>
      </div>

      <div class="card">
        <h2 class="card-title">注意事項</h2>
        ${
          m.caution
            ? `<div class="caution-panel"><p class="caution-title">セッション前に確認</p><p class="mb-0">${hbEscape(m.caution)}</p></div>`
            : '<p class="text-muted text-small mb-0">現在、登録されている注意事項はありません。</p>'
        }
        ${
          m.adminNote
            ? `<div class="admin-only" style="margin-top:12px;"><span class="admin-only-label">管理者専用メモ</span>${hbEscape(m.adminNote)}</div>`
            : ""
        }
      </div>

      <div class="card">
        <h2 class="card-title">体重</h2>
        <div class="weight-headline">
          <span class="big">${w ? w.weight.toFixed(1) : "—"}<small>kg</small></span>
          <span>前回との差：<strong>${hbDiffLabel(diff)}</strong></span>
          <span>体脂肪率：<strong>${w && typeof w.bodyFat === "number" ? w.bodyFat.toFixed(1) + "%" : "—"}</strong></span>
          <span class="text-small text-muted">最終測定 ${w ? hbFormatDate(w.date) : "—"}</span>
        </div>
        <p class="text-small text-muted">直近30日の推移です。数値の変化は目的や体調とあわせて確認しましょう。</p>
        <div class="chart-wrap" id="detailChart"></div>
        <details>
          <summary style="cursor:pointer; min-height:44px; display:flex; align-items:center; font-weight:600;">履歴一覧を開く</summary>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>日付</th><th>体重</th><th>体脂肪率</th></tr></thead>
              <tbody>
                ${m.weights
                  .slice(-12)
                  .reverse()
                  .map((p) => `<tr><td>${hbFormatDateFull(p.date)}</td><td>${p.weight.toFixed(1)}kg</td><td>${typeof p.bodyFat === "number" ? p.bodyFat.toFixed(1) + "%" : "—"}</td></tr>`)
                  .join("")}
              </tbody>
            </table>
          </div>
        </details>
      </div>

      <div class="card">
        <h2 class="card-title">トレーニング記録</h2>
        ${logsHtml}
      </div>

      <div class="card">
        <h2 class="card-title">次回内容</h2>
        <div class="shared-comment"><span class="label">会員へ共有する次回目標</span>${hbEscape(m.nextGoalShared || "未設定")}</div>
        <div class="admin-only" style="margin-top:10px;"><span class="admin-only-label">管理者専用の次回指導メモ</span>${hbEscape(m.nextMemoAdmin || "未設定")}</div>
      </div>

      <div class="card">
        <h2 class="card-title">写真</h2>
        ${photosHtml}
      </div>

      <div class="card">
        <h2 class="card-title">動画</h2>
        ${videosHtml}
      </div>
    `;

    hbRenderLineChart(
      document.getElementById("detailChart"),
      hbFilterDays(m.weights, detailChartRange)
    );

    showView("member-detail");
  }

  // 会員カード・詳細ボタンの共通ハンドラ
  document.addEventListener("click", (e) => {
    const memberBtn = e.target.closest("[data-member]");
    if (memberBtn) {
      openMemberDetail(memberBtn.dataset.member);
      return;
    }
    const logFor = e.target.closest("[data-log-for]");
    if (logFor) {
      document.getElementById("logMember").value = logFor.dataset.logFor;
      showView("log");
    }
  });

  /* ---------------- トレーニングログ登録 ---------------- */
  const logMember = document.getElementById("logMember");
  const exerciseRows = document.getElementById("exerciseRows");
  let exerciseRowId = 0;

  logMember.innerHTML = HB_DATA.members
    .filter((m) => m.status !== "休会中")
    .map((m) => `<option value="${m.id}">${hbEscape(m.name)}（${m.ageGroup}）</option>`)
    .join("");

  document.getElementById("logDate").value = hbToday();

  const suggestList = document.createElement("datalist");
  suggestList.id = "exerciseSuggestions";
  document.body.appendChild(suggestList);

  /** 種目マスタから入力候補（datalist）を作り直す */
  function rebuildExerciseSuggestions() {
    // カテゴリ順 → 名前順で並べる
    const order = HB_DATA.exerciseCategories;
    const sorted = HB_DATA.exerciseMaster
      .slice()
      .sort(
        (a, b) =>
          order.indexOf(a.category) - order.indexOf(b.category) ||
          a.name.localeCompare(b.name, "ja")
      );
    suggestList.innerHTML = sorted
      .map(
        (ex) =>
          `<option value="${hbEscape(ex.name)}" label="${hbEscape(ex.category)}"></option>`
      )
      .join("");
  }

  rebuildExerciseSuggestions();

  function addExerciseRow(data) {
    exerciseRowId += 1;
    const row = document.createElement("div");
    row.className = "exercise-row";
    row.innerHTML = `
      <input type="text" class="ex-name" list="exerciseSuggestions"
        placeholder="種目名" aria-label="種目名" value="${hbEscape(data?.name || "")}" />
      <input type="number" class="ex-weight" min="0" step="0.5" inputmode="decimal"
        placeholder="重量" aria-label="重量（kg）" value="${data?.weight ?? ""}" />
      <input type="number" class="ex-reps" min="0" inputmode="numeric"
        placeholder="回数" aria-label="回数" value="${data?.reps ?? ""}" />
      <input type="number" class="ex-sets" min="0" inputmode="numeric"
        placeholder="セット" aria-label="セット数" value="${data?.sets ?? ""}" />
      <button type="button" class="btn btn-secondary btn-sm ex-remove" aria-label="この種目行を削除">削除</button>
    `;
    row.querySelector(".ex-remove").addEventListener("click", () => {
      if (exerciseRows.children.length <= 1) {
        hbToast("種目は1行以上必要です。");
        return;
      }
      row.remove();
    });
    exerciseRows.appendChild(row);
  }

  addExerciseRow();

  document.getElementById("addExercise").addEventListener("click", () => addExerciseRow());

  document.getElementById("copyLastLog").addEventListener("click", () => {
    const m = hbGetMember(logMember.value);
    if (!m || !m.logs.length) {
      hbToast("この会員の前回記録が見つかりませんでした。");
      return;
    }
    const last = m.logs[0];
    exerciseRows.innerHTML = "";
    last.exercises.forEach((ex) => addExerciseRow(ex));
    document.getElementById("logSessionMemo").value = last.sessionMemo || "";
    document.getElementById("logNextGoal").value = m.nextGoalShared || "";
    document.getElementById("logNextMemo").value = m.nextMemoAdmin || "";
    hbToast(`${m.name}さんの前回記録（${hbFormatDate(last.date)}）を複製しました。`);
  });

  document.getElementById("logForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const m = hbGetMember(logMember.value);
    const names = [...exerciseRows.querySelectorAll(".ex-name")]
      .map((i) => i.value.trim())
      .filter(Boolean);
    if (!names.length) {
      hbToast("種目名を1つ以上入力してください。");
      return;
    }
    hbToast(`${m ? m.name + "さんの" : ""}記録を保存しました（デモのため保存はされません）。`);
    e.target.reset();
    document.getElementById("logDate").value = hbToday();
    exerciseRows.innerHTML = "";
    addExerciseRow();
  });

  /* ---------------- 新規会員登録 ---------------- */
  document.getElementById("nmJoined").value = hbToday();
  document.getElementById("newMemberForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("nmName").value.trim();
    if (!name) {
      hbToast("氏名を入力してください。");
      return;
    }
    hbToast(`${name}さんの登録が完了しました（デモのため保存はされません）。`);
    e.target.reset();
    document.getElementById("nmJoined").value = hbToday();
    showView("members");
  });

  /* ---------------- 種目マスタ（設定） ---------------- */
  const emCategory = document.getElementById("emCategory");
  emCategory.innerHTML = HB_DATA.exerciseCategories
    .map((c) => `<option>${hbEscape(c)}</option>`)
    .join("");

  function renderExerciseMaster() {
    const order = HB_DATA.exerciseCategories;
    const groups = order
      .map((cat) => ({
        cat,
        items: HB_DATA.exerciseMaster
          .filter((ex) => ex.category === cat)
          .sort((a, b) => a.name.localeCompare(b.name, "ja")),
      }))
      .filter((g) => g.items.length);

    document.getElementById("exerciseMasterList").innerHTML = groups.length
      ? groups
          .map(
            (g) => `
        <p class="master-cat-title">${hbEscape(g.cat)}（${g.items.length}件）</p>
        <ul class="master-list">
          ${g.items
            .map(
              (ex) => `
            <li>
              <span>${hbEscape(ex.name)}</span>
              <button type="button" class="btn btn-secondary btn-sm"
                data-del-exercise="${hbEscape(ex.name)}"
                aria-label="種目「${hbEscape(ex.name)}」を削除">削除</button>
            </li>`
            )
            .join("")}
        </ul>`
          )
          .join("")
      : '<p class="text-muted text-small mb-0">登録されている種目がありません。</p>';
  }

  document.getElementById("exerciseMasterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("emName");
    const name = nameInput.value.trim();
    if (!name) {
      hbToast("種目名を入力してください。");
      return;
    }
    if (HB_DATA.exerciseMaster.some((ex) => ex.name === name)) {
      hbToast(`「${name}」はすでに登録されています。`);
      return;
    }
    HB_DATA.exerciseMaster.push({ name, category: emCategory.value });
    nameInput.value = "";
    renderExerciseMaster();
    rebuildExerciseSuggestions();
    hbToast(`種目「${name}」を追加しました。入力候補に反映されます。`);
  });

  document.addEventListener("click", (e) => {
    const del = e.target.closest("[data-del-exercise]");
    if (!del) return;
    const name = del.dataset.delExercise;
    if (!window.confirm(`種目「${name}」をマスタから削除します。よろしいですか？\n（登録済みの過去の記録はそのまま残ります）`)) {
      return;
    }
    HB_DATA.exerciseMaster = HB_DATA.exerciseMaster.filter((ex) => ex.name !== name);
    renderExerciseMaster();
    rebuildExerciseSuggestions();
    hbToast(`種目「${name}」を削除しました。`);
  });

  /* ---------------- 写真・動画（管理） ---------------- */
  function renderAdminMedia() {
    const container = document.getElementById("adminMediaList");
    const withMedia = HB_DATA.members.filter((m) => m.photos.length || m.videos.length);
    container.innerHTML = withMedia
      .map(
        (m) => `
      <div class="card">
        <h2 class="card-title">${hbEscape(m.name)}さん</h2>
        ${
          m.photos.length
            ? `<div class="media-grid">${m.photos
                .map(
                  (p) => `
              <div class="media-item">
                <div class="ph">写真<br>プレースホルダー</div>
                <div class="media-info">
                  <span class="date">${hbFormatDate(p.date)}</span>
                  ${hbEscape(p.caption)}<br>
                  <span class="${p.shared ? "badge badge-shared" : "badge badge-private"}" id="badge-${p.id}">${p.shared ? "共有中" : "非共有"}</span>
                  <button type="button" class="btn btn-secondary btn-sm media-toggle" data-toggle-photo="${m.id}:${p.id}">
                    ${p.shared ? "非共有にする" : "会員に共有する"}
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm media-toggle media-delete" data-delete-photo="${m.id}:${p.id}"
                    aria-label="${hbFormatDate(p.date)}の写真「${hbEscape(p.caption)}」を削除">この写真を削除</button>
                </div>
              </div>`
                )
                .join("")}</div>`
            : ""
        }
        ${
          m.videos.length
            ? m.videos
                .map(
                  (v) => `
            <div class="video-card" style="margin-top:12px;">
              <span class="video-title">▶ ${hbEscape(v.title)}</span>
              <span class="video-url">${hbEscape(v.url)}</span>
              <div class="flex-between">
                <span class="${v.shared ? "badge badge-shared" : "badge badge-private"}">${v.shared ? "共有中" : "非共有"}</span>
                <span class="video-actions">
                  <button type="button" class="btn btn-secondary btn-sm" data-toggle-video="${m.id}:${v.id}">
                    ${v.shared ? "非共有にする" : "会員に共有する"}
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm media-delete" data-delete-video="${m.id}:${v.id}"
                    aria-label="動画「${hbEscape(v.title)}」を削除">削除</button>
                </span>
              </div>
            </div>`
                )
                .join("")
            : ""
        }
      </div>`
      )
      .join("");
  }

  document.addEventListener("click", (e) => {
    const pBtn = e.target.closest("[data-toggle-photo]");
    const vBtn = e.target.closest("[data-toggle-video]");
    if (!pBtn && !vBtn) return;
    const [mid, iid] = (pBtn || vBtn).dataset[pBtn ? "togglePhoto" : "toggleVideo"].split(":");
    const m = hbGetMember(mid);
    const item = (pBtn ? m.photos : m.videos).find((x) => x.id === iid);
    item.shared = !item.shared;
    renderAdminMedia();
    hbToast(item.shared ? "会員に共有しました。" : "非共有に変更しました。");
  });

  // 写真・動画の削除（確認ダイアログ付き）
  document.addEventListener("click", (e) => {
    const pBtn = e.target.closest("[data-delete-photo]");
    const vBtn = e.target.closest("[data-delete-video]");
    if (!pBtn && !vBtn) return;
    const [mid, iid] = (pBtn || vBtn).dataset[pBtn ? "deletePhoto" : "deleteVideo"].split(":");
    const m = hbGetMember(mid);
    if (pBtn) {
      const item = m.photos.find((x) => x.id === iid);
      if (!window.confirm(`${m.name}さんの写真「${item.caption}」（${hbFormatDate(item.date)}）を削除します。よろしいですか？`)) {
        return;
      }
      m.photos = m.photos.filter((x) => x.id !== iid);
      hbToast("写真を削除しました。");
    } else {
      const item = m.videos.find((x) => x.id === iid);
      if (!window.confirm(`${m.name}さんの動画「${item.title}」を削除します。よろしいですか？`)) {
        return;
      }
      m.videos = m.videos.filter((x) => x.id !== iid);
      hbToast("動画を削除しました。");
    }
    renderAdminMedia();
    renderDashboard(); // 「最近写真が追加された会員」を更新
  });

  /* ---------------- 更新管理 ---------------- */
  function renderRenewals() {
    const rows = HB_DATA.members
      .slice()
      .sort((a, b) => hbDaysUntil(a.renewal) - hbDaysUntil(b.renewal))
      .map((m) => {
        const days = hbDaysUntil(m.renewal);
        const daysLabel =
          days < 0 ? `${Math.abs(days)}日経過` : `あと${days}日`;
        return `
        <tr>
          <td><strong>${hbEscape(m.name)}</strong></td>
          <td>${hbFormatDateFull(m.renewal)}</td>
          <td>${days >= 0 && days <= 30 ? `<span class="badge badge-warning">${daysLabel}</span>` : daysLabel}</td>
          <td><span class="${hbStatusBadgeClass(m.status)}">${m.status}</span></td>
          <td><button type="button" class="btn btn-secondary btn-sm" data-member="${m.id}">詳細</button></td>
        </tr>`;
      })
      .join("");
    document.getElementById("renewalTable").innerHTML = rows;
  }

  /* ---------------- 初期描画 ---------------- */
  renderDashboard();
  renderMemberList();
  renderAdminMedia();
  renderRenewals();
  renderExerciseMaster();
})();
