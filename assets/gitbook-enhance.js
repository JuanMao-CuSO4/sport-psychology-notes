
(function() {
  function getSiteRoot() {
    // Detect whether current page is inside /chapters/ or at book root
    return location.pathname.indexOf('/chapters/') !== -1 ? '../' : './';
  }

  // --- Global Modals (Pinch-Zoom Figure Lightbox & Pre-Focused Whiteboard) ---
  var figModal = null, boardModal = null;
  var lbScale = 1, lbX = 0, lbY = 0, lbImg = null, lbStage = null;

  function ensureModals() {
    if (document.getElementById('sp-fig-modal')) return;

    var fm = document.createElement('div');
    fm.id = 'sp-fig-modal';
    fm.className = 'sp-modal';
    fm.innerHTML =
      '<div class="sp-modal-bar">' +
        '<span class="sp-modal-title" id="sp-fig-title">高清图解</span>' +
        '<div class="sp-modal-actions">' +
          '<button type="button" id="sp-z-in">＋</button>' +
          '<button type="button" id="sp-z-out">－</button>' +
          '<button type="button" id="sp-z-fit">适配</button>' +
          '<a id="sp-z-raw" href="#" target="_blank">原图</a>' +
          '<button type="button" class="close" id="sp-z-close">✕ 关闭</button>' +
        '</div>' +
      '</div>' +
      '<div class="sp-modal-stage" id="sp-fig-stage">' +
        '<img id="sp-fig-img" src="" alt="" />' +
        '<div class="sp-stage-tip">💡 双指捏合 / 滚轮放大 · 单指拖拽平移 · 双击快速放大</div>' +
      '</div>';
    document.body.appendChild(fm);
    figModal = fm;
    lbImg = document.getElementById('sp-fig-img');
    lbStage = document.getElementById('sp-fig-stage');

    function applyTf() { lbImg.style.transform = 'translate(' + lbX + 'px,' + lbY + 'px) scale(' + lbScale + ')'; }
    function fitImg() {
      if (!lbImg.naturalWidth) return;
      var r = lbStage.getBoundingClientRect();
      lbScale = Math.min((r.width - 16) / lbImg.naturalWidth, (r.height - 16) / lbImg.naturalHeight, 1);
      lbX = 0; lbY = 0; applyTf();
    }
    function zoomBy(f) { lbScale = Math.min(6, Math.max(0.15, lbScale * f)); applyTf(); }

    lbImg.addEventListener('load', fitImg);
    document.getElementById('sp-z-in').onclick = function() { zoomBy(1.3); };
    document.getElementById('sp-z-out').onclick = function() { zoomBy(0.77); };
    document.getElementById('sp-z-fit').onclick = fitImg;
    document.getElementById('sp-z-close').onclick = closeFigModal;

    var drag = false, lx = 0, ly = 0, tm = 0, sd = 0;
    lbStage.addEventListener('mousedown', function(e) { drag = true; lx = e.clientX; ly = e.clientY; });
    window.addEventListener('mousemove', function(e) {
      if (!drag) return;
      lbX += e.clientX - lx; lbY += e.clientY - ly; lx = e.clientX; ly = e.clientY; applyTf();
    });
    window.addEventListener('mouseup', function() { drag = false; });
    lbStage.addEventListener('wheel', function(e) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.15 : 0.87); }, { passive: false });
    lbStage.addEventListener('dblclick', function() {
      if (lbScale < 0.9) { lbScale = Math.min(2.2, lbScale * 2.2); applyTf(); } else fitImg();
    });
    lbStage.addEventListener('touchstart', function(e) {
      if (e.touches.length === 1) { tm = 1; lx = e.touches[0].clientX; ly = e.touches[0].clientY; }
      else if (e.touches.length === 2) {
        tm = 2;
        sd = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    }, { passive: false });
    lbStage.addEventListener('touchmove', function(e) {
      e.preventDefault();
      if (tm === 1 && e.touches.length === 1) {
        lbX += e.touches[0].clientX - lx; lbY += e.touches[0].clientY - ly;
        lx = e.touches[0].clientX; ly = e.touches[0].clientY; applyTf();
      } else if (tm === 2 && e.touches.length === 2) {
        var nd = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (sd > 5) { zoomBy(nd / sd); sd = nd; }
      }
    }, { passive: false });
    lbStage.addEventListener('touchend', function() { tm = 0; });

    // Board Modal
    var bm = document.createElement('div');
    bm.id = 'sp-board-modal';
    bm.className = 'sp-modal';
    bm.innerHTML =
      '<div class="sp-modal-bar">' +
        '<span class="sp-modal-title" id="sp-board-title">🎨 交互式白板</span>' +
        '<div class="sp-modal-actions">' +
          '<a id="sp-board-new" href="#" target="_blank">↗ 新窗口</a>' +
          '<button type="button" class="close" id="sp-board-close">✕ 关闭</button>' +
        '</div>' +
      '</div>' +
      '<div class="sp-modal-frame"><iframe id="sp-board-ifr" src="about:blank" title="交互白板"></iframe></div>';
    document.body.appendChild(bm);
    boardModal = bm;
    document.getElementById('sp-board-close').onclick = closeBoardModal;
  }

  function openFigModal(src, title) {
    ensureModals();
    document.getElementById('sp-fig-title').textContent = title || '高清图解查看';
    document.getElementById('sp-z-raw').href = src;
    lbImg.style.transform = 'none';
    lbImg.src = src;
    figModal.classList.add('open');
  }
  function closeFigModal() {
    if (!figModal) return;
    figModal.classList.remove('open');
    lbImg.src = '';
  }
  function openBoardModal(url, title) {
    ensureModals();
    document.getElementById('sp-board-title').textContent = '🎨 ' + (title || '交互白板');
    document.getElementById('sp-board-new').href = url;
    document.getElementById('sp-board-ifr').src = url;
    boardModal.classList.add('open');
  }
  function closeBoardModal() {
    if (!boardModal) return;
    boardModal.classList.remove('open');
    document.getElementById('sp-board-ifr').src = 'about:blank';
  }

  // Global delegated click handler for #fig:... and #board:... links anywhere in GitBook!
  document.addEventListener('click', function(e) {
    var menu = document.querySelector('.sp-outline-menu');
    if (menu && !e.target.closest('.sp-outline-wrap')) menu.classList.remove('open');

    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('#fig:') === 0) {
      e.preventDefault();
      e.stopPropagation();
      var fn = decodeURIComponent(href.slice(5));
      openFigModal(getSiteRoot() + 'diagrams/' + encodeURIComponent(fn), a.textContent.trim());
    } else if (href.indexOf('#board:') === 0) {
      e.preventDefault();
      e.stopPropagation();
      var target = href.slice(7);
      openBoardModal(getSiteRoot() + 'boards/' + target, a.textContent.trim());
    }
  }, true);

  window.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') { closeFigModal(); closeBoardModal(); }
  });

  // --- Mount 3-Tab Diagram Switcher Cards ---
  function mountDiagramCards() {
    var root = getSiteRoot();
    var shortLabels = ['🖼️ 画风 1：核心原理卡', '🔀 画风 2：课堂串讲图', '🗺️ 全图总览', '🖌️ 右黑板 1:1 复现'];
    document.querySelectorAll('.sp-diagram-mount').forEach(function(el) {
      if (el.dataset.mounted) return;
      el.dataset.mounted = '1';
      var data = JSON.parse(decodeURIComponent(el.getAttribute('data-payload')));
      var cur = 0;

      var card = document.createElement('div');
      card.className = 'cd-card';

      function render() {
        var f = data.figs[cur];
        var pngUrl = root + 'diagrams/' + encodeURIComponent(f.png);
        var exUrl = root + 'diagrams/' + encodeURIComponent(f.ex);
        var tabsHtml = data.figs.map(function(it, i) {
          return '<button type="button" class="cd-tab' + (i === cur ? ' active' : '') + '" data-idx="' + i + '">' + (shortLabels[i] || it.label) + '</button>';
        }).join('');

        var btnsHtml = '';
        if (data.boardFull) {
          btnsHtml += '<button type="button" class="cd-btn primary" data-bf="1">🎨 打开可拖拽交互白板</button>';
        }
        if (data.boardStyles) {
          btnsHtml += '<button type="button" class="cd-btn" data-bs="1">🔀 双画风白板</button>';
        }
        btnsHtml += '<a class="cd-btn" href="' + exUrl + '" download="' + f.ex + '">📥 下载 .excalidraw</a>';

        card.innerHTML =
          '<div class="cd-tabs">' + tabsHtml + '</div>' +
          '<div class="cd-stage"><img src="' + pngUrl + '" alt="' + f.label + '" loading="lazy" /><div class="cd-zoom-pill">🔍 点击全屏双指/滚轮无损放大</div></div>' +
          '<div class="cd-footer"><span class="cd-caption">' + f.label + '</span><div class="cd-actions">' + btnsHtml + '</div></div>';

        card.querySelectorAll('.cd-tab').forEach(function(tb) {
          tb.onclick = function() { cur = parseInt(tb.getAttribute('data-idx'), 10); render(); };
        });
        card.querySelector('.cd-stage').onclick = function() {
          openFigModal(pngUrl, data.chapterTitle + ' · ' + f.label);
        };
        var bfBtn = card.querySelector('[data-bf]');
        if (bfBtn) bfBtn.onclick = function() {
          openBoardModal(root + 'boards/' + data.boardFull, data.chapterTitle + ' · 三层全图交互白板');
        };
        var bsBtn = card.querySelector('[data-bs]');
        if (bsBtn) bsBtn.onclick = function() {
          openBoardModal(root + 'boards/' + data.boardStyles, data.chapterTitle + ' · 双画风切换白板');
        };
      }
      render();
      el.appendChild(card);
    });
  }

  // --- Mount 9-Unit Whiteboards Hub on whiteboards.html ---
  function mountBoardsHub() {
    var mount = document.querySelector('.sp-hub-mount');
    if (!mount || mount.dataset.mounted) return;
    mount.dataset.mounted = '1';
    var root = getSiteRoot();
    var units = [
      { short: '01 · 第1章 简史与任务', full: 'ch1_overview_board.html', styles: 'ch1_styles.html', doc: 'chapters/01-history.html' },
      { short: '02 · 第2章 运动动机', full: 'ch2_motivation_board.html', styles: '', doc: 'chapters/02-motivation.html' },
      { short: '03 · 第6章 人格特征', full: 'ch6_personality_board.html', styles: 'ch6_styles.html', doc: 'chapters/03-personality.html' },
      { short: '04 · 专题1 研究与调控技术', full: 't1_tech_board.html', styles: 't1_styles.html', doc: 'chapters/04-tech.html' },
      { short: '05 · 专题2 心理疲劳与恢复', full: 't2_fatigue_board.html', styles: 't2_styles.html', doc: 'chapters/05-burnout.html' },
      { short: '06 · 第3章 应激唤醒焦虑', full: 'ch3_anxiety_board.html', styles: 'ch3_styles.html', doc: 'chapters/06-anxiety.html' },
      { short: '07 · 第4章 训练比赛归因', full: 'ch4_attribution_board.html', styles: 'ch4_styles.html', doc: 'chapters/07-attribution.html' },
      { short: '08 · 第7章 运动感知过程', full: 'ch7_perception_board.html', styles: 'ch7_styles.html', doc: 'chapters/08-perception.html' },
      { short: '09 · 第8章 运动记忆过程', full: 'ch8_memory_board.html', styles: 'ch8_styles.html', doc: 'chapters/09-memory.html' },
      { short: '10 · 第9章 运动思维过程', full: 'ch9_thinking_board.html', styles: 'ch9_styles.html', doc: 'chapters/10-thinking.html' },
      { short: '11 · 第10章 运动注意状态', full: 'ch10_attention_board.html', styles: 'ch10_styles.html', doc: 'chapters/11-attention.html' },
      { short: '12 · 第11章 动作技能形成', full: 'ch11_motor_skill_board.html', styles: 'ch11_styles.html', doc: 'chapters/12-motor-skill.html' }
    ];
    var idx = 10, mode = 'full';
    function render() {
      var u = units[idx];
      if (!u.styles) mode = 'full';
      var bUrl = root + 'boards/' + (mode === 'styles' ? u.styles : u.full);
      var chips = units.map(function(it, i) {
        return '<button type="button" class="cd-tab' + (i === idx ? ' active' : '') + '" data-u="' + i + '">' + it.short + '</button>';
      }).join('');
      mount.innerHTML =
        '<div class="cd-tabs" style="border:none;padding:4px 0 10px;">' + chips + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="cd-btn' + (mode === 'full' ? ' primary' : '') + '" data-m="full">🗺️ 三层全图总览</button>' +
            (u.styles ? '<button type="button" class="cd-btn' + (mode === 'styles' ? ' primary' : '') + '" data-m="styles">🔀 双画风切换器</button>' : '') +
          '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<a class="cd-btn" href="' + root + u.doc + '">📖 阅读本章笔记</a>' +
            '<a class="cd-btn" href="' + bUrl + '" target="_blank">↗ 新窗口全屏</a>' +
          '</div>' +
        '</div>' +
        '<div style="width:100%;height:72vh;min-height:480px;border:1px solid rgba(128,128,128,0.28);border-radius:11px;overflow:hidden;background:#fff;">' +
          '<iframe src="' + bUrl + '" style="width:100%;height:100%;border:none;display:block;" title="交互白板"></iframe>' +
        '</div>';
      mount.querySelectorAll('[data-u]').forEach(function(b) {
        b.onclick = function() { idx = parseInt(b.getAttribute('data-u'), 10); render(); };
      });
      mount.querySelectorAll('[data-m]').forEach(function(b) {
        b.onclick = function() { mode = b.getAttribute('data-m'); render(); };
      });
    }
    render();
  }

  // --- Enhance Wide Tables for Mobile Vertical Study Cards ---
  function enhanceTables() {
    document.querySelectorAll('.markdown-section table').forEach(function(tb) {
      if (tb.dataset.spEnhanced) return;
      var ths = Array.from(tb.querySelectorAll('thead th')).map(function(th) { return th.textContent.trim(); });
      if (ths.length < 3) return;
      tb.dataset.spEnhanced = '1';
      tb.querySelectorAll('tbody tr').forEach(function(tr) {
        Array.from(tr.children).forEach(function(td, i) {
          if (ths[i]) td.setAttribute('data-label', ths[i]);
        });
      });
      tb.classList.add('sp-mobile-cards');
      var bar = document.createElement('div');
      bar.className = 'sp-table-toggle';
      bar.innerHTML = '<span class="sp-tt-hint">📱 已适配手机卡片视图（免左右横滑）</span><button type="button" class="sp-tt-btn">切换原表格</button>';
      var btn = bar.querySelector('button');
      btn.onclick = function() {
        var isCard = tb.classList.toggle('sp-mobile-cards');
        bar.querySelector('.sp-tt-hint').textContent = isCard ? '📱 手机纵向卡片视图（免左右横滑）' : '📊 原始多列宽表格（可左右滑动）';
        btn.textContent = isCard ? '切换原表格' : '切回手机卡片';
      };
      tb.parentNode.insertBefore(bar, tb);
    });
  }

  // --- Top Header "📍 本页导航 ▾" Quick Jump Dropdown & Bottom Prev/Next Cards ---
  function mountOutlineAndPager() {
    var header = document.querySelector('.book-header');
    var sec = document.querySelector('.markdown-section');
    if (!header || !sec) return;

    // Remove previous dynamic outline/pager on PJAX
    var oldOut = header.querySelector('.sp-outline-wrap');
    if (oldOut) oldOut.remove();
    var oldPager = sec.querySelector('.sp-bottom-pager');
    if (oldPager) oldPager.remove();

    var headings = Array.from(sec.querySelectorAll('h2, h3'));
    if (headings.length > 0) {
      var wrap = document.createElement('div');
      wrap.className = 'sp-outline-wrap';
      var itemsHtml = headings.map(function(h, idx) {
        if (!h.id) h.id = 'sp-h-' + idx;
        var indent = h.tagName === 'H3' ? ' style="padding-left:18px;font-size:12px;opacity:0.9;"' : ' style="font-weight:700;"';
        var label = h.textContent.trim();
        if (label.length > 36) label = label.slice(0, 36) + '…';
        return '<a href="#' + h.id + '"' + indent + '>' + label + '</a>';
      }).join('');
      wrap.innerHTML =
        '<button type="button" class="sp-outline-btn">📍 本页导航 ▾</button>' +
        '<div class="sp-outline-menu">' + itemsHtml + '</div>';
      var btn = wrap.querySelector('.sp-outline-btn');
      var menu = wrap.querySelector('.sp-outline-menu');
      btn.onclick = function(e) { e.stopPropagation(); menu.classList.toggle('open'); };
      menu.querySelectorAll('a').forEach(function(a) {
        a.onclick = function() { menu.classList.remove('open'); };
      });
      header.insertBefore(wrap, header.firstChild.nextSibling);
    }

    // Bottom Prev / Next Chapter Thumb Cards
    var prevLink = document.querySelector('a.navigation-prev');
    var nextLink = document.querySelector('a.navigation-next');
    if (prevLink || nextLink) {
      function lookupTitle(href) {
        if (!href) return '';
        var clean = href.split('#')[0];
        var match = Array.from(document.querySelectorAll('.book-summary ul.summary li.chapter a')).find(function(a) {
          var ah = (a.getAttribute('href') || '').split('#')[0];
          return ah && clean.slice(-18) === ah.slice(-18);
        });
        return match ? match.textContent.trim() : '相邻章节';
      }
      var pager = document.createElement('div');
      pager.className = 'sp-bottom-pager';
      var pHref = prevLink ? prevLink.getAttribute('href') : '';
      var nHref = nextLink ? nextLink.getAttribute('href') : '';
      pager.innerHTML =
        (pHref ? '<a class="sp-pager-card prev" href="' + pHref + '"><span class="sp-pager-dir">← 上一章</span><span class="sp-pager-title">' + lookupTitle(pHref) + '</span></a>' : '<div></div>') +
        (nHref ? '<a class="sp-pager-card next" href="' + nHref + '"><span class="sp-pager-dir">下一章 →</span><span class="sp-pager-title">' + lookupTitle(nHref) + '</span></a>' : '<div></div>');
      sec.appendChild(pager);
    }
  }

  // --- Instant Chinese Full-Text Search in GitBook Left Sidebar ---
  var searchData = null;
  function mountSidebarSearch() {
    var summary = document.querySelector('.book-summary');
    if (!summary || summary.querySelector('.sp-search-wrap')) return;

    var wrap = document.createElement('div');
    wrap.className = 'sp-search-wrap';
    wrap.innerHTML =
      '<input type="text" class="sp-search-input" placeholder="🔍 全书中文搜索 (如: 热身损耗 / 冰山)…" />' +
      '<button type="button" class="sp-search-clear">✕</button>';
    var resBox = document.createElement('div');
    resBox.className = 'sp-search-results';

    summary.insertBefore(resBox, summary.firstChild);
    summary.insertBefore(wrap, resBox);

    var inp = wrap.querySelector('input');
    var clr = wrap.querySelector('button');

    function ensureData(cb) {
      if (searchData) return cb(searchData);
      fetch(getSiteRoot() + 'assets/search_index.json')
        .then(function(r) { return r.json(); })
        .then(function(d) { searchData = d; cb(d); })
        .catch(function() {});
    }

    function doSearch() {
      var q = inp.value.trim();
      clr.style.display = q ? 'block' : 'none';
      if (!q) { resBox.style.display = 'none'; resBox.innerHTML = ''; return; }
      ensureData(function(list) {
        var root = getSiteRoot();
        var ql = q.toLowerCase();
        var hits = [];
        list.forEach(function(it) {
          var pos = it.text.toLowerCase().indexOf(ql);
          if (pos !== -1 || it.title.toLowerCase().indexOf(ql) !== -1) {
            var start = Math.max(0, (pos === -1 ? 0 : pos) - 24);
            var snip = it.text.slice(start, start + 76);
            var esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            snip = snip.replace(new RegExp(esc, 'gi'), function(m) { return '<mark>' + m + '</mark>'; });
            hits.push('<a class="sp-search-item" href="' + root + it.url + '"><div class="sp-search-item-title">' + it.title + '</div><div>…' + snip + '…</div></a>');
          }
        });
        resBox.style.display = 'block';
        resBox.innerHTML = hits.length ? hits.join('') : '<div style="padding:8px;font-size:12px;opacity:0.7;">未找到“' + q + '”</div>';
      });
    }
    inp.addEventListener('input', doSearch);
    clr.onclick = function() { inp.value = ''; doSearch(); };
  }

  // =========================================================================
  // --- GitBook AI Assistant (DeepSeek V4.1-Flash / V4-Pro Streaming) ---
  // =========================================================================
  var PROVIDERS = {
    deepseek: {
      name: 'DeepSeek 官方',
      url: 'https://api.deepseek.com/chat/completions',
      models: [
        { id: 'deepseek-flash', label: 'DeepSeek-V4.1-Flash (极速 · 1M上下文)' },
        { id: 'deepseek-v4-pro', label: 'DeepSeek-V4-Pro (旗舰Pro · 1M上下文)' }
      ]
    },
    siliconflow: {
      name: '硅基流动 SiliconFlow',
      url: 'https://api.siliconflow.cn/v1/chat/completions',
      models: [
        { id: 'deepseek-ai/DeepSeek-V3', label: 'DeepSeek (SiliconFlow)' },
        { id: 'Qwen/Qwen2.5-7B-Instruct', label: 'Qwen2.5-7B (免费)' }
      ]
    },
    custom: {
      name: '自定义 OpenAI 兼容接口',
      url: 'https://api.openai.com/v1/chat/completions',
      models: [{ id: 'gpt-4o-mini', label: '自定义模型' }]
    }
  };

  var aiKb = null;
  var aiHistory = [];
  var aiAbort = null;
  var aiDrawer = null;
  var aiAutoOpen = false;
  var aiToastMsg = '';

  // Auto-migrate legacy model IDs in localStorage to DeepSeek V4.1-Flash / V4-Pro
  (function migrateLegacyModels() {
    var savedM = localStorage.getItem('sp_ai_model');
    if (savedM === 'deepseek-chat') localStorage.setItem('sp_ai_model', 'deepseek-flash');
    else if (savedM === 'deepseek-reasoner') localStorage.setItem('sp_ai_model', 'deepseek-v4-pro');
  })();

  // One-click #ai_key=... URL hash import (never sent over HTTP, wiped immediately!)
  (function captureHashKey() {
    var h = location.hash || '';
    var m = h.match(/[#&]ai_key=([^&]+)/);
    if (m && m[1]) {
      var k = decodeURIComponent(m[1]).trim();
      if (k) {
        localStorage.setItem('sp_ai_key', k);
        localStorage.setItem('sp_ai_provider', 'deepseek');
        if (!localStorage.getItem('sp_ai_model')) localStorage.setItem('sp_ai_model', 'deepseek-flash');
        aiAutoOpen = true;
        aiToastMsg = '✅ DeepSeek API Key 已安全存入当前浏览器（默认启用 DeepSeek-V4.1-Flash，也可在 ⚙️ 设置中一键切为 DeepSeek-V4-Pro）！';
      }
      var cleanHash = h.replace(/([#&])ai_key=[^&]+&?/, '$1').replace(/^[#&]+$/, '');
      history.replaceState(null, '', location.pathname + location.search + cleanHash);
    }
  })();

  function getAiConfig() {
    var prov = localStorage.getItem('sp_ai_provider') || 'deepseek';
    var def = PROVIDERS[prov] || PROVIDERS.deepseek;
    return {
      provider: prov,
      url: localStorage.getItem('sp_ai_url') || def.url,
      model: localStorage.getItem('sp_ai_model') || def.models[0].id,
      effort: localStorage.getItem('sp_ai_effort') || 'low',
      key: (localStorage.getItem('sp_ai_key') || '').trim()
    };
  }

  function currentChapterSlug() {
    var m = location.pathname.match(/chapters\/([0-9a-z-]+)\.html/);
    return m ? m[1] : '';
  }

  function ensureKb(cb) {
    if (aiKb) return cb(aiKb);
    fetch(getSiteRoot() + 'assets/ai_knowledge.json')
      .then(function(r) { return r.json(); })
      .then(function(d) { aiKb = d; cb(d); })
      .catch(function() { cb([]); });
  }

  // Format AI Markdown reply safely into clean HTML with working chapter/#fig:/#board: hyperlinks
  function renderAiMarkdown(md) {
    var root = getSiteRoot();
    var esc = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Code blocks
    var blocks = [];
    esc = esc.replace(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g, function(_, c) {
      blocks.push('<pre style="background:rgba(128,128,128,0.12);padding:8px 10px;border-radius:7px;overflow-x:auto;font-size:12px;"><code>' + c + '</code></pre>');
      return '@@AIBLK' + (blocks.length - 1) + '@@';
    });

    // Inline code
    esc = esc.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    // Bold
    esc = esc.replace(/\*\*([^\*\n]+?)\*\*/g, '<strong>$1</strong>');
    // Links [label](href) -> rewrite chapters/0X.html relative to current page!
    esc = esc.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function(_, label, href) {
      var finalHref = href;
      if (href.indexOf('chapters/') === 0) {
        finalHref = root + href;
      } else if (/^\.\/(0|1)\d-/.test(href) && root === './') {
        finalHref = './chapters/' + href.slice(2);
      }
      return '<a href="' + finalHref + '">' + label + '</a>';
    });

    // Line-by-line headings & lists
    var lines = esc.split('\n');
    var out = [];
    var inList = false;
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var hm = ln.match(/^(#{1,4})\s+(.*)$/);
      var ulm = ln.match(/^\s*[-*]\s+(.*)$/);
      var olm = ln.match(/^\s*(\d+)\.\s+(.*)$/);
      if (hm) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push('<div style="font-weight:700;margin:8px 0 4px;color:#2563eb;">' + hm[2] + '</div>');
      } else if (ulm || olm) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push('<li>' + (ulm ? ulm[1] : olm[1] + '. ' + olm[2]) + '</li>');
      } else if (!ln.trim()) {
        if (inList) { out.push('</ul>'); inList = false; }
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push('<p>' + ln + '</p>');
      }
    }
    if (inList) out.push('</ul>');
    var html = out.join('');
    html = html.replace(/@@AIBLK(\d+)@@/g, function(_, idx) { return blocks[Number(idx)]; });
    return html;
  }

  // Build deterministic 1M-context System Prompt (100% of all chapters -> hits DeepSeek KV prefix cache!)
  var cachedSysPrompt = '';
  function buildFullBookSystemPrompt(kb) {
    if (cachedSysPrompt) return cachedSysPrompt;
    var catalog = kb.map(function(c) {
      var figInfo = (c.figs && c.figs[0]) ? ' | 核心图解弹窗: [🖼️ ' + c.figs[0].label + '](#fig:' + c.figs[0].png + ')' : '';
      var bdInfo = c.board ? ' | 交互白板: [🎯 打开白板](#board:' + c.board + ')' : '';
      return '- [' + c.title + '](' + c.url + ')' + figInfo + bdInfo;
    }).join('\n');

    var allDocs = kb.map(function(c) {
      return '【' + c.title + '（链接: ' + c.url + '）】\n' + c.md;
    }).join('\n\n====================\n\n');

    cachedSysPrompt =
      '你是上海体育大学王莹莹老师《运动心理学》课程的专属 AI 复习助教（v2.0 全学期 27 课 54 路回放精校版）。\n' +
      '请严格遵守以下原则回答同学提问：\n' +
      '1. **严格以全学期 27 课 PPT、黑板板书与王老师录音为准**：期末闭卷（第 18 周，含单选、判断、简答、论述，无多选）考查“新教材与课堂 PPT 共同包含的知识点”，课上没讲的不考；博士生代讲两专题（第 09–12 课）明确纳入考试范围；已确认当堂不考的明确边界包括第 8 章 P24「前馈模型与镜像神经系统（MNS）」、第 11 章高效学习中的「部分/整体、集中/分布四种练习法」；片尾黑板“开卷考”系课后他人补写，非官宣。\n' +
      '2. **表达自然顺口、多用课堂鲜活实例与精准术语**：如郑钦文爆冷与心理现象两大类、格里菲斯 1925、老人递减发钱德西效应、消极强化≠惩罚、MBTI 49 vs 51 一刀切对比 16PF、摩根 POMS 紫红虚线成功组冰山图、乒乓接发球失误 6 原因选型表、心理疲劳 4 状态辨析与刷短视频反例、倒 U 精细偏左体能偏右、内驱力 P=D×H、维纳唯一可控努力、凯利固定行为三线索（小明/100分）、小狗撤板与跳绳、壁球反例与乒乓时间遮蔽预判、图 7-4 转盘追踪单位秒、初学量、象棋/街舞/孙颖莎组块、三个筹码测验与巴德利 100L 双油箱、奈德弗四注意方式、右黑板 100L 容量圆与球桌大斜角心理不应期、过程/当前/主位三定向（朱启南/纳达尔/萨维丽反例）、桑代克「练习＋反馈」解释教练优于看视频、百米曲线破高原现象、正负迁移（陈芋汐体操→跳水 vs 网球→羽毛球）及 30% 小论文 5 条红线。\n' +
      '3. **主动附带站内可点击超链接**：在回答中提及相关章节或核心图解时，请直接使用以下 Markdown 链接格式，方便同学一键跳转或原地弹窗看图（不要编造不存在的文件名）：\n' +
      catalog + '\n\n' +
      '以下是全学期 12 单元精校笔记完整原文库：\n\n' + allDocs;
    return cachedSysPrompt;
  }

  function updateAiContextHint() {
    if (!aiDrawer) return;
    var slug = currentChapterSlug();
    var map = {
      '00-overview': '全局章节脉络', '01-history': '第1章 简史与任务', '02-motivation': '第2章 运动动机',
      '03-personality': '第6章 人格特征', '04-tech': '专题1 研究调控技术', '05-burnout': '专题2 疲劳与耗竭',
      '06-anxiety': '第3章 应激唤醒焦虑', '07-attribution': '第4章 训练比赛归因',
      '08-perception': '第7章 运动感知过程', '09-memory': '第8章 运动记忆过程', '10-thinking': '第9章 运动思维过程', '11-attention': '第10章 运动注意状态', '12-motor-skill': '第11章 动作技能与作业'
    };
    var label = map[slug] || '全书导读';
    var el = document.getElementById('sp-ai-curctx');
    if (el) el.textContent = '📍 当前页：' + label + '（1M 全书上下文已就绪）';
    var cfg = getAiConfig();
    var badge = document.getElementById('sp-ai-mbadge');
    if (badge) {
      badge.textContent = cfg.model === 'deepseek-v4-pro' ? 'V4-Pro' : (cfg.model === 'deepseek-flash' ? 'V4.1-Flash' : cfg.model);
    }
  }

  function mountAiAssistant() {
    // 1. Add topbar "✨ 询问 AI" button inside .book-header on every PJAX swap
    var header = document.querySelector('.book-header');
    if (header && !header.querySelector('.sp-ai-topbtn')) {
      var tbtn = document.createElement('button');
      tbtn.type = 'button';
      tbtn.className = 'sp-ai-topbtn';
      tbtn.innerHTML = '✨ 询问 AI';
      tbtn.onclick = function() { toggleAiDrawer(true); };
      header.insertBefore(tbtn, header.firstChild.nextSibling);
    }

    if (document.getElementById('sp-ai-drawer')) {
      updateAiContextHint();
      return;
    }

    // 2. Floating bottom-right trigger pill
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'sp-ai-fab';
    fab.className = 'sp-ai-fab';
    fab.innerHTML = '✨ 询问 AI';
    fab.onclick = function() { toggleAiDrawer(true); };
    document.body.appendChild(fab);

    // 3. Slide-out Assistant Drawer
    var dr = document.createElement('aside');
    dr.id = 'sp-ai-drawer';
    dr.className = 'sp-ai-drawer';
    dr.innerHTML =
      '<div class="sp-ai-head">' +
        '<div class="sp-ai-brand"><span>✨ AI 复习助教</span><span class="sp-ai-badge" id="sp-ai-mbadge">DeepSeek</span></div>' +
        '<div class="sp-ai-hbtns">' +
          '<button type="button" class="sp-ai-ibtn" id="sp-ai-cfgbtn" title="配置 API Key 与模型">⚙️ 设置</button>' +
          '<button type="button" class="sp-ai-ibtn" id="sp-ai-clrbtn" title="清空对话">🗑️</button>' +
          '<button type="button" class="sp-ai-ibtn" id="sp-ai-closebtn">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="sp-ai-cfg" id="sp-ai-cfg">' +
        '<div class="sp-ai-cfg-row">' +
          '<label style="flex:1;">接口平台' +
            '<select id="sp-cfg-prov">' +
              '<option value="deepseek">DeepSeek 官方 (api.deepseek.com)</option>' +
              '<option value="siliconflow">硅基流动 SiliconFlow</option>' +
              '<option value="custom">自定义 OpenAI 兼容接口</option>' +
            '</select>' +
          '</label>' +
          '<label style="flex:1.2;">模型选择' +
            '<select id="sp-cfg-model">' +
              '<option value="deepseek-flash">DeepSeek-V4.1-Flash (极速 · 1M)</option>' +
              '<option value="deepseek-v4-pro">DeepSeek-V4-Pro (旗舰Pro · 1M)</option>' +
            '</select>' +
          '</label>' +
        '</div>' +
        '<div class="sp-ai-cfg-row">' +
          '<label style="flex:1;">思考强度 (Effort)' +
            '<select id="sp-cfg-effort">' +
              '<option value="low">low（极速秒回，日常问答推荐）</option>' +
              '<option value="high">high（标准深度推理，默认高阶）</option>' +
              '<option value="max">max（极限深度精批大题）</option>' +
            '</select>' +
          '</label>' +
        '</div>' +
        '<label id="sp-cfg-urlwrap" style="display:none;">接口地址 (Chat Completions URL)' +
          '<input type="text" id="sp-cfg-url" placeholder="https://api.deepseek.com/chat/completions" />' +
        '</label>' +
        '<label>API Key（仅保存在你当前浏览器的 localStorage，绝不上传 GitHub）' +
          '<input type="password" id="sp-cfg-key" placeholder="粘贴 sk-... 密钥" autocomplete="off" />' +
        '</label>' +
        '<div class="sp-ai-cfg-row">' +
          '<span id="sp-cfg-status" style="font-size:11.5px;color:#16a34a;"></span>' +
          '<button type="button" class="sp-ai-savebtn" id="sp-cfg-save">💾 保存配置</button>' +
        '</div>' +
      '</div>' +
      '<div class="sp-ai-msgs" id="sp-ai-msgs">' +
        '<div class="sp-ai-welcome" id="sp-ai-welcome">' +
          '<div class="sp-ai-wicon">✨</div>' +
          '<div style="font-weight:700;font-size:15px;">运动心理学 GitBook 助教</div>' +
          '<div style="font-size:12px;opacity:0.75;margin-top:3px;">已接入全学期 12 单元（27 课双视角精校）完整笔记库，回答自带图表与章节跳转链接</div>' +
          '<div class="sp-ai-suggs">' +
            '<button type="button" class="sp-ai-sugg" data-q="帮我用通俗连贯的话串讲一下当前这一章的核心考点，并标出哪些是王老师强调必考、哪些不考？">💡 串讲本章核心必考点与不考边界</button>' +
            '<button type="button" class="sp-ai-sugg" data-q="结合当前这一章，给我出 1 道贴近王老师期末风格的 20 分综合大题（先别给答案，等我作答后你再按得分点批改）！">📝 出 1 道本章期末大题考考我并批改</button>' +
            '<button type="button" class="sp-ai-sugg" data-q="如果期末考“结合你从事的运动项目（以羽毛球或乒乓球为例）谈感知过程并设计测量方案”，怎么按满分四步框架作答？">🏓 示范 20 分运动感知大题满分答法</button>' +
            '<button type="button" class="sp-ai-sugg" data-q="帮我跨章串联一下：全书哪些章节讲到了“100L 资源/双任务”、“倒 U 曲线”以及“运动认知四大支柱（感知/记忆/思维/注意）”？请附上各章跳转链接。">🔗 跨章大串联（100L 资源 · 倒 U · 运动认知四支柱）</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sp-ai-foot">' +
        '<div class="sp-ai-ctxbar"><span id="sp-ai-curctx">📍 当前上下文：全书联动</span><span>Enter 发送 · Shift+Enter 换行</span></div>' +
        '<div class="sp-ai-form">' +
          '<textarea class="sp-ai-ta" id="sp-ai-ta" rows="1" placeholder="向 AI 助教提问（如：什么是热身损耗？怎么防？）…"></textarea>' +
          '<button type="button" class="sp-ai-send" id="sp-ai-send">发送</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dr);
    aiDrawer = dr;

    // Wire Settings controls
    var provSel = document.getElementById('sp-cfg-prov');
    var modSel = document.getElementById('sp-cfg-model');
    var effSel = document.getElementById('sp-cfg-effort');
    var urlWrap = document.getElementById('sp-cfg-urlwrap');
    var urlInp = document.getElementById('sp-cfg-url');
    var keyInp = document.getElementById('sp-cfg-key');
    var cfgBox = document.getElementById('sp-ai-cfg');
    var cfgStatus = document.getElementById('sp-cfg-status');

    function syncCfgInputs() {
      var c = getAiConfig();
      provSel.value = c.provider;
      populateModels(c.provider, c.model);
      effSel.value = c.effort || 'low';
      urlInp.value = c.url;
      keyInp.value = c.key;
      urlWrap.style.display = c.provider === 'custom' ? 'flex' : 'none';
      if (!c.key) cfgBox.classList.add('open');
    }
    function populateModels(p, selected) {
      var pObj = PROVIDERS[p] || PROVIDERS.deepseek;
      modSel.innerHTML = pObj.models.map(function(m) {
        return '<option value="' + m.id + '">' + m.label + '</option>';
      }).join('');
      if (selected && pObj.models.some(function(m) { return m.id === selected; })) modSel.value = selected;
    }
    provSel.onchange = function() {
      var p = provSel.value;
      urlInp.value = (PROVIDERS[p] || PROVIDERS.deepseek).url;
      urlWrap.style.display = p === 'custom' ? 'flex' : 'none';
      populateModels(p);
    };
    document.getElementById('sp-cfg-save').onclick = function() {
      localStorage.setItem('sp_ai_provider', provSel.value);
      localStorage.setItem('sp_ai_model', modSel.value);
      localStorage.setItem('sp_ai_effort', effSel.value);
      localStorage.setItem('sp_ai_url', urlInp.value.trim());
      localStorage.setItem('sp_ai_key', keyInp.value.trim());
      cfgStatus.textContent = '✅ 已保存！';
      updateAiContextHint();
      setTimeout(function() { cfgStatus.textContent = ''; cfgBox.classList.remove('open'); }, 700);
    };

    document.getElementById('sp-ai-cfgbtn').onclick = function() {
      syncCfgInputs();
      cfgBox.classList.toggle('open');
    };
    document.getElementById('sp-ai-closebtn').onclick = function() { toggleAiDrawer(false); };
    document.getElementById('sp-ai-clrbtn').onclick = function() {
      if (aiAbort) { aiAbort.abort(); aiAbort = null; }
      aiHistory = [];
      var box = document.getElementById('sp-ai-msgs');
      Array.from(box.querySelectorAll('.sp-msg')).forEach(function(n) { n.remove(); });
      document.getElementById('sp-ai-welcome').style.display = 'block';
    };

    dr.querySelectorAll('.sp-ai-sugg').forEach(function(b) {
      b.onclick = function() { sendAiQuestion(b.getAttribute('data-q')); };
    });

    var ta = document.getElementById('sp-ai-ta');
    var sendBtn = document.getElementById('sp-ai-send');
    ta.addEventListener('input', function() {
      ta.style.height = 'auto';
      ta.style.height = Math.min(110, ta.scrollHeight) + 'px';
    });
    ta.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (aiAbort) return;
        sendAiQuestion(ta.value);
      }
    });
    sendBtn.onclick = function() {
      if (aiAbort) { aiAbort.abort(); aiAbort = null; sendBtn.textContent = '发送'; return; }
      sendAiQuestion(ta.value);
    };

    syncCfgInputs();
    updateAiContextHint();

    if (aiAutoOpen) {
      aiAutoOpen = false;
      toggleAiDrawer(true);
      if (aiToastMsg) {
        appendBotNotice(aiToastMsg);
        aiToastMsg = '';
      }
    }
  }

  function toggleAiDrawer(open) {
    if (!aiDrawer) return;
    var isOpen = open !== undefined ? open : !aiDrawer.classList.contains('open');
    aiDrawer.classList.toggle('open', isOpen);
    var fab = document.getElementById('sp-ai-fab');
    if (fab) fab.style.display = isOpen ? 'none' : 'flex';
    if (isOpen) {
      updateAiContextHint();
      setTimeout(function() {
        var c = getAiConfig();
        if (!c.key) {
          document.getElementById('sp-ai-cfg').classList.add('open');
          document.getElementById('sp-cfg-key').focus();
        } else {
          document.getElementById('sp-ai-ta').focus();
        }
      }, 180);
    }
  }

  function appendBotNotice(msg) {
    var box = document.getElementById('sp-ai-msgs');
    var div = document.createElement('div');
    div.className = 'sp-msg bot';
    div.style.borderColor = 'rgba(22,163,74,0.4)';
    div.innerHTML = '<p>' + msg + '</p>';
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function sendAiQuestion(rawQ) {
    var q = (rawQ || '').trim();
    if (!q) return;
    var cfg = getAiConfig();
    if (!cfg.key) {
      document.getElementById('sp-ai-cfg').classList.add('open');
      document.getElementById('sp-cfg-status').style.color = '#dc2626';
      document.getElementById('sp-cfg-status').textContent = '请先填入 API Key 再提问';
      document.getElementById('sp-cfg-key').focus();
      return;
    }

    var ta = document.getElementById('sp-ai-ta');
    var sendBtn = document.getElementById('sp-ai-send');
    ta.value = '';
    ta.style.height = 'auto';
    document.getElementById('sp-ai-welcome').style.display = 'none';

    var box = document.getElementById('sp-ai-msgs');
    var uDiv = document.createElement('div');
    uDiv.className = 'sp-msg user';
    uDiv.textContent = q;
    box.appendChild(uDiv);

    var bDiv = document.createElement('div');
    bDiv.className = 'sp-msg bot';
    bDiv.innerHTML = '<span style="opacity:0.65;">⏳ 正在检索王老师课堂精校笔记并思考…</span>';
    box.appendChild(bDiv);
    box.scrollTop = box.scrollHeight;

    sendBtn.textContent = '⏹ 停止';
    aiAbort = new AbortController();

    ensureKb(function(kb) {
      var sysPrompt = buildFullBookSystemPrompt(kb);
      var slug = currentChapterSlug();
      var curCh = kb.find(function(c) { return c.slug === slug; });
      var userTurnText = curCh ? '【当前正在阅读页面：' + curCh.title + '】\n' + q : q;

      var reqMessages = [{ role: 'system', content: sysPrompt }]
        .concat(aiHistory.slice(-6))
        .concat([{ role: 'user', content: userTurnText }]);

      var reqBody = {
        model: cfg.model,
        messages: reqMessages,
        stream: true
      };
      if (cfg.provider === 'deepseek') {
        reqBody.reasoning_effort = cfg.effort || 'low';
      }

      fetch(cfg.url, {
        method: 'POST',
        signal: aiAbort.signal,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + cfg.key
        },
        body: JSON.stringify(reqBody)
      }).then(function(res) {
        if (!res.ok) {
          return res.text().then(function(t) { throw new Error('HTTP ' + res.status + ': ' + t.slice(0, 160)); });
        }
        var reader = res.body.getReader();
        var decoder = new TextDecoder('utf-8');
        var buf = '';
        var fullAns = '';
        var fullThink = '';

        function pump() {
          return reader.read().then(function(chunk) {
            if (chunk.done) return;
            buf += decoder.decode(chunk.value, { stream: true });
            var lines = buf.split('\n');
            buf = lines.pop();
            lines.forEach(function(ln) {
              var s = ln.trim();
              if (!s || s.indexOf('data:') !== 0) return;
              var payload = s.slice(5).trim();
              if (payload === '[DONE]') return;
              try {
                var j = JSON.parse(payload);
                var delta = (j.choices && j.choices[0] && j.choices[0].delta) || {};
                if (delta.reasoning_content) fullThink += delta.reasoning_content;
                if (delta.content) fullAns += delta.content;
              } catch (e) {}
            });
            var thinkHtml = '';
            if (fullThink) {
              var openAttr = fullAns ? '' : ' open';
              var sumLabel = fullAns ? '💭 已深度思考（点击展开推理过程）' : '💭 正在思考中…';
              thinkHtml = '<details class="sp-msg-think"' + openAttr + '><summary>' + sumLabel + '</summary><div style="margin-top:5px;">' + fullThink.replace(/</g, '&lt;').replace(/\n/g, '<br>') + '</div></details>';
            }
            bDiv.innerHTML = thinkHtml + (fullAns ? renderAiMarkdown(fullAns) : (!fullThink ? '<span style="opacity:0.65;">💭 连接模型中…</span>' : ''));
            box.scrollTop = box.scrollHeight;
            return pump();
          });
        }
        return pump().then(function() {
          if (fullAns) {
            aiHistory.push({ role: 'user', content: q });
            aiHistory.push({ role: 'assistant', content: fullAns });
          }
        });
      }).catch(function(err) {
        if (err.name === 'AbortError') {
          bDiv.innerHTML += '<p style="font-size:11.5px;opacity:0.65;">（已停止生成）</p>';
        } else {
          bDiv.innerHTML = '<p style="color:#dc2626;">❌ 请求失败：' + err.message + '</p><p style="font-size:12px;opacity:0.8;">可点右上角 ⚙️ 检查 API Key 或切换模型重试。</p>';
        }
      }).finally(function() {
        aiAbort = null;
        sendBtn.textContent = '发送';
      });
    });
  }

  function initAll() {
    mountDiagramCards();
    mountBoardsHub();
    enhanceTables();
    mountOutlineAndPager();
    mountSidebarSearch();
    mountAiAssistant();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  if (window.gitbook && window.gitbook.events) {
    window.gitbook.events.bind('page.change', initAll);
  } else {
    window.addEventListener('load', function() {
      if (window.gitbook && window.gitbook.events) {
        window.gitbook.events.bind('page.change', initAll);
      }
      initAll();
    });
  }
})();

// === v2.0 vs v1.0 Side-by-Side Comparison Module ===
(function() {
  var isCompareFrame = new URLSearchParams(location.search).get('sp_compare') === '1';

  function applyCleanCompareFrame() {
    if (!isCompareFrame) return;
    var book = document.querySelector('.book');
    if (book) book.classList.remove('with-summary');
    var styleId = 'sp-cmp-iframe-css';
    if (!document.getElementById(styleId)) {
      var st = document.createElement('style');
      st.id = styleId;
      st.textContent = '.sp-ai-fab,.sp-ai-topbtn,.sp-cmp-topbtn,.sp-bottom-pager,.book-summary{display:none!important;}.book-body{left:0!important;}.page-inner{max-width:100%!important;padding:14px 20px 44px!important;}';
      document.head.appendChild(st);
    }
  }

  var V1_SLUGS = {
    '00-overview': true, '01-history': true, '02-motivation': true, '03-personality': true,
    '04-tech': true, '05-burnout': true, '06-anxiety': true, '07-attribution': true,
    '08-perception': true, '09-memory': true
  };

  function getSiteRoot2() {
    return location.pathname.indexOf('/chapters/') !== -1 ? '../' : './';
  }

  function getV1TargetUrl() {
    var root = getSiteRoot2();
    var m = location.pathname.match(/chapters\/([0-9a-z-]+)\.html/);
    if (m) {
      if (V1_SLUGS[m[1]]) return { exists: true, url: root + 'v1/chapters/' + m[1] + '.html', slug: m[1] };
      return { exists: false, url: root + 'v1/index.html', slug: m[1] };
    }
    if (location.pathname.indexOf('whiteboards.html') !== -1) {
      return { exists: true, url: root + 'v1/whiteboards.html', slug: 'whiteboards' };
    }
    return { exists: true, url: root + 'v1/index.html', slug: 'index' };
  }

  var cmpModal = null;
  function ensureCmpModal() {
    if (document.getElementById('sp-cmp-modal')) { cmpModal = document.getElementById('sp-cmp-modal'); return; }
    var m = document.createElement('div');
    m.id = 'sp-cmp-modal';
    m.className = 'sp-cmp-modal';
    m.innerHTML =
      '<div class="sp-cmp-bar">' +
        '<span class="sp-cmp-title" id="sp-cmp-title">🆚 新旧版本同屏对比</span>' +
        '<div class="sp-cmp-tabs">' +
          '<button type="button" id="sp-cmpt-v2" class="active">新版 v2.0</button>' +
          '<button type="button" id="sp-cmpt-v1">旧版 v1.0</button>' +
        '</div>' +
        '<div class="sp-cmp-actions">' +
          '<a id="sp-cmp-v1raw" href="#" target="_blank">↗ 新窗口看旧版</a>' +
          '<button type="button" class="close" id="sp-cmp-close">✕ 关闭</button>' +
        '</div>' +
      '</div>' +
      '<div class="sp-cmp-grid">' +
        '<div class="sp-cmp-pane" id="sp-pane-v2">' +
          '<div class="sp-cmp-phead v2"><span>✨ 新版 v2.0（27 课双视角精校重构版）</span></div>' +
          '<iframe id="sp-ifr-v2" src="about:blank" title="新版 v2.0"></iframe>' +
        '</div>' +
        '<div class="sp-cmp-pane mob-hide" id="sp-pane-v1">' +
          '<div class="sp-cmp-phead v1"><span>🕰️ 旧版 v1.0（原版存档 · 对比参考）</span></div>' +
          '<iframe id="sp-ifr-v1" src="about:blank" title="旧版 v1.0"></iframe>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    cmpModal = m;

    document.getElementById('sp-cmp-close').onclick = closeCmpModal;
    var bv2 = document.getElementById('sp-cmpt-v2');
    var bv1 = document.getElementById('sp-cmpt-v1');
    var pv2 = document.getElementById('sp-pane-v2');
    var pv1 = document.getElementById('sp-pane-v1');
    bv2.onclick = function() {
      bv2.classList.add('active'); bv1.classList.remove('active');
      pv2.classList.remove('mob-hide'); pv1.classList.add('mob-hide');
    };
    bv1.onclick = function() {
      bv1.classList.add('active'); bv2.classList.remove('active');
      pv1.classList.remove('mob-hide'); pv2.classList.add('mob-hide');
    };
    window.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeCmpModal(); });
  }

  function openCmpModal() {
    ensureCmpModal();
    var info = getV1TargetUrl();
    var curUrl = location.pathname + '?sp_compare=1';
    var v1CmpUrl = info.url + '?sp_compare=1';
    document.getElementById('sp-cmp-title').textContent = info.exists
      ? '🆚 新旧同屏对比（左：v2.0 精校重构版 ｜ 右：v1.0 原版存档）'
      : '🆕 本章为 v2.0 新增章节（右栏展示旧版 v1.0 首页目录）';
    document.getElementById('sp-cmp-v1raw').href = info.url;
    document.getElementById('sp-ifr-v2').src = curUrl;
    document.getElementById('sp-ifr-v1').src = v1CmpUrl;
    cmpModal.classList.add('open');
  }

  function closeCmpModal() {
    if (!cmpModal) return;
    cmpModal.classList.remove('open');
    document.getElementById('sp-ifr-v2').src = 'about:blank';
    document.getElementById('sp-ifr-v1').src = 'about:blank';
  }

  function mountCompareButton() {
    if (isCompareFrame) { applyCleanCompareFrame(); return; }
    var header = document.querySelector('.book-header');
    if (header && !header.querySelector('.sp-cmp-topbtn')) {
      var info = getV1TargetUrl();
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-cmp-topbtn';
      btn.textContent = info.exists ? '🆚 逐块对照' : '🆚 全部新旧对照';
      btn.title = info.exists ? '同屏左右对比 v2.0 新版与 v1.0 旧版' : '本章为 v2.0 新增，点击查看 v1.0 旧版目录';
      btn.onclick = function() { var r = getSiteRoot2(); var ch = (info.exists && info.slug !== 'index' && info.slug !== 'whiteboards' && info.slug !== '00-overview') ? ('?ch=' + info.slug) : '?ch=03-personality'; location.href = r + 'compare.html' + ch; };
      header.insertBefore(btn, header.firstChild.nextSibling);
    }
    // Also inject a permanent link to v1.0 archive at bottom of left sidebar summary
    var summaryList = document.querySelector('.book-summary ul.summary');
    if (summaryList && !summaryList.querySelector('.sp-v1-navitem')) {
      var root = getSiteRoot2();
      var li = document.createElement('li');
      li.className = 'chapter sp-v1-navitem';
      li.innerHTML = '<a href="' + root + 'compare.html" style="color:#d97706;font-weight:700;">🆚 新旧逐块对照检查台</a>';
      summaryList.appendChild(li);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountCompareButton);
  else mountCompareButton();
  if (window.gitbook && window.gitbook.events) window.gitbook.events.bind('page.change', mountCompareButton);
  else window.addEventListener('load', function() {
    if (window.gitbook && window.gitbook.events) window.gitbook.events.bind('page.change', mountCompareButton);
    mountCompareButton();
  });
})();
