window.Tawsila = (function () {
  'use strict';

  const STORAGE_KEY = 'tawsila_bookings_v1';
  const SB_CONFIG_KEY = 'tawsila_supabase_cfg_v1';
  const GMAPS_KEY_STORAGE = 'tawsila_gmaps_key_v1';
  const DEVICE_ID_KEY = 'tawsila_device_id_v1';

  let sbClient = null;
  let sbConnected = false;
  let sbRealtimeChannel = null;
  let activePageName = 'home';
  let onDataSyncedCallback = null;
  let currentTicketCode = '';
  let gmapsPromise = null;

  function getDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = 'dev_' + Math.random().toString(36).slice(2, 11) + '_' + Date.now().toString(36);
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch (e) {
      return 'dev_ephemeral_' + Date.now().toString(36);
    }
  }

  function loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveBookings(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
    updateBadge();
  }

  function loadSbConfig() {
    try {
      const raw = localStorage.getItem(SB_CONFIG_KEY);
      if (!raw) return null;
      const cfg = JSON.parse(raw);
      return (cfg && cfg.url && cfg.anonKey) ? cfg : null;
    } catch (e) {
      return null;
    }
  }

  function saveSbConfig(cfg) {
    try {
      if (!cfg) localStorage.removeItem(SB_CONFIG_KEY);
      else localStorage.setItem(SB_CONFIG_KEY, JSON.stringify(cfg));
    } catch (e) {}
  }

  function getGoogleMapsKey() {
    try {
      return (localStorage.getItem(GMAPS_KEY_STORAGE) || '').trim();
    } catch (e) {
      return '';
    }
  }

  function setGoogleMapsKey(key) {
    try {
      const clean = (key || '').trim();
      if (!clean) localStorage.removeItem(GMAPS_KEY_STORAGE);
      else localStorage.setItem(GMAPS_KEY_STORAGE, clean);
    } catch (e) {}
    gmapsPromise = null;
  }

  function loadGoogleMapsApi() {
    const key = getGoogleMapsKey();
    if (!key) return Promise.resolve(false);
    if (window.google && window.google.maps) return Promise.resolve(true);
    if (gmapsPromise) return gmapsPromise;

    gmapsPromise = new Promise((resolve) => {
      const existing = document.getElementById('googleMapsSdkScript');
      if (existing) existing.remove();
      const script = document.createElement('script');
      script.id = 'googleMapsSdkScript';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&language=ar&region=TN`;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(Boolean(window.google && window.google.maps));
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
    return gmapsPromise;
  }

  function buildMapsSearchUrl(queryOrCoords) {
    if (Array.isArray(queryOrCoords) && queryOrCoords.length === 2) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${queryOrCoords[0]},${queryOrCoords[1]}`)}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(queryOrCoords || ''))}`;
  }

  function buildMapsDirectionsUrl(origin, destination) {
    const o = Array.isArray(origin) ? `${origin[0]},${origin[1]}` : String(origin || '');
    const d = Array.isArray(destination) ? `${destination[0]},${destination[1]}` : String(destination || '');
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(o)}&destination=${encodeURIComponent(d)}&travelmode=driving`;
  }

  const CLIENT_DEVICE_ID = getDeviceId();

  function fmtDT(n) {
    const val = Number.isFinite(Number(n)) ? Number(n) : 0;
    return val.toFixed(3) + ' دت';
  }

  function genCode(prefix) {
    return `#${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, type = 'info') {
    const wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    const colors = {
      success: 'bg-emerald-600 text-white',
      error: 'bg-red-600 text-white',
      info: 'bg-slate-900 text-white',
    };
    el.className = `px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold text-center transition-all duration-300 ${colors[type] || colors.info}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      setTimeout(() => el.remove(), 300);
    }, 2800);
  }

  function generateQrSvg(seedText) {
    let hash = 0;
    for (let i = 0; i < seedText.length; i++) {
      hash = ((hash << 5) - hash) + seedText.charCodeAt(i);
      hash |= 0;
    }
    const size = 9;
    let rects = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const isCorner = (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
        const bit = ((hash >>> ((r * size + c) % 31)) ^ (r * 7 + c * 13)) & 1;
        if (isCorner || bit === 1) {
          rects += `<rect x="${c * 10 + 5}" y="${r * 10 + 5}" width="8" height="8" rx="1.5" fill="#0f172a"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 100 100" class="w-28 h-28 mx-auto bg-white p-2 rounded-xl border border-slate-200">${rects}</svg>`;
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('تم نسخ رمز الحجز', 'success');
    } catch (e) {
      showToast('الرمز: ' + text, 'info');
    }
    ta.remove();
  }

  function injectShell(activePage) {
    const stripe = document.createElement('div');
    stripe.className = 'louage-stripe w-full fixed top-0 left-0 right-0 z-50';
    document.body.prepend(stripe);

    const header = document.createElement('header');
    header.className = 'sticky top-1 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-sm';
    header.innerHTML = `
      <div class="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <a href="index.html" class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-sm shrink-0 relative overflow-hidden">
            <i data-lucide="car-taxi-front" class="w-5 h-5"></i>
            <span class="absolute bottom-0 left-0 right-0 h-1 bg-red-600"></span>
          </div>
          <div class="truncate">
            <h1 class="text-base font-extrabold leading-tight text-slate-900">توصيلة</h1>
            <p class="text-[11px] text-slate-500 leading-none mt-0.5 flex items-center gap-1">
              <i data-lucide="map-pin" class="w-3 h-3 text-amber-600"></i>
              <span>قابس المدينة • تونس</span>
            </p>
          </div>
        </a>
        <div class="flex items-center gap-2 shrink-0">
          <button id="supabaseSettingsBtn" type="button"
            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition">
            <span id="sbHeaderDot" class="w-2 h-2 rounded-full bg-amber-500 inline-block"></span>
            <span id="sbHeaderLabel">محاكاة</span>
          </button>
          <a href="trips.html"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition">
            <i data-lucide="ticket" class="w-3.5 h-3.5 text-red-600"></i>
            <span>رحلاتي</span>
            <span id="activeTripsBadge" class="hidden min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">0</span>
          </a>
        </div>
      </div>
    `;
    stripe.after(header);

    const navItems = [
      { id: 'home', href: 'index.html', icon: 'home', label: 'الرئيسية', color: 'text-slate-900' },
      { id: 'taxi', href: 'taxi.html', icon: 'car-taxi-front', label: 'تاكسي', color: 'text-amber-600' },
      { id: 'louage', href: 'louage.html', icon: 'bus-front', label: 'لواج', color: 'text-red-600' },
      { id: 'trips', href: 'trips.html', icon: 'ticket', label: 'رحلاتي', color: 'text-slate-900' },
      { id: 'fares', href: 'fares.html', icon: 'list-ordered', label: 'الأسعار', color: 'text-slate-900' },
    ];
    const nav = document.createElement('nav');
    nav.className = 'fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]';
    nav.innerHTML = `
      <div class="max-w-4xl mx-auto grid grid-cols-5 h-16">
        ${navItems.map(item => `
          <a href="${item.href}" class="flex flex-col items-center justify-center gap-1 transition ${activePage === item.id ? item.color : 'text-slate-500 hover:text-slate-800'}">
            <i data-lucide="${item.icon}" class="w-5 h-5"></i>
            <span class="text-[10px] font-bold">${item.label}</span>
          </a>
        `).join('')}
      </div>
    `;
    document.body.appendChild(nav);

    const extras = document.createElement('div');
    extras.innerHTML = `
      <div id="supabaseModal" class="hidden fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <i data-lucide="database" class="w-4 h-4 text-emerald-600"></i>
              <h3 class="text-sm font-extrabold text-slate-900">إعدادات Supabase وخرائط Google</h3>
            </div>
            <button id="closeSupabaseModalBtn" type="button" class="p-1.5 rounded-full hover:bg-slate-100 text-slate-500">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <div class="p-5 space-y-3.5">
            <div id="sbModalStatus" class="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
              الوضع الحالي: محاكاة محلية. الصق بيانات مشروع Supabase لتفعيل الحجز المباشر.
            </div>
            <div>
              <label for="sbUrlInput" class="block text-xs font-bold text-slate-700 mb-1">Supabase Project URL</label>
              <input id="sbUrlInput" type="url" placeholder="https://xxxxxxxxxxxx.supabase.co" dir="ltr"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono outline-none focus:border-emerald-500" />
            </div>
            <div>
              <label for="sbKeyInput" class="block text-xs font-bold text-slate-700 mb-1">Supabase Anon Key</label>
              <input id="sbKeyInput" type="password" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..." dir="ltr"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono outline-none focus:border-emerald-500" />
            </div>
            <div>
              <label for="gmapsKeyInput" class="block text-xs font-bold text-slate-700 mb-1">Google Maps API Key (اختياري للخريطة المدمجة)</label>
              <input id="gmapsKeyInput" type="text" placeholder="AIzaSy..." dir="ltr"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono outline-none focus:border-amber-500" />
            </div>
            <div class="flex gap-2 pt-1">
              <button id="sbSaveConnectBtn" type="button" class="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition">
                حفظ وتطبيق
              </button>
              <button id="sbDisconnectBtn" type="button" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                فصل
              </button>
            </div>
          </div>
        </div>
      </div>

      <div id="ticketModal" class="hidden fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden">
          <div class="louage-stripe"></div>
          <div class="p-5 text-center space-y-3" id="ticketModalBody"></div>
          <div class="px-5 pb-5 flex gap-2">
            <button id="copyTicketCodeBtn" type="button" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition">نسخ رمز الحجز</button>
            <button id="closeTicketModalBtn" type="button" class="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition">إغلاق</button>
          </div>
        </div>
      </div>

      <div id="toastWrap" class="fixed top-16 left-1/2 -translate-x-1/2 z-[60] pointer-events-none w-[90%] max-w-sm space-y-2"></div>
    `;
    document.body.appendChild(extras);

    document.getElementById('supabaseSettingsBtn').addEventListener('click', () => {
      const cfg = loadSbConfig();
      document.getElementById('sbUrlInput').value = cfg ? cfg.url : '';
      document.getElementById('sbKeyInput').value = cfg ? cfg.anonKey : '';
      document.getElementById('gmapsKeyInput').value = getGoogleMapsKey();
      updateSupabaseStatusUI();
      document.getElementById('supabaseModal').classList.remove('hidden');
    });
    document.getElementById('closeSupabaseModalBtn').addEventListener('click', () => {
      document.getElementById('supabaseModal').classList.add('hidden');
    });
    document.getElementById('sbSaveConnectBtn').addEventListener('click', async () => {
      const url = document.getElementById('sbUrlInput').value.trim();
      const key = document.getElementById('sbKeyInput').value.trim();
      const gmapsKey = document.getElementById('gmapsKeyInput').value.trim();
      setGoogleMapsKey(gmapsKey);

      if (!url && !key) {
        updateSupabaseStatusUI('تم حفظ مفتاح خرائط Google (الوضع المحلي لـ Supabase).');
        showToast('تم حفظ إعدادات الخرائط', 'success');
        document.getElementById('supabaseModal').classList.add('hidden');
        if (onDataSyncedCallback) onDataSyncedCallback();
        return;
      }
      if (!url.startsWith('https://') || !key) {
        updateSupabaseStatusUI('الرجاء إدخال Project URL يبدأ بـ https:// وAnon Key صحيح.');
        return;
      }
      updateSupabaseStatusUI('جاري اختبار الاتصال ومزامنة البيانات...');
      const ok = await connectSupabase(url, key, false);
      if (ok) document.getElementById('supabaseModal').classList.add('hidden');
    });
    document.getElementById('sbDisconnectBtn').addEventListener('click', () => {
      if (sbRealtimeChannel && sbClient) {
        try { sbClient.removeChannel(sbRealtimeChannel); } catch (e) {}
      }
      sbRealtimeChannel = null;
      sbClient = null;
      sbConnected = false;
      saveSbConfig(null);
      updateSupabaseStatusUI('تم فصل Supabase والعودة لوضع المحاكاة المحلي.');
      showToast('تم العودة لوضع المحاكاة المحلي', 'info');
      if (onDataSyncedCallback) onDataSyncedCallback();
    });

    document.getElementById('closeTicketModalBtn').addEventListener('click', () => {
      document.getElementById('ticketModal').classList.add('hidden');
    });
    document.getElementById('copyTicketCodeBtn').addEventListener('click', () => {
      if (!currentTicketCode) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(currentTicketCode).then(() => showToast('تم نسخ رمز الحجز', 'success')).catch(() => fallbackCopy(currentTicketCode));
      } else {
        fallbackCopy(currentTicketCode);
      }
    });
  }

  function updateBadge() {
    const badge = document.getElementById('activeTripsBadge');
    if (!badge) return;
    const count = loadBookings().filter(b => b.status === 'active').length;
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);
  }

  function updateSupabaseStatusUI(message) {
    const dot = document.getElementById('sbHeaderDot');
    const label = document.getElementById('sbHeaderLabel');
    const banner = document.getElementById('modeBannerText');
    const modalStatus = document.getElementById('sbModalStatus');
    if (sbConnected) {
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-emerald-500 live-dot inline-block';
      if (label) label.textContent = 'متصل مباشر';
      if (banner) banner.innerHTML = '<strong>متصل بقاعدة بيانات Supabase مباشرةً.</strong> الحجوزات والمقاعد الشاغرة تتحدث لحظياً مع دعم خرائط Google.';
      if (modalStatus) {
        modalStatus.className = 'px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold';
        modalStatus.textContent = message || 'متصل بنجاح! البيانات تُقرأ وتُحفظ مباشرة في Supabase.';
      }
    } else {
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-amber-500 inline-block';
      if (label) label.textContent = 'محاكاة';
      if (banner) banner.innerHTML = '<strong>أسعار الخطوط الرسمية مرجعية من محطة لواج قابس.</strong> التتبع محلي مع ربط خرائط Google حتى تربط Supabase.';
      if (modalStatus) {
        modalStatus.className = 'px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold';
        modalStatus.textContent = message || 'الوضع الحالي: محاكاة محلية. الصق بيانات مشروع Supabase لتفعيل الحجز المباشر.';
      }
    }
  }

  function mapDbBooking(row) {
    return {
      id: row.id,
      type: row.booking_type,
      code: row.booking_code,
      title: row.title,
      tierName: row.tier_name || '',
      from: row.origin,
      to: row.destination,
      fromCoords: (row.origin_lat && row.origin_lng) ? [Number(row.origin_lat), Number(row.origin_lng)] : null,
      toCoords: (row.dest_lat && row.dest_lng) ? [Number(row.dest_lat), Number(row.dest_lng)] : null,
      seatsLabel: row.seats_label || '',
      when: row.departure_label || '',
      payment: row.payment_method || 'كاش',
      total: Number(row.total_tnd || 0),
      status: row.status === 'cancelled' ? 'cancelled' : 'active',
      fromSupabase: true,
    };
  }

  async function syncFromSupabase() {
    if (!sbClient) return false;
    try {
      const [routesRes, tripsRes, bookingsRes] = await Promise.all([
        sbClient.from('routes').select('*').eq('active', true),
        sbClient.from('louage_trips').select('*').in('status', ['boarding', 'full']),
        sbClient.from('bookings').select('*').eq('client_device_id', CLIENT_DEVICE_ID).order('created_at', { ascending: false }),
      ]);
      if (routesRes.error) throw routesRes.error;
      if (tripsRes.error) throw tripsRes.error;
      if (bookingsRes.error) throw bookingsRes.error;

      if (Array.isArray(routesRes.data) && routesRes.data.length > 0 && window.TAWSILA_DATA) {
        const tripMap = {};
        (tripsRes.data || []).forEach(t => {
          if (!tripMap[t.route_id] || t.status === 'boarding') tripMap[t.route_id] = t;
        });
        window.TAWSILA_DATA.LOUAGE_ROUTES.length = 0;
        routesRes.data.forEach(r => {
          const t = tripMap[r.id];
          window.TAWSILA_DATA.LOUAGE_ROUTES.push({
            id: r.id,
            dest: r.destination,
            region: r.region,
            price: Number(r.price_tnd),
            duration: r.duration_label,
            occupied: t && Array.isArray(t.occupied_seats) ? t.occupied_seats : [],
            carsWaiting: t ? Number(t.cars_waiting || 0) : 0,
            note: r.note || '',
          });
        });
      }

      if (Array.isArray(bookingsRes.data)) {
        const remote = bookingsRes.data.map(mapDbBooking);
        const localOnly = loadBookings().filter(b => !b.fromSupabase && b.status === 'active');
        const remoteIds = new Set(remote.map(b => b.id));
        const merged = [...remote, ...localOnly.filter(b => !remoteIds.has(b.id))];
        saveBookings(merged);
      }

      sbConnected = true;
      updateSupabaseStatusUI();
      if (onDataSyncedCallback) onDataSyncedCallback();
      return true;
    } catch (err) {
      sbConnected = false;
      updateSupabaseStatusUI('تعذّر الاتصال بـ Supabase: تأكد من URL وAnon Key وتشغيل supabase_schema.sql.');
      return false;
    }
  }

  function subscribeRealtime() {
    if (!sbClient || typeof sbClient.channel !== 'function') return;
    try {
      if (sbRealtimeChannel) sbClient.removeChannel(sbRealtimeChannel);
      sbRealtimeChannel = sbClient
        .channel('tawsila-live-' + activePageName)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'louage_trips' }, () => syncFromSupabase())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings', filter: 'client_device_id=eq.' + CLIENT_DEVICE_ID }, () => syncFromSupabase())
        .subscribe();
    } catch (e) {}
  }

  async function connectSupabase(url, anonKey, silent) {
    if (typeof window.supabase === 'undefined' || !window.supabase.createClient) {
      updateSupabaseStatusUI('مكتبة Supabase لم تُحمّل بعد.');
      return false;
    }
    try {
      sbClient = window.supabase.createClient(url.trim(), anonKey.trim());
      const ok = await syncFromSupabase();
      if (ok) {
        saveSbConfig({ url: url.trim(), anonKey: anonKey.trim() });
        subscribeRealtime();
        if (!silent) showToast('تم الاتصال بقاعدة بيانات Supabase بنجاح!', 'success');
      } else {
        sbClient = null;
      }
      return ok;
    } catch (err) {
      sbClient = null;
      sbConnected = false;
      updateSupabaseStatusUI('بيانات الاتصال غير صالحة.');
      return false;
    }
  }

  function openTicketModal(booking) {
    currentTicketCode = booking.code;
    const isLouage = booking.type === 'louage';
    const mapsHref = booking.fromCoords && booking.toCoords
      ? buildMapsDirectionsUrl(booking.fromCoords, booking.toCoords)
      : buildMapsSearchUrl(`${booking.from} إلى ${booking.to}`);
    const body = document.getElementById('ticketModalBody');
    body.innerHTML = `
      <span class="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold ${isLouage ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}">
        ${isLouage ? 'تذكرة لواج رقمية' : 'تذكرة تاكسي فردي'}
      </span>
      <h3 class="text-lg font-extrabold text-slate-900">${escapeHtml(booking.title)}</h3>
      <p class="font-mono text-sm font-bold text-slate-600 bg-slate-100 py-1 px-3 rounded-lg inline-block">${escapeHtml(booking.code)}</p>
      ${generateQrSvg(booking.code + booking.id)}
      <div class="text-right bg-slate-50 rounded-2xl p-3.5 text-xs space-y-1.5 border border-slate-200">
        <div class="flex justify-between gap-2"><span class="text-slate-500">المسار:</span><span class="font-bold text-slate-900 text-left">${escapeHtml(booking.from)} ← ${escapeHtml(booking.to)}</span></div>
        <div class="flex justify-between gap-2"><span class="text-slate-500">الوقت:</span><span class="font-bold text-slate-900">${escapeHtml(booking.when)}</span></div>
        ${isLouage ? `<div class="flex justify-between gap-2"><span class="text-slate-500">المقاعد:</span><span class="font-bold text-slate-900">${escapeHtml(booking.seatsLabel)}</span></div>` : `<div class="flex justify-between gap-2"><span class="text-slate-500">الفئة:</span><span class="font-bold text-slate-900">${escapeHtml(booking.tierName || 'عادي')}</span></div>`}
        <div class="flex justify-between gap-2"><span class="text-slate-500">الدفع:</span><span class="font-bold text-slate-900">${escapeHtml(booking.payment)}</span></div>
        <div class="flex justify-between gap-2 pt-1.5 border-t border-slate-200"><span class="text-slate-500 font-bold">المبلغ:</span><span class="font-extrabold text-base ${isLouage ? 'text-red-700' : 'text-amber-700'}">${fmtDT(booking.total)}</span></div>
      </div>
      <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold border border-emerald-200">
        فتح الموقع في خرائط Google
      </a>
    `;
    document.getElementById('ticketModal').classList.remove('hidden');
  }

  function initPage(pageName, onSync) {
    activePageName = pageName;
    onDataSyncedCallback = typeof onSync === 'function' ? onSync : null;
    injectShell(pageName);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    updateBadge();
    const saved = loadSbConfig();
    if (saved) {
      connectSupabase(saved.url, saved.anonKey, true);
    } else {
      updateSupabaseStatusUI();
    }
  }

  return {
    initPage,
    CLIENT_DEVICE_ID,
    loadBookings,
    saveBookings,
    updateBadge,
    fmtDT,
    genCode,
    escapeHtml,
    showToast,
    openTicketModal,
    mapDbBooking,
    syncFromSupabase,
    loadGoogleMapsApi,
    buildMapsSearchUrl,
    buildMapsDirectionsUrl,
    isSupabaseConnected: () => sbConnected && Boolean(sbClient),
    getSupabaseClient: () => sbClient,
  };
})();
