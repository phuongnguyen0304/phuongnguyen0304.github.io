// Small enhancements: mobile menu, curve animation flag, publication search.
document.documentElement.classList.add("js");

(function () {
  // Mobile navigation toggle
  var btn = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Publication search (publications page only)
  var input = document.getElementById("pub-search");
  if (!input) return;
  var items = Array.prototype.slice.call(document.querySelectorAll(".pub-section .pub"));
  var groups = document.querySelectorAll(".year-group");
  var sections = document.querySelectorAll(".pub-section");
  var count = document.querySelector(".pub-count");
  var empty = document.querySelector(".pub-empty");

  function update() {
    var q = input.value.trim().toLowerCase();
    var shown = 0;
    items.forEach(function (li) {
      var hit = !q || li.getAttribute("data-search").indexOf(q) !== -1;
      li.hidden = !hit;
      if (hit) shown++;
    });
    groups.forEach(function (g) { g.hidden = !g.querySelector(".pub:not([hidden])"); });
    sections.forEach(function (s) { s.hidden = !s.querySelector(".pub:not([hidden])"); });
    count.textContent = q ? shown + " of " + items.length + " publications match" : "";
    empty.hidden = shown !== 0;
  }
  input.addEventListener("input", update);
})();
