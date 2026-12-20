const SPREAD_BREAKPOINT = 960;
const ZOOM_LEVELS = [1, 1.25, 1.5];

const state = {
  data: null,
  currentPage: 1,
  mode: window.innerWidth >= SPREAD_BREAKPOINT ? "spread" : "single",
  zoomIndex: 0,
  direction: "next"
};

const els = {
  bookStage: document.getElementById("book-stage"),
  bookSpread: document.getElementById("book-spread"),
  pageIndicator: document.getElementById("page-indicator"),
  pageScrubber: document.getElementById("page-scrubber"),
  pagePills: document.getElementById("page-pills"),
  prevBtn: document.getElementById("prev-btn"),
  nextBtn: document.getElementById("next-btn"),
  modeToggle: document.getElementById("mode-toggle"),
  modeLabel: document.getElementById("mode-label"),
  zoomToggle: document.getElementById("zoom-toggle"),
  zoomLabel: document.getElementById("zoom-label"),
  tocToggle: document.getElementById("toc-toggle"),
  tocClose: document.getElementById("toc-close"),
  tocDrawer: document.getElementById("toc-drawer"),
  tocBackdrop: document.getElementById("toc-backdrop"),
  tocList: document.getElementById("toc-list"),
  readerToggle: document.getElementById("reader-toggle"),
  readerClose: document.getElementById("reader-close"),
  readerModal: document.getElementById("reader-modal"),
  readerContent: document.getElementById("reader-content"),
  shareBtn: document.getElementById("share-btn"),
  fullscreenToggle: document.getElementById("fullscreen-toggle"),
  toast: document.getElementById("toast")
};

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2400);
}

function getEffectiveMode() {
  return window.innerWidth < SPREAD_BREAKPOINT ? "single" : state.mode;
}

function getVisiblePages(pageNum, totalPages) {
  if (getEffectiveMode() === "single") {
    return [pageNum];
  }
  // Book binding layout: Page 1 (Cover) solo, then [2,3], [4,5], [6,7], then Page 8 (Back Cover) solo
  if (pageNum === 1) return [1];
  if (pageNum === totalPages && totalPages % 2 === 0) return [totalPages];
  const left = pageNum % 2 === 0 ? pageNum : pageNum - 1;
  const right = left + 1;
  return right <= totalPages ? [left, right] : [left];
}

function parseHashPage(totalPages) {
  const match = window.location.hash.match(/page=(\d+)/);
  if (!match) return 1;
  const n = Number(match[1]);
  return Number.isFinite(n) && n >= 1 && n <= totalPages ? n : 1;
}

function renderBook() {
  if (!state.data) return;
  const pages = state.data.pages;
  const total = pages.length;
  const visible = getVisiblePages(state.currentPage, total);
  const effectiveMode = getEffectiveMode();

  els.bookSpread.classList.remove("turn-next", "turn-prev", "is-spread", "is-single");
  void els.bookSpread.offsetWidth;
  els.bookSpread.classList.add(
    visible.length === 2 ? "is-spread" : "is-single",
    state.direction === "prev" ? "turn-prev" : "turn-next"
  );

  els.bookSpread.innerHTML = "";
  visible.forEach((pNum, idx) => {
    const pageObj = pages[pNum - 1];
    const figure = document.createElement("figure");
    figure.className = "book-page";
    if (visible.length === 2) {
      figure.classList.add(idx === 0 ? "book-page-left" : "book-page-right");
    }
    figure.style.margin = "0";

    const img = document.createElement("img");
    img.src = pageObj.image;
    img.alt = pageObj.alt;
    img.loading = "eager";
    img.draggable = false;

    figure.appendChild(img);
    els.bookSpread.appendChild(figure);
  });

  // Update indicator & scrubber
  if (visible.length === 2) {
    els.pageIndicator.textContent = `Pages ${visible[0]}–${visible[1]} of ${total}`;
  } else {
    els.pageIndicator.textContent = `Page ${visible[0]} of ${total} · ${pages[visible[0] - 1].label}`;
  }

  els.pageScrubber.value = String(state.currentPage);
  els.prevBtn.disabled = visible[0] <= 1;
  els.nextBtn.disabled = visible[visible.length - 1] >= total;
  els.modeLabel.textContent = effectiveMode === "spread" ? "Spread" : "Single";

  // Update pills & TOC active states
  document.querySelectorAll(".page-pill").forEach((pill) => {
    const p = Number(pill.dataset.page);
    pill.classList.toggle("active", visible.includes(p));
  });
  document.querySelectorAll(".toc-item").forEach((item) => {
    const p = Number(item.dataset.page);
    item.classList.toggle("active", visible.includes(p));
  });

  history.replaceState(null, "", `#page=${state.currentPage}`);
}

function goToPage(targetPage, direction = null) {
  const total = state.data.pages.length;
  const clamped = Math.max(1, Math.min(total, targetPage));
  if (clamped === state.currentPage && direction === null) return;
  state.direction = direction || (clamped >= state.currentPage ? "next" : "prev");
  state.currentPage = clamped;
  renderBook();
}

function stepPage(delta) {
  const total = state.data.pages.length;
  const visible = getVisiblePages(state.currentPage, total);
  if (delta > 0) {
    const nextTarget = visible[visible.length - 1] + 1;
    if (nextTarget <= total) goToPage(nextTarget, "next");
  } else {
    const prevTarget = visible[0] - 1;
    if (prevTarget >= 1) goToPage(prevTarget, "prev");
  }
}

function buildNavigation() {
  const pages = state.data.pages;
  els.pageScrubber.max = String(pages.length);

  els.tocList.innerHTML = "";
  els.pagePills.innerHTML = "";

  pages.forEach((p) => {
    // TOC item
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toc-item";
    btn.dataset.page = String(p.page);
    btn.innerHTML = `
      <img class="toc-thumb" src="${p.image}" alt="" loading="lazy" />
      <div class="toc-item-meta">
        <span class="toc-item-num">Page ${p.page}</span>
        <span class="toc-item-title">${p.title}</span>
      </div>
    `;
    btn.addEventListener("click", () => {
      goToPage(p.page);
      closeToc();
    });
    els.tocList.appendChild(btn);

    // Bottom quick pill
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "page-pill";
    pill.dataset.page = String(p.page);
    pill.textContent = `${p.page}. ${p.label}`;
    pill.addEventListener("click", () => goToPage(p.page));
    els.pagePills.appendChild(pill);
  });

  // Build accessible text reader content
  els.readerContent.innerHTML = "";
  pages.forEach((p) => {
    const block = document.createElement("article");
    block.className = "reader-page-block";
    block.id = `reader-${p.id}`;

    const kicker = document.createElement("div");
    kicker.className = "reader-page-kicker";
    kicker.textContent = `Page ${p.page} · ${p.label}`;
    block.appendChild(kicker);

    const h3 = document.createElement("h3");
    h3.textContent = p.title;
    block.appendChild(h3);

    p.sections.forEach((sec) => {
      if (sec.heading && sec.heading !== p.title) {
        const h4 = document.createElement("h4");
        h4.textContent = sec.heading;
        block.appendChild(h4);
      }
      sec.paragraphs.forEach((text) => {
        const para = document.createElement("p");
        para.textContent = text;
        block.appendChild(para);
      });
    });

    els.readerContent.appendChild(block);
  });
}

function openToc() {
  els.tocDrawer.classList.add("open");
  els.tocDrawer.setAttribute("aria-hidden", "false");
  els.tocToggle.setAttribute("aria-expanded", "true");
  els.tocBackdrop.hidden = false;
}

function closeToc() {
  els.tocDrawer.classList.remove("open");
  els.tocDrawer.setAttribute("aria-hidden", "true");
  els.tocToggle.setAttribute("aria-expanded", "false");
  els.tocBackdrop.hidden = true;
}

function cycleZoom() {
  state.zoomIndex = (state.zoomIndex + 1) % ZOOM_LEVELS.length;
  const z = ZOOM_LEVELS[state.zoomIndex];
  els.bookSpread.dataset.zoom = String(z);
  els.zoomLabel.textContent = `${Math.round(z * 100)}%`;
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function bindEvents() {
  els.prevBtn.addEventListener("click", () => stepPage(-1));
  els.nextBtn.addEventListener("click", () => stepPage(1));

  els.pageScrubber.addEventListener("input", (e) => {
    goToPage(Number(e.target.value));
  });

  els.modeToggle.addEventListener("click", () => {
    state.mode = state.mode === "spread" ? "single" : "spread";
    renderBook();
  });

  els.zoomToggle.addEventListener("click", cycleZoom);
  els.fullscreenToggle.addEventListener("click", toggleFullscreen);

  els.tocToggle.addEventListener("click", () => {
    if (els.tocDrawer.classList.contains("open")) closeToc();
    else openToc();
  });
  els.tocClose.addEventListener("click", closeToc);
  els.tocBackdrop.addEventListener("click", closeToc);

  els.readerToggle.addEventListener("click", () => {
    els.readerModal.showModal();
    const activePage = state.data.pages[state.currentPage - 1];
    document.getElementById(`reader-${activePage.id}`)?.scrollIntoView({ behavior: "smooth" });
  });
  els.readerClose.addEventListener("click", () => els.readerModal.close());
  els.readerModal.addEventListener("click", (e) => {
    if (e.target === els.readerModal) els.readerModal.close();
  });

  els.shareBtn.addEventListener("click", async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: state.data.title,
          text: "Rima's Odissi Rangapravesh — Interactive Brochure",
          url: shareUrl
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Brochure link copied to clipboard");
    } catch {
      showToast("Copy URL from your browser address bar");
    }
  });

  // Keyboard navigation
  window.addEventListener("keydown", (e) => {
    if (els.readerModal.open) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      stepPage(1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      stepPage(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      goToPage(1, "prev");
    } else if (e.key === "End") {
      e.preventDefault();
      goToPage(state.data.pages.length, "next");
    } else if (e.key === "Escape") {
      closeToc();
    } else if (e.key.toLowerCase() === "t") {
      els.tocDrawer.classList.contains("open") ? closeToc() : openToc();
    } else if (e.key.toLowerCase() === "z") {
      cycleZoom();
    } else if (e.key.toLowerCase() === "f") {
      toggleFullscreen();
    } else if (e.key.toLowerCase() === "r") {
      els.readerToggle.click();
    }
  });

  // Touch swipe navigation
  let touchStartX = 0;
  let touchStartY = 0;
  els.bookStage.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  els.bookStage.addEventListener("touchend", (e) => {
    if (state.zoomIndex !== 0 || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      stepPage(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  window.addEventListener("resize", renderBook);
}

async function init() {
  const res = await fetch("/data/brochure.json");
  if (!res.ok) throw new Error(`Failed to load brochure.json (${res.status})`);
  state.data = await res.json();
  state.currentPage = parseHashPage(state.data.pages.length);
  buildNavigation();
  bindEvents();
  renderBook();
}

init().catch((err) => {
  console.error(err);
  showToast("Could not load brochure data");
});
