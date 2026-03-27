/**
 * RentalIQ MVP — client-only flow: login → URL → simulated pay → reports → simulated email.
 */
(function () {
  const STORAGE_KEY = "rentaliq_session";

  const views = {
    login: document.getElementById("viewLogin"),
    analyze: document.getElementById("viewAnalyze"),
  };
  const headerNav = document.getElementById("headerNav");
  const loginForm = document.getElementById("loginForm");
  const signOutBtn = document.getElementById("signOutBtn");

  const urlForm = document.getElementById("urlForm");
  const listingUrlInput = document.getElementById("listingUrl");
  const fillDemoUrl = document.getElementById("fillDemoUrl");

  const stepUrl = document.getElementById("stepUrl");
  const stepPayPreview = document.getElementById("stepPayPreview");
  const stepPreviewReport = document.getElementById("stepPreviewReport");
  const stepPayFull = document.getElementById("stepPayFull");
  const stepFullReport = document.getElementById("stepFullReport");
  const stepEmail = document.getElementById("stepEmail");

  const payPreviewBtn = document.getElementById("payPreviewBtn");
  const payFullBtn = document.getElementById("payFullBtn");
  const upgradeBtn = document.getElementById("upgradeBtn");
  const skipUpgradeBtn = document.getElementById("skipUpgradeBtn");
  const toEmailBtn = document.getElementById("toEmailBtn");
  const emailForm = document.getElementById("emailForm");
  const emailTo = document.getElementById("emailTo");
  const emailToast = document.getElementById("emailToast");

  const previewReportMount = document.getElementById("previewReportMount");
  const fullReportMount = document.getElementById("fullReportMount");

  const paymentModal = document.getElementById("paymentModal");
  const paymentModalSubtitle = document.getElementById("paymentModalSubtitle");
  const stripeStatus = document.getElementById("stripeStatus");
  const paymentProgress = document.getElementById("paymentProgress");
  const cancelPaymentBtn = document.getElementById("cancelPaymentBtn");

  if (listingUrlInput && window.RENTALIQ_DEMO && window.RENTALIQ_DEMO.sampleUrl) {
    listingUrlInput.value = window.RENTALIQ_DEMO.sampleUrl;
  }

  let state = {
    listingUrl: "",
    analysis: null,
    paymentCancel: false,
  };

  function showView(name) {
    Object.values(views).forEach((el) => {
      el.classList.remove("view--active");
    });
    if (views[name]) views[name].classList.add("view--active");
    headerNav.hidden = name === "login";
  }

  function setSteps(upTo) {
    const indicators = document.querySelectorAll("[data-step-indicator]");
    indicators.forEach((el) => {
      const n = +el.getAttribute("data-step-indicator");
      el.classList.remove("is-active", "is-done");
      if (n < upTo) el.classList.add("is-done");
      if (n === upTo) el.classList.add("is-active");
    });
  }

  function activateStep(panelEl, stepNum) {
    [
      stepUrl,
      stepPayPreview,
      stepPreviewReport,
      stepPayFull,
      stepFullReport,
      stepEmail,
    ].forEach((p) => {
      p.hidden = true;
      p.classList.remove("is-active");
    });
    panelEl.hidden = false;
    panelEl.classList.add("is-active");
    setSteps(stepNum);
  }

  function renderReportHtml(container, html, className) {
    container.innerHTML = `<div class="report-html ${className || ""}">${html}</div>`;
  }

  function safeAnalyze(url) {
    try {
      return window.RentalIQAnalysis.analyze(url);
    } catch {
      return window.RentalIQAnalysis.analyze("https://fallback.invalid/listing");
    }
  }

  function simulatePayment(amountLabel, onSuccess) {
    state.paymentCancel = false;
    paymentModal.hidden = false;
    paymentModalSubtitle.textContent = "Simulating Stripe…";
    stripeStatus.textContent = "Processing";
    stripeStatus.classList.remove("is-ok");
    paymentProgress.style.width = "0%";

    let p = 0;
    const tick = setInterval(() => {
      if (state.paymentCancel) {
        clearInterval(tick);
        paymentModal.hidden = true;
        return;
      }
      p += 7 + Math.random() * 12;
      if (p > 100) p = 100;
      paymentProgress.style.width = p + "%";
      if (p >= 100) {
        clearInterval(tick);
        stripeStatus.textContent = "Paid · " + amountLabel;
        stripeStatus.classList.add("is-ok");
        paymentModalSubtitle.textContent = "Success (demo)";
        setTimeout(() => {
          paymentModal.hidden = true;
          onSuccess();
        }, 650);
      }
    }, 120);
  }

  cancelPaymentBtn.addEventListener("click", () => {
    state.paymentCancel = true;
    paymentModal.hidden = true;
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sessionStorage.setItem(STORAGE_KEY, "1");
    showView("analyze");
    activateStep(stepUrl, 1);
  });

  signOutBtn.addEventListener("click", () => {
    sessionStorage.removeItem(STORAGE_KEY);
    showView("login");
  });

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const nav = btn.getAttribute("data-nav");
      if (nav === "landing") {
        if (sessionStorage.getItem(STORAGE_KEY)) showView("analyze");
        else showView("login");
        return;
      }
      if (nav === "analyze") {
        showView("analyze");
        activateStep(stepUrl, 1);
      }
    });
  });

  fillDemoUrl.addEventListener("click", () => {
    listingUrlInput.value = window.RENTALIQ_DEMO.sampleUrl;
    listingUrlInput.focus();
  });

  urlForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = listingUrlInput.value.trim() || window.RENTALIQ_DEMO.sampleUrl;
    listingUrlInput.value = raw;
    state.listingUrl = raw;
    state.analysis = safeAnalyze(raw);
    activateStep(stepPayPreview, 2);
  });

  payPreviewBtn.addEventListener("click", () => {
    simulatePayment("$3", () => {
      renderReportHtml(previewReportMount, state.analysis.previewHtml);
      activateStep(stepPreviewReport, 3);
    });
  });

  upgradeBtn.addEventListener("click", () => {
    activateStep(stepPayFull, 4);
  });

  skipUpgradeBtn.addEventListener("click", () => {
    renderReportHtml(fullReportMount, state.analysis.previewHtml, "report-html--preview-only");
    activateStep(stepEmail, 5);
  });

  payFullBtn.addEventListener("click", () => {
    simulatePayment("$15", () => {
      renderReportHtml(fullReportMount, state.analysis.fullHtml);
      activateStep(stepFullReport, 4);
    });
  });

  toEmailBtn.addEventListener("click", () => {
    activateStep(stepEmail, 5);
  });

  emailForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const to = emailTo.value.trim() || "demo@rentaliq.app";
    emailToast.hidden = false;
    emailToast.textContent = `Queued (demo): HTML report sent to ${to}. No mail server in MVP.`;
    emailToast.animate(
      [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 400, easing: "ease-out" }
    );
  });

  if (sessionStorage.getItem(STORAGE_KEY)) {
    showView("analyze");
    activateStep(stepUrl, 1);
  } else {
    showView("login");
  }
})();
