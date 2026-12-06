/* Data sementara: tersimpan di sessionStorage, hilang saat tab ditutup. */
(function () {
  const mem = {};
  const get = (k, d) => { try { return JSON.parse(sessionStorage.getItem('sg_' + k)) ?? d; } catch (e) { return mem[k] ?? d; } };
  const set = (k, v) => { mem[k] = v; try { sessionStorage.setItem('sg_' + k, JSON.stringify(v)); } catch (e) {} };
  const users = () => get('users', [
    { id: 1, phone: '081111111111', name: 'Admin SIGANA', email: 'admin@sigana.com', password: 'password', role: 'admin' },
    { id: 2, phone: '082222222222', name: 'Relawan SIGANA', email: 'relawan@sigana.com', password: 'password', role: 'relawan' },
    { id: 3, phone: '083333333333', name: 'User SIGANA', email: 'user@sigana.com', password: 'password', role: 'user' }]);
  window.sgUsers = users;
  const rp = n => 'Rp' + Number(n).toLocaleString('id-ID');
  const say = (icon, title, text) => window.Swal ? Swal.fire({ icon, title, text }) : Promise.resolve(alert(title + '\n' + (text || '')));
  const go = (url, icon, title, text) => say(icon, title, text).then(() => { location.href = url; });

  /* Pengganti server donasi dan Midtrans */
  const realFetch = window.fetch.bind(window);
  const json = d => Promise.resolve(new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } }));
  window.fetch = function (url, opt) {
    const u = String(url);
    if (u.includes('donasi.transaction')) {
      const b = JSON.parse(opt.body);
      const slug = location.pathname.split('/').pop().replace(/^donasi-/, '').replace(/\.html$/, '');
      const id = 'SIGANA-' + Date.now().toString(36).toUpperCase();
      set('donations', get('donations', []).concat({ id, slug, email: get('me'), name: b.name, amount: b.amount, message: b.message, status: 'pending' }));
      return json({ snap_token: id, order_id: id });
    }
    if (u.includes('donasi.update-status')) {
      const id = JSON.parse(opt.body).order_id;
      set('donations', get('donations', []).map(d => d.id === id ? { ...d, status: 'success' } : d));
      return json({ ok: true });
    }
    return realFetch(url, opt);
  };
  window.snap = { pay(token, cb) {
    const ask = window.Swal
      ? Swal.fire({ title: 'Simulasi Pembayaran', text: 'Ini bukan pembayaran asli. Tidak ada uang yang dipotong.', icon: 'info', showCancelButton: true, confirmButtonText: 'Anggap berhasil', cancelButtonText: 'Batal' }).then(r => r.isConfirmed)
      : Promise.resolve(confirm('Simulasi pembayaran: anggap berhasil?'));
    ask.then(ok => ok ? cb.onSuccess({}) : cb.onClose());
  } };

  const handlers = {
    'login.html'(f) {
      if (+f.get('captcha') !== 7) return say('error', 'Jawaban anda salah.');
      const u = users().find(x => x.email === f.get('email'));
      if (!u) return say('error', 'Email tidak ditemukan.');
      if (u.password !== f.get('password')) return say('error', 'Password salah.');
      set('me', u.email); go('panel.html#dashboard', 'success', 'Berhasil masuk', 'Selamat datang, ' + u.name);
    },
    'register.html'(f) { signup(f, 'user', 'login.html'); },
    'gabung-relawan.html'(f) { signup(f, 'relawan', 'login.html'); },
    'kontak.html'(f, form) { set('messages', get('messages', []).concat(Object.fromEntries(f))); form.reset(); say('success', 'Pesan terkirim', 'Disimpan sebagai data sementara.'); },
    'lupa-password.html'(f) {
      if (!users().some(u => u.email === f.get('email'))) return say('error', 'Email tidak ditemukan.');
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      set('reset', { email: f.get('email'), otp, at: Date.now() });
      go('otp.html', 'info', 'Kode OTP simulasi: ' + otp, 'Email asli tidak dikirim.');
    },
    'otp.html'(f) {
      const r = get('reset');
      if (!r || f.get('otp') !== r.otp || Date.now() - r.at > 600000) return say('error', 'Kode OTP salah atau kedaluwarsa.');
      set('reset', { ...r, ok: true }); location.href = 'reset-password.html';
    },
    'reset-password.html'(f) {
      const r = get('reset');
      if (!r || !r.ok) return go('lupa-password.html', 'error', 'Verifikasi OTP dulu.');
      if (f.get('password').length < 8 || f.get('password') !== f.get('password_confirmation')) return say('error', 'Password minimal 8 karakter dan harus sama.');
      set('users', users().map(u => u.email === r.email ? { ...u, password: f.get('password') } : u));
      set('reset', null); go('login.html', 'success', 'Password diperbarui');
    }
  };
  function signup(f, role, next) {
    const email = f.get('email'), pw = f.get('password');
    if (users().some(u => u.email === email)) return say('error', 'Email sudah terdaftar.');
    if (pw.length < 8 || pw !== f.get('password_confirmation')) return say('error', 'Password minimal 8 karakter dan harus sama.');
    set('users', users().concat({ ...Object.fromEntries([...f].filter(([k, v]) => typeof v === 'string' && k !== 'password_confirmation')), id: Date.now(), name: f.get('name'), email, password: pw, role }));
    go(next, 'success', 'Pendaftaran berhasil', 'Silakan masuk.');
  }
  document.addEventListener('submit', e => {
    const key = (e.target.getAttribute('action') || '').split('?')[0];
    const page = location.pathname.split('/').pop();
    if (!handlers[key] || key !== (key === 'kontak.html' ? 'kontak.html' : page)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    handlers[key](new FormData(e.target), e.target);
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    const page = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('a[href="#google.redirect"]').forEach(a => a.onclick = e => { e.preventDefault(); say('info', 'Login Google tidak tersedia', 'Fitur ini membutuhkan server.'); });
    document.querySelectorAll('a[href="#unduh-dokumen"]').forEach(a => a.onclick = e => { e.preventDefault(); say('info', 'Berkas belum tersedia'); });

    const me = users().find(u => u.email === get('me'));
    const login = document.getElementById('btn-login-nav');
    /* Dibuka langsung dari folder: server OpenStreetMap menolak, jadi gambar peta dari data lokal (Natural Earth) */
    if (location.protocol === 'file:' && window.L && window.PETA) {
      const tile = L.tileLayer;
      L.tileLayer = (url, opt) => !url.includes('openstreetmap') ? tile(url, opt) : { addTo(map) {
        map.getContainer().style.background = '#aad3df';
        L.geoJSON(window.PETA, { interactive: false, attribution: 'Natural Earth', style: f => ({ color: '#9c8f7a', weight: 1, fillOpacity: 1, fillColor: f.properties.name === 'Indonesia' ? '#f2efe9' : '#e0ddd5' }) }).addTo(map);
        [['SUMATRA', -0.3, 101.8], ['JAWA', -7.4, 110.2], ['KALIMANTAN', 0.2, 114], ['SULAWESI', -2, 120.6], ['PAPUA', -4, 137.5], ['NUSA TENGGARA', -9.3, 119.5], ['MALUKU', -3, 128.5], ['Laut Jawa', -5, 112.5], ['• Jakarta', -5.35, 106.85], ['• Semarang', -5.95, 110.9], ['• Yogyakarta', -8.55, 110.35], ['• Surabaya', -7.15, 112.75], ['• Makassar', -5.15, 119.45], ['• Kupang', -10.65, 123.6]].forEach(([n, a, b]) =>
          L.marker([a, b], { interactive: false, zIndexOffset: -1000, icon: L.divIcon({ className: '', iconSize: [120, 16], html: '<div style="text-align:center;font:600 11px sans-serif;color:#555;text-shadow:0 0 3px #fff">' + n + '</div>' }) }).addTo(map));
      } };
    }
    if (me && login) {
      document.getElementById('btn-register-nav')?.remove();
      document.getElementById('nav-relawan')?.parentElement.remove();
      const b = document.createElement('button');
      b.className = 'btn btn-outline-primary user-dropdown-btn';
      b.textContent = me.name + ' · Keluar';
      const dash = document.createElement('a'); dash.className = 'btn btn-primary'; dash.href = 'panel.html#dashboard'; dash.textContent = 'Dashboard'; login.before(dash);
      b.onclick = () => { if (confirm('Apa anda yakin ingin keluar?')) { set('me', null); location.reload(); } };
      login.replaceWith(b);
    }

    /* Tambahkan donasi sementara ke angka kampanye */
    const paid = get('donations', []).filter(d => d.status === 'success');
    const swaps = [];
    (window.DEMO_CAMPAIGNS || []).forEach(c => {
      const add = paid.filter(d => d.slug === c.slug).reduce((s, d) => s + +d.amount, 0);
      if (add && page.includes(c.slug)) swaps.push([rp(c.collected), rp(c.collected + add)]);
      if (add && (page === 'bencana.html' || page === 'index.html')) swaps.push([rp(c.collected), rp(c.collected + add)]);
    });
    const order = new URLSearchParams(location.search).get('order_id');
    const mine = get('donations', []).find(d => d.id === order);
    if (page.startsWith('selesai-') && mine) {
      swaps.push(...(window.DEMO_FINISH?.[page] || []).map((v, i) => [v, [mine.id, mine.name, rp(mine.amount), mine.message || '-'][i]]));
    }
    if (swaps.length) {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) swaps.forEach(([a, b]) => { if (a) n.nodeValue = n.nodeValue.replace(new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\.?\\d)', 'g'), () => b); });
    }
  });
})();
