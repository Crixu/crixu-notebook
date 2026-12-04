(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Night Desk & Highlighter Controls
  const nightBtn = document.getElementById('crixuNightToggle');
  function syncNightLabel() {
    if (!nightBtn) return;
    const isNight = document.documentElement.classList.contains('crixu-night');
    nightBtn.textContent = isNight ? '☀️ Daylight' : '🌙 Night Desk';
  }
  syncNightLabel();

  if (nightBtn) {
    nightBtn.addEventListener('click', () => {
      const isNight = document.documentElement.classList.toggle('crixu-night');
      try { localStorage.setItem('crixu_night', isNight ? '1' : '0'); } catch (e) {}
      syncNightLabel();
    });
  }

  document.querySelectorAll('[data-crixu-marker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const color = btn.getAttribute('data-crixu-marker');
      const isNight = document.documentElement.classList.contains('crixu-night');
      const val = isNight ? color + '55' : color;
      document.documentElement.style.setProperty('--marker', val);
      try { localStorage.setItem('crixu_marker', color); } catch (e) {}
    });
  });

  // 2. Zero-CLS Scroll Typewriter preserving inline HTML (<mark>, <a>, <strong>, <em>)
  if (reducedMotion) return;

  const selectors = [
    '.crixu-type',
    '.crixu-content-col h1',
    '.crixu-content-col h2',
    '.crixu-content-col h3',
    '.crixu-content-col p',
    '.crixu-margin-col',
    '.crixu-postit p',
    '.crixu-potd-type',
    '.is-style-type-on-scroll'
  ];

  const candidateSet = new Set();
  selectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      if (el.closest('.crixu-no-type')) return;
      // Skip containers that hold nested block paragraphs/headings to avoid double wrapping
      if (el.querySelector('p, h1, h2, h3')) return;
      if (!el.textContent || !el.textContent.trim()) return;
      candidateSet.add(el);
    });
  });

  const targets = Array.from(candidateSet)
    .filter((el) => !Array.from(candidateSet).some((other) => other !== el && el.contains(other)))
    .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  if (!targets.length) return;

  function collectTextNodes(root) {
    const nodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue.length > 0) nodes.push(n);
    }
    return nodes;
  }

  function prepareElement(el) {
    const originalHTML = el.innerHTML;
    const totalChars = el.textContent.length;
    el.dataset.crixuChars = String(totalChars);

    const wrap = document.createElement('span');
    wrap.className = 'crixu-tw-wrap';

    const ghost = document.createElement('span');
    ghost.className = 'crixu-tw-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = originalHTML;

    const live = document.createElement('span');
    live.className = 'crixu-tw-live';
    live.innerHTML = originalHTML;

    // Store text node originals & blank them before reveal
    const textNodes = collectTextNodes(live);
    const originals = textNodes.map((tn) => {
      const val = tn.nodeValue;
      tn.nodeValue = '';
      return val;
    });

    wrap.appendChild(ghost);
    wrap.appendChild(live);
    el.innerHTML = '';
    el.appendChild(wrap);

    return { el, live, textNodes, originals, totalChars };
  }

  const prepared = targets.map(prepareElement);

  function renderCount(item, count, showCursor) {
    let remaining = count;
    item.textNodes.forEach((tn, idx) => {
      const src = item.originals[idx];
      if (remaining <= 0) {
        tn.nodeValue = '';
      } else if (remaining >= src.length) {
        tn.nodeValue = src;
        remaining -= src.length;
      } else {
        tn.nodeValue = src.slice(0, remaining);
        remaining = 0;
      }
    });

    const oldCur = item.live.querySelector('.crixu-cursor');
    if (oldCur) oldCur.remove();
    if (showCursor && count < item.totalChars) {
      const cur = document.createElement('span');
      cur.className = 'crixu-cursor';
      item.live.appendChild(cur);
    }
  }

  // Fade each block in once as it scrolls into view; it stays visible (no typing, no cursor).
  function animateItem(item) {
    if (item.done) return Promise.resolve();
    item.done = true;
    renderCount(item, item.totalChars, false);
    item.live.classList.add('is-in');
    return new Promise((resolve) => setTimeout(resolve, 120));
  }

  // Group items by closest .crixu-row or .crixu-postit so items in the same block type sequentially
  const queueMap = new Map();
  prepared.forEach((item) => {
    const groupKey = item.el.closest('.crixu-row, .crixu-postit, .crixu-potd-card') || item.el;
    if (!queueMap.has(groupKey)) queueMap.set(groupKey, []);
    queueMap.get(groupKey).push(item);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const group = queueMap.get(entry.target);
        observer.unobserve(entry.target);
        if (!group) return;
        (async () => {
          for (const item of group) {
            await animateItem(item);
          }
        })();
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -20px 0px' }
  );

  queueMap.forEach((group, keyEl) => {
    // Elements already near the very top type immediately without waiting for scroll
    const rect = keyEl.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.65) {
      (async () => {
        for (const item of group) {
          await animateItem(item);
        }
      })();
    } else {
      observer.observe(keyEl);
    }
  });
})();
