(() => {
  const STORAGE_KEY = 'khatabook_diye_liye_v1';

  const I18N = {
    hi: {
      tagline: 'सरल डिजिटल खाता — उधार और जमा का पूरा हिसाब',
      backup: '💾 बैकअप / रीस्टोर',
      quickTxBtn: '+ पैसे जोड़ें',
      addPartyBtn: '+ नई पार्टी',
      totalDiye: 'कुल दिए (Diye / You Gave)',
      totalDiyeHint: 'कुल उधार / भुगतान दिया गया',
      totalLiye: 'कुल लिए (Liye / You Got)',
      totalLiyeHint: 'कुल जमा / वापस मिला',
      totalUdhar: 'कुल उधार (Total Udhar)',
      netBalance: 'कुल हिसाब (Net Balance)',
      welcomeTitle: 'अपना खाता शुरू करें',
      welcomeDesc: 'बाएँ तरफ़ से किसी पार्टी को चुनें या "+ नई पार्टी" बटन दबाकर नया खाता जोड़ें। आप हर लेन-देन में दिए (Diye) और लिए (Liye) आसानी से दर्ज कर सकते हैं।',
      filterAll: 'सभी',
      filterLena: 'लेना है',
      filterDena: 'देना है',
      filterSettled: 'बराबर',
      filterReminder: '🔔 रिमाइंडर',
      partyGave: 'दिए (You Gave)',
      partyGot: 'लिए (You Got)',
      btnDiye: 'दिए (You Gave)',
      btnDiyeSub: 'उधार दिया / पैसे दिए',
      btnLiye: 'लिए (You Got)',
      btnLiyeSub: 'पैसे मिले / जमा लिया',
      colDate: 'तारीख़ और विवरण',
      colGave: 'दिए (Diye)',
      colGot: 'लिए (Liye)',
      colBal: 'बैलेंस',
      noTx: 'अभी कोई लेन-देन दर्ज नहीं है। ऊपर दिए गए "दिए" या "लिए" बटन से पहला एंट्री जोड़ें।'
    },
    en: {
      tagline: 'Simple Digital Ledger — Track Diye (Gave) & Liye (Got)',
      backup: '💾 Backup / Restore',
      quickTxBtn: '+ Add Money',
      addPartyBtn: '+ New Party',
      totalDiye: 'Total Diye (You Gave)',
      totalDiyeHint: 'Total credit / amount given',
      totalLiye: 'Total Liye (You Got)',
      totalLiyeHint: 'Total payment / amount received',
      totalUdhar: 'Total Udhar (Receivable)',
      netBalance: 'Net Balance',
      welcomeTitle: 'Start Your Khata Book',
      welcomeDesc: 'Select a party from the left or click "+ New Party" to add a new account. Easily record every Diye (Gave) and Liye (Got) entry.',
      filterAll: 'All',
      filterLena: 'To Get',
      filterDena: 'To Give',
      filterSettled: 'Settled',
      filterReminder: '🔔 Reminders',
      partyGave: 'Diye (You Gave)',
      partyGot: 'Liye (You Got)',
      btnDiye: 'Diye (You Gave)',
      btnDiyeSub: 'Credit given / Paid out',
      btnLiye: 'Liye (You Got)',
      btnLiyeSub: 'Payment received / Got',
      colDate: 'Date & Note',
      colGave: 'Diye (Gave)',
      colGot: 'Liye (Got)',
      colBal: 'Balance',
      noTx: 'No transactions yet. Click "Diye" or "Liye" above to add the first entry.'
    }
  };

  // Application State
  let state = {
    lang: 'hi',
    parties: [],
    transactions: [],
    activePartyId: null,
    partyFilter: 'all',
    partySearch: '',
    txSearch: '',
    txTypeFilter: 'all'
  };

  // DOM Elements
  const el = (id) => document.getElementById(id);

  // Utilities
  const uid = () => `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const formatINR = (num) => {
    const abs = Math.abs(Number(num) || 0);
    return '₹' + abs.toLocaleString('en-IN', {
      minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2
    });
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const escapeHtml = (str) => {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  let toastTimer = null;
  const showToast = (msg) => {
    const t = el('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
  };

  // Persistence
  const saveState = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        lang: state.lang,
        parties: state.parties,
        transactions: state.transactions,
        activePartyId: state.activePartyId
      }));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  };

  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.parties)) state.parties = parsed.parties;
      if (Array.isArray(parsed.transactions)) state.transactions = parsed.transactions;
      if (parsed.lang === 'en' || parsed.lang === 'hi') state.lang = parsed.lang;
      if (parsed.activePartyId && state.parties.some((p) => p.id === parsed.activePartyId)) {
        state.activePartyId = parsed.activePartyId;
      }
    } catch (e) {
      console.error('Failed to load state:', e);
    }
  };

  // Calculations
  // Convention: Diye (gave) = +amount (they owe you), Liye (got) = -amount
  const getPartyStats = (partyId) => {
    let gave = 0;
    let got = 0;
    let lastDate = '';
    for (const tx of state.transactions) {
      if (tx.partyId !== partyId) continue;
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'gave') gave += amt;
      else got += amt;
      if (!lastDate || tx.date > lastDate) lastDate = tx.date;
    }
    return { gave, got, net: gave - got, lastDate };
  };

  const getGlobalStats = () => {
    let gave = 0;
    let got = 0;
    for (const tx of state.transactions) {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'gave') gave += amt;
      else got += amt;
    }
    let totalUdhar = 0;
    let udharCount = 0;
    let totalPayable = 0;
    for (const party of state.parties) {
      const { net } = getPartyStats(party.id);
      if (net > 0.005) {
        totalUdhar += net;
        udharCount += 1;
      } else if (net < -0.005) {
        totalPayable += Math.abs(net);
      }
    }
    return { gave, got, net: gave - got, totalUdhar, udharCount, totalPayable };
  };

  // Language
  const applyLanguage = () => {
    const dict = I18N[state.lang] || I18N.hi;
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (dict[key]) node.textContent = dict[key];
    });
    el('lang-label').textContent = state.lang === 'hi' ? 'Hinglish / हिंदी' : 'English';
  };

  // Render Global Summary
  const renderGlobalSummary = () => {
    const { gave, got, net, totalUdhar, udharCount, totalPayable } = getGlobalStats();
    el('global-total-gave').textContent = formatINR(gave);
    el('global-total-got').textContent = formatINR(got);
    el('global-total-udhar').textContent = formatINR(totalUdhar);

    const udharHint = el('global-udhar-hint');
    if (udharCount > 0) {
      const base = state.lang === 'hi'
        ? `${udharCount} पार्टी से लेना बाकी`
        : `To collect from ${udharCount} ${udharCount === 1 ? 'party' : 'parties'}`;
      udharHint.textContent = totalPayable > 0.005
        ? `${base} • ${state.lang === 'hi' ? 'देना बाकी' : 'To give'}: ${formatINR(totalPayable)}`
        : base;
    } else if (totalPayable > 0.005) {
      udharHint.textContent = state.lang === 'hi'
        ? `कोई उधार लेना नहीं • देना बाकी: ${formatINR(totalPayable)}`
        : `Nothing to collect • To give: ${formatINR(totalPayable)}`;
    } else {
      udharHint.textContent = state.lang === 'hi'
        ? 'कोई उधार बाकी नहीं है'
        : 'No pending udhar to collect';
    }

    el('global-net-value').textContent = formatINR(net);

    const netCard = el('global-net-card');
    const netHint = el('global-net-hint');
    netCard.classList.remove('is-lena', 'is-dena');

    if (net > 0.005) {
      netCard.classList.add('is-lena');
      netHint.textContent = state.lang === 'hi'
        ? 'आपको कुल इतने पैसे लेने हैं (You will get)'
        : 'Overall amount you will get';
    } else if (net < -0.005) {
      netCard.classList.add('is-dena');
      netHint.textContent = state.lang === 'hi'
        ? 'आपको कुल इतने पैसे देने हैं (You will give)'
        : 'Overall amount you will give';
    } else {
      netHint.textContent = state.lang === 'hi'
        ? 'सब हिसाब बराबर है (All settled)'
        : 'All accounts are settled';
    }
  };

  // Reminder Helper
  const getReminderStatus = (party) => {
    const date = (party && party.reminderDate) || '';
    if (!date) return { status: 'none', date: '' };
    const today = todayISO();
    if (date < today) return { status: 'overdue', date };
    if (date === today) return { status: 'today', date };
    return { status: 'upcoming', date };
  };

  const renderReminderBanner = () => {
    const bannerEl = el('reminder-banner');
    const dueParties = state.parties
      .map((p) => ({ party: p, reminder: getReminderStatus(p), stats: getPartyStats(p.id) }))
      .filter((item) => item.reminder.status === 'today' || item.reminder.status === 'overdue');

    if (dueParties.length === 0) {
      bannerEl.classList.add('hidden');
      bannerEl.innerHTML = '';
      return;
    }

    const titleText = state.lang === 'hi'
      ? `🔔 आज के रिमाइंडर (${dueParties.length})`
      : `🔔 Due Reminders (${dueParties.length})`;

    const chipsHtml = dueParties.map(({ party, reminder, stats }) => {
      const isOverdue = reminder.status === 'overdue';
      const label = isOverdue
        ? `${party.name} (${formatDate(reminder.date)})`
        : `${party.name} • ${state.lang === 'hi' ? 'आज' : 'Today'}`;
      const amtTag = Math.abs(stats.net) > 0.005 ? ` (${formatINR(stats.net)})` : '';
      return `<button type="button" class="reminder-chip ${isOverdue ? 'is-overdue' : ''}" data-reminder-party="${escapeHtml(party.id)}">${isOverdue ? '⚠️' : '🔔'} ${escapeHtml(label + amtTag)}</button>`;
    }).join('');

    bannerEl.innerHTML = `
      <div class="reminder-banner-title">${titleText}</div>
      <div class="reminder-chips">${chipsHtml}</div>
    `;
    bannerEl.classList.remove('hidden');
  };

  // Render Parties Sidebar
  const renderParties = () => {
    const listEl = el('party-list');
    const q = state.partySearch.trim().toLowerCase();

    const enriched = state.parties.map((p) => ({
      ...p,
      stats: getPartyStats(p.id),
      reminder: getReminderStatus(p)
    }));

    const filtered = enriched.filter((p) => {
      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchPhone = (p.phone || '').toLowerCase().includes(q);
        const matchAddr = (p.address || '').toLowerCase().includes(q);
        const matchNote = (p.note || '').toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchAddr && !matchNote) return false;
      }
      if (state.partyFilter === 'lena') return p.stats.net > 0.005;
      if (state.partyFilter === 'dena') return p.stats.net < -0.005;
      if (state.partyFilter === 'settled') return Math.abs(p.stats.net) <= 0.005;
      if (state.partyFilter === 'reminder') return p.reminder.status !== 'none';
      return true;
    });

    // Sort due/overdue reminders first, then latest activity or name
    const reminderRank = { overdue: 0, today: 1, upcoming: 2, none: 3 };
    filtered.sort((a, b) => {
      const ra = reminderRank[a.reminder.status];
      const rb = reminderRank[b.reminder.status];
      if (ra !== rb && (ra <= 1 || rb <= 1 || state.partyFilter === 'reminder')) {
        return ra - rb;
      }
      if (b.stats.lastDate !== a.stats.lastDate) {
        return (b.stats.lastDate || '').localeCompare(a.stats.lastDate || '');
      }
      return a.name.localeCompare(b.name);
    });

    // Auto-select best matching party when searching so its full data shows immediately
    if (q && filtered.length > 0) {
      const exactMatch = filtered.find((p) => p.name.trim().toLowerCase() === q);
      const prefixMatch = filtered.find((p) => p.name.trim().toLowerCase().startsWith(q));
      const bestMatch = exactMatch || prefixMatch || filtered[0];
      const activeInFiltered = filtered.some((p) => p.id === state.activePartyId);
      if (!activeInFiltered || (exactMatch && state.activePartyId !== exactMatch.id)) {
        state.activePartyId = bestMatch.id;
      }
    }

    el('party-count').textContent = state.parties.length;

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="tx-empty">${
        state.parties.length === 0
          ? (state.lang === 'hi' ? 'कोई पार्टी नहीं जुड़ी है।' : 'No parties added yet.')
          : (state.lang === 'hi' ? 'खोज से कोई पार्टी नहीं मिली।' : 'No matching parties found.')
      }</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((p) => {
      const isActive = p.id === state.activePartyId;
      const initials = (p.name || '?').trim().charAt(0).toUpperCase();
      const net = p.stats.net;
      let balClass = 'text-muted';
      let balLabel = state.lang === 'hi' ? 'बराबर' : 'Settled';
      if (net > 0.005) {
        balClass = 'text-green';
        balLabel = state.lang === 'hi' ? 'लेना है' : 'To Get';
      } else if (net < -0.005) {
        balClass = 'text-red';
        balLabel = state.lang === 'hi' ? 'देना है' : 'To Give';
      }

      const subText = p.address
        ? `📍 ${p.address}`
        : (p.stats.lastDate
          ? formatDate(p.stats.lastDate)
          : (p.phone || (state.lang === 'hi' ? 'नया खाता' : 'New account')));

      const rem = p.reminder;
      let remItemClass = '';
      let remBadgeHtml = '';
      if (rem.status === 'today') {
        remItemClass = 'reminder-due';
        remBadgeHtml = `<span class="reminder-badge is-due">🔔 ${state.lang === 'hi' ? 'आज रिमाइंडर' : 'Due Today'}</span>`;
      } else if (rem.status === 'overdue') {
        remItemClass = 'reminder-overdue';
        remBadgeHtml = `<span class="reminder-badge is-overdue">⚠️ ${formatDate(rem.date)}</span>`;
      } else if (rem.status === 'upcoming') {
        remBadgeHtml = `<span class="reminder-badge is-upcoming">🔔 ${formatDate(rem.date)}</span>`;
      }

      return `
        <div class="party-item ${isActive ? 'active' : ''} ${remItemClass}" data-party-id="${escapeHtml(p.id)}">
          <div class="party-item-left">
            <div class="avatar">${escapeHtml(initials)}</div>
            <div class="party-item-info">
              <div class="party-item-name">${escapeHtml(p.name)} ${remBadgeHtml}</div>
              <div class="party-item-sub">${escapeHtml(subText)}</div>
            </div>
          </div>
          <div class="party-item-bal">
            <div class="bal-amt ${balClass}">${formatINR(net)}</div>
            <div class="bal-tag ${balClass}">${balLabel}</div>
          </div>
        </div>
      `;
    }).join('');
  };

  // Render Active Party Ledger
  const renderLedger = () => {
    const emptyEl = el('empty-workspace');
    const viewEl = el('ledger-view');
    const party = state.parties.find((p) => p.id === state.activePartyId);

    if (!party) {
      emptyEl.classList.remove('hidden');
      viewEl.classList.add('hidden');
      document.body.classList.remove('mobile-ledger-open');
      return;
    }

    emptyEl.classList.add('hidden');
    viewEl.classList.remove('hidden');

    const stats = getPartyStats(party.id);
    el('active-party-avatar').textContent = (party.name || '?').trim().charAt(0).toUpperCase();
    el('active-party-name').textContent = party.name;
    el('active-party-phone').textContent = party.phone ? `📞 ${party.phone}` : '📞 फ़ोन नंबर नहीं';

    const addrEl = el('active-party-address');
    if (party.address) {
      addrEl.textContent = `📍 ${party.address}`;
      addrEl.classList.remove('hidden');
    } else {
      addrEl.classList.add('hidden');
    }

    const noteBadge = el('active-party-note');
    if (party.note) {
      noteBadge.textContent = party.note;
      noteBadge.classList.remove('hidden');
    } else {
      noteBadge.classList.add('hidden');
    }

    const remBadge = el('active-party-reminder');
    const rem = getReminderStatus(party);
    remBadge.classList.remove('is-due', 'is-overdue', 'is-upcoming', 'hidden');
    if (rem.status === 'today') {
      remBadge.textContent = state.lang === 'hi' ? `🔔 आज रिमाइंडर (${formatDate(rem.date)})` : `🔔 Due Today (${formatDate(rem.date)})`;
      remBadge.classList.add('is-due');
    } else if (rem.status === 'overdue') {
      remBadge.textContent = state.lang === 'hi' ? `⚠️ बकाया रिमाइंडर (${formatDate(rem.date)})` : `⚠️ Overdue (${formatDate(rem.date)})`;
      remBadge.classList.add('is-overdue');
    } else if (rem.status === 'upcoming') {
      remBadge.textContent = `🔔 ${formatDate(rem.date)}`;
      remBadge.classList.add('is-upcoming');
    } else {
      remBadge.classList.add('hidden');
    }

    // WhatsApp Reminder Link
    const waBtn = el('btn-whatsapp');
    const digits = (party.phone || '').replace(/\D/g, '');
    if (digits.length >= 10 && Math.abs(stats.net) > 0.005) {
      const phoneWithCode = digits.length === 10 ? `91${digits}` : digits;
      const msg = stats.net > 0
        ? `नमस्ते ${party.name} जी, KhataBook के अनुसार आपका कुल बकाया ${formatINR(stats.net)} लेना है। कृपया समय पर भुगतान करें। धन्यवाद!`
        : `नमस्ते ${party.name} जी, KhataBook के अनुसार मुझे आपको ${formatINR(stats.net)} देना है। धन्यवाद!`;
      waBtn.href = `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(msg)}`;
      waBtn.classList.remove('hidden');
    } else {
      waBtn.classList.add('hidden');
    }

    // Party balance strip
    el('party-total-gave').textContent = formatINR(stats.gave);
    el('party-total-got').textContent = formatINR(stats.got);

    const netValEl = el('party-net-value');
    const netLblEl = el('party-net-label');
    netValEl.textContent = formatINR(stats.net);
    netValEl.classList.remove('text-green', 'text-red', 'text-muted');

    if (stats.net > 0.005) {
      netValEl.classList.add('text-green');
      netLblEl.textContent = state.lang === 'hi' ? 'लेना है (You will get)' : 'You will get';
    } else if (stats.net < -0.005) {
      netValEl.classList.add('text-red');
      netLblEl.textContent = state.lang === 'hi' ? 'देना है (You will give)' : 'You will give';
    } else {
      netValEl.classList.add('text-muted');
      netLblEl.textContent = state.lang === 'hi' ? 'हिसाब बराबर' : 'Settled';
    }

    // Compute running balance chronologically (oldest -> newest)
    const partyTxChrono = state.transactions
      .filter((t) => t.partyId === party.id)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.createdAt || 0) - (b.createdAt || 0);
      });

    let running = 0;
    const withBalance = partyTxChrono.map((tx) => {
      const amt = Number(tx.amount) || 0;
      running += tx.type === 'gave' ? amt : -amt;
      return { ...tx, runningBalance: running };
    });

    // Apply search & type filters, then show newest first
    const txQ = state.txSearch.trim().toLowerCase();
    const displayList = withBalance
      .filter((tx) => {
        if (state.txTypeFilter !== 'all' && tx.type !== state.txTypeFilter) return false;
        if (txQ && !(tx.note || '').toLowerCase().includes(txQ)) return false;
        return true;
      })
      .reverse();

    el('tx-count').textContent = displayList.length;
    const tbody = el('tx-tbody');
    const txEmpty = el('tx-empty');

    if (displayList.length === 0) {
      tbody.innerHTML = '';
      txEmpty.classList.remove('hidden');
      return;
    }

    txEmpty.classList.add('hidden');
    tbody.innerHTML = displayList.map((tx) => {
      const bal = tx.runningBalance;
      let balClass = 'bal-zero';
      let balText = '₹0';
      if (bal > 0.005) {
        balClass = 'bal-lena';
        balText = `${formatINR(bal)} ${state.lang === 'hi' ? 'लेना' : 'Get'}`;
      } else if (bal < -0.005) {
        balClass = 'bal-dena';
        balText = `${formatINR(bal)} ${state.lang === 'hi' ? 'देना' : 'Give'}`;
      }

      return `
        <tr>
          <td>
            <div class="tx-note-text">${escapeHtml(tx.note || (tx.type === 'gave' ? 'दिए (Diye)' : 'लिए (Liye)'))}</div>
            <div class="tx-date">${escapeHtml(formatDate(tx.date))}</div>
          </td>
          <td class="num tx-amount-gave">${tx.type === 'gave' ? formatINR(tx.amount) : '—'}</td>
          <td class="num tx-amount-got">${tx.type === 'got' ? formatINR(tx.amount) : '—'}</td>
          <td class="num"><span class="tx-bal-pill ${balClass}">${balText}</span></td>
          <td class="actions-col">
            <button class="icon-btn" data-edit-tx="${escapeHtml(tx.id)}" title="Edit">✏️</button>
            <button class="icon-btn" data-del-tx="${escapeHtml(tx.id)}" title="Delete">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  };

  const renderAll = () => {
    applyLanguage();
    renderGlobalSummary();
    renderReminderBanner();
    renderParties();
    renderLedger();
  };

  // Modals
  const openModal = (id) => el(id).classList.remove('hidden');
  const closeModal = (id) => el(id).classList.add('hidden');

  const setPartyOpeningType = (type) => {
    el('party-opening-type').value = type;
    document.querySelectorAll('#party-opening-switch .switch-btn').forEach((btn) => {
      btn.classList.remove('active-gave', 'active-got');
      if (btn.dataset.openingType === type) {
        btn.classList.add(type === 'gave' ? 'active-gave' : 'active-got');
      }
    });
  };

  const openPartyModal = (party = null, focusReminder = false) => {
    el('party-id').value = party ? party.id : '';
    el('party-name').value = party ? party.name : '';
    el('party-phone').value = party ? (party.phone || '') : '';
    el('party-address').value = party ? (party.address || '') : '';
    el('party-note').value = party ? (party.note || '') : '';
    el('party-reminder-date').value = party ? (party.reminderDate || '') : '';
    el('party-opening-amount').value = '';
    el('party-opening-note').value = '';
    setPartyOpeningType('gave');
    el('party-opening-group').classList.toggle('hidden', Boolean(party));
    el('modal-party-title').textContent = party
      ? (state.lang === 'hi' ? 'पार्टी संपादित करें' : 'Edit Party')
      : (state.lang === 'hi' ? 'नई पार्टी जोड़ें' : 'Add New Party');
    openModal('modal-party');
    setTimeout(() => el(focusReminder ? 'party-reminder-date' : 'party-name').focus(), 40);
  };

  const setTxModalType = (type) => {
    el('tx-type').value = type;
    document.querySelectorAll('#tx-type-switch .switch-btn').forEach((btn) => {
      btn.classList.remove('active-gave', 'active-got');
      if (btn.dataset.txType === type) {
        btn.classList.add(type === 'gave' ? 'active-gave' : 'active-got');
      }
    });
  };

  const openTxModal = (type = 'gave', tx = null) => {
    if (state.parties.length === 0) {
      showToast(state.lang === 'hi' ? 'पहले एक पार्टी जोड़ें' : 'Please add a party first');
      openPartyModal();
      return;
    }
    const selectEl = el('tx-party-select');
    const selectedPartyId = tx ? tx.partyId : (state.activePartyId || state.parties[0].id);
    selectEl.innerHTML = state.parties.map((p) => {
      const selected = p.id === selectedPartyId ? 'selected' : '';
      return `<option value="${escapeHtml(p.id)}" ${selected}>${escapeHtml(p.name)}</option>`;
    }).join('');
    el('tx-id').value = tx ? tx.id : '';
    setTxModalType(tx ? tx.type : type);
    el('tx-amount').value = tx ? tx.amount : '';
    el('tx-date').value = tx ? tx.date : todayISO();
    el('tx-note').value = tx ? (tx.note || '') : '';
    el('modal-tx-title').textContent = tx
      ? (state.lang === 'hi' ? 'लेन-देन बदलें' : 'Edit Transaction')
      : (state.lang === 'hi' ? 'नया लेन-देन जोड़ें' : 'Add Transaction');
    openModal('modal-tx');
    setTimeout(() => el('tx-amount').focus(), 40);
  };

  // CSV Export
  const exportActivePartyCSV = () => {
    const party = state.parties.find((p) => p.id === state.activePartyId);
    if (!party) return;

    const rows = state.transactions
      .filter((t) => t.partyId === party.id)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));

    let running = 0;
    const csvLines = [['Date', 'Note', 'Diye (Gave)', 'Liye (Got)', 'Running Balance']];
    for (const tx of rows) {
      const amt = Number(tx.amount) || 0;
      running += tx.type === 'gave' ? amt : -amt;
      const safeNote = `"${String(tx.note || '').replace(/"/g, '""')}"`;
      csvLines.push([
        tx.date,
        safeNote,
        tx.type === 'gave' ? amt : 0,
        tx.type === 'got' ? amt : 0,
        running
      ]);
    }

    const blob = new Blob([csvLines.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${party.name.replace(/\s+/g, '_')}_KhataBook.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV फ़ाइल डाउनलोड हो गई');
  };

  // Demo Data
  const loadDemoData = () => {
    const p1 = uid();
    const p2 = uid();
    const p3 = uid();
    const today = todayISO();

    state.parties = [
      { id: p1, name: 'रमेश किराना स्टोर', phone: '9876543210', address: 'मेन मार्केट, दुकान नं. 4', note: 'नियमित ग्राहक' },
      { id: p2, name: 'सुरेश शर्मा', phone: '9811223344', address: 'गाँधी नगर, गली नं. 2', note: 'थोक ग्राहक' },
      { id: p3, name: 'अमित इलेक्ट्रॉनिक्स', phone: '9988776655', address: 'स्टेशन रोड', note: 'सप्लायर' }
    ];

    state.transactions = [
      { id: uid(), partyId: p1, type: 'gave', amount: 2500, date: today, note: 'चीनी और तेल का सामान दिया', createdAt: 1 },
      { id: uid(), partyId: p1, type: 'got', amount: 1000, date: today, note: 'नकद जमा मिला', createdAt: 2 },
      { id: uid(), partyId: p2, type: 'gave', amount: 5000, date: today, note: 'उधार नकद दिए', createdAt: 3 },
      { id: uid(), partyId: p2, type: 'got', amount: 5000, date: today, note: 'UPI से पूरा हिसाब बराबर', createdAt: 4 },
      { id: uid(), partyId: p3, type: 'got', amount: 3200, date: today, note: 'सामान उधार लिया', createdAt: 5 },
      { id: uid(), partyId: p3, type: 'gave', amount: 1200, date: today, note: 'एडवांस पेमेंट दिया', createdAt: 6 }
    ];

    state.activePartyId = p1;
    saveState();
    renderAll();
    showToast('डेमो डेटा लोड हो गया!');
  };

  // Event Listeners
  const bindEvents = () => {
    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close')));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.add('hidden');
      });
    });

    // Language toggle
    el('btn-lang').addEventListener('click', () => {
      state.lang = state.lang === 'hi' ? 'en' : 'hi';
      saveState();
      renderAll();
    });

    // Add Party & Quick Money triggers
    el('btn-quick-tx').addEventListener('click', () => openTxModal('gave'));
    el('btn-add-party').addEventListener('click', () => openPartyModal());
    el('btn-add-party-top').addEventListener('click', () => openPartyModal());
    el('btn-empty-add').addEventListener('click', () => openPartyModal());
    el('btn-load-demo').addEventListener('click', loadDemoData);

    document.querySelectorAll('#party-opening-switch .switch-btn').forEach((btn) => {
      btn.addEventListener('click', () => setPartyOpeningType(btn.dataset.openingType));
    });

    // Save Party
    el('form-party').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = el('party-id').value;
      const name = el('party-name').value.trim();
      const phone = el('party-phone').value.trim();
      const address = el('party-address').value.trim();
      const note = el('party-note').value.trim();
      const reminderDate = el('party-reminder-date').value || '';
      if (!name) return;

      if (id) {
        const idx = state.parties.findIndex((p) => p.id === id);
        if (idx !== -1) {
          state.parties[idx] = { ...state.parties[idx], name, phone, address, note, reminderDate };
          showToast('पार्टी अपडेट हो गई');
        }
      } else {
        const newParty = { id: uid(), name, phone, address, note, reminderDate };
        state.parties.push(newParty);
        state.activePartyId = newParty.id;
        const openingAmount = parseFloat(el('party-opening-amount').value);
        if (openingAmount > 0) {
          const openingType = el('party-opening-type').value === 'got' ? 'got' : 'gave';
          const openingNote = el('party-opening-note').value.trim();
          state.transactions.push({
            id: uid(),
            partyId: newParty.id,
            type: openingType,
            amount: openingAmount,
            date: todayISO(),
            note: openingNote || (openingType === 'gave' ? 'शुरुआती दिए (Opening)' : 'शुरुआती लिए (Opening)'),
            createdAt: Date.now()
          });
        }
        document.body.classList.add('mobile-ledger-open');
        showToast(openingAmount > 0 ? 'नई पार्टी और पैसे दर्ज हो गए' : 'नई पार्टी जुड़ गई');
      }

      saveState();
      closeModal('modal-party');
      renderAll();
    });

    // Edit, Reminder & Delete Party
    el('btn-edit-party').addEventListener('click', () => {
      const party = state.parties.find((p) => p.id === state.activePartyId);
      if (party) openPartyModal(party);
    });

    el('btn-set-reminder').addEventListener('click', () => {
      const party = state.parties.find((p) => p.id === state.activePartyId);
      if (party) openPartyModal(party, true);
    });

    el('reminder-banner').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-reminder-party]');
      if (!chip) return;
      state.activePartyId = chip.getAttribute('data-reminder-party');
      document.body.classList.add('mobile-ledger-open');
      saveState();
      renderParties();
      renderLedger();
    });

    el('btn-delete-party').addEventListener('click', () => {
      const party = state.parties.find((p) => p.id === state.activePartyId);
      if (!party) return;
      if (!confirm(`क्या आप "${party.name}" और उसके सभी लेन-देन हटाना चाहते हैं?`)) return;
      state.parties = state.parties.filter((p) => p.id !== party.id);
      state.transactions = state.transactions.filter((t) => t.partyId !== party.id);
      state.activePartyId = state.parties[0]?.id || null;
      saveState();
      renderAll();
      showToast('पार्टी हटा दी गई');
    });

    // Select Party from list
    el('party-list').addEventListener('click', (e) => {
      const item = e.target.closest('.party-item');
      if (!item) return;
      state.activePartyId = item.getAttribute('data-party-id');
      document.body.classList.add('mobile-ledger-open');
      saveState();
      renderParties();
      renderLedger();
    });

    el('btn-back-mobile').addEventListener('click', () => {
      document.body.classList.remove('mobile-ledger-open');
    });

    // Party search & filter
    el('party-search').addEventListener('input', (e) => {
      state.partySearch = e.target.value;
      el('clear-search').classList.toggle('hidden', !state.partySearch);
      renderParties();
      if (state.partySearch.trim()) {
        renderLedger();
      }
    });

    el('party-search').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const firstMatch = el('party-list').querySelector('.party-item');
      if (!firstMatch) return;
      e.preventDefault();
      state.activePartyId = firstMatch.getAttribute('data-party-id');
      document.body.classList.add('mobile-ledger-open');
      saveState();
      renderParties();
      renderLedger();
    });

    el('clear-search').addEventListener('click', () => {
      state.partySearch = '';
      el('party-search').value = '';
      el('clear-search').classList.add('hidden');
      renderParties();
    });

    document.querySelectorAll('.filter-pills .pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.filter-pills .pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state.partyFilter = pill.getAttribute('data-filter');
        renderParties();
      });
    });

    // Diye / Liye buttons
    el('btn-give').addEventListener('click', () => openTxModal('gave'));
    el('btn-get').addEventListener('click', () => openTxModal('got'));

    document.querySelectorAll('#tx-type-switch .switch-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTxModalType(btn.dataset.txType));
    });

    // Save Transaction
    el('form-tx').addEventListener('submit', (e) => {
      e.preventDefault();
      const partyId = el('tx-party-select').value || state.activePartyId;
      if (!partyId) return;
      const id = el('tx-id').value;
      const type = el('tx-type').value === 'got' ? 'got' : 'gave';
      const amount = parseFloat(el('tx-amount').value);
      const date = el('tx-date').value || todayISO();
      const note = el('tx-note').value.trim();

      if (!amount || amount <= 0) {
        showToast(state.lang === 'hi' ? 'कृपया सही राशि डालें' : 'Please enter a valid amount');
        return;
      }

      if (id) {
        const idx = state.transactions.findIndex((t) => t.id === id);
        if (idx !== -1) {
          state.transactions[idx] = { ...state.transactions[idx], partyId, type, amount, date, note };
          showToast('लेन-देन अपडेट हो गया');
        }
      } else {
        state.transactions.push({
          id: uid(),
          partyId,
          type,
          amount,
          date,
          note,
          createdAt: Date.now()
        });
        showToast(type === 'gave' ? 'दिए (Diye) दर्ज हो गया' : 'लिए (Liye) दर्ज हो गया');
      }

      state.activePartyId = partyId;
      document.body.classList.add('mobile-ledger-open');
      saveState();
      closeModal('modal-tx');
      renderAll();
    });

    // Edit / Delete Transaction
    el('tx-tbody').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-tx]');
      if (editBtn) {
        const txId = editBtn.getAttribute('data-edit-tx');
        const tx = state.transactions.find((t) => t.id === txId);
        if (tx) openTxModal(tx.type, tx);
        return;
      }
      const delBtn = e.target.closest('[data-del-tx]');
      if (delBtn) {
        const txId = delBtn.getAttribute('data-del-tx');
        if (!confirm('क्या आप यह एंट्री हटाना चाहते हैं?')) return;
        state.transactions = state.transactions.filter((t) => t.id !== txId);
        saveState();
        renderAll();
        showToast('एंट्री हटा दी गई');
      }
    });

    // Transaction filters
    el('tx-search').addEventListener('input', (e) => {
      state.txSearch = e.target.value;
      renderLedger();
    });

    el('tx-type-filter').addEventListener('change', (e) => {
      state.txTypeFilter = e.target.value;
      renderLedger();
    });

    // CSV & Print
    el('btn-export-csv').addEventListener('click', exportActivePartyCSV);
    el('btn-print').addEventListener('click', () => window.print());

    // Backup & Restore
    el('btn-backup').addEventListener('click', () => openModal('modal-backup'));

    el('btn-download-json').addEventListener('click', () => {
      const payload = JSON.stringify({
        exportedAt: new Date().toISOString(),
        parties: state.parties,
        transactions: state.transactions
      }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `KhataBook_Backup_${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('बैकअप डाउनलोड हो गया');
    });

    el('input-restore-json').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (!Array.isArray(data.parties) || !Array.isArray(data.transactions)) {
            throw new Error('Invalid format');
          }
          state.parties = data.parties;
          state.transactions = data.transactions;
          state.activePartyId = state.parties[0]?.id || null;
          saveState();
          closeModal('modal-backup');
          renderAll();
          showToast('डेटा सफलतापूर्वक रीस्टोर हो गया!');
        } catch {
          alert('अमान्य बैकअप फ़ाइल। कृपया सही JSON फ़ाइल चुनें।');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    el('btn-clear-all').addEventListener('click', () => {
      if (!confirm('चेतावनी: सभी पार्टियाँ और लेन-देन हमेशा के लिए हट जाएंगे। जारी रखें?')) return;
      state.parties = [];
      state.transactions = [];
      state.activePartyId = null;
      saveState();
      closeModal('modal-backup');
      renderAll();
      showToast('सभी डेटा साफ़ कर दिया गया');
    });
  };

  // Init
  loadState();
  bindEvents();
  renderAll();
})();
