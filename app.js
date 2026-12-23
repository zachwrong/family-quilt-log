/* Family Quilt Log — Client App (Master List, Detail + Pattern Breakdown + In-Place Edit, Add Quilt) */
(function () {
  'use strict';

  var API_ENDPOINT = window.location.hostname.indexOf('.pages.dev') !== -1
    ? '/api'
    : ((window.QUILT_API_URL && window.QUILT_API_URL.trim()) || '/api');
  var state = {
    quilts: [],
    liveMode: false,
    search: '',
    makerFilter: '',
    keeperFilter: '',
    editMode: false,
    activePhotoTab: 'front',
    humanCheck: { a: 2, b: 3 }
  };

  var appEl = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var lightboxEl = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCaption = document.getElementById('lightboxCaption');
  var toastTimer = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugify(text) {
    return String(text || 'quilt')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'quilt';
  }

  function driveToThumb(url) {
    var raw = String(url || '').trim();
    if (!raw) return '';
    if (raw.indexOf('thumbnail?id=') !== -1) return raw;
    var m = raw.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/) || raw.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1600';
    return raw;
  }

  function normalizeQuilts(list) {
    var slugCounts = {};
    return (list || []).map(function (q, idx) {
      var design = String(q.quilt_design || '').trim();
      var baseSlug = q.slug || slugify(design);
      slugCounts[baseSlug] = (slugCounts[baseSlug] || 0) + 1;
      var slug = q.slug || (slugCounts[baseSlug] > 1 ? baseSlug + '-' + (idx + 2) : baseSlug);
      return {
        row: q.row || (idx + 2),
        slug: slug,
        quilt_design: design,
        date: String(q.date || '').trim(),
        color: String(q.color || '').trim(),
        made_by: String(q.made_by || '').trim(),
        quilted_by: String(q.quilted_by || '').trim(),
        made_for: String(q.made_for || '').trim(),
        currently_held_by: String(q.currently_held_by || '').trim(),
        notes: String(q.notes || '').trim(),
        front_photo: driveToThumb(q.front_photo_url || q.front_photo),
        back_photo: driveToThumb(q.back_photo_url || q.back_photo),
        label_photo: driveToThumb(q.label_photo_url || q.label_photo)
      };
    });
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 3400);
  }

  function newHumanCheck() {
    state.humanCheck = {
      a: Math.floor(Math.random() * 6) + 2,
      b: Math.floor(Math.random() * 6) + 1
    };
  }

  function openLightbox(src, caption) {
    if (!src) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || '';
    lightboxCaption.textContent = caption || '';
    lightboxEl.hidden = false;
  }

  function closeLightbox() {
    lightboxEl.hidden = true;
    lightboxImg.src = '';
  }

  document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
  lightboxEl.addEventListener('click', function (e) {
    if (e.target === lightboxEl) closeLightbox();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lightboxEl.hidden) closeLightbox();
  });

  function loadQuilts() {
    return fetch(API_ENDPOINT, { headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('API unavailable');
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok && Array.isArray(data.quilts)) {
          state.quilts = normalizeQuilts(data.quilts);
          state.liveMode = true;
          return;
        }
        throw new Error('Fallback to local snapshot');
      })
      .catch(function () {
        return fetch('./quilts.json')
          .then(function (res) { return res.json(); })
          .then(function (data) {
            state.quilts = normalizeQuilts(data.quilts || []);
            state.liveMode = false;
          });
      });
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read image file.')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('Invalid image file.')); };
        img.onload = function () {
          var maxDim = 1600;
          var w = img.width;
          var h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.84);
          resolve({
            mimeType: 'image/jpeg',
            data: dataUrl.split(',')[1],
            previewUrl: dataUrl
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function updateNav(routeType) {
    var links = document.querySelectorAll('.nav-link');
    for (var i = 0; i < links.length; i++) {
      var nav = links[i].getAttribute('data-nav');
      links[i].classList.toggle('active', nav === routeType);
    }
  }

  function uniqueValues(field) {
    var set = {};
    state.quilts.forEach(function (q) {
      var v = q[field];
      if (v) set[v] = true;
    });
    return Object.keys(set).sort();
  }

  /* ==================== VIEW 1: MASTER LIST ==================== */
  function renderList() {
    updateNav('list');
    state.editMode = false;

    var makers = uniqueValues('made_by');
    var keepers = uniqueValues('currently_held_by');

    var q = state.search.trim().toLowerCase();
    var filtered = state.quilts.filter(function (item) {
      if (state.makerFilter && item.made_by !== state.makerFilter) return false;
      if (state.keeperFilter && item.currently_held_by !== state.keeperFilter) return false;
      if (!q) return true;
      var hay = [
        item.quilt_design, item.date, item.color, item.made_by,
        item.quilted_by, item.made_for, item.currently_held_by, item.notes
      ].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    var cardsHtml = filtered.map(function (quilt) {
      var analysis = window.QuiltPatterns.analyzePattern(quilt);
      var mediaHtml = quilt.front_photo
        ? '<img src="' + esc(quilt.front_photo) + '" alt="' + esc(quilt.quilt_design) + '" loading="lazy" />'
        : '<div class="card-placeholder">' + analysis.svgBlock + '</div>';

      var swatches = analysis.palette.map(function (sw) {
        return '<span class="swatch-dot" style="background:' + esc(sw.hex) + '" title="' + esc(sw.name) + '"></span>';
      }).join('');

      var metaRows = '';
      if (quilt.made_by) {
        metaRows += '<div class="card-meta-row"><span class="card-meta-label">Made by</span><span class="card-meta-val">' + esc(quilt.made_by) + '</span></div>';
      }
      if (quilt.currently_held_by) {
        metaRows += '<div class="card-meta-row"><span class="card-meta-label">Held by</span><span class="card-meta-val">' + esc(quilt.currently_held_by) + '</span></div>';
      } else if (quilt.made_for) {
        metaRows += '<div class="card-meta-row"><span class="card-meta-label">For</span><span class="card-meta-val">' + esc(quilt.made_for) + '</span></div>';
      }

      return (
        '<a class="quilt-card" href="#/quilt/' + encodeURIComponent(quilt.slug) + '">' +
          '<div class="card-media">' +
            mediaHtml +
            (quilt.date ? '<span class="card-date-badge">' + esc(quilt.date) + '</span>' : '') +
          '</div>' +
          '<div class="card-body">' +
            '<h2 class="card-title">' + esc(quilt.quilt_design) + '</h2>' +
            '<div class="card-meta">' + metaRows + '</div>' +
            '<div class="card-swatches">' + swatches + '</div>' +
          '</div>' +
        '</a>'
      );
    }).join('');

    var makerOptions = '<option value="">All Makers</option>' + makers.map(function (m) {
      return '<option value="' + esc(m) + '"' + (state.makerFilter === m ? ' selected' : '') + '>' + esc(m) + '</option>';
    }).join('');

    var keeperOptions = '<option value="">All Keepers</option>' + keepers.map(function (k) {
      return '<option value="' + esc(k) + '"' + (state.keeperFilter === k ? ' selected' : '') + '>' + esc(k) + '</option>';
    }).join('');

    appEl.innerHTML =
      '<div class="list-header">' +
        '<h1 class="page-title">Quilt Archive</h1>' +
        '<span class="count-pill">' + filtered.length + ' of ' + state.quilts.length + ' quilts</span>' +
      '</div>' +
      '<div class="toolbar">' +
        '<input type="search" id="searchInput" class="search-input" placeholder="Search design, maker, color, keeper, notes…" value="' + esc(state.search) + '" />' +
        '<select id="makerFilter" class="filter-select" aria-label="Filter by maker">' + makerOptions + '</select>' +
        '<select id="keeperFilter" class="filter-select" aria-label="Filter by keeper">' + keeperOptions + '</select>' +
      '</div>' +
      (filtered.length
        ? '<div class="quilt-grid">' + cardsHtml + '</div>'
        : '<div class="empty-state"><p>No quilts match your search.</p></div>');

    document.getElementById('searchInput').addEventListener('input', function (e) {
      state.search = e.target.value;
      renderList();
      var el = document.getElementById('searchInput');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    document.getElementById('makerFilter').addEventListener('change', function (e) {
      state.makerFilter = e.target.value;
      renderList();
    });
    document.getElementById('keeperFilter').addEventListener('change', function (e) {
      state.keeperFilter = e.target.value;
      renderList();
    });
  }

  /* ==================== SHARED FORM BUILDER ==================== */
  function renderQuiltForm(opts) {
    var q = opts.quilt || {};
    var isEdit = !!opts.isEdit;
    newHumanCheck();

    var photoSlots = [
      { key: 'front', label: 'Front Photo', existing: q.front_photo || '' },
      { key: 'back', label: 'Back Photo', existing: q.back_photo || '' },
      { key: 'label', label: 'Label Photo', existing: q.label_photo || '' }
    ];

    var uploadsHtml = photoSlots.map(function (slot) {
      return (
        '<div class="upload-slot" data-slot="' + slot.key + '">' +
          '<span class="upload-slot-title">' + slot.label + '</span>' +
          '<img class="upload-preview" id="preview_' + slot.key + '" src="' + esc(slot.existing) + '" alt="' + slot.label + '" ' + (slot.existing ? '' : 'hidden') + ' />' +
          '<label class="upload-btn" for="file_' + slot.key + '">' + (slot.existing ? 'Replace Photo' : 'Choose Photo') + '</label>' +
          '<input type="file" id="file_' + slot.key + '" accept="image/*" />' +
          '<button type="button" class="upload-clear" id="clear_' + slot.key + '" ' + (slot.existing ? '' : 'hidden') + '>Remove</button>' +
        '</div>'
      );
    }).join('');

    var noticeHtml = !state.liveMode
      ? '<div class="notice-banner">Preview mode: live saving activates automatically once the spreadsheet endpoint is connected in Cloudflare Pages.</div>'
      : '';

    return (
      '<form id="quiltForm" class="form-card" novalidate>' +
        noticeHtml +
        '<div class="form-grid">' +
          '<div class="field field-full">' +
            '<label for="f_design">Name of Quilt Design *</label>' +
            '<input type="text" id="f_design" required value="' + esc(q.quilt_design) + '" placeholder="e.g. Blazing Star" />' +
          '</div>' +
          '<div class="field">' +
            '<label for="f_date">Date Completed</label>' +
            '<input type="text" id="f_date" value="' + esc(q.date) + '" placeholder="e.g. 1985 or Oct 12, 1980" />' +
          '</div>' +
          '<div class="field">' +
            '<label for="f_color">Color</label>' +
            '<input type="text" id="f_color" value="' + esc(q.color) + '" placeholder="e.g. Navy, Red & White" />' +
          '</div>' +
          '<div class="field">' +
            '<label for="f_made_by">Made By</label>' +
            '<input type="text" id="f_made_by" value="' + esc(q.made_by) + '" placeholder="Who pieced or made the quilt" />' +
          '</div>' +
          '<div class="field">' +
            '<label for="f_quilted_by">Quilted By</label>' +
            '<input type="text" id="f_quilted_by" value="' + esc(q.quilted_by) + '" placeholder="Who quilted it" />' +
          '</div>' +
          '<div class="field">' +
            '<label for="f_made_for">Made For</label>' +
            '<input type="text" id="f_made_for" value="' + esc(q.made_for) + '" placeholder="Recipient" />' +
          '</div>' +
          '<div class="field">' +
            '<label for="f_held_by">Currently Held By</label>' +
            '<input type="text" id="f_held_by" value="' + esc(q.currently_held_by) + '" placeholder="Current keeper" />' +
          '</div>' +
          '<div class="field field-full">' +
            '<label for="f_notes">Notes & Label Transcription</label>' +
            '<textarea id="f_notes" placeholder="Embroidered label text, provenance, stories…">' + esc(q.notes) + '</textarea>' +
          '</div>' +
          '<div class="field field-full">' +
            '<label>Photos</label>' +
            '<div class="upload-grid">' + uploadsHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<input type="text" id="f_website" class="hp-field" tabindex="-1" autocomplete="off" />' +
        '<div class="human-check-box">' +
          '<label for="f_human">Quick check: What is ' + state.humanCheck.a + ' + ' + state.humanCheck.b + '?</label>' +
          '<input type="number" id="f_human" class="human-check-input" inputmode="numeric" required />' +
        '</div>' +
        '<div class="form-actions">' +
          '<button type="button" class="btn btn-ghost" id="cancelFormBtn">Cancel</button>' +
          '<button type="submit" class="btn btn-primary" id="submitFormBtn">' + (isEdit ? 'Save Changes' : 'Add Quilt to Log') + '</button>' +
        '</div>' +
      '</form>'
    );
  }

  function wireQuiltForm(opts) {
    var pendingPhotos = { front: null, back: null, label: null };
    var removedPhotos = { front: false, back: false, label: false };

    ['front', 'back', 'label'].forEach(function (key) {
      var input = document.getElementById('file_' + key);
      var preview = document.getElementById('preview_' + key);
      var clearBtn = document.getElementById('clear_' + key);

      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        compressImage(file).then(function (res) {
          pendingPhotos[key] = { mimeType: res.mimeType, data: res.data };
          removedPhotos[key] = false;
          preview.src = res.previewUrl;
          preview.hidden = false;
          clearBtn.hidden = false;
        }).catch(function (err) {
          showToast(err.message || 'Could not process image.');
        });
      });

      clearBtn.addEventListener('click', function () {
        pendingPhotos[key] = null;
        removedPhotos[key] = true;
        input.value = '';
        preview.src = '';
        preview.hidden = true;
        clearBtn.hidden = true;
      });
    });

    document.getElementById('cancelFormBtn').addEventListener('click', opts.onCancel);

    document.getElementById('quiltForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var design = document.getElementById('f_design').value.trim();
      if (!design) {
        showToast('Please enter the Name of Quilt Design.');
        document.getElementById('f_design').focus();
        return;
      }
      var humanAns = Number(document.getElementById('f_human').value);
      if (humanAns !== (state.humanCheck.a + state.humanCheck.b)) {
        showToast('Please answer the quick verification question.');
        document.getElementById('f_human').focus();
        return;
      }

      var submitBtn = document.getElementById('submitFormBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving…';

      var payload = {
        action: opts.isEdit ? 'update' : 'add',
        row: opts.quilt ? opts.quilt.row : undefined,
        quilt_design: design,
        date: document.getElementById('f_date').value.trim(),
        color: document.getElementById('f_color').value.trim(),
        made_by: document.getElementById('f_made_by').value.trim(),
        quilted_by: document.getElementById('f_quilted_by').value.trim(),
        made_for: document.getElementById('f_made_for').value.trim(),
        currently_held_by: document.getElementById('f_held_by').value.trim(),
        notes: document.getElementById('f_notes').value.trim(),
        front_photo: pendingPhotos.front,
        back_photo: pendingPhotos.back,
        label_photo: pendingPhotos.label,
        remove_front_photo: removedPhotos.front,
        remove_back_photo: removedPhotos.back,
        remove_label_photo: removedPhotos.label,
        website: document.getElementById('f_website').value,
        human_check: {
          a: state.humanCheck.a,
          b: state.humanCheck.b,
          answer: humanAns
        }
      };

      fetch(API_ENDPOINT, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (!data || !data.ok) {
            throw new Error((data && data.error) || 'Could not save to spreadsheet.');
          }
          if (Array.isArray(data.quilts)) {
            state.quilts = normalizeQuilts(data.quilts);
          }
          showToast(opts.isEdit ? 'Quilt updated in spreadsheet.' : 'Quilt added to log!');
          var savedSlug = (data.saved && data.saved.slug) || slugify(design);
          state.editMode = false;
          window.location.hash = '#/quilt/' + encodeURIComponent(savedSlug);
          route();
        })
        .catch(function (err) {
          showToast(err.message || 'Save failed.');
          submitBtn.disabled = false;
          submitBtn.textContent = opts.isEdit ? 'Save Changes' : 'Add Quilt to Log';
        });
    });
  }

  /* ==================== VIEW 2: INDIVIDUAL QUILT PAGE ==================== */
  function renderDetail(slug) {
    updateNav('');
    var quilt = state.quilts.filter(function (item) { return item.slug === slug; })[0];
    if (!quilt) {
      appEl.innerHTML =
        '<div class="empty-state">' +
          '<p>Quilt not found.</p>' +
          '<a href="#/" class="btn">Back to All Quilts</a>' +
        '</div>';
      return;
    }

    if (state.editMode) {
      appEl.innerHTML =
        '<div class="detail-topbar">' +
          '<a href="#/quilt/' + encodeURIComponent(quilt.slug) + '" class="back-link" id="backFromEdit">&larr; Back to ' + esc(quilt.quilt_design) + '</a>' +
        '</div>' +
        renderQuiltForm({ quilt: quilt, isEdit: true });

      document.getElementById('backFromEdit').addEventListener('click', function (e) {
        e.preventDefault();
        state.editMode = false;
        renderDetail(slug);
      });
      wireQuiltForm({
        quilt: quilt,
        isEdit: true,
        onCancel: function () {
          state.editMode = false;
          renderDetail(slug);
        }
      });
      return;
    }

    var analysis = window.QuiltPatterns.analyzePattern(quilt);
    var photos = [];
    if (quilt.front_photo) photos.push({ key: 'front', label: 'Front', url: quilt.front_photo });
    if (quilt.back_photo) photos.push({ key: 'back', label: 'Back', url: quilt.back_photo });
    if (quilt.label_photo) photos.push({ key: 'label', label: 'Label', url: quilt.label_photo });

    var activePhoto = photos.filter(function (p) { return p.key === state.activePhotoTab; })[0] || photos[0] || null;
    if (activePhoto) state.activePhotoTab = activePhoto.key;

    var mainMediaHtml = activePhoto
      ? '<img src="' + esc(activePhoto.url) + '" alt="' + esc(quilt.quilt_design + ' — ' + activePhoto.label) + '" id="mainPhotoImg" />'
      : '<div class="gallery-empty"><div style="width:96px;height:96px">' + analysis.svgBlock + '</div><span>No photos uploaded yet</span></div>';

    var tabsHtml = photos.length > 1
      ? '<div class="gallery-tabs">' + photos.map(function (p) {
          return (
            '<button type="button" class="photo-tab' + (p.key === activePhoto.key ? ' active' : '') + '" data-photo-key="' + p.key + '">' +
              '<img src="' + esc(p.url) + '" alt="" />' +
              '<span>' + esc(p.label) + '</span>' +
            '</button>'
          );
        }).join('') + '</div>'
      : '';

    var metaFields = [
      ['Date Completed', quilt.date || '—'],
      ['Color', quilt.color || '—'],
      ['Made By', quilt.made_by || '—'],
      ['Quilted By', quilt.quilted_by || '—'],
      ['Made For', quilt.made_for || '—'],
      ['Currently Held By', quilt.currently_held_by || '—']
    ];

    var metaHtml = metaFields.map(function (pair) {
      return '<div class="meta-item"><dt>' + esc(pair[0]) + '</dt><dd>' + esc(pair[1]) + '</dd></div>';
    }).join('');

    var paletteHtml = analysis.palette.map(function (sw) {
      return (
        '<span class="palette-chip">' +
          '<span class="palette-chip-swatch" style="background:' + esc(sw.hex) + '"></span>' +
          esc(sw.name) +
        '</span>'
      );
    }).join('');

    appEl.innerHTML =
      '<div class="detail-topbar">' +
        '<a href="#/" class="back-link">&larr; All Quilts</a>' +
        '<button type="button" class="btn" id="editQuiltBtn">Edit Quilt</button>' +
      '</div>' +
      '<div class="detail-layout">' +
        '<div class="gallery-stage">' +
          '<div class="gallery-main" id="galleryMain">' + mainMediaHtml + '</div>' +
          tabsHtml +
        '</div>' +
        '<section class="info-panel">' +
          '<h1 class="detail-title">' + esc(quilt.quilt_design) + '</h1>' +
          '<dl class="meta-grid">' + metaHtml + '</dl>' +
          (quilt.notes
            ? '<div class="notes-block"><h3>Notes</h3><p>' + esc(quilt.notes) + '</p></div>'
            : '') +
        '</section>' +
      '</div>' +
      '<section class="pattern-section" aria-label="Pattern breakdown">' +
        '<div class="pattern-header">' +
          '<h2 class="pattern-heading">Pattern Breakdown</h2>' +
          '<div class="pattern-tag-row">' +
            '<span class="pattern-tag">' + esc(analysis.family) + '</span>' +
            '<span class="pattern-tag">' + esc(analysis.structure) + '</span>' +
            '<span class="pattern-tag">' + esc(analysis.grid) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="pattern-visuals">' +
          '<div class="pattern-card">' +
            '<span class="pattern-card-label">Single Block</span>' +
            '<div class="pattern-svg-wrap">' + analysis.svgBlock + '</div>' +
          '</div>' +
          '<div class="pattern-card">' +
            '<span class="pattern-card-label">Unit Structure</span>' +
            '<div class="pattern-svg-wrap">' + analysis.svgAnatomy + '</div>' +
          '</div>' +
          '<div class="pattern-card">' +
            '<span class="pattern-card-label">2&times;2 Repeat</span>' +
            '<div class="pattern-svg-wrap">' + analysis.svgRepeat + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="palette-bar">' +
          '<span class="palette-label">Palette</span>' +
          paletteHtml +
        '</div>' +
      '</section>';

    document.getElementById('editQuiltBtn').addEventListener('click', function () {
      state.editMode = true;
      renderDetail(slug);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var mainImg = document.getElementById('mainPhotoImg');
    if (mainImg && activePhoto) {
      document.getElementById('galleryMain').addEventListener('click', function () {
        openLightbox(activePhoto.url, quilt.quilt_design + ' — ' + activePhoto.label);
      });
    }

    var tabButtons = document.querySelectorAll('.photo-tab');
    for (var i = 0; i < tabButtons.length; i++) {
      tabButtons[i].addEventListener('click', function () {
        state.activePhotoTab = this.getAttribute('data-photo-key');
        renderDetail(slug);
      });
    }
  }

  /* ==================== VIEW 3: ADD QUILT ==================== */
  function renderAdd() {
    updateNav('add');
    state.editMode = false;
    appEl.innerHTML =
      '<div class="list-header" style="max-width:780px;margin:0 auto 16px;">' +
        '<h1 class="page-title">Add a Quilt</h1>' +
      '</div>' +
      renderQuiltForm({ quilt: {}, isEdit: false });

    wireQuiltForm({
      quilt: null,
      isEdit: false,
      onCancel: function () {
        window.location.hash = '#/';
      }
    });
  }

  /* ==================== ROUTER ==================== */
  function route() {
    var hash = window.location.hash || '#/';
    if (hash === '#/add') {
      renderAdd();
      window.scrollTo(0, 0);
      return;
    }
    var m = hash.match(/^#\/quilt\/(.+)$/);
    if (m) {
      state.activePhotoTab = 'front';
      renderDetail(decodeURIComponent(m[1]));
      window.scrollTo(0, 0);
      return;
    }
    renderList();
  }

  window.addEventListener('hashchange', route);

  loadQuilts().then(function () {
    route();
  }).catch(function () {
    appEl.innerHTML = '<div class="empty-state"><p>Could not load the quilt archive.</p></div>';
  });
})();
