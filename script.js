/* Tingkah laku halaman jemputan. Bergantung pada logic.js (window.Jemputan). */
(function () {
  'use strict';

  var J = window.Jemputan;
  var $ = function (sel) { return document.querySelector(sel); };
  document.documentElement.classList.add('js');

  var telefon = $('.telefon');
  var skrol = $('#kandungan');
  var mulaIso = document.body.dataset.majlisMula;
  var tamatIso = document.body.dataset.majlisTamat;

  /* ---------- Muzik ---------- */
  var lagu = $('#lagu');
  var btnMuzik = $('#btn-muzik');
  var laguAda = true;

  function setMuzik(main) {
    btnMuzik.setAttribute('aria-pressed', String(main));
    btnMuzik.setAttribute('aria-label', main ? 'Jeda muzik' : 'Main muzik');
  }
  lagu.addEventListener('error', function () { laguAda = false; btnMuzik.hidden = true; });
  lagu.addEventListener('play', function () { setMuzik(true); });
  lagu.addEventListener('pause', function () { setMuzik(false); });
  btnMuzik.addEventListener('click', function () {
    if (lagu.paused) lagu.play().catch(function () {}); else lagu.pause();
  });

  /* ---------- Sampul ---------- */
  var sampul = $('#sampul');
  telefon.classList.add('terkunci');

  function bukaSampul(denganMuzik) {
    if (sampul.classList.contains('terbuka')) return;
    sampul.classList.add('terbuka');
    telefon.classList.remove('terkunci');
    sampul.setAttribute('aria-hidden', 'true');
    skrol.focus({ preventScroll: true });
    if (denganMuzik && laguAda) {
      lagu.play().then(function () { btnMuzik.hidden = false; }, function () { btnMuzik.hidden = !laguAda; setMuzik(false); });
    }
    setTimeout(function () { sampul.hidden = true; }, 1700);
  }
  $('#btn-buka').addEventListener('click', function () { bukaSampul(true); });
  if (new URLSearchParams(location.search).has('buka')) bukaSampul(false);

  /* ---------- Kiraan detik ---------- */
  var sasaran = Date.parse(mulaIso);
  var cd = { hari: $('#cd-hari'), jam: $('#cd-jam'), minit: $('#cd-minit'), saat: $('#cd-saat') };
  var pemasa;
  function kemasKiniDetik() {
    var b = J.kiraBaki(sasaran, Date.now());
    if (b.tamat) {
      $('.kiraan').hidden = true;
      $('#cd-tamat').hidden = false;
      clearInterval(pemasa);
      return;
    }
    cd.hari.textContent = b.hari;
    cd.jam.textContent = String(b.jam).padStart(2, '0');
    cd.minit.textContent = String(b.minit).padStart(2, '0');
    cd.saat.textContent = String(b.saat).padStart(2, '0');
  }
  kemasKiniDetik();
  pemasa = setInterval(kemasKiniDetik, 1000);

  /* ---------- Kalendar ---------- */
  var grid = $('#kalendar-grid');
  J.binaKalendar(2027, 0).forEach(function (h) {
    var sel = document.createElement('span');
    sel.setAttribute('role', 'listitem');
    if (h !== null) {
      sel.textContent = h;
      if (h === 1) {
        sel.className = 'hari-majlis';
        sel.setAttribute('aria-label', '1 Januari, hari majlis');
        sel.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 40 36" aria-hidden="true"><use href="#hati"/></svg>');
      }
    } else {
      sel.setAttribute('aria-hidden', 'true');
    }
    grid.appendChild(sel);
  });

  $('#btn-kalendar').href = J.pautanKalendarGoogle({
    tajuk: 'Walimatul Urus Shah & Syaf',
    mulaIso: mulaIso,
    tamatIso: tamatIso,
    lokasi: $('.tempat-alamat').textContent.replace(/\s+/g, ' ').trim(),
    butiran: 'Majlis perkahwinan Mohamad Shah Fitri & Ayunie Syafiqah. ' + location.href.split('?')[0],
  });

  /* ---------- Gambar pengantin ---------- */
  document.querySelectorAll('.foto-pengantin').forEach(function (img) {
    function semak() { if (img.complete && img.naturalWidth > 0) img.classList.add('ada'); }
    img.addEventListener('load', semak);
    img.addEventListener('error', function () { img.remove(); });
    semak();
  });

  /* ---------- Lakaran dilukis bila kelihatan ---------- */
  var lakaran = document.querySelectorAll('.lakaran.muncul');
  lakaran.forEach(function (svg) {
    svg.querySelectorAll('path, circle, line, rect, ellipse, polyline').forEach(function (el) {
      el.setAttribute('pathLength', '1');
    });
  });
  if ('IntersectionObserver' in window) {
    var pemerhati = new IntersectionObserver(function (entri) {
      entri.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('kelihatan'); pemerhati.unobserve(e.target); }
      });
    }, { root: skrol, threshold: 0.3 });
    lakaran.forEach(function (el) { pemerhati.observe(el); });
  } else {
    lakaran.forEach(function (el) { el.classList.add('kelihatan'); });
  }

  /* ---------- RSVP & ucapan ---------- */
  var borang = $('#borang-rsvp');
  var status = $('#rsvp-status');
  var btnHantar = borang.querySelector('button[type="submit"]');
  var medanBilangan = $('#medan-bilangan');
  var ucapanInput = borang.elements.ucapan;
  var kiraanAksara = $('#kiraan-aksara');

  function tunjukStatus(teks, jenis) {
    status.textContent = teks;
    status.className = 'rsvp-status' + (jenis ? ' ' + jenis : '');
  }

  borang.addEventListener('change', function (e) {
    if (e.target.name === 'hadir') medanBilangan.hidden = e.target.value !== 'ya';
  });
  ucapanInput.addEventListener('input', function () {
    kiraanAksara.textContent = ucapanInput.value.length + ' / 500';
  });

  var cfg = window.SUPABASE_CONFIG || {};
  var db = null;
  if (cfg.url && cfg.key && window.supabase && window.supabase.createClient) {
    db = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false } });
  }

  function paparUcapan(senarai) {
    var ul = $('#senarai-ucapan');
    ul.replaceChildren();
    senarai.forEach(function (u) {
      var li = document.createElement('li');
      li.className = 'ucapan-kad';
      var p = document.createElement('p');
      p.textContent = u.ucapan;
      var kaki = document.createElement('footer');
      var b = document.createElement('b');
      b.textContent = u.nama;
      kaki.append('— ', b);
      li.append(p, kaki);
      ul.appendChild(li);
    });
    $('#ucapan-kosong').hidden = senarai.length > 0;
  }

  function muatUcapan() {
    if (!db) return Promise.resolve();
    return db.from('rsvp')
      .select('nama, ucapan, created_at')
      .not('ucapan', 'is', null)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(function (res) {
        if (res.error) throw res.error;
        paparUcapan(res.data || []);
      })
      .catch(function (err) {
        console.warn('Gagal memuat ucapan:', err);
        $('#ucapan-kosong').textContent = 'Ucapan tidak dapat dimuat sekarang. Cuba muat semula halaman.';
      });
  }

  if (!db) {
    borang.classList.add('tutup');
    tunjukStatus('RSVP belum diaktifkan.');
  } else {
    muatUcapan();
  }

  var sedangHantar = false;
  borang.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!db || sedangHantar) return;

    var hadirEl = borang.querySelector('input[name="hadir"]:checked');
    var semakan = J.sahkanRsvp({
      nama: borang.elements.nama.value,
      hadir: hadirEl ? hadirEl.value === 'ya' : undefined,
      bilangan: borang.elements.bilangan.value,
      ucapan: ucapanInput.value,
    });
    if (!semakan.ok) {
      tunjukStatus(semakan.ralat, 'ralat');
      return;
    }

    sedangHantar = true;
    btnHantar.disabled = true;
    btnHantar.textContent = 'Menghantar…';
    tunjukStatus('');

    db.from('rsvp').insert(semakan.data).then(function (res) {
      if (res.error) throw res.error;
      borang.reset();
      medanBilangan.hidden = false;
      kiraanAksara.textContent = '0 / 500';
      tunjukStatus(semakan.data.hadir
        ? 'Terima kasih, ' + semakan.data.nama + '. Kami nantikan kehadiran anda.'
        : 'Terima kasih atas ucapan dan doa anda, ' + semakan.data.nama + '.', 'berjaya');
      return muatUcapan();
    }).catch(function (err) {
      console.warn('Gagal menghantar RSVP:', err);
      tunjukStatus('RSVP tidak dapat dihantar. Semak sambungan internet anda dan cuba lagi.', 'ralat');
    }).finally(function () {
      sedangHantar = false;
      btnHantar.disabled = false;
      btnHantar.textContent = 'Hantar RSVP';
    });
  });
})();
