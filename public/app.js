const SPREAD_BREAKPOINT = 960;
const TEXT_SCALES = [1, 1.15, 1.3, 1.5];
const LANG = ["bn", "hn"].includes(document.body.dataset.lang) ? document.body.dataset.lang : "en";
const BROCHURE_URL = document.body.dataset.brochureUrl || "/data/brochure.json?v=6";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function fmtNum(n) {
  const str = String(n);
  return LANG === "bn" ? str.replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : str;
}

const UI_STRINGS = {
  en: {
    section: "Section",
    spread: "Spread",
    single: "Single",
    pageSingle: (p, t) => `Page ${p} of ${t}`,
    pageSpread: (a, b, t) => `Pages ${a}–${b} of ${t}`,
    fullScreenOn: "Full screen · Double-tap to exit",
    fullScreenOff: "Double-tap for full screen",
    textSize: (pct) => `Text size ${pct}%`,
    linkCopied: "Link copied",
    copyFallback: "Copy URL from address bar",
    loadError: "Could not load brochure",
    shareText: "Rima's Odissi Rangapravesh — Interactive Brochure"
  },
  bn: {
    section: "অধ্যায়",
    spread: "দুই পাতা",
    single: "এক পাতা",
    pageSingle: (p, t) => `পৃষ্ঠা ${fmtNum(p)} / ${fmtNum(t)}`,
    pageSpread: (a, b, t) => `পৃষ্ঠা ${fmtNum(a)}–${fmtNum(b)} / ${fmtNum(t)}`,
    fullScreenOn: "পূর্ণ পর্দা · বেরোতে দুবার ট্যাপ করুন",
    fullScreenOff: "পূর্ণ পর্দার জন্য দুবার ট্যাপ করুন",
    textSize: (pct) => `লেখার মাপ ${fmtNum(pct)}%`,
    linkCopied: "লিঙ্ক কপি হয়েছে",
    copyFallback: "অ্যাড্রেস বার থেকে লিঙ্ক কপি করুন",
    loadError: "পুস্তিকা লোড করা যায়নি",
    shareText: "রীমার ওড়িশি রঙ্গপ্রবেশ — ডিজিটাল পুস্তিকা"
  },
  hn: {
    section: "अध्याय",
    spread: "दो पृष्ठ",
    single: "एक पृष्ठ",
    pageSingle: (p, t) => `पृष्ठ ${p} / ${t}`,
    pageSpread: (a, b, t) => `पृष्ठ ${a}–${b} / ${t}`,
    fullScreenOn: "पूर्ण स्क्रीन · बाहर आने के लिए दो बार टैप करें",
    fullScreenOff: "पूर्ण स्क्रीन के लिए दो बार टैप करें",
    textSize: (pct) => `फ़ॉन्ट आकार ${pct}%`,
    linkCopied: "लिंक कॉपी हो गया",
    copyFallback: "एड्रेस बार से लिंक कॉपी करें",
    loadError: "पुस्तिका लोड नहीं हो सकी",
    shareText: "रीमा का ओडिसी रंगप्रवेश — डिजिटल पुस्तिका"
  }
};
const UI = UI_STRINGS[LANG];

const LANG_LINKS = [
  { code: "en", href: "/", label: "EN" },
  { code: "bn", href: "/bn/", label: "বাংলা" },
  { code: "hn", href: "/hn/", label: "हिन्दी" }
];

const state = {
  data: null,
  paginatedPages: [],
  currentPage: 1,
  mode: window.innerWidth >= SPREAD_BREAKPOINT ? "spread" : "single",
  scaleIndex: 0,
  direction: "next",
  immersive: true
};

const els = {
  bookStage: document.getElementById("book-stage"),
  bookSpread: document.getElementById("book-spread"),
  pageIndicator: document.getElementById("page-indicator"),
  pageScrubber: document.getElementById("page-scrubber"),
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
  shareBtn: document.getElementById("share-btn"),
  pageFlipBadge: document.getElementById("page-flip-badge"),
  toast: document.getElementById("toast")
};

function showPageFlipBadge(text) {
  if (!els.pageFlipBadge) return;
  els.pageFlipBadge.textContent = text;
  els.pageFlipBadge.classList.add("visible");
  clearTimeout(showPageFlipBadge._timer);
  showPageFlipBadge._timer = setTimeout(() => {
    els.pageFlipBadge.classList.remove("visible");
  }, 1100);
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
}

function getEffectiveMode() {
  return window.innerWidth < SPREAD_BREAKPOINT ? "single" : state.mode;
}

function getTextScale() {
  return TEXT_SCALES[state.scaleIndex];
}

function measurePageBox() {
  const spread = document.createElement("div");
  spread.className = `book-spread ${getEffectiveMode() === "spread" ? "is-spread" : "is-single"}`;
  spread.style.position = "fixed";
  spread.style.left = "-9999px";
  spread.style.top = "0";
  spread.style.visibility = "hidden";
  spread.style.pointerEvents = "none";

  const probe = document.createElement("div");
  probe.className = "book-page book-page-text";
  probe.style.setProperty("--text-scale", String(getTextScale()));

  const body = document.createElement("div");
  body.className = "text-page-body";

  probe.appendChild(body);
  spread.appendChild(probe);
  document.body.appendChild(spread);

  const rect = body.getBoundingClientRect();
  const maxHeight = Math.floor(rect.height || 560) - 6;
  // Measure true content height rather than stretched flex container height
  body.style.flex = "none";
  body.style.height = "auto";
  body.style.overflow = "visible";
  return { probe: spread, body, maxHeight };
}

function buildSectionBlocks(sectionData) {
  const blocks = [];
  if (sectionData.kicker) {
    blocks.push({ type: "kicker", text: sectionData.kicker });
  }

  for (const sec of sectionData.sections) {
    if (sec.heading && sec.items) {
      blocks.push({ type: "heading", text: sec.heading });
      for (const item of sec.items) {
        blocks.push({ type: "repertoire-item", name: item.name, sub: item.sub });
      }
      continue;
    }

    if (sec.heading) {
      blocks.push({ type: "heading", text: sec.heading, sub: sec.sub || "" });
    }
    for (const p of sec.paragraphs) {
      blocks.push({ type: "para", text: p });
    }
    if (sec.credits) {
      blocks.push({ type: "rule" });
      blocks.push({ type: "credits", rows: sec.credits });
      blocks.push({ type: "rule-dark" });
    }
  }
  if (sectionData.lotus) {
    blocks.push({ type: "lotus", src: sectionData.lotus });
  }
  return blocks;
}

function renderBlockElement(block) {
  if (block.type === "kicker") {
    const p = document.createElement("p");
    p.className = block.spaced ? "text-kicker text-kicker-spaced" : "text-kicker";
    p.textContent = block.text;
    return p;
  }
  if (block.type === "heading") {
    const wrap = document.createElement("div");
    const h = document.createElement("h3");
    h.className = "text-heading";
    h.textContent = block.text;
    wrap.appendChild(h);
    if (block.sub) {
      const sub = document.createElement("div");
      sub.className = "text-sub";
      sub.textContent = block.sub;
      wrap.appendChild(sub);
    }
    return wrap;
  }
  if (block.type === "para") {
    const p = document.createElement("p");
    p.className = "text-para";
    p.textContent = block.text;
    return p;
  }
  if (block.type === "rule") {
    const hr = document.createElement("hr");
    hr.className = "text-rule";
    return hr;
  }
  if (block.type === "rule-dark") {
    const hr = document.createElement("hr");
    hr.className = "text-rule-dark";
    return hr;
  }
  if (block.type === "credits") {
    const div = document.createElement("div");
    div.className = "text-credits";
    for (const [k, v] of block.rows) {
      const row = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = `${k}: `;
      row.appendChild(strong);
      row.appendChild(document.createTextNode(v));
      div.appendChild(row);
    }
    return div;
  }
  if (block.type === "repertoire-item") {
    const div = document.createElement("div");
    div.className = "text-repertoire-item";
    const name = document.createElement("div");
    name.className = "text-repertoire-name";
    name.textContent = block.name;
    const sub = document.createElement("div");
    sub.className = "text-sub";
    sub.textContent = block.sub;
    div.appendChild(name);
    div.appendChild(sub);
    return div;
  }
  if (block.type === "lotus") {
    const img = document.createElement("img");
    img.className = "text-lotus";
    img.src = block.src;
    img.alt = "";
    return img;
  }
  return document.createElement("div");
}

function splitParagraphToFit(bodyEl, maxHeight, text) {
  const words = text.split(/\s+/);
  let low = 1;
  let high = words.length;
  let best = 0;

  const temp = document.createElement("p");
  temp.className = "text-para";
  bodyEl.appendChild(temp);

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    temp.textContent = words.slice(0, mid).join(" ");
    if (bodyEl.scrollHeight <= maxHeight) {
      best = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  bodyEl.removeChild(temp);
  if (best <= 0) return null;
  return {
    head: words.slice(0, best).join(" "),
    tail: words.slice(best).join(" ")
  };
}

function paginateAll() {
  if (!state.data) return;
  const { probe, body, maxHeight } = measurePageBox();
  const result = [];

  let currentBlocks = [];
  let currentSourceIds = [];
  let currentTitle = "";
  let currentKicker = "";
  let currentLotus = null;

  const flushPage = () => {
    if (currentBlocks.length === 0) return;
    result.push({
      kind: "text",
      sourceId: currentSourceIds[0],
      sourceIds: [...new Set(currentSourceIds)],
      label: currentTitle,
      title: currentTitle,
      kicker: currentKicker,
      lotus: currentLotus,
      blocks: currentBlocks
    });
    currentBlocks = [];
    currentSourceIds = [];
    currentLotus = null;
    body.innerHTML = "";
  };

  for (const sec of state.data.pages) {
    if (sec.kind === "cover" || sec.kind === "hero") {
      flushPage();
      result.push({ ...sec, sourceId: sec.id, sourceIds: [sec.id] });
      continue;
    }

    const queue = buildSectionBlocks(sec);
    if (currentBlocks.length > 0 && queue.length > 0 && queue[0].type === "kicker") {
      queue[0] = { ...queue[0], spaced: true };
    }

    while (queue.length > 0) {
      const next = queue.shift();
      const el = renderBlockElement(next);
      body.appendChild(el);

      if (body.scrollHeight <= maxHeight) {
        currentBlocks.push(next);
        currentSourceIds.push(sec.id);
        currentTitle = currentTitle || sec.title;
        currentKicker = sec.kicker || currentKicker;
        continue;
      }

      body.removeChild(el);

      if (next.type === "para" && currentBlocks.length > 0) {
        const split = splitParagraphToFit(body, maxHeight, next.text);
        if (split && split.head.length > 20) {
          currentBlocks.push({ type: "para", text: split.head });
          currentSourceIds.push(sec.id);
          flushPage();
          currentTitle = sec.title;
          currentKicker = sec.kicker || "";
          if (split.tail) {
            queue.unshift({ type: "para", text: split.tail });
          }
          continue;
        }
      }

      if (next.type === "lotus" && currentBlocks.length === 0) {
        // Never create a page containing only a decorative lotus
        continue;
      }

      if (currentBlocks.length === 0) {
        if (next.type === "para") {
          const split = splitParagraphToFit(body, maxHeight, next.text);
          if (split && split.head) {
            currentBlocks.push({ type: "para", text: split.head });
            currentSourceIds.push(sec.id);
            flushPage();
            if (split.tail) queue.unshift({ type: "para", text: split.tail });
            continue;
          }
        }
        currentBlocks.push(next);
        currentSourceIds.push(sec.id);
        flushPage();
      } else {
        if (next.type === "lotus") {
          // Skip decorative lotus if it doesn't fit on the current page
          continue;
        }
        // Prevent trailing kicker/heading/rule from sitting orphaned at page bottom
        const carry = [];
        let keepUntil = currentBlocks.length - 1;
        while (
          keepUntil >= 0 &&
          ["kicker", "heading", "rule"].includes(currentBlocks[keepUntil].type)
        ) {
          keepUntil -= 1;
        }
        if (keepUntil >= 0 && keepUntil < currentBlocks.length - 1) {
          while (currentBlocks.length - 1 > keepUntil) {
            carry.unshift(currentBlocks.pop());
          }
        }
        flushPage();
        currentTitle = sec.title;
        currentKicker = sec.kicker || "";
        queue.unshift({ ...next, spaced: false });
        for (let i = carry.length - 1; i >= 0; i -= 1) {
          queue.unshift({ ...carry[i], spaced: false });
        }
      }
    }
  }

  flushPage();
  document.body.removeChild(probe);
  state.paginatedPages = result.map((p, idx) => ({ ...p, page: idx + 1 }));
}

function getVisiblePages(pageNum, totalPages) {
  if (getEffectiveMode() === "single") return [pageNum];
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
  const pages = state.paginatedPages;
  if (!pages.length) return;
  const total = pages.length;
  state.currentPage = Math.max(1, Math.min(total, state.currentPage));
  const visible = getVisiblePages(state.currentPage, total);
  const effectiveMode = getEffectiveMode();
  const scale = getTextScale();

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

    if (pageObj.kind === "cover") {
      figure.classList.add("book-page-cover");
      const pillsHtml = LANG_LINKS.filter((l) => l.code !== LANG)
        .map((l) => `<a class="cover-lang-pill" href="${l.href}">${l.label}</a>`)
        .join("");
      figure.innerHTML = `
        <div class="cover-lang-pills">${pillsHtml}</div>
        <div class="cover-top">
          <img class="cover-emblem" src="${pageObj.emblem}" alt="" />
          <p class="cover-kicker">${pageObj.kicker}</p>
          <h2 class="cover-title">${pageObj.heading}</h2>
          <p class="cover-sub">${pageObj.sub}</p>
          <span class="cover-rule" aria-hidden="true"></span>
        </div>
        <div class="cover-photo-wrap">
          <img src="${pageObj.image}" alt="${pageObj.alt}" draggable="false" />
        </div>
      `;
      figure.querySelectorAll(".cover-lang-pill").forEach((pill) => {
        pill.addEventListener("click", (e) => {
          e.stopPropagation();
        });
      });
    } else if (pageObj.kind === "hero") {
      figure.classList.add("book-page-hero");
      figure.innerHTML = `
        <div class="hero-header">
          <p class="hero-kicker">${pageObj.kicker}</p>
          <h2 class="hero-title">${pageObj.heading}</h2>
          ${pageObj.sub ? `<p class="hero-sub">${pageObj.sub}</p>` : ""}
        </div>
        <div class="hero-photo-wrap">
          <img src="${pageObj.image}" alt="${pageObj.alt}" draggable="false" />
        </div>
      `;
    } else {
      figure.classList.add("book-page-text");
      figure.style.setProperty("--text-scale", String(scale));
      const body = document.createElement("div");
      body.className = "text-page-body";
      for (const block of pageObj.blocks) {
        body.appendChild(renderBlockElement(block));
      }
      figure.appendChild(body);
    }

    // Natural book tap-left / tap-right page turning, with double-tap fullscreen
    let tapTimer = null;
    let lastTapTime = 0;

    figure.addEventListener("click", (e) => {
      const now = Date.now();
      const delta = now - lastTapTime;
      lastTapTime = now;

      if (delta > 0 && delta < 280) {
        clearTimeout(tapTimer);
        tapTimer = null;
        toggleFullScreen();
        return;
      }

      const rect = figure.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => {
        if (relX < 0.3) stepPage(-1);
        else if (relX > 0.7) stepPage(1);
      }, 240);
    });

    els.bookSpread.appendChild(figure);
  });

  els.pageIndicator.textContent =
    visible.length === 2
      ? `${fmtNum(visible[0])}–${fmtNum(visible[1])} / ${fmtNum(total)}`
      : `${fmtNum(visible[0])} / ${fmtNum(total)}`;

  els.pageScrubber.max = String(total);
  els.pageScrubber.value = String(state.currentPage);
  els.prevBtn.disabled = visible[0] <= 1;
  els.nextBtn.disabled = visible[visible.length - 1] >= total;
  els.modeLabel.textContent = effectiveMode === "spread" ? UI.spread : UI.single;
  els.zoomLabel.textContent = `${fmtNum(Math.round(scale * 100))}%`;

  const activeSources = new Set();
  visible.forEach((n) => {
    const p = pages[n - 1];
    (p.sourceIds || [p.sourceId]).forEach((id) => activeSources.add(id));
  });
  document.querySelectorAll(".toc-item").forEach((item) => {
    item.classList.toggle("active", activeSources.has(item.dataset.sourceId));
  });

  history.replaceState(null, "", `#page=${state.currentPage}`);
}

function goToPage(targetPage, direction = null) {
  const total = state.paginatedPages.length;
  const clamped = Math.max(1, Math.min(total, targetPage));
  if (clamped === state.currentPage && direction === null) return;
  state.direction = direction || (clamped >= state.currentPage ? "next" : "prev");
  state.currentPage = clamped;
  renderBook();
  const visible = getVisiblePages(state.currentPage, total);
  showPageFlipBadge(
    visible.length === 2
      ? UI.pageSpread(visible[0], visible[1], total)
      : UI.pageSingle(visible[0], total)
  );
}

function goToSource(sourceId) {
  const match = state.paginatedPages.find(
    (p) => p.sourceId === sourceId || (p.sourceIds && p.sourceIds.includes(sourceId))
  );
  if (match) goToPage(match.page);
}

function stepPage(delta) {
  const total = state.paginatedPages.length;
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
  const sections = state.data.pages;
  els.tocList.innerHTML = "";

  sections.forEach((sec, idx) => {
    const thumbSrc = sec.image || sec.thumb;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toc-item";
    btn.dataset.sourceId = sec.id;
    btn.innerHTML = `
      <img class="toc-thumb" src="${thumbSrc}" alt="" loading="lazy" />
      <div class="toc-item-meta">
        <span class="toc-item-num">${UI.section} ${fmtNum(idx + 1)}</span>
        <span class="toc-item-title">${sec.title}</span>
      </div>
    `;
    btn.addEventListener("click", () => {
      goToSource(sec.id);
      closeToc();
    });
    els.tocList.appendChild(btn);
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

function toggleFullScreen() {
  state.immersive = !state.immersive;
  document.body.classList.toggle("is-immersive", state.immersive);

  if (state.immersive) {
    document.documentElement.requestFullscreen?.().catch(() => {});
    showToast(UI.fullScreenOn);
  } else {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    showToast(UI.fullScreenOff);
  }

  const activeSourceId = state.paginatedPages[state.currentPage - 1]?.sourceId;
  paginateAll();
  if (activeSourceId) {
    const match = state.paginatedPages.find(
      (p) => p.sourceId === activeSourceId || (p.sourceIds && p.sourceIds.includes(activeSourceId))
    );
    if (match) state.currentPage = match.page;
  }
  renderBook();
}

function cycleTextSize() {
  const activeSourceId = state.paginatedPages[state.currentPage - 1]?.sourceId;
  state.scaleIndex = (state.scaleIndex + 1) % TEXT_SCALES.length;
  paginateAll();
  if (activeSourceId) {
    const match = state.paginatedPages.find((p) => p.sourceId === activeSourceId);
    if (match) state.currentPage = match.page;
  }
  renderBook();
  showToast(UI.textSize(Math.round(getTextScale() * 100)));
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

  els.zoomToggle.addEventListener("click", cycleTextSize);

  els.tocToggle.addEventListener("click", () => {
    if (els.tocDrawer.classList.contains("open")) closeToc();
    else openToc();
  });
  els.tocClose.addEventListener("click", closeToc);
  els.tocBackdrop.addEventListener("click", closeToc);

  els.shareBtn.addEventListener("click", async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: state.data.title,
          text: UI.shareText,
          url: shareUrl
        });
        return;
      } catch {
        // Cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(UI.linkCopied);
    } catch {
      showToast(UI.copyFallback);
    }
  });

  window.addEventListener("keydown", (e) => {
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
      goToPage(state.paginatedPages.length, "next");
    } else if (e.key === "Escape") {
      closeToc();
    } else if (e.key.toLowerCase() === "t") {
      els.tocDrawer.classList.contains("open") ? closeToc() : openToc();
    } else if (e.key.toLowerCase() === "z") {
      cycleTextSize();
    }
  });

  let touchStartX = 0;
  let touchStartY = 0;
  els.bookStage.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  els.bookStage.addEventListener("touchend", (e) => {
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepPage(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  let resizeTimer = null;
  const handleViewportResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const activeSourceId = state.paginatedPages[state.currentPage - 1]?.sourceId;
      paginateAll();
      if (activeSourceId) {
        const match = state.paginatedPages.find(
          (p) => p.sourceId === activeSourceId || (p.sourceIds && p.sourceIds.includes(activeSourceId))
        );
        if (match) state.currentPage = match.page;
      }
      renderBook();
    }, 120);
  };
  window.addEventListener("resize", handleViewportResize);
  window.visualViewport?.addEventListener("resize", handleViewportResize);
}

async function init() {
  const res = await fetch(BROCHURE_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load brochure.json (${res.status})`);
  state.data = await res.json();
  buildNavigation();
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  paginateAll();
  state.currentPage = parseHashPage(state.paginatedPages.length);
  bindEvents();
  renderBook();
  document.fonts?.addEventListener?.("loadingdone", () => {
    const activeSourceId = state.paginatedPages[state.currentPage - 1]?.sourceId;
    paginateAll();
    if (activeSourceId) {
      const match = state.paginatedPages.find(
        (p) => p.sourceId === activeSourceId || (p.sourceIds && p.sourceIds.includes(activeSourceId))
      );
      if (match) state.currentPage = match.page;
    }
    renderBook();
  });
}

init().catch((err) => {
  console.error(err);
  showToast(UI.loadError);
});
