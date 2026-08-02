/**
 * Embeddable AI Chat Widget
 * ---------------------------------------------------------------
 * Drop this on any client site with:
 *
 *   <link rel="stylesheet" href="https://YOUR-SERVER/widget/chat-widget.css">
 *   <script>
 *     window.ChatWidgetConfig = {
 *       apiBase: "https://YOUR-SERVER",   // where server.js is deployed
 *       businessName: "Clinique Sourire",
 *       greeting: "Bonjour ! Comment puis-je vous aider ?",
 *       primaryColor: "#0d9488",
 *       quickReplies: ["Vos horaires ?", "Vos tarifs ?", "Prendre rendez-vous"]
 *     };
 *   </script>
 *   <script src="https://YOUR-SERVER/widget/chat-widget.js"></script>
 *
 * Everything else (chat, session id, lead form) is handled here.
 */
(function () {
  const cfg = window.ChatWidgetConfig || {};
  const API_BASE = cfg.apiBase || '';
  const BUSINESS_NAME = cfg.businessName || 'Assistant';
  const GREETING = cfg.greeting || `Bonjour ! Je suis l'assistant de ${BUSINESS_NAME}. Comment puis-je vous aider ?`;
  const PRIMARY = cfg.primaryColor || '#0d9488';
  const QUICK_REPLIES = cfg.quickReplies || ['Vos horaires ?', 'Vos tarifs ?', 'Prendre rendez-vous'];
  const SUBTITLE = cfg.subtitle || 'Répond en quelques secondes';

  // Derive a slightly lighter shade for the header gradient.
  function lighten(hex, amount) {
    const n = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, ((n >> 16) & 255) + amount);
    const g = Math.min(255, ((n >> 8) & 255) + amount);
    const b = Math.min(255, (n & 255) + amount);
    return `rgb(${r}, ${g}, ${b})`;
  }

  const root = document.documentElement;
  root.style.setProperty('--acw-primary', PRIMARY);
  root.style.setProperty('--acw-primary-light', lighten(PRIMARY, 22));

  const sessionId = 'acw-' + Math.random().toString(36).slice(2) + Date.now();

  // --- Icons -------------------------------------------------------
  const ICON_CHAT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;
  const ICON_SEND = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;

  // --- Build DOM -----------------------------------------------------
  const launcher = document.createElement('button');
  launcher.id = 'acw-launcher';
  launcher.innerHTML = ICON_CHAT;
  launcher.setAttribute('aria-label', 'Ouvrir le chat');

  const win = document.createElement('div');
  win.id = 'acw-window';
  win.setAttribute('role', 'dialog');
  win.setAttribute('aria-label', 'Fenêtre de chat');
  win.innerHTML = `
    <div id="acw-header">
      <div class="acw-id">
        <div id="acw-avatar">💬</div>
        <div style="min-width:0">
          <div class="acw-name">${BUSINESS_NAME}</div>
          <div class="acw-sub"><span class="acw-dot"></span>${SUBTITLE}</div>
        </div>
      </div>
      <button id="acw-close" aria-label="Fermer le chat">✕</button>
    </div>
    <div id="acw-messages"></div>
    <button id="acw-book-btn">📅 Demander un rappel</button>
    <div id="acw-lead-form">
      <input id="acw-lead-name" type="text" placeholder="Votre nom" autocomplete="name" />
      <input id="acw-lead-phone" type="tel" placeholder="Numéro de téléphone" autocomplete="tel" />
      <button id="acw-lead-submit">Envoyer ma demande</button>
      <div id="acw-lead-status"></div>
    </div>
    <div id="acw-input-row">
      <input id="acw-input" type="text" placeholder="Écrivez votre message..." aria-label="Message" />
      <button id="acw-send" aria-label="Envoyer">${ICON_SEND}</button>
    </div>
    <div id="acw-footer-note">Assistant IA — les réponses peuvent contenir des erreurs</div>
  `;

  document.body.appendChild(launcher);
  document.body.appendChild(win);

  const messagesEl = win.querySelector('#acw-messages');
  const inputEl = win.querySelector('#acw-input');
  const sendBtn = win.querySelector('#acw-send');
  const closeBtn = win.querySelector('#acw-close');
  const bookBtn = win.querySelector('#acw-book-btn');
  const leadForm = win.querySelector('#acw-lead-form');
  const leadSubmit = win.querySelector('#acw-lead-submit');
  const leadStatus = win.querySelector('#acw-lead-status');

  function addMessage(text, who) {
    const div = document.createElement('div');
    div.className = 'acw-msg acw-' + who;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function addTyping() {
    const div = document.createElement('div');
    div.className = 'acw-msg acw-typing';
    div.innerHTML = '<i></i><i></i><i></i>';
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function addQuickReplies() {
    const wrap = document.createElement('div');
    wrap.id = 'acw-chips';
    QUICK_REPLIES.forEach((label) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.addEventListener('click', () => {
        wrap.remove();
        inputEl.value = label;
        sendMessage();
      });
      wrap.appendChild(b);
    });
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // --- Open / close ----------------------------------------------------
  let opened = false;
  launcher.addEventListener('click', () => {
    win.classList.add('acw-open');
    launcher.style.display = 'none';
    launcher.classList.add('acw-seen');
    if (!opened) {
      // Small delay so the greeting feels like it's being "sent", not pre-printed.
      const t = addTyping();
      setTimeout(() => {
        t.remove();
        addMessage(GREETING, 'bot');
        addQuickReplies();
      }, 600);
      opened = true;
    }
    setTimeout(() => inputEl.focus(), 300);
  });

  closeBtn.addEventListener('click', () => {
    win.classList.remove('acw-open');
    launcher.style.display = 'flex';
  });

  // --- Chat --------------------------------------------------------
  async function sendMessage() {
    const text = inputEl.value.trim();
    if (!text) return;

    const chips = document.getElementById('acw-chips');
    if (chips) chips.remove();

    addMessage(text, 'user');
    inputEl.value = '';
    sendBtn.disabled = true;

    const typingEl = addTyping();

    try {
      const res = await fetch(API_BASE + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, sessionId }),
      });
      const data = await res.json();
      typingEl.remove();
      if (data.reply) {
        addMessage(data.reply, 'bot');
      } else {
        addMessage("Désolé, un problème est survenu. Pouvez-vous réessayer ?", 'bot');
      }
    } catch (err) {
      typingEl.remove();
      addMessage("Je n'arrive pas à me connecter pour le moment. Réessayez dans un instant.", 'bot');
    } finally {
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  // --- Lead capture --------------------------------------------------
  bookBtn.addEventListener('click', () => {
    leadForm.classList.toggle('acw-open');
    if (leadForm.classList.contains('acw-open')) {
      document.getElementById('acw-lead-name').focus();
    }
  });

  leadSubmit.addEventListener('click', async () => {
    const nameEl = document.getElementById('acw-lead-name');
    const phoneEl = document.getElementById('acw-lead-phone');
    const name = nameEl.value.trim();
    const phone = phoneEl.value.trim();

    if (!name || !phone) {
      leadStatus.style.color = '#dc2626';
      leadStatus.textContent = 'Merci d\'indiquer votre nom et votre téléphone.';
      return;
    }

    leadSubmit.disabled = true;
    leadStatus.style.color = '#64748b';
    leadStatus.textContent = 'Envoi en cours...';

    try {
      const res = await fetch(API_BASE + '/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, note: 'Demande envoyée via le widget de chat' }),
      });
      const data = await res.json();
      if (data.success) {
        leadStatus.style.color = '#16a34a';
        leadStatus.textContent = '✓ Merci ! Nous vous rappelons très vite.';
        nameEl.value = '';
        phoneEl.value = '';
        setTimeout(() => {
          leadForm.classList.remove('acw-open');
          leadStatus.textContent = '';
        }, 2600);
      } else {
        throw new Error('failed');
      }
    } catch (err) {
      leadStatus.style.color = '#dc2626';
      leadStatus.textContent = 'Échec de l\'envoi. Merci de réessayer.';
    } finally {
      leadSubmit.disabled = false;
    }
  });
})();
