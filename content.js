(() => {
  const RATINGS = ["Excellent", "Very Good", "Good", "Fair", "Poor"];
  const SORTED_RATINGS = [...RATINGS].sort((a, b) => b.length - a.length);
  const ALLOWED_ORIGINS = new Set([
    "https://students.bmsce.contineo.in",
    "https://students.bmsce.ac.in",
  ]);
  const PANEL_ID = "contineo-feedback-helper";
  const FORM_SELECTOR = 'form[action*="task=saveQuestions"]';
  const normalize = value => (value || "").replace(/\s+/g, " ").trim().toLowerCase();

  function pendingForms() {
    const found = new Map();
    for (const link of document.querySelectorAll('a[href]')) {
      if (!/^give feedback$/i.test(normalize(link.innerText))) continue;
      const url = new URL(link.href, location.href);
      if (!ALLOWED_ORIGINS.has(url.origin) || url.searchParams.get("controller") !== "studentfeedback" || url.searchParams.get("task") !== "questionschoices") continue;
      const id = url.searchParams.get("courseassignId");
      url.searchParams.delete("ksign");
      if (id) found.set(id, url.href);
    }
    return [...found.values()];
  }

  function feedbackForm() {
    return document.querySelector(FORM_SELECTOR) || [...document.forms].find(form => {
      const radios = form.querySelectorAll('input[type="radio"][name]:not(:disabled)');
      const submit = form.querySelector('button[type="submit"], button:not([type]), button[type=""], input[type="submit"]');
      return radios.length >= 10 && !!submit;
    });
  }

  function isPendingList() {
    return normalize(document.body?.innerText).includes("pending feedbacks") ||
      [...document.querySelectorAll('a[href]')].some(link => {
        try {
          const url = new URL(link.href, location.href);
          return url.searchParams.get("controller") === "studentfeedback" && url.searchParams.get("task") === "questionschoices";
        } catch {
          return false;
        }
      });
  }

  function feedbackLauncher() {
    return [...document.querySelectorAll('a[href]')].find(link => {
      if (!/^click here$/i.test(normalize(link.innerText))) return false;
      const url = new URL(link.href, location.href);
      return ALLOWED_ORIGINS.has(url.origin) && url.searchParams.get("controller") === "feedbackentry" && url.searchParams.get("task") === "feedback";
    });
  }

  function pageMode() {
    if (feedbackForm()) return "form";
    if (isPendingList()) return "list";
    if (feedbackLauncher()) return "dashboard";
    return "";
  }

  function optionRating(input) {
    const candidates = [
      ...[...(input.labels || [])].map(label => label.innerText),
      input.closest("label")?.innerText,
      input.closest("td, th")?.innerText,
      input.getAttribute("aria-label"),
      input.getAttribute("title"),
      input.value,
    ];
    for (const value of candidates) {
      const text = normalize(value);
      const rating = SORTED_RATINGS.find(item => {
        const label = normalize(item);
        return text === label || text.startsWith(`${label} `) || text.endsWith(` ${label}`);
      });
      if (rating) return rating;
    }
    return "";
  }

  function fillQuestions(form, rating) {
    if (!RATINGS.includes(rating)) return { ok: false, message: "Choose and save a rating first." };
    const groups = new Map();
    for (const radio of form.querySelectorAll('input[type="radio"][name]:not(:disabled)')) {
      if (!groups.has(radio.name)) groups.set(radio.name, []);
      groups.get(radio.name).push(radio);
    }

    let filled = 0;
    let skipped = 0;
    for (const group of groups.values()) {
      const matches = group.filter(radio => optionRating(radio) === rating);
      if (group.length < 2 || matches.length !== 1) {
        skipped++;
        continue;
      }
      if (!matches[0].checked) matches[0].click();
      filled++;
    }

    const submitButton = form.querySelector('button[type="submit"], button:not([type]), button[type=""], input[type="submit"]');
    if (groups.size !== 10) {
      return { ok: false, filled, total: groups.size, message: `Stopped without submitting: expected 10 questions but found ${groups.size}.` };
    }
    if (filled !== groups.size) {
      return { ok: false, filled, total: groups.size, message: `Stopped without submitting: ${skipped} question${skipped === 1 ? " was" : "s were"} not matched.` };
    }
    if (!submitButton || !form.checkValidity()) {
      return { ok: false, filled, total: groups.size, message: "Stopped without submitting: the form is not valid." };
    }
    return { ok: true, filled, total: groups.size, submitButton };
  }

  function isLoginPage() {
    return !!document.querySelector('#username, #password, input[name="username"], input[name="password"]');
  }

  async function setBatch(batch, message) {
    await chrome.storage.local.set({ feedbackBatch: batch, lastBatchMessage: message || "" });
  }

  async function stopBatch(message) {
    await setBatch(null, message);
    showStatus(message);
  }

  function showStatus(message) {
    const host = document.getElementById(PANEL_ID);
    const status = host?.shadowRoot?.querySelector("#status");
    if (status) status.textContent = message;
  }

  function navigateToTask(urlValue) {
    const url = new URL(urlValue, location.href);
    if (url.origin !== location.origin) throw new Error("Feedback navigation must stay on this site.");
    const taskId = url.searchParams.get("courseassignId");
    const link = taskId && [...document.querySelectorAll('a[href]')].find(anchor => {
      try {
        return new URL(anchor.href, location.href).searchParams.get("courseassignId") === taskId;
      } catch {
        return false;
      }
    });
    if (link) {
      link.target = "_self";
      link.click();
      return;
    }
    const ksign = new URL(location.href).searchParams.get("ksign");
    if (ksign) url.searchParams.set("ksign", ksign);
    location.assign(url.href);
  }

  function waitForFeedbackForm(timeoutMs = 20000) {
    const readyForm = () => {
      const form = feedbackForm();
      if (!form) return null;
      const groups = new Set([...form.querySelectorAll('input[type="radio"][name]:not(:disabled)')].map(radio => radio.name));
      const submit = form.querySelector('button[type="submit"], button:not([type]), button[type=""], input[type="submit"]');
      return groups.size === 10 && submit ? form : null;
    };
    const current = readyForm();
    if (current) return Promise.resolve(current);
    return new Promise(resolve => {
      let timer;
      const observer = new MutationObserver(() => {
        const form = readyForm();
        if (form) finish(form);
      });
      const finish = form => {
        observer.disconnect();
        clearTimeout(timer);
        resolve(form);
      };
      observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
      timer = setTimeout(() => finish(null), timeoutMs);
      const loaded = readyForm();
      if (loaded) finish(loaded);
    });
  }

  async function advanceBatch(batch) {
    batch.completed = batch.index + 1;
    if (batch.completed >= batch.urls.length) {
      await stopBatch(`Submitted feedback for all ${batch.completed} pending subjects.`);
      return;
    }
    batch.index = batch.completed;
    batch.phase = "opening";
    batch.openAttempts = 0;
    await setBatch(batch, "");
    navigateToTask(batch.urls[batch.index]);
  }

  async function resumeBatch() {
    const { feedbackBatch: batch } = await chrome.storage.local.get("feedbackBatch");
    if (!batch?.active) return;
    const mode = pageMode();
    if (isLoginPage()) {
      await stopBatch("Contineo returned to sign-in. Sign in, then start Run again.");
      return;
    }

    if (batch.phase === "openingList") {
      if (mode !== "list") {
        await stopBatch("The pending lecturer list did not load. No feedback was submitted.");
        return;
      }
      batch.urls = pendingForms();
      batch.index = 0;
      batch.completed = 0;
      batch.openAttempts = 0;
      if (!batch.urls.length) {
        await stopBatch("No pending lecturer feedback forms were found.");
        return;
      }
      batch.phase = "opening";
      await setBatch(batch, "");
      navigateToTask(batch.urls[0]);
      return;
    }

    if (batch.phase === "opening") {
      showStatus(`Waiting for subject ${batch.index + 1} of ${batch.urls.length} to load…`);
      const form = await waitForFeedbackForm();
      if (!form) {
        const currentId = new URL(batch.urls[batch.index], location.href).searchParams.get("courseassignId");
        const stillPending = pendingForms().some(value => new URL(value, location.href).searchParams.get("courseassignId") === currentId);
        const currentUrl = new URL(location.href);
        const onCurrentTask = currentUrl.origin === location.origin &&
          currentUrl.searchParams.get("controller") === "studentfeedback" &&
          currentUrl.searchParams.get("task") === "questionschoices" &&
          currentUrl.searchParams.get("courseassignId") === currentId;
        if (!isLoginPage() && ((mode === "list" && stillPending) || onCurrentTask) && (batch.openAttempts || 0) < 1) {
          batch.openAttempts = 1;
          await setBatch(batch, "");
          showStatus("Retrying this lecturer form in the same tab…");
          navigateToTask(batch.urls[batch.index]);
          return;
        }
        await stopBatch(isLoginPage()
          ? "Contineo returned to sign-in. Sign in, then start Run again."
          : "The lecturer form did not appear after waiting. This subject was not submitted.");
        return;
      }
      const result = fillQuestions(form, batch.rating);
      if (!result.ok) {
        await stopBatch(result.message);
        return;
      }
      batch.phase = "submitting";
      await setBatch(batch, "");
      showStatus(`Submitting subject ${batch.index + 1} of ${batch.urls.length}…`);
      setTimeout(() => form.requestSubmit(result.submitButton), 100);
      return;
    }

    if (batch.phase === "submitting") {
      if (mode === "form") {
        await stopBatch("The site returned another form after submission. The batch stopped to avoid skipping a subject.");
        return;
      }
      if (mode !== "list") {
        await stopBatch("The site returned an unexpected page. The batch stopped without continuing.");
        return;
      }
      const currentId = new URL(batch.urls[batch.index], location.href).searchParams.get("courseassignId");
      if (pendingForms().some(value => new URL(value, location.href).searchParams.get("courseassignId") === currentId)) {
        await stopBatch("Contineo still shows this subject as pending. The batch stopped without skipping it.");
        return;
      }
      await advanceBatch(batch);
    }
  }

  async function startBatch(rating, mode) {
    const current = await chrome.storage.local.get("feedbackBatch");
    if (current.feedbackBatch?.active) {
      showStatus("A feedback run is already in progress in this tab.");
      return;
    }
    if (mode === "dashboard") {
      const link = feedbackLauncher();
      if (!link) {
        showStatus("Could not find the current feedback round.");
        return;
      }
      await setBatch({ active: true, phase: "openingList", rating, urls: [], index: 0, completed: 0, openAttempts: 0 }, "");
      showStatus("Opening the pending lecturer list in this tab…");
      link.target = "_self";
      link.click();
      return;
    }

    const urls = pendingForms();
    if (!urls.length) {
      showStatus("No pending lecturer feedback forms were found.");
      return;
    }
    await setBatch({ active: true, phase: "opening", rating, urls, index: 0, completed: 0, openAttempts: 0 }, "");
    showStatus(`Starting ${urls.length} pending subjects in this tab…`);
    navigateToTask(urls[0]);
  }

  function ensurePanel() {
    const mode = pageMode();
    const existing = document.getElementById(PANEL_ID);
    if (!mode) {
      existing?.remove();
      return;
    }
    if (existing?.dataset.mode === mode) return;
    existing?.remove();

    const host = document.createElement("div");
    host.id = PANEL_ID;
    host.dataset.mode = mode;
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host { all: initial; display: block; }
        section { box-sizing: border-box; width: min(315px, calc(100vw - 24px)); margin: 12px 18px 12px auto; padding: 14px; border: 1px solid #d6dee6; border-radius: 10px; background: #fff; color: #17212b; box-shadow: 0 8px 28px #17212b33; font: 14px/1.4 system-ui, sans-serif; }
        strong { display: block; margin-bottom: 8px; font-size: 14px; }
        button { width: 100%; min-height: 38px; border: 0; border-radius: 6px; background: #155eef; color: white; font: 650 14px system-ui, sans-serif; cursor: pointer; }
        button:disabled { background: #8196b5; cursor: wait; }
        button:focus-visible { outline: 3px solid #91b4ff; outline-offset: 2px; }
        p { margin: 8px 0 0; color: #52616e; font-size: 12px; }
      </style>
      <section aria-label="Feedback helper">
        <strong id="title">Feedback helper</strong>
        <button id="run" type="button">${mode === "form" ? "Run for this subject" : "Run on all pending subjects"}</button>
        <p id="status" role="status" aria-live="polite">Runs in this tab. Complete forms are submitted automatically.</p>
      </section>`;
    (document.body || document.documentElement).prepend(host);

    const title = shadow.querySelector("#title");
    const button = shadow.querySelector("#run");
    const status = shadow.querySelector("#status");
    const update = async () => {
      const { rating, feedbackBatch, lastBatchMessage } = await chrome.storage.local.get(["rating", "feedbackBatch", "lastBatchMessage"]);
      title.textContent = RATINGS.includes(rating) ? `Feedback helper · ${rating}` : "Feedback helper";
      button.disabled = !RATINGS.includes(rating) || !!feedbackBatch?.active;
      if (feedbackBatch?.active) status.textContent = `Working on subject ${feedbackBatch.index + 1} of ${Math.max(feedbackBatch.urls.length, 1)} in this tab…`;
      else if (lastBatchMessage) status.textContent = lastBatchMessage;
    };
    update();
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && (changes.rating || changes.feedbackBatch || changes.lastBatchMessage)) update();
    });

    button.addEventListener("click", async () => {
      button.disabled = true;
      status.textContent = "Working…";
      try {
        const { rating } = await chrome.storage.local.get("rating");
        if (!RATINGS.includes(rating)) {
          status.textContent = "Choose and save a rating in the extension first.";
        } else if (mode !== "form") {
          await startBatch(rating, mode);
        } else {
          const form = await waitForFeedbackForm();
          if (!form) {
            status.textContent = "The lecturer form did not finish loading. Nothing was submitted.";
          } else {
            const result = fillQuestions(form, rating);
            if (!result.ok) status.textContent = result.message;
            else {
              status.textContent = `Submitting this subject with ${rating} for all ${result.total} questions…`;
              setTimeout(() => form.requestSubmit(result.submitButton), 100);
            }
          }
        }
      } catch {
        status.textContent = "Could not run this page. No next subject was opened.";
      } finally {
        button.disabled = false;
        update();
      }
    });
  }

  ensurePanel();
  resumeBatch();
  new MutationObserver(ensurePanel).observe(document.documentElement, { childList: true, subtree: true });
})();
