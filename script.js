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

      var avatar = document.createElement('span');
      avatar.className = 'ucapan-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.innerHTML = '<svg viewBox="0 0 40 40"><use href="#ikon-orang"/></svg>';

      var isi = document.createElement('div');
      isi.className = 'ucapan-isi';
      var kepala = document.createElement('div');
      kepala.className = 'ucapan-kepala';
      var nama = document.createElement('b');
      nama.className = 'ucapan-nama';
      nama.textContent = u.nama;
      kepala.appendChild(nama);
      var tarikh = J.tarikhRingkas(u.created_at);
      if (tarikh) {
        var masa = document.createElement('time');
        masa.className = 'ucapan-masa';
        masa.dateTime = u.created_at;
        masa.textContent = tarikh;
        kepala.appendChild(masa);
      }
      var p = document.createElement('p');
      p.className = 'ucapan-teks';
      p.textContent = u.ucapan;
      isi.append(kepala, p);

      li.append(avatar, isi);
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
      emel: borang.elements.emel.value,
    });
    if (!semakan.ok) {
      tunjukStatus(semakan.ralat, 'ralat');
      return;
    }

    sedangHantar = true;
    btnHantar.disabled = true;
    btnHantar.textContent = 'Menghantar…';
    tunjukStatus('');

    var emelDihantar = !!semakan.data.emel;
    db.from('rsvp').insert(semakan.data).then(function (res) {
      // Lajur emel belum dicipta di Supabase (supabase/emel.sql belum dijalankan):
      // hantar semula tanpa emel supaya RSVP tetap diterima.
      if (res.error && emelDihantar && (res.error.code === 'PGRST204' || /emel/i.test(res.error.message || ''))) {
        console.warn('Lajur emel belum wujud, RSVP dihantar tanpa emel:', res.error);
        emelDihantar = false;
        var tanpaEmel = Object.assign({}, semakan.data);
        delete tanpaEmel.emel;
        return db.from('rsvp').insert(tanpaEmel);
      }
      return res;
    }).then(function (res) {
      if (res.error) throw res.error;
      borang.reset();
      medanBilangan.hidden = false;
      kiraanAksara.textContent = '0 / 500';
      tunjukStatus((semakan.data.hadir
        ? 'Terima kasih, ' + semakan.data.nama + '. Kami nantikan kehadiran anda.'
        : 'Terima kasih atas ucapan dan doa anda, ' + semakan.data.nama + '.') +
        (emelDihantar ? ' Pengesahan akan dihantar ke ' + semakan.data.emel + '.' : ''), 'berjaya');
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

  /* ---------- Bunga cat air di sudut setiap bahagian (berselang kanan/kiri) ---------- */
  function tambahBunga(bahagian, fail, sudut) {
    var img = document.createElement('img');
    img.className = 'bunga-cat ' + sudut;
    img.src = 'images/' + fail;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.loading = 'lazy';
    bahagian.prepend(img);
  }
  document.querySelectorAll('.bahagian:not(.hero)').forEach(function (b, i) {
    tambahBunga(b, 'bunga-sudut-atas.webp', i % 2 === 0 ? 'sudut-kanan-atas' : 'sudut-kiri-atas');
  });
  tambahBunga($('.warkah'), 'bunga-sudut-bawah.webp', 'sudut-kanan-bawah');

  /* ---------- Salam kaut ---------- */
  var qr = $('#qr-gambar');
  function qrTiada() { var f = $('#qr-bingkai'); if (f) f.remove(); }
  qr.addEventListener('error', qrTiada);
  if (qr.complete && qr.naturalWidth === 0) qrTiada();

  var btnSalin = $('#btn-salin');
  var salinStatus = $('#salin-status');
  function salinFallback(teks) {
    var ta = document.createElement('textarea');
    ta.value = teks;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  if (btnSalin) btnSalin.addEventListener('click', function () {
    var teks = btnSalin.dataset.salin;
    var selesai = function (ok) {
      salinStatus.textContent = ok ? 'Nombor akaun disalin.' : 'Tidak dapat menyalin. Sila salin nombor secara manual.';
      clearTimeout(btnSalin._pemasa);
      btnSalin._pemasa = setTimeout(function () { salinStatus.textContent = ''; }, 3000);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(teks).then(function () { selesai(true); }, function () { selesai(salinFallback(teks)); });
    } else {
      selesai(salinFallback(teks));
    }
  });

  /* ---------- Senarai hadiah ---------- */
  var ulHadiah = $('#senarai-hadiah');
  var statusHadiah = $('#hadiah-status');

  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  }

  function jadikanDitanda(li, mesej, jenis) {
    li.classList.add('ditanda');
    li.querySelectorAll('.hadiah-borang, .btn-tanda').forEach(function (x) { x.remove(); });
    li.appendChild(el('span', 'lencana', '✓ Sudah ditanda'));
    if (mesej) li.appendChild(el('p', 'hadiah-mesej ' + jenis, mesej));
  }

  function bukaBorangHadiah(li, hadiah, btn) {
    btn.hidden = true;
    var borangH = el('form', 'borang hadiah-borang');
    borangH.noValidate = true;
    var label = el('label', 'medan');
    label.appendChild(el('span', null, 'Nama anda'));
    var input = el('input');
    input.type = 'text';
    input.name = 'nama';
    input.maxLength = 80;
    input.autocomplete = 'name';
    input.value = borang.elements.nama.value.trim();
    label.appendChild(input);
    var butang = el('div', 'dua-butang');
    var btnTanda = el('button', 'btn btn-kecil', 'Tanda hadiah');
    btnTanda.type = 'submit';
    var btnBatal = el('button', 'btn btn-kecil btn-garis', 'Batal');
    btnBatal.type = 'button';
    butang.append(btnTanda, btnBatal);
    var mesej = el('p', 'hadiah-mesej');
    mesej.setAttribute('role', 'status');
    borangH.append(label, butang, mesej);
    li.appendChild(borangH);
    input.focus();

    btnBatal.addEventListener('click', function () { borangH.remove(); btn.hidden = false; btn.focus(); });

    var sedang = false;
    borangH.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sedang) return;
      var semak = J.sahkanTuntutan({ nama: input.value });
      if (!semak.ok) { mesej.textContent = semak.ralat; mesej.className = 'hadiah-mesej ralat'; return; }
      sedang = true;
      btnTanda.disabled = btnBatal.disabled = true;
      btnTanda.textContent = 'Menanda…';
      mesej.textContent = '';
      db.from('tuntutan_hadiah').insert({ hadiah_id: hadiah.id, nama: semak.data.nama }).then(function (res) {
        if (res.error) {
          if (res.error.code === '23505') {
            jadikanDitanda(li, 'Maaf, hadiah ini baru sahaja ditanda oleh tetamu lain.', 'ralat');
            return;
          }
          throw res.error;
        }
        jadikanDitanda(li, 'Terima kasih, ' + semak.data.nama + '. Hadiah ini telah ditanda untuk anda.', 'berjaya');
      }).catch(function (err) {
        console.warn('Gagal menanda hadiah:', err);
        mesej.textContent = 'Hadiah tidak dapat ditanda. Semak sambungan internet anda dan cuba lagi.';
        mesej.className = 'hadiah-mesej ralat';
      }).finally(function () {
        sedang = false;
        btnTanda.disabled = btnBatal.disabled = false;
        btnTanda.textContent = 'Tanda hadiah';
      });
    });
  }

  function paparHadiah(senarai, ditanda) {
    ulHadiah.replaceChildren();
    statusHadiah.textContent = senarai.length ? '' : 'Senarai hadiah akan dikemas kini tidak lama lagi.';
    senarai.forEach(function (h) {
      var li = el('li', 'hadiah-kad');
      var ns = 'http://www.w3.org/2000/svg';
      var ikon = document.createElementNS(ns, 'svg');
      ikon.setAttribute('class', 'lakaran hadiah-ikon');
      ikon.setAttribute('aria-hidden', 'true');
      var guna = document.createElementNS(ns, 'use');
      guna.setAttribute('href', '#ikon-' + J.pilihIkon(h.nama));
      ikon.appendChild(guna);
      li.appendChild(ikon);
      var info = el('div', 'hadiah-info');
      info.appendChild(el('h3', null, h.nama));
      if (h.keterangan) info.appendChild(el('p', null, h.keterangan));
      var url = J.pautanSelamat(h.pautan);
      if (url) {
        var a = el('a', 'hadiah-pautan', 'Lihat contoh hadiah');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        info.appendChild(a);
      }
      li.appendChild(info);
      if (ditanda.has(h.id)) {
        jadikanDitanda(li);
      } else {
        var btn = el('button', 'btn btn-kecil btn-tanda', 'Saya nak hadiahkan ini');
        btn.type = 'button';
        btn.addEventListener('click', function () { bukaBorangHadiah(li, h, btn); });
        li.appendChild(btn);
      }
      ulHadiah.appendChild(li);
    });
  }

  if (!db) {
    statusHadiah.textContent = 'Senarai hadiah belum diaktifkan.';
  } else {
    Promise.all([
      db.from('hadiah').select('id, nama, keterangan, pautan, susunan').order('susunan').order('id'),
      db.from('tuntutan_hadiah').select('hadiah_id'),
    ]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (r[1].error) throw r[1].error;
      paparHadiah(r[0].data || [], new Set((r[1].data || []).map(function (t) { return t.hadiah_id; })));
    }).catch(function (err) {
      console.warn('Gagal memuat senarai hadiah:', err);
      var belumAda = err && (err.code === 'PGRST205' || err.code === '42P01');
      statusHadiah.textContent = belumAda
        ? 'Senarai hadiah belum diaktifkan.'
        : 'Senarai hadiah tidak dapat dimuat sekarang. Cuba muat semula halaman.';
    });
  }
})();
