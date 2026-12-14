/*!
 * POCS Weiterempfehlen - pocw.js
 * Turns every <div class="pocw"> block (settings as JSON) into a share widget,
 * rendered inside a shadow root, and counts successful shares in Matomo.
 * Non-ASCII characters are written as \uXXXX escapes (the file stays pure ASCII).
 */
(function () {
  'use strict';
  if (window.__pocwLoaded) { return; }
  window.__pocwLoaded = true;

  var ENV = window.pocwEnv || {};
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  var CSS_URL = ENV.css || SCRIPT_SRC.replace(/pocw\.js(\?.*)?$/, 'pocw.css$1');

  /* ---- Block format ------------------------------------------------------ */
  var FORMAT_VERSION = 1;
  var REQUIRED = ['url', 'page', 'title', 'lead', 'message', 'subject', 'mastodon', 'bluesky'];
  var OPTIONAL = ['v', 'hashtags', 'storyImage', 'headingLevel'];
  var MASTO_MAX = 500, MASTO_LINK = 23, BSKY_MAX = 300;

  /* ---- Matomo -------------------------------------------------------------
     Goal category: only shares and copies (decided 12/2026, option A).
     Opening a pop-up and "Signal installieren" go to a separate category. */
  var CAT_SHARE = 'Weiterempfehlen';
  var CAT_INFO = 'Weiterempfehlen Info';

  /* ---- Fixed texts (German only in version 1) ------------------------- */
  var THANKS = 'Danke f\u00FCrs Weiterempfehlen. So erfahren Menschen davon, die wir allein nicht erreichen w\u00FCrden.';
  var PERSON = [
    ['mail', 'E-Mail', 'link'],
    ['whatsapp', 'WhatsApp', 'link'],
    ['signal', 'Signal', 'button'],
    ['threema', 'Threema', 'link'],
    ['telegram', 'Telegram', 'link'],
    ['native', 'Weitere Apps', 'button']
  ];
  var SOCIAL = [
    ['mastodon', 'Mastodon', 'button'],
    ['instagram', 'Instagram', 'button'],
    ['facebook', 'Facebook', 'link'],
    ['linkedin', 'LinkedIn', 'link'],
    ['bluesky', 'Bluesky', 'link']
  ];

  /* ---- Icons (inline SVG used as CSS mask: no CORS, no media library) --- */
  var ICONS = {
    mail:['0 0 24 24','<path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm.8 2.2v10.3h16.4V7.2l-8.2 6.1-8.2-6.1Zm1.9-.7 6.3 4.7 6.3-4.7H5.7Z"/>'],
    whatsapp:['0 0 24 24','<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>'],
    signal:['0 0 16 16','<path d="M6.08 0.234 6.259 0.961a7.3 7.3 0 0 0-2.01 0.832L3.866 1.15A7.9 7.9 0 0 1 6.08 0.234zM9.92 0.234 9.742 0.96a7.3 7.3 0 0 1 2.01 0.832l0.388-0.643a8 8 0 0 0-2.22-0.915M1.15 3.864a8 8 0 0 0-0.916 2.215l0.727 0.18a7.3 7.3 0 0 1 0.832-2.01zM0.75 8a7 7 0 0 1 0.081-1.086L0.091 6.8a8 8 0 0 0 0 2.398l0.74-0.112A7 7 0 0 1 0.75 8M12.134 14.848l-0.384-0.64a7.2 7.2 0 0 1-2.007 0.831l0.18 0.728a8 8 0 0 0 2.211-0.919M15.251 8q0 0.547-0.082 1.086l0.74 0.112a8 8 0 0 0 0-2.398l-0.74 0.114Q15.251 7.454 15.251 8M15.767 9.918l-0.728-0.18a7.3 7.3 0 0 1-0.832 2.012l0.643 0.387a8 8 0 0 0 0.917-2.219M9.087 15.168c-0.72 0.11-1.453 0.11-2.173 0L6.802 15.91a8 8 0 0 0 2.396 0zM13.837 12.3a7.2 7.2 0 0 1-1.537 1.534l0.446 0.605a8 8 0 0 0 1.695-1.689zM12.3 2.163c0.587 0.432 1.105 0.95 1.537 1.537l0.604-0.45a8 8 0 0 0-1.69-1.691zM2.163 3.7A7.2 7.2 0 0 1 3.7 2.163L3.25 1.559a8 8 0 0 0-1.691 1.69zM14.851 3.863 14.207 4.25c0.377 0.623 0.658 1.3 0.832 2.007l0.728-0.18a8 8 0 0 0-0.916-2.214M6.913 0.831a7.3 7.3 0 0 1 2.172 0l0.112-0.74a8 8 0 0 0-2.396 0zM2.547 14.64 1 15l0.36-1.549-0.729-0.17-0.361 1.548a0.75 0.75 0 0 0 0.9 0.902l1.548-0.357zM0.786 12.612 1.518 12.78l0.25-1.073A7.2 7.2 0 0 1 0.96 9.74L0.233 9.92a8 8 0 0 0 0.736 1.902zM4.286 14.235l-1.073 0.25 0.17 0.731 0.79-0.184c0.6 0.327 1.239 0.574 1.902 0.737l0.18-0.728a7.2 7.2 0 0 1-1.969-0.806zM8 1.5a6.5 6.5 0 0 0-6.498 6.502 6.5 6.5 0 0 0 0.998 3.455l-0.625 2.668L4.54 13.5a6.502 6.502 0 0 0 6.93-11 6.5 6.5 0 0 0-3.47-1z"/>'],
    threema:['0 0 24 24','<path d="M11.998 20.486a1.757 1.757 0 1 1 0 3.514 1.757 1.757 0 0 1 0-3.514zm-6.335 0a1.757 1.757 0 1 1 0 3.514 1.757 1.757 0 0 1 0-3.514zm12.671 0a1.757 1.757 0 1 1 0 3.514 1.757 1.757 0 0 1 0-3.514zM12 0c5.7 0 10.322 4.066 10.322 9.082 0 5.016-4.622 9.083-10.322 9.083a11.45 11.45 0 0 1-4.523-.917l-5.171 1.293 1.105-4.42c-1.094-1.442-1.733-3.175-1.733-5.039C1.678 4.066 6.3 0 12 0zm-.001 4.235A2.926 2.926 0 0 0 9.072 7.16v1.17h-.115a.47.47 0 0 0-.47.47v4.126c0 .26.21.471.47.471h6.086c.26 0 .47-.21.47-.47V8.798a.47.47 0 0 0-.47-.47h-.115v-1.17a2.927 2.927 0 0 0-2.93-2.924zm0 1.17c.972 0 1.758.786 1.758 1.754v1.17h-3.514v-1.17c0-.968.786-1.754 1.756-1.754z"/>'],
    telegram:['0 0 28 28','<path d="M13.6667 0.5C6.21466 0.5 0.166656 6.548 0.166656 14C0.166656 21.452 6.21466 27.5 13.6667 27.5C21.1187 27.5 27.1667 21.452 27.1667 14C27.1667 6.548 21.1187 0.5 13.6667 0.5ZM19.9307 9.68C19.7282 11.813 18.8507 16.997 18.4052 19.3865C18.2162 20.399 17.8382 20.7365 17.4872 20.777C16.7042 20.8445 16.1102 20.264 15.3542 19.7645C14.1662 18.9815 13.4912 18.4955 12.3437 17.7395C11.0072 16.862 11.8712 16.376 12.6407 15.593C12.8432 15.3905 16.2992 12.245 16.3667 11.9615C16.376 11.9186 16.3748 11.874 16.363 11.8316C16.3513 11.7893 16.3293 11.7505 16.2992 11.7185C16.2182 11.651 16.1102 11.678 16.0157 11.6915C15.8942 11.7185 14.0042 12.974 10.3187 15.458C9.77866 15.8225 9.29266 16.0115 8.86066 15.998C8.37466 15.9845 7.45666 15.728 6.76816 15.4985C5.91766 15.2285 5.25616 15.08 5.31016 14.6075C5.33716 14.3645 5.67466 14.1215 6.30916 13.865C10.2512 12.1505 12.8702 11.0165 14.1797 10.4765C17.9327 8.9105 18.7022 8.6405 19.2152 8.6405C19.3232 8.6405 19.5797 8.6675 19.7417 8.8025C19.8767 8.9105 19.9172 9.059 19.9307 9.167C19.9172 9.248 19.9442 9.491 19.9307 9.68Z"/>'],
    more:['0 0 24 24','<path d="M18 2a3 3 0 1 1-2.83 4l-6.3 3.2a3 3 0 0 1 0 1.6l6.3 3.2A3 3 0 1 1 15 16l.02-.18-6.3-3.2a3 3 0 1 1 0-1.24l6.3-3.2A3 3 0 0 1 18 2Z"/>'],
    facebook:['0 0 24 24','<path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>'],
    mastodon:['0 0 24 24','<path d="M23.268 5.313c-.35-2.578-2.617-4.61-5.304-5.004C17.51.242 15.792 0 11.813 0h-.03c-3.98 0-4.835.242-5.288.309C3.882.692 1.496 2.518.917 5.127.64 6.412.61 7.837.661 9.143c.074 1.874.088 3.745.26 5.611.118 1.24.325 2.47.62 3.68.55 2.237 2.777 4.098 4.96 4.857 2.336.792 4.849.923 7.256.38.265-.061.527-.132.786-.213.585-.184 1.27-.39 1.774-.753a.057.057 0 0 0 .023-.043v-1.809a.052.052 0 0 0-.02-.041.053.053 0 0 0-.046-.01 20.282 20.282 0 0 1-4.709.545c-2.73 0-3.463-1.284-3.674-1.818a5.593 5.593 0 0 1-.319-1.433.053.053 0 0 1 .066-.054c1.517.363 3.072.546 4.632.546.376 0 .75 0 1.125-.01 1.57-.044 3.224-.124 4.768-.422.038-.008.077-.015.11-.024 2.435-.464 4.753-1.92 4.989-5.604.008-.145.03-1.52.03-1.67.002-.512.167-3.63-.024-5.545zm-3.748 9.195h-2.561V8.29c0-1.309-.55-1.976-1.67-1.976-1.23 0-1.846.79-1.846 2.35v3.403h-2.546V8.663c0-1.56-.617-2.35-1.848-2.35-1.112 0-1.668.668-1.67 1.977v6.218H4.822V8.102c0-1.31.337-2.35 1.011-3.12.696-.77 1.608-1.164 2.74-1.164 1.311 0 2.302.5 2.962 1.498l.638 1.06.638-1.06c.66-.999 1.65-1.498 2.96-1.498 1.13 0 2.043.395 2.74 1.164.675.77 1.012 1.81 1.012 3.12z"/>'],
    instagram:['0 0 24 24','<g fill="none" stroke="black" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17.6" cy="6.4" r="1.3" fill="black"/>'],
    bluesky:['0 0 24 24','<path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z"/>'],
    linkedin:['0 0 256 256','<path d="M218.123 218.127h-37.931v-59.403c0-14.165-.253-32.4-19.728-32.4-19.756 0-22.779 15.434-22.779 31.369v60.43h-37.93V95.967h36.413v16.694h.51a39.907 39.907 0 0 1 35.928-19.733c38.445 0 45.533 25.288 45.533 58.186l-.016 67.013ZM56.955 79.27c-12.157.002-22.014-9.852-22.016-22.009-.002-12.157 9.851-22.014 22.008-22.016 12.157-.003 22.014 9.851 22.016 22.008A22.013 22.013 0 0 1 56.955 79.27m18.966 138.858H37.95V95.967h37.97v122.16ZM237.033.018H18.89C8.58-.098.125 8.161-.001 18.471v219.053c.122 10.315 8.576 18.582 18.89 18.474h218.144c10.336.128 18.823-8.139 18.966-18.474V18.454c-.147-10.33-8.635-18.588-18.966-18.453"/>']
  };
  var COPY_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

  var isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var seq = 0;

  /* ---- Helpers ----------------------------------------------------------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function warn() {
    if (window.console && console.warn) {
      console.warn.apply(console, ['[pocw]'].concat([].slice.call(arguments)));
    }
  }
  function cpLen(s) { return Array.from(s).length; }
  function graphemes(s) {
    try {
      if (window.Intl && Intl.Segmenter) {
        return Array.from(new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(s)).length;
      }
    } catch (e) { /* fall through */ }
    return cpLen(s);
  }
  var TAG_RE = (function () {
    try { return new RegExp('^[\\p{L}\\p{N}_]+$', 'u'); } catch (e) { return /^[A-Za-z0-9_\u00C0-\u024F]+$/; }
  }());
  function isEditMode() {
    try {
      if (window.elementorFrontend && elementorFrontend.isEditMode && elementorFrontend.isEditMode()) { return true; }
    } catch (e) { /* ignore */ }
    return /[?&]elementor-preview=/.test(location.search) ||
      !!(document.body && document.body.classList.contains('elementor-editor-active'));
  }
  function cleanServer(v) {
    v = String(v || '').trim().toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^@?[^@\s\/]+@/, '')
      .replace(/[\/?#].*$/, '');
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v) ? v : '';
  }
  function storyFileName(src, type) {
    var base = '';
    try { base = decodeURIComponent(new URL(src, location.href).pathname.split('/').pop() || ''); } catch (e) { /* ignore */ }
    base = base.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    return (base || 'story') + (type === 'image/png' ? '.png' : '.jpg');
  }

  /* ---- Read and check the block ------------------------------------------ */
  function readBlock(el) {
    var errors = [], warnings = [], c = {}, raw;
    var node = el.querySelector('script[type="application/json"]');
    if (!node) {
      errors.push('Im Block fehlt <script type="application/json"> mit den Einstellungen.');
      return { errors: errors, warnings: warnings };
    }
    try {
      raw = JSON.parse(node.textContent);
    } catch (e) {
      errors.push('Der Block ist kein g\u00FCltiges JSON (' + e.message + '). H\u00E4ufigste Ursache: ein gerades Anf\u00FChrungszeichen (") im Text. Im Text \u201E\u2026\u201C verwenden.');
      return { errors: errors, warnings: warnings };
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push('Die Einstellungen m\u00FCssen ein JSON-Objekt sein: { \u2026 }.');
      return { errors: errors, warnings: warnings };
    }

    if (raw.v === undefined) {
      errors.push('Das Feld "v" (Version des Block-Formats) fehlt. Aktuell gilt "v": 1.');
    } else if (typeof raw.v !== 'number' || raw.v < 1 || Math.floor(raw.v) !== raw.v) {
      errors.push('"v" muss eine ganze Zahl sein, aktuell 1.');
    } else if (raw.v > FORMAT_VERSION) {
      errors.push('Dieser Block nutzt Format ' + raw.v + ', das Plugin kennt nur Format ' + FORMAT_VERSION + '. Das Plugin muss aktualisiert werden.');
    }

    REQUIRED.forEach(function (k) {
      if (typeof raw[k] !== 'string' || !raw[k].trim()) {
        errors.push('Pflichtfeld "' + k + '" fehlt oder ist leer.');
      } else {
        c[k] = raw[k].trim();
      }
    });
    Object.keys(raw).forEach(function (k) {
      if (REQUIRED.indexOf(k) < 0 && OPTIONAL.indexOf(k) < 0) {
        warnings.push('Unbekanntes Feld "' + k + '" wird ignoriert (Tippfehler?).');
      }
    });

    if (c.url) {
      var u = null;
      try { u = new URL(c.url); } catch (e) { /* invalid */ }
      if (!u || u.protocol !== 'https:') {
        errors.push('"url" muss eine vollst\u00E4ndige Adresse mit https:// sein.');
      }
    }

    c.headingLevel = 2;
    if (raw.headingLevel !== undefined) {
      var m = /^h?([2-4])$/i.exec(String(raw.headingLevel).trim());
      if (m) { c.headingLevel = +m[1]; } else { warnings.push('"headingLevel" muss h2, h3 oder h4 sein. Verwendet wird h2.'); }
    }

    c.hashtags = [];
    if (raw.hashtags !== undefined) {
      if (!Array.isArray(raw.hashtags)) {
        warnings.push('"hashtags" muss eine Liste sein, zum Beispiel ["PioneersOfChange", "Wandel"]. Die Hashtags werden ignoriert.');
      } else {
        raw.hashtags.forEach(function (t) {
          var w = String(t).trim().replace(/^#+/, '');
          if (TAG_RE.test(w)) { c.hashtags.push(w); } else { warnings.push('Hashtag "' + t + '" ist ung\u00FCltig (nur Buchstaben, Ziffern und _) und wird ignoriert.'); }
        });
      }
    }

    c.storyImage = '';
    if (raw.storyImage !== undefined && raw.storyImage !== '') {
      var s = null;
      try { s = new URL(String(raw.storyImage), location.href); } catch (e) { /* invalid */ }
      if (!s) {
        warnings.push('"storyImage" ist keine g\u00FCltige Adresse. Der Instagram-Button kopiert nur den Link.');
      } else if (s.origin !== location.origin) {
        warnings.push('"storyImage" liegt nicht auf dieser Website (' + location.host + '), der Browser darf es nicht laden. Das Bild in die Mediathek dieser Website laden. Bis dahin kopiert der Instagram-Button nur den Link.');
      } else {
        c.storyImage = s.href;
      }
    }

    if (!errors.length) {
      compose(c);
      if (c.mastoLen > MASTO_MAX) {
        warnings.push('Der Mastodon-Text ist zu lang: ' + c.mastoLen + ' von ' + MASTO_MAX + ' Zeichen (Link z\u00E4hlt ' + MASTO_LINK + ', Hashtags mitgez\u00E4hlt).');
      }
      if (c.bskyLen > BSKY_MAX) {
        warnings.push('Der Bluesky-Text ist zu lang: ' + c.bskyLen + ' von ' + BSKY_MAX + ' Zeichen (mit Link).');
      }
    }
    return { config: c, errors: errors, warnings: warnings };
  }

  /* Texts sent to each channel. The link always comes last. */
  function compose(c) {
    var tags = c.hashtags.map(function (w) { return '#' + w; }).join(' ');
    c.full = c.message + '\n' + c.url;
    c.mastoText = c.mastodon + '\n' + c.url + (tags ? '\n' + tags : '');
    c.mastoLen = cpLen(c.mastodon) + 1 + MASTO_LINK + (tags ? 1 + cpLen(tags) : 0);
    c.bskyText = c.bluesky + '\n' + c.url;
    c.bskyLen = graphemes(c.bskyText);
    c.display = c.url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
  }

  /* ---- Markup ------------------------------------------------------------ */
  function markup(c, uid) {
    var hx = 'h' + c.headingLevel, hy = 'h' + (c.headingLevel + 1);
    function item(ch) {
      var id = ch[0];
      var inner = '<span class="tile"><span class="glyph" data-icon="' + (id === 'native' ? 'more' : id) + '" aria-hidden="true"></span></span><span class="label">' + ch[1] + '</span>';
      if (ch[2] === 'link') {
        return '<li><a class="icon" data-ch="' + id + '" href="#"' + (id === 'mail' ? '' : ' target="_blank" rel="noopener"') + '>' + inner + '</a></li>';
      }
      return '<li' + (id === 'native' ? ' class="native" hidden' : '') + '><button type="button" class="icon" data-ch="' + id + '">' + inner + '</button></li>';
    }
    return '' +
      '<section class="share" aria-labelledby="' + uid + '-h">' +
        '<' + hx + ' class="heading" id="' + uid + '-h">' + esc(c.title) + '</' + hx + '>' +
        '<p class="lead">' + esc(c.lead) + '</p>' +
        '<div class="group"><' + hy + ' class="title">Einem Menschen schicken, an den du denkst</' + hy + '>' +
          '<ul class="icons">' + PERSON.map(item).join('') + '</ul></div>' +
        '<div class="group"><' + hy + ' class="title">Auf Social Media teilen</' + hy + '>' +
          '<ul class="icons">' + SOCIAL.map(item).join('') + '</ul></div>' +
        '<div class="group"><p class="linklabel">Oder den Link kopieren und selbst verschicken:</p>' +
          '<button type="button" class="url"><span class="url__text">' + esc(c.display) + '</span><span class="url__icon" aria-hidden="true">' + COPY_SVG + '</span></button></div>' +
        '<p class="thanks" hidden>' + THANKS + '</p>' +
        '<p class="status" role="status" aria-live="polite"></p>' +
        '<dialog class="pop" aria-labelledby="' + uid + '-pt"><div class="pop__box">' +
          '<p class="pop__title" id="' + uid + '-pt"></p>' +
          '<p class="pop__text"></p>' +
          '<textarea class="pop__copy" rows="5" readonly hidden aria-label="Text zum Kopieren"></textarea>' +
          '<form class="pop__masto" hidden novalidate>' +
            '<label class="pop__label" for="' + uid + '-ms">Server, zum Beispiel mastodon.social</label>' +
            '<input class="pop__input" id="' + uid + '-ms" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="mastodon.social">' +
            '<p class="pop__err" hidden>Das sieht noch nicht nach einer Server-Adresse aus. Zum Beispiel: mastodon.social</p>' +
            '<button type="submit" class="btn">Auf Mastodon teilen</button>' +
          '</form>' +
          '<p class="pop__ig" hidden>' +
            '<button type="button" class="btn ig-share">Bild in Instagram teilen</button>' +
            '<button type="button" class="btn btn--soft ig-dl">Bild herunterladen</button>' +
          '</p>' +
          '<p class="pop__actions">' +
            '<a class="pop__link signal-install" href="https://signal.org/de/download/" target="_blank" rel="noopener" hidden>Sicheren Messenger Signal installieren (\u00F6ffnet neuen Tab)</a>' +
            '<button type="button" class="close">Schlie\u00DFen</button>' +
          '</p>' +
        '</div></dialog>' +
      '</section>';
  }

  function notice(kind, items) {
    var title = kind === 'error'
      ? 'Weiterempfehlen-Widget: Der Block hat Fehler und wird Besucher:innen nicht angezeigt.'
      : 'Weiterempfehlen-Widget: Hinweise zum Block';
    return '<div class="notice' + (kind === 'error' ? '' : ' notice--warn') + '" role="note">' +
      '<p class="notice__title">' + title + '</p>' +
      '<ul>' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<p class="notice__hint">Nur f\u00FCr angemeldete Redakteur:innen sichtbar.</p></div>';
  }

  /* ---- Tracking ---------------------------------------------------------- */
  function tracker(page) {
    var last = {};
    return function (cat, name) {
      if (isEditMode()) { return; }
      var key = cat + '|' + name, now = Date.now();
      if (last[key] && now - last[key] < 1500) { return; }
      last[key] = now;
      try {
        window._paq = window._paq || [];
        window._paq.push(['trackEvent', cat, page, name]);
      } catch (e) { /* never break the widget because of tracking */ }
    };
  }

  /* ---- Behaviour ---------------------------------------------------------- */
  function wire(sr, c) {
    function q(s) { return sr.querySelector(s); }
    var track = tracker(c.page);
    var enc = encodeURIComponent;
    var thanks = q('.thanks'), status = q('.status');
    var dlg = q('.pop'), box = q('.pop__box'), popTitle = q('.pop__title'), popText = q('.pop__text');
    var popCopy = q('.pop__copy'), popMasto = q('.pop__masto'), popIg = q('.pop__ig');
    var igShare = q('.ig-share'), igDl = q('.ig-dl'), signalLink = q('.signal-install'), closeBtn = q('.close');
    var copyName = null, lastFocus = null;

    function done(name) { track(CAT_SHARE, name); thanks.hidden = false; }
    function info(name) { track(CAT_INFO, name); }

    sr.querySelectorAll('.glyph').forEach(function (g) {
      var ic = ICONS[g.getAttribute('data-icon')];
      if (!ic) { return; }
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + ic[0] + '">' + ic[1] + '</svg>';
      g.style.setProperty('--m', 'url("data:image/svg+xml,' + enc(svg) + '")');
    });

    /* Channels with a share link: only the click can be measured. */
    var HREF = {
      mail: 'mailto:?subject=' + enc(c.subject) + '&body=' + enc(c.full.replace(/\n/g, '\r\n')),
      whatsapp: 'https://api.whatsapp.com/send?text=' + enc(c.full),
      threema: 'https://threema.id/compose?text=' + enc(c.full),
      telegram: 'https://t.me/share/url?url=' + enc(c.url) + '&text=' + enc(c.message),
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + enc(c.url),
      linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(c.url),
      bluesky: 'https://bsky.app/intent/compose?text=' + enc(c.bskyText)
    };
    Object.keys(HREF).forEach(function (k) {
      var a = q('[data-ch="' + k + '"]');
      a.setAttribute('href', HREF[k]);
      a.addEventListener('click', function () { done(a.querySelector('.label').textContent); });
    });

    /* Pop-up */
    function openPop(o) {
      popTitle.textContent = o.title;
      popText.textContent = o.text || '';
      popCopy.hidden = !o.copy;
      popCopy.value = o.copy || '';
      copyName = o.copyName || null;
      popMasto.hidden = !o.masto;
      popIg.hidden = !o.ig;
      igShare.hidden = !isMobile;
      signalLink.hidden = !o.signal;
      if (!dlg.open) {
        lastFocus = sr.activeElement;
        if (dlg.showModal) { dlg.showModal(); } else { dlg.setAttribute('open', ''); }
      }
      var f = o.focus || (o.copy ? popCopy : closeBtn);
      f.focus();
      if (f === popCopy) { popCopy.select(); }
    }
    function closePop() {
      if (dlg.close) { dlg.close(); } else { dlg.removeAttribute('open'); onClosed(); }
    }
    function onClosed() {
      if (lastFocus && lastFocus.focus && sr.activeElement !== lastFocus) { lastFocus.focus(); }
      lastFocus = null;
    }
    dlg.addEventListener('close', onClosed);
    closeBtn.addEventListener('click', closePop);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) { closePop(); } });
    popCopy.addEventListener('focus', function () { popCopy.select(); });
    /* Manual copy from the fallback text field also counts, once. */
    popCopy.addEventListener('copy', function () {
      if (copyName) { done(copyName); copyName = null; }
    });
    signalLink.addEventListener('click', function () { info('Signal (installieren)'); });

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
      }
      return new Promise(function (resolve, reject) {
        try {
          var t = document.createElement('textarea');
          var parent = dlg.open ? box : q('.share');
          t.value = text;
          t.setAttribute('readonly', '');
          t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
          parent.appendChild(t);
          t.select();
          var ok = document.execCommand('copy');
          parent.removeChild(t);
          if (ok) { resolve(); } else { reject(new Error('execCommand copy failed')); }
        } catch (err) { reject(err); }
      });
    }
    /* Resolves true/false. Without an answer after 2 s (pending permission prompt,
       headless browser), it counts as failed: the visitor gets the manual copy field. */
    function copied(text) {
      return new Promise(function (resolve) {
        var settled = false;
        function fin(v) { if (!settled) { settled = true; resolve(v); } }
        try {
          copyText(text).then(function () { fin(true); }, function () { fin(false); });
        } catch (e) { fin(false); }
        setTimeout(function () { fin(false); }, 2000);
      });
    }

    /* Signal: no share link, the text goes to the clipboard. */
    q('[data-ch="signal"]').addEventListener('click', function () {
      copied(c.full).then(function (ok) {
        if (ok) {
          done('Signal (kopiert)');
          openPop({ title: 'Text ist kopiert', text: 'Der Empfehlungstext mit Link liegt in deiner Zwischenablage. \u00D6ffne Signal, w\u00E4hle einen Kontakt und f\u00FCge ihn ein.', signal: true });
        } else {
          openPop({ title: 'Bitte selbst kopieren', text: 'Das automatische Kopieren hat leider nicht geklappt. Markiere diesen Text, kopiere ihn und f\u00FCge ihn in Signal bei einem Kontakt ein:', copy: c.full, copyName: 'Signal (kopiert)', signal: true });
        }
      });
    });

    /* Mastodon: ask for the server, clean the input, then open <server>/share. */
    var mInput = q('.pop__input'), mErr = q('.pop__err');
    try { var saved = localStorage.getItem('pocw-masto-server'); if (saved) { mInput.value = saved; } } catch (e) { /* ignore */ }
    q('[data-ch="mastodon"]').addEventListener('click', function () {
      mErr.hidden = true;
      info('Mastodon (Fenster ge\u00F6ffnet)');
      openPop({ title: 'Auf welchem Mastodon-Server bist du?', masto: true, focus: mInput });
    });
    popMasto.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = cleanServer(mInput.value);
      if (!v) { mErr.hidden = false; mInput.focus(); return; }
      try { localStorage.setItem('pocw-masto-server', v); } catch (err) { /* ignore */ }
      done('Mastodon');
      window.open('https://' + v + '/share?text=' + enc(c.mastoText), '_blank', 'noopener');
      closePop();
    });

    /* Instagram: story image through the phone's share menu, otherwise download.
       Without an image: copy the link for the link sticker. */
    var igFile = null, igLoading = null;
    function loadStory() {
      if (igFile) { return Promise.resolve(igFile); }
      if (!igLoading) {
        igLoading = fetch(c.storyImage, { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) { throw new Error('HTTP ' + r.status); }
          return r.blob();
        }).then(function (b) {
          if (b.type && b.type.indexOf('image/') !== 0) { throw new Error('not an image: ' + b.type); }
          var type = b.type || 'image/jpeg';
          igFile = new File([b], storyFileName(c.storyImage, type), { type: type });
          return igFile;
        });
        igLoading.catch(function (err) { igLoading = null; warn('story image', err); });
      }
      return igLoading;
    }
    q('[data-ch="instagram"]').addEventListener('click', function () {
      if (c.storyImage) { loadStory().catch(function () {}); }
      copied(c.url).then(function (ok) {
        if (!c.storyImage) {
          if (ok) {
            done('Instagram (Link kopiert)');
            openPop({ title: 'Link ist kopiert', text: '\u00D6ffne Instagram, erstelle eine Story und f\u00FCge den Link \u00FCber den Link-Sticker ein.' });
          } else {
            openPop({ title: 'Bitte selbst kopieren', text: 'Kopiere den Link und f\u00FCge ihn in deiner Story \u00FCber den Link-Sticker ein:', copy: c.url, copyName: 'Instagram (Link kopiert)' });
          }
          return;
        }
        info('Instagram (Fenster ge\u00F6ffnet)');
        var linkNote = ok
          ? 'Den Link f\u00FCr den Link-Sticker haben wir schon in deine Zwischenablage kopiert.'
          : 'Den Link f\u00FCr den Link-Sticker kopierst du hier:';
        var text = isMobile
          ? 'W\u00E4hle im n\u00E4chsten Schritt Instagram und dann \u201EStory\u201C. ' + linkNote
          : 'Storys lassen sich nur am Handy teilen. \u00D6ffne diese Seite am Handy oder lade das Bild herunter und poste es von dort. ' + linkNote;
        openPop({ title: 'In deiner Instagram-Story teilen', text: text, ig: true, copy: ok ? '' : c.url });
      });
    });
    igShare.addEventListener('click', function () {
      loadStory().then(function (f) {
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          return navigator.share({ files: [f] }).then(function () {
            done('Instagram Story (Bild geteilt)');
            closePop();
          });
        }
        throw new Error('file sharing not supported');
      }).catch(function (err) {
        if (err && err.name === 'AbortError') { return; }
        popText.textContent = 'Das Teilen hat hier nicht geklappt. Lade das Bild herunter und teile es direkt in Instagram.';
      });
    });
    igDl.addEventListener('click', function () {
      loadStory().then(function (f) {
        var href = URL.createObjectURL(f);
        var a = document.createElement('a');
        a.href = href;
        a.download = f.name;
        a.style.display = 'none';
        box.appendChild(a);
        a.click();
        box.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(href); }, 30000);
        done('Instagram Story (Bild geladen)');
      }).catch(function () {
        popText.textContent = 'Das Bild konnte gerade nicht geladen werden. Bitte sp\u00E4ter noch einmal versuchen.';
      });
    });

    /* Native share menu (phones, some desktops). Counted only when it went through. */
    if (navigator.share) {
      q('.native').hidden = false;
      q('[data-ch="native"]').addEventListener('click', function () {
        navigator.share({ title: c.title, text: c.message, url: c.url }).then(function () {
          done('Teilen-Men\u00FC (Handy)');
        }, function () { /* cancelled or failed: not counted */ });
      });
    }

    /* Copy the link */
    var urlText = q('.url__text'), urlTimer = null;
    q('.url').addEventListener('click', function () {
      copied(c.url).then(function (ok) {
        if (!ok) {
          openPop({ title: 'Bitte selbst kopieren', text: 'Markiere den Link und kopiere ihn:', copy: c.url, copyName: 'Link kopiert' });
          return;
        }
        done('Link kopiert');
        status.textContent = 'Link ist kopiert.';
        urlText.textContent = 'Link ist kopiert';
        clearTimeout(urlTimer);
        urlTimer = setTimeout(function () { urlText.textContent = c.display; status.textContent = ''; }, 2000);
      });
    });
  }

  /* ---- Set up one block --------------------------------------------------- */
  function init(el) {
    if (el.hasAttribute('data-pocw-ready')) { return; }
    el.setAttribute('data-pocw-ready', '');

    var res = readBlock(el);
    var uid = 'pocw' + (++seq);
    res.errors.forEach(function (t) { warn('Fehler:', t); });
    res.warnings.forEach(function (t) { warn('Hinweis:', t); });

    var failed = res.errors.length > 0;
    if (failed && !ENV.canEdit) { return; }        /* visitors see nothing */
    if (!el.attachShadow) { return; }              /* very old browser */

    var host = document.createElement('pocw-share');
    el.appendChild(host);
    var sr = host.attachShadow({ mode: 'open' });

    var html = '<link rel="stylesheet" href="' + esc(CSS_URL) + '"><div class="wrap" style="visibility:hidden">';
    if (ENV.canEdit && failed) { html += notice('error', res.errors.concat(res.warnings)); }
    if (ENV.canEdit && !failed && res.warnings.length) { html += notice('warn', res.warnings); }
    if (!failed) { html += markup(res.config, uid); }
    html += '</div>';
    sr.innerHTML = html;

    /* Stay invisible until the stylesheet is there: no flash of unstyled content. */
    var wrap = sr.querySelector('.wrap'), link = sr.querySelector('link');
    var show = function () { wrap.style.visibility = ''; };
    link.addEventListener('load', show);
    link.addEventListener('error', show);
    setTimeout(show, 3000);

    if (!failed) { wire(sr, res.config); }
  }

  function scan(scope) {
    var root = scope && scope.querySelectorAll ? scope : document;
    var list = root.querySelectorAll('.pocw');
    for (var i = 0; i < list.length; i++) {
      try { init(list[i]); } catch (e) { warn(e); }
    }
  }

  /* Elementor re-renders widgets in the editor and in popups: render those too. */
  var hooked = false;
  function hookElementor() {
    if (hooked) { return; }
    try {
      window.elementorFrontend.hooks.addAction('frontend/element_ready/html.default', function ($scope) {
        scan($scope && $scope[0]);
      });
      hooked = true;
    } catch (e) { /* Elementor not there */ }
  }
  if (window.elementorFrontend && window.elementorFrontend.hooks) {
    hookElementor();
  } else {
    if (window.jQuery) { window.jQuery(window).on('elementor/frontend/init', hookElementor); }
    window.addEventListener('elementor/frontend/init', hookElementor);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { scan(); });
  } else {
    scan();
  }
}());
