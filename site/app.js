/* Quine Relay 视频系列 — renders the landing page from window.QR_SERIES. */
(function () {
  'use strict';

  var S = window.QR_SERIES;
  var B = window.QR_BUILD || {};
  if (!S) return;

  var REF = B.ref || 'master';
  var REPO = S.site.repo;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text == null ? '' : String(text);
  }

  function repoUrl(path, kind) {
    var ref = encodeURIComponent(REF).replace(/%2F/g, '/');
    var tail = String(path).split('/').map(encodeURIComponent).join('/');
    return REPO + '/' + (kind || 'blob') + '/' + ref + '/' + tail;
  }

  function chip(status) {
    var tone = (status && status.tone) || 'muted';
    var label = (status && status.label) || '';
    return '<span class="chip status" data-tone="' + esc(tone) + '">' + esc(label) + '</span>';
  }

  // ---- hero -------------------------------------------------------------
  document.title = S.site.title;
  setText('hero-kicker', S.site.kicker);
  setText('hero-title', S.site.title);
  setText('hero-tagline', S.site.tagline);
  var heroImg = $('hero-image');
  if (heroImg) { heroImg.src = S.site.heroImage; heroImg.alt = S.site.heroCaption || heroImg.alt; }
  setText('hero-caption', S.site.heroCaption);
  $('nav-repo').href = REPO;
  $('hero-repo').href = REPO;
  var footRepo = $('foot-repo');
  if (footRepo) footRepo.href = REPO;
  $('foot-upstream').href = S.site.upstream;

  $('hero-stats').innerHTML = (S.site.stats || []).map(function (st) {
    return '<div class="stat"><dt>' + esc(st.label) + '</dt><dd>' + esc(st.value) + '</dd></div>';
  }).join('');

  // ---- about ------------------------------------------------------------
  setText('about-kicker', S.about.kicker);
  setText('about-title', S.about.title);
  setText('about-lead', S.about.lead);
  $('about-prose').innerHTML = (S.about.paragraphs || []).map(function (p) {
    return '<p>' + esc(p) + '</p>';
  }).join('');
  $('about-thread').innerHTML = (S.about.thread || []).map(function (t) {
    return '<li><span class="tag">' + esc(t.label) + '</span><h3>' + esc(t.title) + '</h3><p>' + esc(t.text) + '</p></li>';
  }).join('');

  // ---- episodes ---------------------------------------------------------
  // 视频链接：二者都为空时显示占位框；填了 embedUrl 显示点击播放封面，点击后才创建 iframe（不自动播放），
  // 若同时填了 videoUrl，在播放器下方附“在 B 站打开”的外链。
  function videoSlot(ep) {
    if (ep.embedUrl) {
      var open = ep.videoUrl
        ? '<a class="video-open" href="' + esc(ep.videoUrl) + '" target="_blank" rel="noopener">' +
          '<span>在 B 站打开</span><small>' + esc(ep.videoUrl) + '</small><span aria-hidden="true">↗</span></a>'
        : '';
      // 默认只显示封面按钮；用户点击后才创建 iframe，避免一打开页面就自动播放。
      return '<div class="video-embed">' +
        '<div class="video-slot is-embed" data-embed="' + esc(ep.embedUrl) + '" data-title="' + esc(ep.title) + '">' +
        '<button type="button" class="video-facade" data-play-embed aria-label="播放：' + esc(ep.title) + '">' +
        '<span class="play" aria-hidden="true">▶</span>' +
        '<span class="slot-copy"><b>点击播放 · ' + esc(ep.title) + '</b>' +
        '<small>页面内嵌入 B 站播放器 · 不会自动播放</small></span>' +
        '</button>' +
        '</div>' + open + '</div>';
    }
    if (ep.videoUrl) {
      return '<a class="video-slot is-link" href="' + esc(ep.videoUrl) + '" target="_blank" rel="noopener">' +
        '<span class="play" aria-hidden="true">▶</span>' +
        '<span class="slot-copy"><b>观看视频</b><small>' + esc(ep.videoUrl) + '</small></span>' +
        '</a>';
    }
    return '<div class="video-slot is-slot" role="note" aria-label="视频链接预留位">' +
      '<span class="play ghost" aria-hidden="true">▶</span>' +
      '<span class="slot-copy"><b>' + esc(ep.placeholder || '视频链接预留位') + '</b>' +
      '<small>VIDEO LINK SLOT · 发布后填入链接即可播放</small></span>' +
      '</div>';
  }

  $('episode-list').innerHTML = (S.episodes || []).map(function (ep) {
    var tone = (ep.status && ep.status.tone) || 'muted';
    var points = (ep.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    var scene = ep.scene
      ? '<a class="btn small ghost" href="' + esc(ep.scene) + '">▶ ' + esc(ep.sceneLabel || '浏览器内预览') + '</a>'
      : '<span class="btn small disabled" aria-disabled="true">' + esc(ep.sceneLabel || '场景制作中') + '</span>';
    var src = (ep.sourcePaths || []).map(function (p) {
      return '<a class="src-link" href="' + esc(repoUrl(p, 'blob')) + '" target="_blank" rel="noopener">' + esc(p) + '</a>';
    }).join('');
    return '<article class="episode" id="ep-' + esc(ep.id) + '" data-tone="' + esc(tone) + '">' +
      '<header class="ep-head">' +
        '<span class="ep-no" aria-hidden="true">' + esc(ep.no) + '</span>' +
        '<div class="ep-title"><p class="ep-kind">' + esc(ep.kind) + '</p><h3>' + esc(ep.title) + '</h3>' +
          '<p class="ep-sub">' + esc(ep.subtitle) + '</p></div>' +
        '<div class="ep-meta">' + chip(ep.status) + '<span class="ep-dur">' + esc(ep.duration) + '</span></div>' +
      '</header>' +
      '<div class="ep-body">' +
        '<div class="ep-text">' +
          '<p class="ep-summary">' + esc(ep.summary) + '</p>' +
          '<ul class="ep-points">' + points + '</ul>' +
          '<div class="ep-actions">' + scene + '</div>' +
          '<div class="ep-src">' + src + '</div>' +
        '</div>' +
        '<div class="ep-media">' + videoSlot(ep) + '</div>' +
      '</div>' +
    '</article>';
  }).join('');

  // 点击封面后再加载播放器；用户主动点击才允许播放。
  $('episode-list').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-play-embed]') : null;
    if (!btn) return;
    var host = btn.closest('.video-slot');
    if (!host) return;
    var src = host.getAttribute('data-embed') || '';
    if (!src) return;
    src = /autoplay=0/.test(src) ? src.replace(/autoplay=0/, 'autoplay=1') : src + (src.indexOf('?') >= 0 ? '&' : '?') + 'autoplay=1';
    var title = host.getAttribute('data-title') || '';
    host.classList.add('is-playing');
    host.innerHTML = '<iframe src="' + esc(src) + '" title="' + esc(title) + ' 视频" scrolling="no" frameborder="0" allowfullscreen ' +
      'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"></iframe>';
  });

  // ---- teaser -----------------------------------------------------------
  setText('teaser-title', S.teaser.title);
  setText('teaser-body', S.teaser.body);
  $('teaser-cards').innerHTML = (S.teaser.cards || []).map(function (c) {
    return '<article class="proto">' +
      '<p class="proto-label">' + esc(c.label) + '</p>' +
      '<h3>' + esc(c.title) + '</h3>' +
      '<p>' + esc(c.text) + '</p>' +
      '<p class="proto-run"><span class="prompt" aria-hidden="true">$</span> ' + esc(c.run) + '</p>' +
      '<a class="text-link" href="' + esc(repoUrl(c.path, 'tree')) + '" target="_blank" rel="noopener">' + esc(c.path) + ' ↗</a>' +
      '</article>';
  }).join('');

  // ---- scenes -----------------------------------------------------------
  $('scene-grid').innerHTML = (S.scenes || []).map(function (sc) {
    var tone = (sc.status && sc.status.tone) || 'muted';
    var inner = '<div class="scene-top">' + chip(sc.status) + '<span class="scene-id">' + esc(sc.id) + '</span></div>' +
      '<h3>' + esc(sc.title) + '</h3><p>' + esc(sc.desc) + '</p>' +
      (sc.href
        ? '<span class="text-link">打开预览 →</span>'
        : '<span class="text-link is-muted">待制作</span>');
    return sc.href
      ? '<a class="scene is-live" href="' + esc(sc.href) + '" target="_blank" rel="noopener">' + inner + '</a>'
      : '<div class="scene is-reserved" data-tone="' + esc(tone) + '">' + inner + '</div>';
  }).join('');

  // ---- resources --------------------------------------------------------
  $('res-list').innerHTML = (S.resources || []).map(function (r) {
    return '<li><a href="' + esc(repoUrl(r.path, r.kind || 'blob')) + '" target="_blank" rel="noopener">' +
      '<span class="res-label">' + esc(r.label) + '</span>' +
      '<span class="res-path">' + esc(r.path) + ' ↗</span></a></li>';
  }).join('');

  // ---- footer -----------------------------------------------------------
  var fb = $('foot-build');
  if (fb) fb.textContent = 'build ' + (B.sha || 'local') + (B.ref ? ' · ' + B.ref : '');
})();
