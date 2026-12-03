(function () {
  "use strict";

  var cfg = window.CHAINPROOF_CONFIG || {};
  var email = cfg.email || "founder@chainproof.site";
  var booking = cfg.bookingLink || "";
  var stripe = cfg.stripeFounderLink || "";

  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "ref"];
  var stored = {};

  try {
    stored = JSON.parse(sessionStorage.getItem("cp_utm") || "{}") || {};
  } catch (e) {
    stored = {};
  }

  var params = new URLSearchParams(window.location.search);
  var found = false;
  UTM_KEYS.forEach(function (key) {
    var value = params.get(key);
    if (value) {
      stored[key] = value.slice(0, 120);
      found = true;
    }
  });

  if (found) {
    try {
      sessionStorage.setItem("cp_utm", JSON.stringify(stored));
    } catch (e) {
      // Storage may be unavailable; attribution is best-effort.
    }
  }

  function withUtm(url) {
    if (!url) return url;
    try {
      var u = new URL(url, window.location.origin);
      Object.keys(stored).forEach(function (key) {
        if (!u.searchParams.has(key)) u.searchParams.set(key, stored[key]);
      });
      return u.toString();
    } catch (e) {
      return url;
    }
  }

  function clientReference() {
    var bits = [];
    ["utm_source", "utm_medium", "utm_campaign"].forEach(function (key) {
      if (stored[key]) {
        bits.push(key.replace("utm_", "") + "-" + String(stored[key]).replace(/[^A-Za-z0-9_-]/g, "_"));
      }
    });
    var ref = bits.join("_").slice(0, 190);
    return ref || "direct";
  }

  function stripeUrl() {
    if (!stripe) return "";
    try {
      var u = new URL(stripe);
      if (!u.searchParams.has("client_reference_id")) {
        u.searchParams.set("client_reference_id", clientReference());
      }
      return u.toString();
    } catch (e) {
      return stripe;
    }
  }

  function mailto(subject) {
    return "mailto:" + email + "?subject=" + encodeURIComponent(subject);
  }

  document.querySelectorAll('[data-link="stripe"]').forEach(function (el) {
    var href = stripeUrl();
    if (href) {
      el.setAttribute("href", href);
      el.setAttribute("rel", "noopener");
    } else if (booking) {
      el.setAttribute("href", withUtm(booking));
      el.setAttribute("rel", "noopener");
    } else {
      el.setAttribute("href", mailto("ChainProof founder deal"));
    }
  });

  document.querySelectorAll('[data-link="booking"]').forEach(function (el) {
    if (booking) {
      el.setAttribute("href", withUtm(booking));
      el.setAttribute("rel", "noopener");
    } else {
      el.setAttribute("href", mailto("ChainProof walkthrough"));
    }
  });

  document.querySelectorAll('[data-link="email"]').forEach(function (el) {
    el.setAttribute("href", mailto("ChainProof founder deal"));
  });

  document.querySelectorAll("stripe-buy-button").forEach(function (el) {
    el.setAttribute("client-reference-id", clientReference());
  });

  if (cfg.cloudflareAnalyticsToken) {
    var s = document.createElement("script");
    s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.setAttribute("data-cf-beacon", JSON.stringify({
      token: cfg.cloudflareAnalyticsToken
    }));
    document.head.appendChild(s);
  }
})();
