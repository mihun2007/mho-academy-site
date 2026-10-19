// Global PostHog wrapper for MHO Music Academy.
// Global PostHog wrapper for MHO Music Academy.
(() => {
  if (window.MHOAnalytics) return;

  const defaultConfig = {
    token: 'phc_zFDvAwf54ri8NwBZXrimVavxEt7zUcsbc2EVdnXtZ9Pj',
    apiHost: 'https://us.i.posthog.com',
    debug: false,
    enableSessionReplay: true,
  };
  const config = { ...defaultConfig, ...(window.MHO_POSTHOG_CONFIG || {}) };
  const localHosts = new Set(['localhost', '127.0.0.1', '::1']);
  const isLocal = window.location.protocol === 'file:' || localHosts.has(window.location.hostname);
  const hasToken = config.token && config.token !== 'POSTHOG_PROJECT_TOKEN';
  const hasApiHost = config.apiHost && config.apiHost !== 'POSTHOG_API_HOST';
  const enabled = Boolean(hasToken && hasApiHost && !isLocal);
  const pending = [];
  let identifiedId = null;

  function normalizeProps(props = {}) {
    return Object.fromEntries(
      Object.entries(props).filter(([, value]) => value !== undefined && value !== null && value !== ''),
    );
  }

  function runOrQueue(method, args) {
    if (!enabled) return;
    if (window.posthog && typeof window.posthog[method] === 'function') {
      window.posthog[method](...args);
      return;
    }
    pending.push({ method, args });
  }

  function flushPending() {
    if (!window.posthog) return;
    while (pending.length) {
      const item = pending.shift();
      if (typeof window.posthog[item.method] === 'function') {
        window.posthog[item.method](...item.args);
      }
    }
  }

  function capture(eventName, props = {}) {
    if (!eventName) return;
    runOrQueue('capture', [eventName, normalizeProps({
      ...props,
      page_path: window.location.pathname,
      page_title: document.title,
      language: document.documentElement.lang || window.i18n?.getLanguage?.() || 'ro',
    })]);
  }

  function identify(userId, props = {}) {
    if (!userId) return;
    identifiedId = userId;
    runOrQueue('identify', [userId, normalizeProps(props)]);
  }

  function reset() {
    identifiedId = null;
    runOrQueue('reset', []);
  }

  function initPostHog() {
    if (!enabled) {
      if (config.debug) {
        console.info('[MHOAnalytics] PostHog disabled', { isLocal, hasToken, hasApiHost });
      }
      return;
    }

    /* PostHog browser snippet, wrapped so it is configured from one local file. */
    !function (t, e) {
      var o, n, p, r;
      e.__SV || (window.posthog = e, e._i = [], e.init = function (i, s, a) {
        function g(t, e) {
          var o = e.split('.');
          2 == o.length && (t = t[o[0]], e = o[1]);
          t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); };
        }
        (p = t.createElement('script')).type = 'text/javascript';
        p.async = true;
        p.src = s.api_host + '/static/array.js';
        (r = t.getElementsByTagName('script')[0]).parentNode.insertBefore(p, r);
        var u = e;
        for (void 0 !== a ? u = e[a] = [] : a = 'posthog', u.people = u.people || [], u.toString = function (t) {
          var e = 'posthog';
          return 'posthog' !== a && (e += '.' + a), t || (e += ' (stub)'), e;
        }, u.people.toString = function () { return u.toString(1) + '.people (stub)'; }, o = 'init capture identify reset alias people.set people.set_once set_config register register_once unregister opt_out_capturing opt_in_capturing has_opted_out_capturing captureException'.split(' '), n = 0; n < o.length; n++) g(u, o[n]);
        e._i.push([i, s, a]);
      }, e.__SV = 1);
    }(document, window.posthog || []);

    window.posthog.init(config.token, {
      api_host: config.apiHost,
      person_profiles: 'identified_only',
      capture_pageview: true,
      autocapture: true,
      disable_session_recording: !config.enableSessionReplay,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '.ph-no-capture, [data-ph-no-capture], [data-private], input, textarea, select, option',
      },
      loaded: () => {
        flushPending();
        capture('mho_analytics_loaded');
      },
    });
  }

  window.MHOAnalytics = {
    capture,
    identify,
    reset,
    isEnabled: () => enabled,
    getStatus: () => ({
      enabled,
      isLocal,
      hasToken,
      hasApiHost,
      identifiedId,
    }),
  };

  function markSensitiveFields() {
    document.querySelectorAll('input, textarea, select, [data-private]').forEach((element) => {
      element.classList.add('ph-no-capture');
      element.setAttribute('data-ph-no-capture', 'true');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', markSensitiveFields, { once: true });
  } else {
    markSensitiveFields();
  }

  initPostHog();
})();
