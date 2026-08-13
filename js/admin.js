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
  const desktopNavQuery = window.matchMedia("(min-width: 960px)");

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
    closeMenu(true);
    window.scrollTo(0, 0);
  }

  function focusAfterViewChange(element) {
    if (!element || typeof element.focus !== "function") return;
    const moveFocus = () => {
      if ("isConnected" in element && !element.isConnected) return;
      element.focus();
    };
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(moveFocus);
    } else {
      setTimeout(moveFocus, 0);
    }
  }

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.view));
  });

  document.addEventListener("click", (e) => {
    const goto = e.target.closest("[data-goto]");
    if (goto) showView(goto.dataset.goto);
  });

  /* ---------------- モバイルメニュー ---------------- */
  function setNavInteractive(interactive) {
    adminNav.inert = !interactive;
    adminNav.setAttribute("aria-hidden", String(!interactive));
  }

  function openMenu() {
    if (desktopNavQuery.matches) return;
    adminNav.classList.add("open");
    navBackdrop.hidden = false;
    menuToggle.setAttribute("aria-expanded", "true");
    setNavInteractive(true);
    const current = adminNav.querySelector(".nav-item.is-active") || adminNav.querySelector(".nav-item");
    focusAfterViewChange(current);
  }

  function closeMenu(restoreFocus) {
    const wasOpen = adminNav.classList.contains("open");
    if (restoreFocus && wasOpen && !desktopNavQuery.matches) menuToggle.focus();
    adminNav.classList.remove("open");
    navBackdrop.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    if (!desktopNavQuery.matches) setNavInteractive(false);
  }

  function syncNavAccessibility() {
    if (desktopNavQuery.matches) {
      adminNav.classList.remove("open");
      navBackdrop.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
      setNavInteractive(true);
    } else if (!adminNav.classList.contains("open")) {
      setNavInteractive(false);
    }
  }

  menuToggle.addEventListener("click", () => {
    adminNav.classList.contains("open") ? closeMenu(true) : openMenu();
  });
  navBackdrop.addEventListener("click", () => closeMenu(true));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && adminNav.classList.contains("open")) closeMenu(true);
  });
  desktopNavQuery.addEventListener("change", syncNavAccessibility);
  syncNavAccessibility();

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
  const dashboardWork = document.getElementById("dashboardWork");
  const dashboardMemberJump = document.getElementById("dashboardMemberJump");
  const dashboardMemberSearch = document.getElementById("dashboardMemberSearch");
  const dashboardMemberSuggestions = document.getElementById("dashboardMemberSuggestions");
  const dashboardSearchToggle = document.getElementById("dashboardSearchToggle");
  const dashboardFilterTabs = document.getElementById("dashboardFilterTabs");
  const dashboardFilterSelect = document.getElementById("dashboardFilterSelect");
  const dashboardSummary = document.getElementById("dashboardSummary");
  const workItemDialog = document.getElementById("workItemDialog");
  const workItemForm = document.getElementById("workItemForm");
  const workItemMember = document.getElementById("workItemMember");
  const workItemDue = document.getElementById("workItemDue");
  const workItemReason = document.getElementById("workItemReason");
  const workItemError = document.getElementById("workItemError");
  const workItemResultDialog = document.getElementById("workItemResultDialog");
  const workItemResultForm = document.getElementById("workItemResultForm");
  const workItemNextDue = document.getElementById("workItemNextDue");
  const workItemNextDueField = document.getElementById("workItemNextDueField");
  const workItemResultNote = document.getElementById("workItemResultNote");
  const workItemResultError = document.getElementById("workItemResultError");
  const mobileDashboardQuery = window.matchMedia("(max-width: 959px)");
  const manualTypes = new Set(["follow-up", "other"]);
  let dashboardFilter = "all";
  let manualWorkItems = [
    {
      id: "manual-1",
      memberId: "m08",
      type: "follow-up",
      due: hbToday(),
      reason: "体験後の連絡予定",
      completed: false,
    },
    {
      id: "manual-2",
      memberId: "m03",
      type: "follow-up",
      due: addDays(hbToday(), 4),
      reason: "次回日程の確認",
      completed: false,
    },
  ];
  const automaticWorkResults = new Map();
  let nextManualWorkItemId = 3;
  let currentWorkTarget = null;
  let currentWorkTrigger = null;

  function daysSince(date) {
    return date ? -hbDaysUntil(date) : null;
  }

  function addDays(date, days) {
    const value = new Date(`${date}T00:00:00`);
    value.setDate(value.getDate() + days);
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(
      value.getDate()
    ).padStart(2, "0")}`;
  }

  function isValidDateString(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const date = new Date(`${value}T00:00:00`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === Number(match[1]) &&
      date.getMonth() + 1 === Number(match[2]) &&
      date.getDate() === Number(match[3])
    );
  }

  function membershipLabel(member) {
    if (member.status === "体験") return "体験中";
    if (member.status !== "在籍") return member.status;
    const joined = new Date(`${member.joined}T00:00:00`);
    const today = new Date(`${hbToday()}T00:00:00`);
    let months = (today.getFullYear() - joined.getFullYear()) * 12 + today.getMonth() - joined.getMonth();
    if (today.getDate() < joined.getDate()) months -= 1;
    return `在籍${Math.max(0, months)}ヶ月`;
  }

  function memberContext(member) {
    const lastDate = lastLogDate(member);
    const lastRecord = lastDate ? `最終記録${daysSince(lastDate)}日前` : "トレーニング記録なし";
    return `${membershipLabel(member)}・${member.plan}・${lastRecord}`;
  }

  function getAllDashboardWorkItems() {
    const renewalItems = HB_DATA.members
      .filter((member) => member.status === "在籍")
      .flatMap((member) => {
        const id = `renewal-${member.id}`;
        const recorded = automaticWorkResults.get(id);
        if (recorded?.completed) return [];
        const due = recorded?.due || member.renewal;
        const days = hbDaysUntil(due);
        let reason = "契約更新日が近づいています";
        if (days < 0) reason = "契約更新日を過ぎています";
        if (days === 0) reason = "契約更新日です";
        if (recorded?.due) reason = "更新対応の次回期限です";
        return [{
          id,
          type: "renewal",
          due,
          memberId: member.id,
          memberName: member.name,
          memberContext: memberContext(member),
          reason,
          actionLabel: "対応を記録",
          action: "renewal",
        }];
      });

    const recordGapItems = HB_DATA.members
      .filter((member) => member.status === "在籍")
      .map((member) => ({ member, lastDate: lastLogDate(member) }))
      .filter(({ lastDate }) => lastDate && daysSince(lastDate) > 14)
      .map(({ member, lastDate }) => ({
        id: `record-gap-${member.id}`,
        type: "record-gap",
        due: addDays(lastDate, 15),
        memberId: member.id,
        memberName: member.name,
        memberContext: memberContext(member),
        reason: `最終トレーニング記録から${daysSince(lastDate)}日経過しています`,
        actionLabel: "会員を確認",
        action: "member",
      }));

    const manualItems = manualWorkItems
      .filter((item) => !item.completed)
      .map((item) => {
        const member = hbGetMember(item.memberId);
        return {
          ...item,
          memberName: member ? member.name : "削除された会員",
          memberContext: member ? memberContext(member) : "会員情報なし",
          actionLabel: "対応を記録",
          action: "manual",
        };
      });

    const manualFollowUpMembers = new Set(
      manualWorkItems.filter((item) => item.type === "follow-up").map((item) => item.memberId)
    );
    const trialItems = HB_DATA.members
      .filter((member) => member.status === "体験" && !manualFollowUpMembers.has(member.id))
      .map((member) => ({
        id: `trial-follow-up-${member.id}`,
        type: "follow-up",
        due: hbToday(),
        memberId: member.id,
        memberName: member.name,
        memberContext: memberContext(member),
        reason: "体験後の連絡状況を確認してください",
        actionLabel: "会員を確認",
        action: "member",
      }));

    return [...renewalItems, ...recordGapItems, ...manualItems, ...trialItems];
  }

  function getDashboardWorkItems() {
    if (["renewal", "record-gap", "follow-up"].includes(dashboardFilter)) {
      return getSummaryItems(dashboardFilter);
    }
    const maximumDays = dashboardFilter === "renewal" ? 30 : 7;
    return getAllDashboardWorkItems().filter((item) => hbDaysUntil(item.due) <= maximumDays);
  }

  function dashboardDueLabel(date) {
    const days = hbDaysUntil(date);
    if (days < 0) return `${Math.abs(days)}日超過`;
    if (days === 0) return "今日";
    return `${days}日後`;
  }

  function dashboardSection(item) {
    const days = hbDaysUntil(item.due);
    if (days < 0) return "overdue";
    if (days === 0) return "today";
    return "upcoming";
  }

  function compareDashboardWork(a, b) {
    const typeOrder = { renewal: 0, "record-gap": 1, "follow-up": 2, other: 3 };
    return (
      a.due.localeCompare(b.due) ||
      typeOrder[a.type] - typeOrder[b.type] ||
      a.memberName.localeCompare(b.memberName, "ja")
    );
  }

  function getSummaryItems(filter) {
    const matching = getAllDashboardWorkItems().filter((item) => {
      if (filter === "renewal") {
        return item.type === "renewal" && hbDaysUntil(item.due) <= 30;
      }
      return item.type === filter && hbDaysUntil(item.due) <= 7;
    });
    const earliestByMember = new Map();
    matching.sort(compareDashboardWork).forEach((item) => {
      if (!earliestByMember.has(item.memberId)) earliestByMember.set(item.memberId, item);
    });
    return [...earliestByMember.values()];
  }

  function renderDashboardSummary() {
    const values = {
      renewal: getSummaryItems("renewal").length,
      "record-gap": getSummaryItems("record-gap").length,
      "follow-up": getSummaryItems("follow-up").length,
    };
    document.getElementById("dashboardSummaryRenewal").textContent = `${values.renewal}名`;
    document.getElementById("dashboardSummaryRecordGap").textContent = `${values["record-gap"]}名`;
    document.getElementById("dashboardSummaryFollowUp").textContent = `${values["follow-up"]}名`;
    document.getElementById("dashboardSummaryRenewalNote").textContent = values.renewal
      ? "30日以内"
      : "30日以内に対象なし";
    document.getElementById("dashboardSummaryRecordGapNote").textContent = values["record-gap"]
      ? "2週間、記録なし"
      : "2週間空いた人はいません";
    document.getElementById("dashboardSummaryFollowUpNote").textContent = values["follow-up"]
      ? "連絡を確認"
      : "連絡待ちはありません";
    dashboardSummary.querySelectorAll("[data-dashboard-summary]").forEach((button) => {
      const selected = button.dataset.dashboardSummary === dashboardFilter;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function renderDashboardWork() {
    const sections = [
      { id: "overdue", title: "期限超過", empty: "なし" },
      { id: "today", title: "今日", empty: "なし" },
      { id: "upcoming", title: dashboardFilter === "renewal" ? "30日以内" : "7日以内", empty: "なし" },
    ];
    const filtered = getDashboardWorkItems()
      .filter((item) => dashboardFilter === "all" || item.type === dashboardFilter)
      .sort(compareDashboardWork);

    const itemGroups = Object.fromEntries(
      sections.map((section) => [section.id, filtered.filter((item) => dashboardSection(item) === section.id)])
    );
    const renderSection = (section) => {
      const items = itemGroups[section.id];
      const rows = items.length
        ? `<div class="dashboard-work-header" aria-hidden="true">
            <span>期限</span><span>会員</span><span>理由</span><span>次の操作</span>
          </div>
          <div class="dashboard-work-list">${items
            .map(
              (item) => `<article class="dashboard-work-row${section.id === "overdue" ? " is-overdue" : ""}">
                <div class="dashboard-work-topline">
                  <time class="dashboard-work-due" datetime="${hbEscape(item.due)}" title="${hbEscape(hbFormatDateFull(item.due))}"><span class="visually-hidden">期限：</span>${hbEscape(dashboardDueLabel(item.due))}</time>
                  <div class="dashboard-work-member-block">
                    <span class="dashboard-work-member"><span class="visually-hidden">会員：</span>${hbEscape(item.memberName)}</span>
                    <span class="dashboard-work-context">${hbEscape(item.memberContext)}</span>
                  </div>
                </div>
                <p class="dashboard-work-reason"><span class="visually-hidden">理由：</span>${hbEscape(item.reason)}</p>
                <button type="button" class="dashboard-work-action"
                  data-work-action="${hbEscape(item.action)}"
                  data-work-id="${hbEscape(item.id)}"
                  data-member-id="${hbEscape(item.memberId)}"><span class="visually-hidden">次の操作：</span>${hbEscape(item.actionLabel)}</button>
              </article>`
            )
            .join("")}</div>`
        : `<p class="dashboard-work-empty">${hbEscape(section.empty)}</p>`;
      return `<section class="dashboard-work-section${section.id === "overdue" ? " is-overdue" : ""}${items.length ? "" : " is-empty"}" aria-labelledby="dashboard-${section.id}">
        <div class="dashboard-work-section-head">
          <h2 id="dashboard-${section.id}">${hbEscape(section.title)}</h2>
          <span class="dashboard-work-count">${items.length}件</span>
        </div>
        ${rows}
      </section>`;
    };

    const combinedEmpty = !itemGroups.overdue.length && !itemGroups.today.length
      ? `<section class="dashboard-work-section dashboard-work-section-combined is-empty" aria-labelledby="dashboard-current-empty">
          <div class="dashboard-work-section-head">
            <h2 id="dashboard-current-empty">期限超過・今日</h2>
            <span class="dashboard-work-count">0件</span>
          </div>
          <p class="dashboard-work-empty">今日・期限超過の対応はありません</p>
        </section>`
      : "";

    dashboardWork.innerHTML = combinedEmpty
      ? combinedEmpty + renderSection(sections[2])
      : sections
      .map((section) => {
        return renderSection(section);
      })
      .join("");

    document.getElementById("dashboardManualEmpty").hidden = manualWorkItems.some(
      (item) => !item.completed
    );
    renderDashboardSummary();
  }

  function renderDashboard() {
    const t = new Date();
    document.getElementById("dashboardToday").textContent = new Intl.DateTimeFormat("ja-JP", {
      month: "long",
      day: "numeric",
      weekday: "short",
    }).format(t);
    renderDashboardWork();
  }

  dashboardMemberSuggestions.innerHTML = HB_DATA.members
    .flatMap((member) => [
      `<option value="${hbEscape(member.name)}">${hbEscape(member.kana)}</option>`,
      `<option value="${hbEscape(member.kana)}">${hbEscape(member.name)}</option>`,
    ])
    .join("");
  workItemMember.innerHTML = HB_DATA.members
    .filter((member) => member.status !== "休会中")
    .map(
      (member) => `<option value="${hbEscape(member.id)}">${hbEscape(member.name)}（${hbEscape(member.status)}）</option>`
    )
    .join("");

  function setDashboardSearchExpanded(expanded, moveFocus) {
    const shouldExpand = !mobileDashboardQuery.matches || expanded;
    dashboardMemberJump.hidden = !shouldExpand;
    dashboardSearchToggle.setAttribute("aria-expanded", String(shouldExpand));
    if (moveFocus && shouldExpand) focusAfterViewChange(dashboardMemberSearch);
  }

  dashboardSearchToggle.addEventListener("click", () => {
    setDashboardSearchExpanded(dashboardMemberJump.hidden, true);
  });
  mobileDashboardQuery.addEventListener("change", () =>
    setDashboardSearchExpanded(!mobileDashboardQuery.matches, false)
  );
  setDashboardSearchExpanded(!mobileDashboardQuery.matches, false);

  function setDashboardFilter(filter) {
    dashboardFilter = filter;
    dashboardFilterSelect.value = filter;
    dashboardFilterTabs.querySelectorAll("[data-dashboard-filter]").forEach((tab) => {
      const selected = tab.dataset.dashboardFilter === filter;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-pressed", String(selected));
    });
    renderDashboardWork();
  }

  dashboardSummary.addEventListener("click", (e) => {
    const button = e.target.closest("[data-dashboard-summary]");
    if (!button) return;
    setDashboardFilter(button.dataset.dashboardSummary);
  });

  dashboardFilterTabs.addEventListener("click", (e) => {
    const button = e.target.closest("[data-dashboard-filter]");
    if (!button) return;
    setDashboardFilter(button.dataset.dashboardFilter);
  });

  dashboardFilterSelect.addEventListener("change", () => {
    setDashboardFilter(dashboardFilterSelect.value);
  });

  dashboardMemberJump.addEventListener("submit", (e) => {
    e.preventDefault();
    const query = dashboardMemberSearch.value.trim();
    const exact = HB_DATA.members.find(
      (member) => member.name === query || member.kana === query
    );
    const partial = HB_DATA.members.filter(
      (member) => member.name.includes(query) || member.kana.includes(query)
    );
    const member = exact || (query && partial.length === 1 ? partial[0] : null);
    if (!member) {
      hbToast(query ? "候補から会員を1名選んでください。" : "会員名を入力してください。");
      dashboardMemberSearch.focus();
      return;
    }
    openMemberDetail(member.id, "home", dashboardMemberSearch);
  });

  function closeDialog(dialog, returnFocus) {
    if (dialog.open) dialog.close();
    if (returnFocus) focusAfterViewChange(returnFocus);
  }

  document.getElementById("openWorkItemDialog").addEventListener("click", (e) => {
    workItemForm.reset();
    workItemDue.value = hbToday();
    workItemDue.max = addDays(hbToday(), 7);
    workItemError.textContent = "";
    workItemDialog.showModal();
    focusAfterViewChange(workItemMember);
    workItemDialog.dataset.returnFocus = e.currentTarget.id;
  });

  ["closeWorkItemDialog", "cancelWorkItemDialog"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () =>
      closeDialog(workItemDialog, document.getElementById("openWorkItemDialog"))
    );
  });

  workItemForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const reason = workItemReason.value.trim();
    const member = hbGetMember(workItemMember.value);
    const type = document.getElementById("workItemType").value;
    const latestAllowed = addDays(hbToday(), 7);
    if (!member || member.status === "休会中") {
      workItemError.textContent = "対象にできる会員を選んでください。";
      return;
    }
    if (!manualTypes.has(type)) {
      workItemError.textContent = "対応の種類を選び直してください。";
      return;
    }
    if (!isValidDateString(workItemDue.value)) {
      workItemError.textContent = "正しい期限を入力してください。";
      workItemDue.focus();
      return;
    }
    if (workItemDue.value > latestAllowed) {
      workItemError.textContent = "期限は今日から7日以内にしてください。";
      workItemDue.focus();
      return;
    }
    if (reason.length < 1 || reason.length > 80) {
      workItemError.textContent = "理由は1〜80文字で入力してください。";
      workItemReason.focus();
      return;
    }
    if (!workItemMember.value || !workItemDue.value || !reason) {
      workItemError.textContent = "会員・種類・期限・理由をすべて入力してください。";
      return;
    }
    manualWorkItems.push({
      id: `manual-${nextManualWorkItemId}`,
      memberId: workItemMember.value,
      type,
      due: workItemDue.value,
      reason,
      completed: false,
    });
    nextManualWorkItemId += 1;
    closeDialog(workItemDialog, document.getElementById("openWorkItemDialog"));
    renderDashboardWork();
    hbToast("対応予定を追加しました。");
  });

  document.querySelectorAll('input[name="workItemOutcome"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const reschedule = document.querySelector('input[name="workItemOutcome"]:checked').value === "reschedule";
      workItemNextDueField.hidden = !reschedule;
      workItemNextDue.required = reschedule;
      workItemNextDue.max = addDays(hbToday(), 7);
      if (reschedule && !workItemNextDue.value) workItemNextDue.value = addDays(hbToday(), 7);
    });
  });

  ["closeWorkItemResultDialog", "cancelWorkItemResultDialog"].forEach((id) => {
    document.getElementById(id).addEventListener("click", () =>
      closeDialog(workItemResultDialog, currentWorkTrigger)
    );
  });

  dashboardWork.addEventListener("click", (e) => {
    const action = e.target.closest("[data-work-action]");
    if (!action) return;
    const memberId = action.dataset.memberId;
    if (action.dataset.workAction === "member") {
      openMemberDetail(memberId, "home", action);
      return;
    }
    const item = getDashboardWorkItems().find((workItem) => workItem.id === action.dataset.workId);
    if (!item) return;
    currentWorkTarget = item;
    currentWorkTrigger = action;
    document.getElementById("workItemResultSummary").textContent = `${item.memberName}：${item.reason}`;
    workItemResultNote.value = "";
    document.querySelector('input[name="workItemOutcome"][value="complete"]').checked = true;
    workItemNextDueField.hidden = true;
    workItemNextDue.required = false;
    workItemNextDue.value = "";
    workItemNextDue.max = addDays(hbToday(), 7);
    workItemResultError.textContent = "";
    workItemResultDialog.showModal();
    focusAfterViewChange(workItemResultNote);
  });

  workItemResultForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!currentWorkTarget) {
      workItemResultError.textContent = "対象の対応予定が見つかりません。";
      return;
    }
    const result = workItemResultNote.value.trim();
    if (result.length < 1 || result.length > 200) {
      workItemResultError.textContent = "対応結果は1〜200文字で入力してください。";
      workItemResultNote.focus();
      return;
    }
    const outcome = document.querySelector('input[name="workItemOutcome"]:checked').value;
    if (!["complete", "reschedule"].includes(outcome)) {
      workItemResultError.textContent = "完了または次回期限を選んでください。";
      return;
    }
    if (outcome === "reschedule" && !isValidDateString(workItemNextDue.value)) {
      workItemResultError.textContent = "正しい次回期限を入力してください。";
      workItemNextDue.focus();
      return;
    }
    if (
      outcome === "reschedule" &&
      workItemNextDue.value > addDays(hbToday(), 7)
    ) {
      workItemResultError.textContent = "次回期限は今日から7日以内にしてください。";
      workItemNextDue.focus();
      return;
    }
    const update = {
      completed: outcome === "complete",
      due: outcome === "reschedule" ? workItemNextDue.value : currentWorkTarget.due,
      result,
    };
    if (currentWorkTarget.action === "manual") {
      const manualItem = manualWorkItems.find((item) => item.id === currentWorkTarget.id);
      if (!manualItem) {
        workItemResultError.textContent = "対象の対応予定が見つかりません。";
        return;
      }
      Object.assign(manualItem, update);
    } else if (currentWorkTarget.type === "renewal") {
      automaticWorkResults.set(currentWorkTarget.id, update);
    } else {
      workItemResultError.textContent = "この自動対応は会員詳細から確認してください。";
      return;
    }
    closeDialog(workItemResultDialog);
    renderDashboardWork();
    focusAfterViewChange(
      dashboardWork.querySelector(".dashboard-work-action") || document.getElementById("dashboardTitle")
    );
    hbToast(outcome === "reschedule" ? "次回期限へ移しました。" : "対応を完了しました。");
  });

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
  let detailReturnView = "members";
  let detailReturnTrigger = null;
  const memberDetailBack = document.getElementById("memberDetailBack");

  function openMemberDetail(id, returnView, returnTrigger) {
    const m = hbGetMember(id);
    if (!m) return;

    detailReturnView = returnView || "members";
    detailReturnTrigger = returnTrigger || null;
    const returnSection = document.getElementById(`view-${detailReturnView}`);
    const returnTitle = returnSection?.dataset.viewTitle || "前の画面";
    memberDetailBack.textContent = `← ${returnTitle}に戻る`;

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
          <h1 id="memberDetailTitle" tabindex="-1">${hbEscape(m.name)}</h1>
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
    focusAfterViewChange(document.getElementById("memberDetailTitle"));
  }

  memberDetailBack.addEventListener("click", () => {
    const returnTrigger = detailReturnTrigger;
    showView(detailReturnView);
    focusAfterViewChange(returnTrigger);
  });

  // 会員カード・詳細ボタンの共通ハンドラ
  document.addEventListener("click", (e) => {
    const memberBtn = e.target.closest("[data-member]");
    if (memberBtn) {
      const currentView = [...views].find((view) => !view.hidden);
      const returnView = currentView
        ? currentView.id.replace("view-", "")
        : "members";
      openMemberDetail(memberBtn.dataset.member, returnView, memberBtn);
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
          <td><button type="button" class="btn btn-secondary btn-sm" data-member="${m.id}" data-renewal-member="${m.id}">詳細</button></td>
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
