(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MdeWebsiteEntryRouting = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var SECTION_HASH_RE = /^#(features|gallery|video-demo|download|faq)\b/;
  var MOBILE_TABLET_UA_RE =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i;

  function isMobileOrTabletVisitor(input) {
    var env = input || {};
    var ua = typeof env.userAgent === "string" ? env.userAgent : "";
    var maxTouchPoints = Number(env.maxTouchPoints) || 0;
    var width = Number(env.viewportWidth) || 0;
    var coarseNarrow =
      Boolean(env.isCoarsePointer) && width > 0 && width <= 1024;
    var ipadOs = /\bMacintosh\b/i.test(ua) && maxTouchPoints > 1;
    return coarseNarrow || MOBILE_TABLET_UA_RE.test(ua) || ipadOs;
  }

  function resolveWebsiteEntryTarget(input) {
    var env = input || {};
    var hash = typeof env.hash === "string" ? env.hash : "";
    if (SECTION_HASH_RE.test(hash)) {
      return "landing.html" + hash;
    }
    var search = typeof env.search === "string" ? env.search : "";
    if (search) {
      var params = new URLSearchParams(search);
      if (params.has("mode")) {
        var mode = params.get("mode") || "web";
        return "app/?mode=" + encodeURIComponent(mode === "file" ? "web" : mode);
      }
    }
    if (isMobileOrTabletVisitor(env)) {
      return "landing.html" + hash;
    }
    return "app/?mode=web";
  }

  return {
    isMobileOrTabletVisitor: isMobileOrTabletVisitor,
    resolveWebsiteEntryTarget: resolveWebsiteEntryTarget,
  };
});
