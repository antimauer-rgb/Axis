/* Axis landing page: motywy, reveal, parallax, tilt, pobieranie */
(function () {
  var THEMES = [
    { id: "segesta", name: "Segesta Sunset", tag: "Fiolet, złoto i róż zachodu słońca – klimat główny aplikacji.", sw: ["#9b6bff", "#ffb347", "#ff6fa5"],
      v: { "--accent": "#b48cff", "--accent2": "#ffb347", "--glow": "#ff6fa5", "--tint-a": "#5b2bd0", "--tint-b": "#ff6fa5", "--tint-c": "#ffb347", "--panel": "rgba(34,18,66,.42)", "--border": "rgba(214,190,255,.28)", "--text": "#f6f0ff", "--muted": "#b9a9d9", "--key-bg": "rgba(190,160,255,.16)", "--key-border": "rgba(230,210,255,.45)", "--key-glow": "rgba(255,111,165,.35)", "--dim": "rgba(14,6,30,.55)" } },
    { id: "ironman", name: "Iron Man", tag: "HUD, reaktor łukowy, hełm i linie technologiczne w czerwieni i złocie.", sw: ["#ff2a3d", "#ffc83d", "#9be8ff"],
      v: { "--accent": "#ffc83d", "--accent2": "#ff2a3d", "--glow": "#ff2a3d", "--tint-a": "#b3121f", "--tint-b": "#ff5a1f", "--tint-c": "#ffc83d", "--panel": "rgba(48,8,14,.46)", "--border": "rgba(255,200,61,.38)", "--text": "#fff5e0", "--muted": "#e0b79a", "--key-bg": "rgba(255,42,61,.18)", "--key-border": "rgba(255,200,61,.55)", "--key-glow": "rgba(255,200,61,.38)", "--dim": "rgba(26,3,6,.6)" } },
    { id: "spiderman", name: "Spider-Man", tag: "Czerwień i błękit, pajęcze sieci i sylwetka pająka.", sw: ["#ff2b35", "#2f6bff", "#ffffff"],
      v: { "--accent": "#ff4650", "--accent2": "#4d86ff", "--glow": "#2f6bff", "--tint-a": "#c4141e", "--tint-b": "#1c3f9e", "--tint-c": "#ff4650", "--panel": "rgba(14,20,56,.48)", "--border": "rgba(255,255,255,.3)", "--text": "#f4f7ff", "--muted": "#a9b6e0", "--key-bg": "rgba(77,134,255,.18)", "--key-border": "rgba(255,255,255,.5)", "--key-glow": "rgba(255,70,80,.4)", "--dim": "rgba(5,8,28,.6)" } },
    { id: "scarletwitch", name: "Scarlet Witch", tag: "Szkarłat i korale, magiczne runy, korona i iskry chaosu.", sw: ["#ff2d55", "#ff8a7a", "#5c0a28"],
      v: { "--accent": "#ff4d73", "--accent2": "#ff9a8a", "--glow": "#ff2d55", "--tint-a": "#a1123a", "--tint-b": "#ff2d55", "--tint-c": "#ff8a7a", "--panel": "rgba(44,6,24,.5)", "--border": "rgba(255,138,122,.38)", "--text": "#ffeef0", "--muted": "#e6aab5", "--key-bg": "rgba(255,45,85,.18)", "--key-border": "rgba(255,154,138,.55)", "--key-glow": "rgba(255,45,85,.45)", "--dim": "rgba(24,2,12,.6)" } },
    { id: "cyberneon", name: "Cyber Neon", tag: "Cyjan i magenta, neonowa siatka i glitch.", sw: ["#17e7ff", "#ff2bd6", "#0a0420"],
      v: { "--accent": "#17e7ff", "--accent2": "#ff2bd6", "--glow": "#ff2bd6", "--tint-a": "#0a4fd8", "--tint-b": "#ff2bd6", "--tint-c": "#17e7ff", "--panel": "rgba(8,6,34,.55)", "--border": "rgba(23,231,255,.4)", "--text": "#eafcff", "--muted": "#8cc9d6", "--key-bg": "rgba(23,231,255,.12)", "--key-border": "rgba(23,231,255,.6)", "--key-glow": "rgba(255,43,214,.45)", "--dim": "rgba(3,2,18,.62)" } },
    { id: "quantumfrost", name: "Quantum Frost", tag: "Lód, błękit i kryształowe blury.", sw: ["#b5f0ff", "#4aa3ff", "#ffffff"],
      v: { "--accent": "#9fe8ff", "--accent2": "#4aa3ff", "--glow": "#7fd2ff", "--tint-a": "#1a5fb4", "--tint-b": "#7fd2ff", "--tint-c": "#e6fbff", "--panel": "rgba(14,40,78,.42)", "--border": "rgba(200,240,255,.4)", "--text": "#f0fbff", "--muted": "#a6c9de", "--key-bg": "rgba(200,240,255,.16)", "--key-border": "rgba(220,247,255,.6)", "--key-glow": "rgba(127,210,255,.45)", "--dim": "rgba(4,14,34,.55)" } }
  ];
  var $ = function (s) { return document.querySelector(s); };
  var root = document.documentElement;
  var tabs = $("#themeTabs");

  function apply(t) {
    Object.keys(t.v).forEach(function (k) { root.style.setProperty(k, t.v[k]); });
    root.style.setProperty("--accent-url", "url(/assets/themes/" + t.id + "/accent.svg)");
    document.body.dataset.theme = t.id;
    $("#tName").textContent = t.name;
    $("#tTag").textContent = t.tag;
    $("#tSwatches").innerHTML = t.sw.map(function (c) { return '<i style="background:' + c + ';box-shadow:0 0 14px ' + c + '"></i>'; }).join("");
    $("#tEmblem").src = "/assets/themes/" + t.id + "/emblem.svg";
    $("#tExtra").src = "/assets/themes/" + t.id + "/extra.svg";
    $("#bgemblem").src = "/assets/themes/" + t.id + "/emblem.svg";
    $("#bgpattern").style.backgroundImage = "url(/assets/themes/" + t.id + "/pattern.svg)";
    Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b.dataset.id === t.id); });
    try { localStorage.setItem("axis.site.theme", t.id); } catch (e) {}
  }

  THEMES.forEach(function (t) {
    var b = document.createElement("button");
    b.dataset.id = t.id; b.setAttribute("role", "tab");
    b.innerHTML = '<i style="background:' + t.sw[0] + ';box-shadow:0 0 10px ' + t.sw[0] + '"></i>' + t.name;
    b.onclick = function () { apply(t); };
    tabs.appendChild(b);
  });

  // klawiatura demo
  var rows = [["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"], ["A", "S", "D", "F", "G", "H", "J", "K", "L"], ["Ctrl", "Win", "Alt", "Spacja", "Shift", "↵"]];
  var kb = $("#kb");
  rows.forEach(function (r, ri) {
    var d = document.createElement("div"); d.className = "r";
    r.forEach(function (k) {
      var e = document.createElement("div"); e.className = "k" + (k === "Spacja" ? " w4" : k.length > 2 ? " w2" : ""); e.textContent = k;
      e.addEventListener("pointerdown", function () { e.classList.add("p"); });
      ["pointerup", "pointerleave"].forEach(function (ev) { e.addEventListener(ev, function () { e.classList.remove("p"); }); });
      d.appendChild(e);
    });
    kb.appendChild(d);
  });

  var saved = "segesta"; try { saved = localStorage.getItem("axis.site.theme") || saved; } catch (e) {}
  apply(THEMES.filter(function (t) { return t.id === saved; })[0] || THEMES[0]);

  // reveal
  var io = new IntersectionObserver(function (es) { es.forEach(function (e, i) { if (e.isIntersecting) { setTimeout(function () { e.target.classList.add("in"); }, (i % 4) * 90); io.unobserve(e.target); } }); }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  // parallax + nawigacja
  var bg = $("#bgimg"), nav = $("#nav"), ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      bg.style.transform = "translate3d(0," + (-Math.min(y * 0.12, 60)) + "px,0) scale(1.05)";
      nav.classList.toggle("scrolled", y > 30);
      ticking = false;
    });
  }, { passive: true });

  // tilt kart
  if (matchMedia("(hover:hover)").matches) {
    document.querySelectorAll(".tilt").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = "perspective(800px) rotateY(" + x * 8 + "deg) rotateX(" + -y * 8 + "deg) translateY(-4px)";
      });
      c.addEventListener("pointerleave", function () { c.style.transform = ""; });
    });
  }

  // pobieranie: pliki z brancha "downloads" przez redirect Netlify; awaryjnie bezpośrednio z raw.githubusercontent
  var cfg = window.AXIS_CONFIG || {};
  var raw = "https://raw.githubusercontent.com/" + cfg.owner + "/" + cfg.repo + "/" + cfg.branch + "/";
  $("#repoLink").href = "https://github.com/" + cfg.owner + "/" + cfg.repo;
  if (/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)) {
    // podgląd lokalny: linki bezpośrednio do brancha downloads
    document.querySelectorAll("[data-file]").forEach(function (a) { a.href = raw + a.dataset.file; });
  }
  fetch(raw + "version.txt", { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) { if (t.trim()) $("#ver").textContent = t.trim(); }).catch(function () {});
})();
