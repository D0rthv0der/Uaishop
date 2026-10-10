(function () {
  try {
    var saved = JSON.parse(localStorage.getItem("uaishop-a11y") || "null");
    if (!saved) return;
    var html = document.documentElement;
    html.classList.remove(
      "a11y-font-1",
      "a11y-font-2",
      "a11y-font-3",
      "a11y-contrast-1",
      "a11y-contrast-2"
    );
    if (saved.font > 0) html.classList.add("a11y-font-" + saved.font);
    if (saved.contrast > 0) html.classList.add("a11y-contrast-" + saved.contrast);
  } catch (e) {}
})();
