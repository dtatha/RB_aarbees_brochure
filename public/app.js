const SPREAD_BREAKPOINT = 960;
const TEXT_SCALES = [1, 1.15, 1.3, 1.5];

const state = {
  data: null,
  paginatedPages: [],
  currentPage: 1,
  mode: window.innerWidth >= SPREAD_BREAKPOINT ? "spread" : "single",
  scaleIndex: 0,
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

function getTextScale() {
  return TEXT_SCALES[state.scaleIndex];
}

function measurePageBox() {
  const probe = document.createElement("div");
  probe.className = "book-page book-page-text";
  probe.style.position = "fixed";
  probe.style.left = "-9999px";
  probe.style.top = "0";
  probe.style.visibility = "hidden";
  probe.style.setProperty("--text-scale", String(getTextScale()));

  const body = document.createElement("div");
  body.className = "text-page-body";
  const footer = document.createElement("div");
  footer.className = "text-page-footer";
  footer.innerHTML = "<span>Rima's Odissi Rangapravesh</span><span>1</span>";

  probe.appendChild(body);
  probe.appendChild(footer);
  document.body.appendChild(probe);

  const rect = body.getBoundingClientRect();
  return { probe, body, maxHeight: rect.height || 520 };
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
  return blocks;
}

function renderBlockElement(block) {
  if (block.type === "kicker") {
    const p = document.createElement("p");
    p.className = "text-kicker";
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
    if (bodyEl.scrollHeight <= maxHeight + 1) {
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

  for (const sec of state.data.pages) {
    if (sec.kind === "image") {
      result.push({
        kind: "image",
        sourceId: sec.id,
        label: sec.label,
        title: sec.title,
        image: sec.image,
        alt: sec.alt
      });
      continue;
    }

    const queue = buildSectionBlocks(sec);
    let currentBlocks = [];
    let part = 1;

    const flushPage = () => {
      if (currentBlocks.length === 0) return;
      result.push({
        kind: "text",
        sourceId: sec.id,
        label: part === 1 ? sec.label : `${sec.label} (${part})`,
        title: sec.title,
        kicker: sec.kicker,
        blocks: currentBlocks
      });
      currentBlocks = [];
      body.innerHTML = "";
      part += 1;
    };

    while (queue.length > 0) {
      const next = queue.shift();
      const el = renderBlockElement(next);
      body.appendChild(el);

      if (body.scrollHeight <= maxHeight + 1) {
        currentBlocks.push(next);
        continue;
      }

      body.removeChild(el);

      if (next.type === "para" && currentBlocks.length > 0) {
        const split = splitParagraphToFit(body, maxHeight, next.text);
        if (split && split.head.length > 20) {
          currentBlocks.push({ type: "para", text: split.head });
          flushPage();
          if (sec.kicker) {
            queue.unshift({ type: "kicker", text: `${sec.kicker} (CONT.)` });
          }
          if (split.tail) {
            queue.splice(sec.kicker ? 1 : 0, 0, { type: "para", text: split.tail });
          }
          continue;
        }
      }

      if (currentBlocks.length === 0) {
        if (next.type === "para") {
          const split = splitParagraphToFit(body, maxHeight, next.text);
          if (split && split.head) {
            currentBlocks.push({ type: "para", text: split.head });
            flushPage();
            if (split.tail) queue.unshift({ type: "para", text: split.tail });
            continue;
          }
        }
        currentBlocks.push(next);
        flushPage();
      } else {
        flushPage();
        if (sec.kicker && next.type !== "kicker") {
          currentBlocks.push({ type: "kicker", text: `${sec.kicker} (CONT.)` });
          body.appendChild(renderBlockElement(currentBlocks[0]));
        }
        queue.unshift(next);
      }
    }

    flushPage();
  }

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

    if (pageObj.kind === "image") {
      const img = document.createElement("img");
      img.src = pageObj.image;
      img.alt = pageObj.alt;
      img.loading = "eager";
      img.draggable = false;
      figure.appendChild(img);
    } else {
      figure.classList.add("book-page-text");
      figure.style.setProperty("--text-scale", String(scale));
      const body = document.createElement("div");
      body.className = "text-page-body";
      for (const block of pageObj.blocks) {
        body.appendChild(renderBlockElement(block));
      }
      const footer = document.createElement("div");
      footer.className = "text-page-footer";
      footer.innerHTML = `<span>Rima's Odissi Rangapravesh</span><span>${pageObj.page} / ${total}</span>`;
      figure.appendChild(body);
      figure.appendChild(footer);
    }

    els.bookSpread.appendChild(figure);
  });

  if (visible.length === 2) {
    els.pageIndicator.textContent = `Pages ${visible[0]}–${visible[1]} of ${total}`;
  } else {
    els.pageIndicator.textContent = `Page ${visible[0]} of ${total} · ${pages[visible[0] - 1].label}`;
  }

  els.pageScrubber.max = String(total);
  els.pageScrubber.value = String(state.currentPage);
  els.prevBtn.disabled = visible[0] <= 1;
  els.nextBtn.disabled = visible[visible.length - 1] >= total;
  els.modeLabel.textContent = effectiveMode === "spread" ? "Spread" : "Single";
  els.zoomLabel.textContent = `${Math.round(scale * 100)}%`;

  const activeSources = new Set(visible.map((n) => pages[n - 1].sourceId));
  document.querySelectorAll(".page-pill").forEach((pill) => {
    pill.classList.toggle("active", activeSources.has(pill.dataset.sourceId));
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
}

function goToSource(sourceId) {
  const match = state.paginatedPages.find((p) => p.sourceId === sourceId);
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
  els.pagePills.innerHTML = "";

  sections.forEach((sec, idx) => {
    const thumbSrc = sec.image || sec.thumb;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toc-item";
    btn.dataset.sourceId = sec.id;
    btn.innerHTML = `
      <img class="toc-thumb" src="${thumbSrc}" alt="" loading="lazy" />
      <div class="toc-item-meta">
        <span class="toc-item-num">Section ${idx + 1}</span>
        <span class="toc-item-title">${sec.title}</span>
      </div>
    `;
    btn.addEventListener("click", () => {
      goToSource(sec.id);
      closeToc();
    });
    els.tocList.appendChild(btn);

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "page-pill";
    pill.dataset.sourceId = sec.id;
    pill.textContent = sec.label;
    pill.addEventListener("click", () => goToSource(sec.id));
    els.pagePills.appendChild(pill);
  });

  els.readerContent.innerHTML = "";
  sections.forEach((sec, idx) => {
    const block = document.createElement("article");
    block.className = "reader-page-block";
    block.id = `reader-${sec.id}`;

    const kicker = document.createElement("div");
    kicker.className = "reader-page-kicker";
    kicker.textContent = `${idx + 1}. ${sec.label}`;
    block.appendChild(kicker);

    const h3 = document.createElement("h3");
    h3.textContent = sec.title;
    block.appendChild(h3);

    sec.sections.forEach((sub) => {
      if (sub.heading && sub.heading !== sec.title) {
        const h4 = document.createElement("h4");
        h4.textContent = sub.sub ? `${sub.heading} — ${sub.sub}` : sub.heading;
        block.appendChild(h4);
      }
      (sub.paragraphs || []).forEach((text) => {
        const para = document.createElement("p");
        para.textContent = text;
        block.appendChild(para);
      });
      if (sub.credits) {
        const creditsPara = document.createElement("p");
        creditsPara.textContent = sub.credits.map(([k, v]) => `${k}: ${v}`).join(" · ");
        block.appendChild(creditsPara);
      }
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

function cycleTextSize() {
  const activeSourceId = state.paginatedPages[state.currentPage - 1]?.sourceId;
  state.scaleIndex = (state.scaleIndex + 1) % TEXT_SCALES.length;
  paginateAll();
  if (activeSourceId) {
    const match = state.paginatedPages.find((p) => p.sourceId === activeSourceId);
    if (match) state.currentPage = match.page;
  }
  renderBook();
  showToast(`Text size ${Math.round(getTextScale() * 100)}% (${state.paginatedPages.length} pages)`);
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

  els.zoomToggle.addEventListener("click", cycleTextSize);
  els.fullscreenToggle.addEventListener("click", toggleFullscreen);

  els.tocToggle.addEventListener("click", () => {
    if (els.tocDrawer.classList.contains("open")) closeToc();
    else openToc();
  });
  els.tocClose.addEventListener("click", closeToc);
  els.tocBackdrop.addEventListener("click", closeToc);

  els.readerToggle.addEventListener("click", () => {
    els.readerModal.showModal();
    const activeSourceId = state.paginatedPages[state.currentPage - 1]?.sourceId;
    if (activeSourceId) {
      document.getElementById(`reader-${activeSourceId}`)?.scrollIntoView({ behavior: "smooth" });
    }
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
        // User cancelled or share unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Brochure link copied to clipboard");
    } catch {
      showToast("Copy URL from your browser address bar");
    }
  });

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
      goToPage(state.paginatedPages.length, "next");
    } else if (e.key === "Escape") {
      closeToc();
    } else if (e.key.toLowerCase() === "t") {
      els.tocDrawer.classList.contains("open") ? closeToc() : openToc();
    } else if (e.key.toLowerCase() === "z") {
      cycleTextSize();
    } else if (e.key.toLowerCase() === "f") {
      toggleFullscreen();
    } else if (e.key.toLowerCase() === "r") {
      els.readerToggle.click();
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
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      stepPage(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const activeSourceId = state.paginatedPages[state.currentPage - 1]?.sourceId;
      paginateAll();
      if (activeSourceId) {
        const match = state.paginatedPages.find((p) => p.sourceId === activeSourceId);
        if (match) state.currentPage = match.page;
      }
      renderBook();
    }, 120);
  });
}

async function init() {
  const res = await fetch("/data/brochure.json");
  if (!res.ok) throw new Error(`Failed to load brochure.json (${res.status})`);
  state.data = await res.json();
  buildNavigation();
  paginateAll();
  state.currentPage = parseHashPage(state.paginatedPages.length);
  bindEvents();
  renderBook();
}

init().catch((err) => {
  console.error(err);
  showToast("Could not load brochure data");
});
