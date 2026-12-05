/* Theme toggle (spec decision 4), shared by the home page and doc pages. The pre-paint snippet in each <head> applies the saved choice. */
(function () {
  var root = document.documentElement, btn = document.getElementById("theme");
  if (!btn) return;
  function label() { btn.textContent = root.dataset.theme === "dark" ? "Light mode" : "Dark mode"; }
  label();
  btn.addEventListener("click", function () {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    label();
  });
})();
