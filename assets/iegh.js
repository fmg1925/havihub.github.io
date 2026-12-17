// The language: the one picked with the button during this visit, or else the
// first of the browser's languages that the site is written in (English if none).
(function () {
  var l = null;
  try {
    var q = new URLSearchParams(location.search).get("lang");
    if (q === "es" || q === "en") sessionStorage.setItem("havihub-lang", q);
    l = sessionStorage.getItem("havihub-lang");
    localStorage.removeItem("havihub-lang");
  } catch (e) {}
  if (l !== "es" && l !== "en") {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    l = "en";
    for (var i = 0; i < list.length; i++) {
      var c = String(list[i]).slice(0, 2).toLowerCase();
      if (c === "es" || c === "en") { l = c; break; }
    }
  }
  document.documentElement.lang = l;
})();