(function () {
  const e = document.createElement("link").relList;
  if (e && e.supports && e.supports("modulepreload")) return;
  for (const o of document.querySelectorAll('link[rel="modulepreload"]')) n(o);
  new MutationObserver((o) => {
    for (const s of o)
      if (s.type === "childList")
        for (const c of s.addedNodes)
          c.tagName === "LINK" && c.rel === "modulepreload" && n(c);
  }).observe(document, { childList: !0, subtree: !0 });
  function i(o) {
    const s = {};
    return (
      o.integrity && (s.integrity = o.integrity),
      o.referrerPolicy && (s.referrerPolicy = o.referrerPolicy),
      o.crossOrigin === "use-credentials"
        ? (s.credentials = "include")
        : o.crossOrigin === "anonymous"
          ? (s.credentials = "omit")
          : (s.credentials = "same-origin"),
      s
    );
  }
  function n(o) {
    if (o.ep) return;
    o.ep = !0;
    const s = i(o);
    fetch(o.href, s);
  }
})();
const E = {};
function p(t, e) {
  E[t] = e;
}
function d(t) {
  return `<i class="fas ${t}"></i>`;
}
function a(t, e, i = !1) {
  return { label: t, href: e, secondary: i };
}
function g(t, e, i) {
  return { title: t, text: e, href: i, linkLabel: "Explore" };
}

function rehydrate(data) {
  // Convert {icon, label} markers back to "${d('fa-x')} Label" strings.
  function walk(node) {
    if (Array.isArray(node)) return node.map(walk);
    if (!node || typeof node !== "object") return node;
    if (typeof node.icon === "string" && typeof node.label === "string" && Object.keys(node).length === 2) {
      return d(node.icon) + " " + node.label;
    }
    const out = {};
    for (const k of Object.keys(node)) out[k] = walk(node[k]);
    return out;
  }
  return walk(data);
}
async function loadAndRender() {
  const slug = document.body.dataset.contentPage;
  if (!slug) { if (typeof F === "function") F(); return; }
  try {
    const res = await fetch("/content/" + slug + ".json", { cache: "no-store" });
    if (!res.ok) { console.error("[CMS] missing content for slug:", slug); return; }
    const data = await res.json();
    p(slug, rehydrate(data));
  } catch (err) {
    console.error("[CMS] load failed for", slug, err);
    return;
  }
  if (typeof F === "function") F();
}


function r(t) {
  return String(t)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function T(t = []) {
  return t.length
    ? `<div class="pmi-content-actions">${t.map((e) => `<a class="pmi-content-button${e.secondary ? " pmi-content-button-secondary" : ""}" href="${r(e.href)}">${r(e.label)}</a>`).join("")}</div>`
    : "";
}
function G(t) {
  if (!t) return "";
  const e = (t.tiles || [])
    .map(
      (i) =>
        `<article class="pmi-content-spotlight-tile"><div class="pmi-content-spotlight-icon"><i class="fas ${r(i.icon)}"></i></div><div><strong>${r(i.value)}</strong><span>${r(i.label)}</span></div></article>`,
    )
    .join("");
  return `<div class="pmi-content-spotlight"><span class="pmi-content-spotlight-badge">${r(t.badge)}</span><h3>${r(t.title)}</h3><p>${r(t.text)}</p><div class="pmi-content-spotlight-grid">${e}</div></div>`;
}
function U(t = []) {
  return t.length
    ? `<div class="pmi-content-card-grid">${t
        .map((e) => {
          const i = e.icon
              ? `<div class="pmi-content-icon"><i class="fas ${r(e.icon)}"></i></div>`
              : "",
            n = e.href
              ? `<a class="pmi-content-link-label" href="${r(e.href)}">${r(e.linkLabel || "Learn more")} <i class="fas fa-arrow-right"></i></a>`
              : "";
          return `<article class="pmi-content-card">${i}<h3>${r(e.title)}</h3><p>${r(e.text)}</p>${n}</article>`;
        })
        .join("")}</div>`
    : "";
}
function Y(t = []) {
  return t.length
    ? `<div class="pmi-content-proof-grid">${t.map((e) => `<article class="pmi-content-proof"><strong>${r(e.value)}</strong><span>${r(e.label)}</span><p>${r(e.text)}</p></article>`).join("")}</div>`
    : "";
}
function _(t = []) {
  return t.length
    ? `<div class="pmi-content-step-grid">${t.map((e) => `<article class="pmi-content-step"><div class="pmi-content-step-number">${r(e.step)}</div><h3>${r(e.title)}</h3><p>${r(e.text)}</p></article>`).join("")}</div>`
    : "";
}
function D(t, e, i = []) {
  return i.length
    ? `<section class="pmi-reuse-outcomes"><div class="pmi-container"><h2 class="pmi-reuse-outcomes-title">${r(t)}</h2>${e ? `<p class="pmi-reuse-outcomes-intro">${r(e)}</p>` : ""}<div class="pmi-reuse-outcomes-grid">${i.map((n) => `<article class="pmi-reuse-outcome-card"><div class="pmi-reuse-outcome-kpi"><i class="fas ${r(n.icon)}"></i>${r(n.value)}</div><h3>${r(n.title)}</h3><p>${r(n.text)}</p></article>`).join("")}</div></div></section>`
    : "";
}
function K(t) {
  const e = t.body
      ? `<div class="pmi-content-panel"><h2 class="pmi-content-section-title">${r(t.title)}</h2><p>${r(t.body)}</p></div>`
      : "",
    i = t.cards
      ? `<div><h2 class="pmi-content-section-title">${r(t.title)}</h2>${U(t.cards)}</div>`
      : "",
    n = t.proofs
      ? `<div><h2 class="pmi-content-section-title">${r(t.title)}</h2>${Y(t.proofs)}</div>`
      : "",
    o = t.steps
      ? `<div><h2 class="pmi-content-section-title">${r(t.title)}</h2>${_(t.steps)}</div>`
      : "",
    s = t.outcomes ? D(t.title, t.intro, t.outcomes) : "";
  return (
    s ||
    `<section class="pmi-content-section"><div class="pmi-container">${e || i || n || o}</div></section>`
  );
}
function J(t) {
  return t
    ? `<section class="pmi-reuse-final-cta"><div class="pmi-container"><div class="pmi-reuse-final-cta-inner"><h2>${r(t.title)}</h2><p>${r(t.text)}</p><div class="pmi-reuse-final-cta-actions">${T(t.actions)}</div></div></div></section>`
    : "";
}
function Q(t, e) {
  if (!t) return "";
  const i = t.signals
    .map(
      (n) =>
        `<article class="pmi-content-signal"><div class="pmi-content-icon"><i class="fas ${r(n.icon)}"></i></div><div><h3>${r(n.title)}</h3><p>${r(n.text)}</p></div></article>`,
    )
    .join("");
  return `<section class="pmi-content-section"><div class="pmi-container"><div class="pmi-content-conversion"><div class="pmi-content-conversion-panel"><h2>${r(t.title)}</h2><p>${r(t.text)}</p><div class="pmi-content-signal-list">${i}</div></div><div class="pmi-content-form-wrap"><h2>${r(t.form.title)}</h2><p>${r(t.form.text)}</p><form class="pmi-form pmi-content-form-grid"><input type="hidden" name="page" value="${r(e)}"><input type="hidden" name="inquiryType" value="${r(t.form.type)}"><div class="pmi-form-group"><label for="content-name">Full Name</label><input id="content-name" name="fullName" type="text" placeholder="Your name" required></div><div class="pmi-form-group"><label for="content-email">Email</label><input id="content-email" name="email" type="email" placeholder="your@email.com" required></div><div class="pmi-form-group"><label for="content-focus">Area of Interest</label><select id="content-focus" name="focus"><option value="">Select one</option><option value="services">Services</option><option value="memberships">Memberships</option><option value="investors">Investors</option><option value="sectors">Sectors</option><option value="resources">Resources</option><option value="company">Company</option></select></div><div class="pmi-form-group"><label for="content-company">Company</label><input id="content-company" name="company" type="text" placeholder="Company or organization"></div><div class="pmi-form-group pmi-form-group-full"><label for="content-message">Message</label><textarea id="content-message" name="message" rows="5" placeholder="Tell PMI what you want to discuss" required></textarea></div><div class="pmi-form-group pmi-form-group-full"><button class="pmi-content-button" type="submit">${r(t.form.buttonLabel)}</button><p class="pmi-content-form-note">The current prototype simulates successful delivery and is ready for backend wiring later.</p></div></form></div></div></div></section>`;
}
function X(t) {
  const e = t.theme || "default",
    i = t.finalCta
      ? J(t.finalCta)
      : t.cta
        ? `<section class="pmi-content-section"><div class="pmi-container"><div class="pmi-content-cta"><h2>${r(t.cta.title)}</h2><p>${r(t.cta.text)}</p>${T(t.cta.actions)}</div></div></section>`
        : "",
    n = t.heroBg
      ? `style="background-image: url('${r(t.heroBg)}'); background-size: cover; background-position: center; position: relative;"`
      : "";
  return `
    <section class="pmi-content-hero pmi-content-hero-${r(e)}" ${n}>
      ${t.heroBg ? '<div style="position:absolute;inset:0;background:rgba(0,0,0,0.45);z-index:0;"></div>' : ""}
      <div class="pmi-container" style="${t.heroBg ? "position:relative;z-index:1;" : ""}">
        <div class="pmi-content-hero-grid">
          <div>
            <span class="pmi-content-eyebrow">${t.eyebrow}</span>
            <h1 class="pmi-content-title">${r(t.title)}</h1>
            <p class="pmi-content-lead">${r(t.intro)}</p>
            ${T(t.actions)}
          </div>
        </div>
      </div>
    </section>
    ${t.sections.map(K).join("")}
    ${Q(t.conversion, t.title)}
    ${i}
  `;
}
function F() {
  const t = document.getElementById("pmi-content-page"),
    e = document.body.dataset.contentPage;
  if (!t || !e || !E[e]) return;
  const i = E[e],
    n = i.theme || e.split("-")[0] || "default";
  ((document.body.className = document.body.className
    .split(" ")
    .filter((s) => s && !s.startsWith("pmi-content-theme-"))
    .join(" ")),
    document.body.classList.add(`pmi-content-theme-${n}`),
    (t.innerHTML = X(i)),
    (document.title = `${i.title} | PMI Investment S.A.C`));
  const o = document.querySelector('meta[name="description"]');
  o && o.setAttribute("content", i.description);
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", loadAndRender) : loadAndRender();
function Z() {
  console.log(
    "[PMI Home] setupHomeStats() - Inicializando animación de contadores",
  );
  const t = document.querySelectorAll(".pmi-home-stat-number");
  if (!t.length) {
    console.log("[PMI Home] No se encontraron contadores");
    return;
  }
  console.log(`[PMI Home] Encontrados ${t.length} contadores`);
  const e = () => {
      (console.log("[PMI Home] animateCounters() - Iniciando animación"),
        t.forEach((n) => {
          const o = parseInt(n.getAttribute("data-count"), 10),
            c = o / (2e3 / 16);
          let l = 0;
          const h = () => {
            ((l += c),
              l < o
                ? ((n.textContent = Math.floor(l)), requestAnimationFrame(h))
                : ((n.textContent = o),
                  console.log(`[PMI Home] Contador completado: ${o}`)));
          };
          h();
        }));
    },
    i = document.querySelector(".pmi-home-stats");
  if (i) {
    console.log(
      "[PMI Home] Sección de estadísticas encontrada, configurando IntersectionObserver",
    );
    const n = new IntersectionObserver(
      (o) => {
        o.forEach((s) => {
          (console.log(
            `[PMI Home] IntersectionObserver: isIntersecting = ${s.isIntersecting}`,
          ),
            s.isIntersecting &&
              (e(),
              n.disconnect(),
              console.log(
                "[PMI Home] Observer desconectado después de activación",
              )));
        });
      },
      { threshold: 0.4 },
    );
    (n.observe(i),
      console.log(
        "[PMI Home] Observer configurado para sección de estadísticas",
      ));
  } else console.log("[PMI Home] No se encontró la sección .pmi-home-stats");
}
function ee() {
  console.log(
    "[PMI Home] setupHomeTestimonialSlider() - Inicializando carrusel",
  );
  const t = document.querySelector(".pmi-home-slider");
  if (!t) {
    console.log("[PMI Home] No se encontró el carrusel .pmi-home-slider");
    return;
  }
  const e = t.querySelectorAll(".pmi-home-slide"),
    i = t.querySelector(".pmi-home-slider-prev"),
    n = t.querySelector(".pmi-home-slider-next"),
    o = t.querySelectorAll(".pmi-home-slider-dot");
  let s = 0;
  console.log(
    `[PMI Home] Carrusel encontrado: ${e.length} slides, ${o.length} dots`,
  );
  const c = (l) => {
    (console.log(`[PMI Home] showSlide(${l}) - Cambiando a slide ${l + 1}`),
      e.forEach((h) => h.classList.remove("active")),
      o.forEach((h) => h.classList.remove("active")),
      e[l].classList.add("active"),
      o[l].classList.add("active"),
      (s = l));
  };
  (i &&
    (i.addEventListener("click", () => {
      (console.log("[PMI Home] Botón anterior clickeado"),
        c((s - 1 + e.length) % e.length));
    }),
    console.log("[PMI Home] Botón anterior configurado")),
    n &&
      (n.addEventListener("click", () => {
        (console.log("[PMI Home] Botón siguiente clickeado"),
          c((s + 1) % e.length));
      }),
      console.log("[PMI Home] Botón siguiente configurado")),
    o.forEach((l, h) => {
      l.addEventListener("click", () => {
        (console.log(`[PMI Home] Dot ${h} clickeado`), c(h));
      });
    }),
    console.log("[PMI Home] Dots configurados"),
    t.getAttribute("data-autoplay") === "true"
      ? (console.log("[PMI Home] Autoplay activado (5000ms)"),
        setInterval(() => {
          (console.log("[PMI Home] Autoplay: Cambiando slide automáticamente"),
            c((s + 1) % e.length));
        }, 5e3))
      : console.log("[PMI Home] Autoplay desactivado"),
    console.log("[PMI Home] Carrusel configurado exitosamente"));
}
function te() {
  console.log("[PMI Home] setupHomeContactForm() - Configurando formulario");
  const t = document.getElementById("homeContactForm");
  if (!t) {
    console.log("[PMI Home] No se encontró el formulario #homeContactForm");
    return;
  }
  (console.log("[PMI Home] Formulario encontrado, configurando evento submit"),
    t.addEventListener("submit", function (e) {
      (console.log("[PMI Home] Formulario enviado"), e.preventDefault());
      const i = this.querySelector('button[type="submit"]'),
        n = i.textContent;
      (console.log("[PMI Home] Deshabilitando botón de envío"),
        (i.disabled = !0),
        (i.textContent = "Sending..."),
        setTimeout(() => {
          (console.log("[PMI Home] Simulación de envío completada"),
            alert(
              "Thank you for your message! We will contact you within 1-2 business days.",
            ),
            t.reset(),
            (i.disabled = !1),
            (i.textContent = n),
            console.log("[PMI Home] Formulario reseteado, botón habilitado"));
        }, 1e3));
    }),
    console.log("[PMI Home] Formulario configurado exitosamente"));
}
function N() {
  (console.log("[PMI Home] ========================================"),
    console.log("[PMI Home] initHomePage() - INICIANDO"),
    console.log("[PMI Home] ========================================"),
    console.log("[PMI Home] Configurando estadísticas..."),
    Z(),
    console.log("[PMI Home] Configurando carrusel de testimonios..."),
    ee(),
    console.log("[PMI Home] Configurando formulario de contacto..."),
    te(),
    console.log("[PMI Home] ========================================"),
    console.log("[PMI Home] initHomePage() - COMPLETADO"),
    console.log("[PMI Home] ========================================"));
}
document.body.classList.contains("pmi-home-body") &&
  document.addEventListener("DOMContentLoaded", N);
const ie = `<!-- PMI Header Component - Three Level Navigation -->
<header class="pmi-header pmi-sticky-navigation" data-sticky-navigation>
  
  <!-- LEVEL 1: TOP BAR (white background, height: 48px) -->
  <div class="pmi-top-bar">
    <div class="pmi-container pmi-top-bar-inner">

      <!-- LEFT: address + phone -->
      <div class="pmi-top-bar-left">
        <span class="pmi-top-bar-item">
          <i class="fa fa-map-marker pmi-top-bar-icon"></i>
          Jr. Verrochio 222 San Borja | Lima - Peru
        </span>
        <span class="pmi-top-bar-divider"></span>
        <span class="pmi-top-bar-item">
          <i class="fa fa-phone pmi-top-bar-icon"></i>
          +51-925038820
        </span>
      </div>

      <!-- RIGHT: email | social icons | Portfolio | Contact | lang switcher -->
      <div class="pmi-top-bar-right">

        <span class="pmi-top-bar-item">
          <i class="fa fa-envelope-o pmi-top-bar-icon"></i>
          <a href="mailto:alxmalaga@hispeed.ch" class="pmi-top-bar-link">
            alxmalaga@hispeed.ch
          </a>
        </span>

        <span class="pmi-top-bar-divider"></span>

        <div class="pmi-top-bar-social">
          <button type="button" class="pmi-top-bar-social-icon" aria-label="Facebook (coming soon)" disabled>
            <i class="fa fa-facebook"></i>
          </button>
          <button type="button" class="pmi-top-bar-social-icon" aria-label="LinkedIn (coming soon)" disabled>
            <i class="fa fa-linkedin"></i>
          </button>
          <button type="button" class="pmi-top-bar-social-icon" aria-label="Twitter (coming soon)" disabled>
            <i class="fa fa-twitter"></i>
          </button>
          <button type="button" class="pmi-top-bar-social-icon" aria-label="Instagram (coming soon)" disabled>
            <i class="fa fa-instagram"></i>
          </button>
        </div>

        <span class="pmi-top-bar-divider"></span>

        <a href="/portfolio/" class="pmi-top-bar-link pmi-top-bar-portfolio">
          <i class="fa fa-briefcase pmi-top-bar-icon"></i> Portfolio
        </a>

        <span class="pmi-top-bar-divider"></span>

        <!-- Contact lives here in the top bar — NOT in the main nav -->
        <a href="/contact/" class="pmi-top-bar-link pmi-top-bar-contact">
          <i class="fa fa-envelope pmi-top-bar-icon"></i> Contact
        </a>

        <span class="pmi-top-bar-divider"></span>

        <!-- Language switcher — flag icons -->
        <div class="pmi-lang-switcher">
          <button class="pmi-lang-current-btn" id="pmi-lang-current-btn" aria-haspopup="listbox" aria-label="Select language">
            <img src="https://flagcdn.com/w40/pe.png" alt="ES" class="pmi-lang-flag" id="pmi-lang-current-flag" width="24" height="24">
            <span class="pmi-lang-current-label" id="pmi-lang-current-label">ES</span>
            <i class="fa fa-caret-down pmi-lang-caret"></i>
          </button>
          <div class="pmi-lang-dropdown-menu" role="listbox">
            <button class="pmi-lang-option pmi-lang-option--active" data-lang="es" data-flag="https://flagcdn.com/w40/pe.png" data-label="Español" role="option">
              <img src="https://flagcdn.com/w40/pe.png" alt="Perú" class="pmi-lang-flag" width="22" height="22">
              <span>Español</span>
            </button>
            <button class="pmi-lang-option" data-lang="en" data-flag="https://flagcdn.com/w40/gb.png" data-label="English" role="option">
              <img src="https://flagcdn.com/w40/gb.png" alt="UK" class="pmi-lang-flag" width="22" height="22">
              <span>English</span>
            </button>
            <button class="pmi-lang-option" data-lang="de" data-flag="https://flagcdn.com/w40/de.png" data-label="Deutsch" role="option">
              <img src="https://flagcdn.com/w40/de.png" alt="DE" class="pmi-lang-flag" width="22" height="22">
              <span>Deutsch</span>
            </button>
          </div>
        </div>

      </div><!-- /.pmi-top-bar-right -->
    </div><!-- /.pmi-container -->
  </div><!-- /.pmi-top-bar -->

  <!-- LEVEL 2: MIDDLE BAR (transparent over hero, min-height: 152px) -->
  <div class="pmi-middle-bar" id="pmi-middle-bar">
    <div class="pmi-container">
      <div class="pmi-middle-bar-inner">
        
        <!-- LEFT: PMI logo -->
        <div class="pmi-logo">
          <a href="/" aria-label="PMI Investment home">
            <img src="/assets/images/pmi-logo.png" alt="PMI Investment">
          </a>
        </div>

        <!-- RIGHT: Three stat boxes + CTA button -->
        <div class="pmi-middle-bar-right">
          <div class="pmi-stat-boxes">
            <div class="pmi-stat-box">
              <div class="pmi-stat-number">Number #1</div>
              <div class="pmi-stat-label">in Peru</div>
            </div>
            <div class="pmi-stat-box">
              <div class="pmi-stat-number">Industry Standard</div>
              <div class="pmi-stat-label">ISO 20022</div>
            </div>
            <div class="pmi-stat-box">
              <div class="pmi-stat-number">Trusted By</div>
              <div class="pmi-stat-label">20,000 Customers</div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>

  <!-- LEVEL 3: MAIN NAV BAR (blue background) -->
  <div class="pmi-header-main" id="pmi-header-main">
    <div class="pmi-container">
      <nav class="pmi-navigation">

        <!-- Mobile Toggle -->
        <button class="pmi-menu-toggle" aria-label="Toggle menu">
          <span></span>
          <span></span>
          <span></span>
        </button>

        <!-- Menu -->
        <ul class="pmi-nav-menu">

          <!-- Home -->
          <li class="pmi-nav-item">
            <a href="/" class="pmi-nav-link">Home</a>
          </li>

          <!-- Our Company -->
          <li class="pmi-nav-item pmi-nav-dropdown">
            <a href="/company/" class="pmi-nav-link">Our Company <i class="fa fa-angle-down pmi-dropdown-arrow"></i></a>
            <ul class="pmi-submenu">
              <li><a href="/company/profile/">Company Profile</a></li>
              <li><a href="/company/team/">About Our Team</a></li>
              <li><a href="/company/mission-vision/">Mission and Vision</a></li>
              <li><a href="/company/value-proposition/">Value Proposition</a></li>
            </ul>
          </li>

          <!-- Our Services -->
          <li class="pmi-nav-item pmi-nav-dropdown">
            <a href="/services/" class="pmi-nav-link">Our Services <i class="fa fa-angle-down pmi-dropdown-arrow"></i></a>
            <ul class="pmi-submenu">
              <li><a href="/services/opening-markets/">Opening Markets</a></li>
              <li><a href="/services/capital-raising/">Capital Raising</a></li>
              <li><a href="/services/strategy-development/">Strategy Development</a></li>
            </ul>
          </li>

          <!-- Memberships -->
          <li class="pmi-nav-item pmi-nav-dropdown">
            <a href="/memberships/" class="pmi-nav-link">Memberships <i class="fa fa-angle-down pmi-dropdown-arrow"></i></a>
            <ul class="pmi-submenu">
              <li><a href="/memberships/how-it-works/">How does it work</a></li>
              <li><a href="/memberships/gold/">Gold Services</a></li>
              <li><a href="/memberships/silver/">Silver Services</a></li>
              <li><a href="/memberships/copper/">Copper Services</a></li>
            </ul>
          </li>

          <!-- Investors -->
          <li class="pmi-nav-item pmi-nav-dropdown">
            <a href="/investors/" class="pmi-nav-link">Investors <i class="fa fa-angle-down pmi-dropdown-arrow"></i></a>
            <ul class="pmi-submenu">
              <li><a href="/investors/information/">Information for Investors</a></li>
              <li><a href="/investors/support/">Investor Support</a></li>
              <li><a href="/investors/mining-opportunities/">Mining Business Opportunities</a></li>
              <li><a href="/investors/agro/">Agro Business Opportunities</a></li>
              <li><a href="/investors/manufacturing/">Manufacturing Business Opportunities</a></li>
            </ul>
          </li>

          <!-- Sectors -->
          <li class="pmi-nav-item pmi-nav-dropdown">
            <a href="/sectors/" class="pmi-nav-link">Sectors <i class="fa fa-angle-down pmi-dropdown-arrow"></i></a>
            <ul class="pmi-submenu">
              <li><a href="/sectors/mining/">Mining</a></li>
              <li><a href="/sectors/agro/">Agriculture</a></li>
              <li><a href="/sectors/manufacturing/">Manufacturing</a></li>
            </ul>
          </li>

          <!-- Events -->
          <li class="pmi-nav-item pmi-nav-dropdown">
            <a href="/events/" class="pmi-nav-link">Events <i class="fa fa-angle-down pmi-dropdown-arrow"></i></a>
            <ul class="pmi-submenu">
              <li><a href="/events/international/">International</a></li>
              <li><a href="/events/financial/">Financial</a></li>
              <li><a href="/events/mining/">Mining</a></li>
            </ul>
          </li>

          <!-- Resources -->
          <li class="pmi-nav-item pmi-nav-dropdown">
            <a href="/resources/" class="pmi-nav-link">Resources <i class="fa fa-angle-down pmi-dropdown-arrow"></i></a>
            <ul class="pmi-submenu">
              <li><a href="/resources/peruvian-market/">Peruvian Market</a></li>
              <li><a href="/resources/insights/">Insights</a></li>
              <li><a href="/resources/prd/">Prototype PRD</a></li>
            </ul>
          </li>

          <!-- NOTE: Contact has been moved to the top bar (pmi-top-bar-contact) -->
          <!-- It should NOT appear in the main nav menu -->

        </ul>
      </nav>
    </div>
  </div>
</header>`,
  ne = `<!-- PMI Footer Component -->
<footer class="pmi-footer">
  <div class="pmi-container">
    <div class="pmi-footer-content">
      <div class="pmi-footer-column pmi-footer-column-brand">
        <div class="pmi-footer-brand pmi-mb-3">
          <div class="pmi-footer-brand-mark">
            <i class="fa fa-mountain"></i>
          </div>
          <div>
            <span class="pmi-footer-kicker">Peru Investment Management</span>
            <span class="pmi-footer-brand-name">PMI INVESTMENT</span>
          </div>
        </div>
        <p class="pmi-footer-description pmi-mb-3">
          PMI Investment S.A.C. estructura conversaciones de crecimiento,
          apertura de mercados y preparación de capital para empresas,
          inversionistas y aliados estratégicos en Perú.
        </p>
        <div class="pmi-footer-tags pmi-mb-3">
          <span>Growth Advisory</span>
          <span>Capital Readiness</span>
          <span>Market Entry</span>
        </div>
        <a class="pmi-footer-primary-link" href="/contact/">Open a Conversation</a>
        <div class="pmi-social-links">
          <button type="button" class="pmi-social-link" aria-label="Facebook (coming soon)" disabled>
            <i class="fa fa-facebook"></i>
          </button>
          <button type="button" class="pmi-social-link" aria-label="LinkedIn (coming soon)" disabled>
            <i class="fa fa-linkedin"></i>
          </button>
          <button type="button" class="pmi-social-link" aria-label="Twitter (coming soon)" disabled>
            <i class="fa fa-twitter"></i>
          </button>
          <button type="button" class="pmi-social-link" aria-label="Instagram (coming soon)" disabled>
            <i class="fa fa-instagram"></i>
          </button>
        </div>
      </div>

      <div class="pmi-footer-column">
        <h3 class="pmi-footer-title">Navigate</h3>
        <ul class="pmi-footer-links">
          <li><a href="/">Home</a></li>
          <li><a href="/company/">Our Company</a></li>
          <li><a href="/services/">Our Services</a></li>
          <li><a href="/memberships/">Memberships</a></li>
          <li><a href="/investors/">Investors</a></li>
          <li><a href="/resources/">Resources</a></li>
          <li><a href="/contact/">Contact</a></li>
        </ul>
        <div class="pmi-footer-mini-card">
          <span class="pmi-footer-mini-label">Best next step</span>
          <strong>Use the contact route to qualify the right service, membership or investor track.</strong>
        </div>
      </div>

      <div class="pmi-footer-column">
        <h3 class="pmi-footer-title">Contact</h3>
        <div class="pmi-contact-info">
          <div class="pmi-contact-item pmi-mb-2">
            <i class="fa fa-map-marker"></i>
            <div>
              <strong>Oficina Principal</strong>
              <span>Lima, Perú</span>
            </div>
          </div>
          <div class="pmi-contact-item pmi-mb-2">
            <i class="fa fa-phone"></i>
            <div>
              <strong>Teléfono</strong>
              <span>+51-925038820</span>
            </div>
          </div>
          <div class="pmi-contact-item pmi-mb-2">
            <i class="fa fa-envelope"></i>
            <div>
              <strong>Email</strong>
              <span>info@pmi-investment.com</span>
            </div>
          </div>
          <div class="pmi-contact-item">
            <i class="fa fa-clock-o"></i>
            <div>
              <strong>Horario de Atención</strong>
              <span>Lun - Vie: 10:00 - 18:00</span>
            </div>
          </div>
        </div>
        <div class="pmi-footer-contact-actions">
          <a href="mailto:info@pmi-investment.com">Email PMI</a>
          <a href="tel:+51925038820">Call PMI</a>
        </div>
      </div>
    </div>

    <!-- Copyright -->
    <div class="pmi-footer-bottom">
      <div class="pmi-footer-copyright">
        <p>&copy; 2026 PMI Investment S.A.C. Todos los derechos reservados.</p>
      </div>
      <div class="pmi-footer-legal">
        <a href="tel:+51925038820">Llámanos</a>
        <a href="mailto:info@pmi-investment.com">Escríbenos</a>
      </div>
    </div>
  </div>
</footer>`;
function oe() {
  return (
    document.getElementById("pmi-header-root") ||
    document.getElementById("pmi-header")
  );
}
function ae() {
  return window.location.pathname.endsWith("/")
    ? window.location.pathname
    : `${window.location.pathname}/`;
}
function se(t) {
  try {
    const e = new URL(t, window.location.origin).pathname;
    return e.endsWith("/") ? e : `${e}/`;
  } catch {
    return "/";
  }
}
function q() {
  const t = document.querySelector(".pmi-header");
  if (!t) return;
  /* Home page: full header (top bar + middle bar + nav) offsets hero content.
     Other pages: only the visible header (typically just nav bar). */
  const isHome = document.body.classList.contains("pmi-home-body");
  const offset = isHome
    ? t.offsetHeight
    : (t.querySelector(".pmi-header-main")?.offsetHeight || t.offsetHeight);
  document.documentElement.style.setProperty("--pmi-header-offset", `${offset}px`);
}
function re() {
  try {
    const t = document.querySelector(".pmi-header-main"),
      e = document.querySelector(".pmi-header");
    if (!t) return;
    if (t.dataset.stickyBound === "true") {
      /* already initialized */
    } else {
      t.dataset.stickyBound = "true";
    }
    const i = document.querySelector(".pmi-middle-bar"),
      n = () => {
        if (!i) return 16;
        const rect = i.getBoundingClientRect();
        return rect.top + window.scrollY + i.offsetHeight;
      };
    const s = () => {
      try {
        const c = t.classList.contains("pmi-header-scrolled"),
          o = n(),
          l = o + 24,
          h = o - 24;
        if (!c && window.scrollY >= l) {
          t.classList.add("pmi-header-scrolled");
          e && e.classList.add("pmi-header-condensed");
          document.body.classList.add("pmi-nav-is-fixed");
          return;
        }
        c &&
          window.scrollY <= h &&
          (t.classList.remove("pmi-header-scrolled"),
          e && e.classList.remove("pmi-header-condensed"),
          document.body.classList.remove("pmi-nav-is-fixed"));
      } catch (err) {
        console.error("[PMI Sticky] Error in scroll handler:", err);
      }
    }; // Store s on window so we can remove it later
    if (window._pmiStickyScrollHandler) {
      window.removeEventListener("scroll", window._pmiStickyScrollHandler);
      window.removeEventListener("resize", window._pmiStickyScrollHandler);
    }
    window._pmiStickyScrollHandler = s;
    (window.addEventListener("scroll", s, { passive: !0 }),
      window.addEventListener("resize", s, { passive: !0 }),
      s(),
      q());
  } catch (err) {
    console.error("[PMI Sticky] Error initializing sticky navigation:", err);
  }
}
function ce() {
  const t = document.querySelector(".pmi-menu-toggle"),
    e = document.querySelector(".pmi-nav-menu");
  !t ||
    !e ||
    t.dataset.bound === "true" ||
    ((t.dataset.bound = "true"),
    t.addEventListener("click", () => {
      e.classList.toggle("pmi-nav-open");
    }),
    document
      .querySelectorAll(".pmi-nav-dropdown > .pmi-nav-link")
      .forEach((i) => {
        i.dataset.bound !== "true" &&
          ((i.dataset.bound = "true"),
          i.addEventListener("click", (n) => {
            if (window.innerWidth > 767) return;
            n.preventDefault();
            const o = i.closest(".pmi-nav-dropdown"),
              s = o.classList.contains("pmi-mobile-open");
            (document
              .querySelectorAll(".pmi-nav-dropdown.pmi-mobile-open")
              .forEach((c) => {
                c !== o && c.classList.remove("pmi-mobile-open");
              }),
              o.classList.toggle("pmi-mobile-open", !s));
          }));
      }),
    window.addEventListener("resize", () => {
      window.innerWidth > 767 &&
        (e.classList.remove("pmi-nav-open"),
        document
          .querySelectorAll(".pmi-nav-dropdown.pmi-mobile-open")
          .forEach((i) => {
            i.classList.remove("pmi-mobile-open");
          }));
    }));
}
function le() {
  const t = document.getElementById("pmi-lang-current-label"),
    e = document.querySelectorAll(".pmi-lang-option");
  if (!t || !e.length) return;
  const i = (o) => {
    const s = ["es", "en", "de"].includes(o) ? o : "es";
    try {
      localStorage.setItem("pmi-lang", s);
    } catch {}
    ((t.textContent = s.toUpperCase()),
      e.forEach((c) => {
        c.classList.toggle("pmi-lang-option--active", c.dataset.lang === s);
      }));
  };
  let n = "es";
  try {
    n = localStorage.getItem("pmi-lang") || "es";
  } catch {}
  (i(n),
    e.forEach((o) => {
      o.dataset.bound !== "true" &&
        ((o.dataset.bound = "true"),
        o.addEventListener("click", () => i(o.dataset.lang)));
    }));
}
function pe() {
  const t = ae();
  document.querySelectorAll(".pmi-nav-link, .pmi-submenu a").forEach((e) => {
    const i = se(e.href);
    if (i !== "/" ? t === i || t.startsWith(i) : t === "/") {
      (e.classList.add("active"), e.setAttribute("aria-current", "page"));
      const o = e.closest(".pmi-nav-dropdown");
      if (o) {
        const s = o.querySelector(":scope > .pmi-nav-link");
        s && s.classList.add("active");
      }
    }
  });
}
async function de() {
  const t = oe();
  if (!t) return;
  const i = new DOMParser().parseFromString(ie, "text/html");
  (t.replaceChildren(...i.body.childNodes),
    re(),
    ce(),
    le(),
    pe(),
    window.__pmiHeaderOffsetResizeBound !== !0 &&
      (window.addEventListener("resize", q, { passive: !0 }),
      (window.__pmiHeaderOffsetResizeBound = !0)),
    q());
}
async function ue() {
  const t = document.getElementById("pmi-footer");
  if (!t) return;
  const i = new DOMParser().parseFromString(ne, "text/html");
  t.replaceChildren(...i.body.childNodes);
}
const j = {
  "/": {
    title:
      "PMI Investment S.A.C - Consultoría Financiera y Gestión de Inversiones",
    description:
      "PMI Investment S.A.C ofrece consultoría financiera, gestión de inversiones y servicios empresariales en Perú. Especialistas en mercados de capital, desarrollo estratégico y blockchain.",
    file: "index.html",
  },
  "/pages/home/": {
    title:
      "PMI Investment S.A.C - Consultoría Financiera y Gestión de Inversiones",
    description:
      "PMI Investment S.A.C ofrece consultoría financiera, gestión de inversiones y servicios empresariales en Perú. Especialistas en mercados de capital, desarrollo estratégico y blockchain.",
    file: "index.html",
  },
  "/services/": {
    title: "Our Services – PMP Investment S.A.C | PMI Investment S.A.C",
    description: "Descripción de la página services",
    file: "pages/services/index.html",
  },
  "/pages/services/": {
    title: "Our Services – PMP Investment S.A.C | PMI Investment S.A.C",
    description: "Descripción de la página services",
    file: "pages/services/index.html",
  },
  "/portfolio/": {
    title: "Portafolio de Casos | PMI Investment S.A.C",
    description:
      "Casos seleccionados de PMI Investment sobre fundraising, gobierno de capital y control financiero",
    file: "pages/portfolio/index.html",
  },
  "/pages/portfolio/": {
    title: "Portafolio de Casos | PMI Investment S.A.C",
    description:
      "Casos seleccionados de PMI Investment sobre fundraising, gobierno de capital y control financiero",
    file: "pages/portfolio/index.html",
  },
  "/resources/": {
    title: "Resources | PMI Investment S.A.C",
    description: "Resources at PMI Investment S.A.C",
    file: "resources/index.html",
  },
  "/resources/peruvian-market/": {
    title: "Peruvian Market | PMI Investment S.A.C",
    description: "Peruvian Market resource at PMI Investment S.A.C",
    file: "resources/peruvian-market/index.html",
  },
  "/resources/insights/": {
    title: "Insights | PMI Investment S.A.C",
    description: "Insights at PMI Investment S.A.C",
    file: "resources/insights/index.html",
  },
  "/resources/prd/": {
    title: "Prototype PRD | PMI Investment S.A.C",
    description: "Project requirements for the PMI static prototype.",
    file: "resources/prd/index.html",
  },
  "/consultoria-financiera/": {
    title: "Consultoría Financiera para MiPyMEs | PMI Investment S.A.C",
    description:
      "Orden financiero, control de caja, presupuestos y acompañamiento gerencial para micro y pequeñas empresas en Perú",
    file: "pages/consultoria-financiera/index.html",
  },
  "/pages/consultoria-financiera/": {
    title: "Consultoría Financiera para MiPyMEs | PMI Investment S.A.C",
    description:
      "Orden financiero, control de caja, presupuestos y acompañamiento gerencial para micro y pequeñas empresas en Perú",
    file: "pages/consultoria-financiera/index.html",
  },
  "/consultoria-financiera/servicios/": {
    title: "Servicios de Consultoría Financiera | PMI Investment S.A.C",
    description:
      "Servicios detallados de consultoría financiera para MiPyMEs: flujo de caja, costos, presupuestos, financiamiento y control gerencial",
    file: "pages/consultoria-financiera/servicios/index.html",
  },
  "/pages/consultoria-financiera/servicios/": {
    title: "Servicios de Consultoría Financiera | PMI Investment S.A.C",
    description:
      "Servicios detallados de consultoría financiera para MiPyMEs: flujo de caja, costos, presupuestos, financiamiento y control gerencial",
    file: "pages/consultoria-financiera/servicios/index.html",
  },
  "/consultoria-financiera/contacto/": {
    title: "Contacto - Consultoría Financiera | PMI Investment S.A.C",
    description:
      "Solicita información sobre nuestros servicios de consultoría financiera para MiPyMEs. Diagnóstico inicial sin costo",
    file: "pages/consultoria-financiera/contacto/index.html",
  },
  "/pages/consultoria-financiera/contacto/": {
    title: "Contacto - Consultoría Financiera | PMI Investment S.A.C",
    description:
      "Solicita información sobre nuestros servicios de consultoría financiera para MiPyMEs. Diagnóstico inicial sin costo",
    file: "pages/consultoria-financiera/contacto/index.html",
  },
};
function k(t) {
  return !t || t === "/index.html" ? "/" : t.endsWith("/") ? t : `${t}/`;
}
function me(t) {
  return t != null && t.file
    ? t.file.startsWith("/")
      ? t.file
      : `/${t.file.replace(/index\.html$/, "")}`
    : null;
}
function ge(t) {
  const e = k(t),
    i = j[e];
  if (i) {
    document.title = i.title;
    const n = document.querySelector('meta[name="description"]');
    n && n.setAttribute("content", i.description);
    const o = me(i) || e;
    window.location.href = o;
  } else console.warn(`Ruta no encontrada: ${t}`);
}
function W() {
  window.location.protocol !== "file:" &&
    document.addEventListener("click", function (t) {
      const e = t.target.closest("a");
      if (!e) return;
      const i = e.getAttribute("href");
      if (
        i &&
        i.startsWith("/") &&
        !i.startsWith("//") &&
        !i.includes("mailto:") &&
        !i.includes("tel:")
      ) {
        const n = k(i);
        j[n] && (t.preventDefault(), ge(n));
      }
    });
}
function he() {
  W();
  const t = k(window.location.pathname);
  document.querySelectorAll("a[href]").forEach((e) => {
    k(e.getAttribute("href")) === t && e.classList.add("active");
  });
}
function B(t) {
  return String(t)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
const C = {
  title: "Case Outcomes Framework",
  intro:
    "Reusable outcome cards designed to be replicated on Investors, Services, and Sectors pages with the same visual language and conversion intent.",
  outcomes: [
    {
      icon: "fa-line-chart",
      value: "28%",
      title: "Faster qualification cycles",
      text: "Opportunity screening and investor-fit alignment reduce wasted cycles and improve mandate quality before formal diligence starts.",
    },
    {
      icon: "fa-handshake-o",
      value: "3x",
      title: "Stronger partner conversion",
      text: "Structured narratives and clear execution checkpoints improve confidence for family offices, funds, and strategic partners.",
    },
    {
      icon: "fa-shield",
      value: "40%",
      title: "Better risk visibility",
      text: "Governance, reporting readiness, and documentation standards deliver clearer downside visibility across transaction phases.",
    },
    {
      icon: "fa-globe",
      value: "24/7",
      title: "Market narrative continuity",
      text: "Consistent positioning across channels keeps issuer, investor, and advisory conversations synchronized from first contact to close.",
    },
  ],
};
class fe {
  constructor() {
    ((this.components = {}), this.init());
  }
  init() {
    document.readyState === "loading"
      ? document.addEventListener("DOMContentLoaded", () => this.setup())
      : this.setup();
  }
  async setup() {
    (console.log("PMI Static Prototype - Inicializando..."),
      await de(),
      await ue(),
      he(),
      W(),
      this.setupLazyLoading(),
      this.setupAnimations(),
      this.setupForms(),
      this.setupLightbox(),
      this.setupSliders(),
      this.setupHomeHeroCarousel(),
      this.setupBackToTop(),
      this.setupGlobalEvents(),
      document.getElementById("pmi-home-outcomes-mount") &&
        (document.getElementById("pmi-home-outcomes-mount").outerHTML = D(
          C.title,
          C.intro,
          C.outcomes,
        )),
      document.body.classList.contains("pmi-home-body") && N());
  }
  setupLazyLoading() {
    if ("IntersectionObserver" in window) {
      const e = new IntersectionObserver((i, n) => {
        i.forEach((o) => {
          if (o.isIntersecting) {
            const s = o.target,
              c = s.getAttribute("data-src");
            (c && ((s.src = c), s.removeAttribute("data-src")), n.unobserve(s));
          }
        });
      });
      document.querySelectorAll("img[data-src]").forEach((i) => {
        e.observe(i);
      });
    } else
      document.querySelectorAll("img[data-src]").forEach((e) => {
        e.src = e.getAttribute("data-src");
      });
  }
  setupAnimations() {
    if ("IntersectionObserver" in window) {
      const e = new IntersectionObserver(
        (i) => {
          i.forEach((n) => {
            n.isIntersecting && n.target.classList.add("animate-in");
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -50px 0px" },
      );
      document.querySelectorAll(".pmi-animate").forEach((i) => {
        e.observe(i);
      });
    }
  }
  setupHomeHeroCarousel() {
    const e = document.querySelector("[data-hero-carousel]");
    if (!e) return;
    const i = e.querySelectorAll("[data-hero-slide]"),
      n = e.querySelectorAll("[data-hero-dot]"),
      o = e.querySelector("[data-hero-prev]"),
      s = e.querySelector("[data-hero-next]"),
      c = e.querySelector("[data-hero-copy]"),
      l = e.querySelector("[data-hero-kicker]"),
      h = e.querySelector("[data-hero-title]"),
      m = e.querySelector("[data-hero-intro]"),
      v = e.querySelector("[data-hero-actions]"),
      y = e.querySelector("[data-hero-primary]"),
      w = e.querySelector("[data-hero-secondary]"),
      P = [
        "./assets/images/sliders/slider-1-1-1.jpg",
        "./assets/images/sliders/slider-2-1.jpg",
      ],
      H = [
        {
          kicker: "investment platform",
          title: "Peru Opening Markets",
          subtitle:
            "We connect investors, issuers, and strategic partners with a clearer path from opportunity sourcing to structured execution.",
          titleMode: "default",
          primary: { label: "Investors", href: "/investors/" },
          secondary: { label: "Contact", href: "/contact/" },
        },
        {
          kicker: "execution model",
          title: "Acces to Capital",
          subtitle:
            "PMI combines advisory, investor communication, and reporting support so mandates move forward with better signal quality and less friction.",
          titleMode: "default",
          primary: { label: "Services", href: "/services/" },
          secondary: { label: "Contact", href: "/contact/" },
        },
      ];
    let b = 0,
      M;
    if (
      i.length !== P.length ||
      i.length !== H.length ||
      !o ||
      !s ||
      n.length !== P.length ||
      !c ||
      !l ||
      !h ||
      !m ||
      !v ||
      !y ||
      !w
    )
      return;
    i.forEach((f, u) => {
      f.style.backgroundImage = `linear-gradient(135deg, rgba(11, 18, 43, 0.12), rgba(11, 18, 43, 0.28)), url(${P[u]})`;
    });
    const z = () => {
        const f = [l, h, m, v];
        (f.forEach((u) => {
          u.classList.remove("is-animating");
        }),
          h.offsetWidth,
          f.forEach((u) => {
            u.classList.add("is-animating");
          }));
      },
      V = (f) => {
        const u = H[f];
        ((l.textContent = u.kicker),
          (h.textContent = u.title),
          h.classList.toggle("is-display", u.titleMode === "display"),
          (m.textContent = u.subtitle),
          (y.textContent = u.primary.label),
          y.setAttribute("href", u.primary.href),
          u.secondary
            ? ((w.hidden = !1),
              (w.textContent = u.secondary.label),
              w.setAttribute("href", u.secondary.href))
            : (w.hidden = !0),
          z());
      },
      x = (f) => {
        ((b = (f + i.length) % i.length),
          i.forEach((u, S) => {
            u.classList.toggle("is-active", S === b);
          }),
          n.forEach((u, S) => {
            const R = S === b;
            (u.classList.toggle("is-active", R),
              u.setAttribute("aria-selected", String(R)));
          }),
          V(b));
      },
      I = () => {
        (window.clearInterval(M),
          (M = window.setInterval(() => {
            x(b + 1);
          }, 6e3)));
      };
    (o.addEventListener("click", () => {
      (x(b - 1), I());
    }),
      s.addEventListener("click", () => {
        (x(b + 1), I());
      }),
      n.forEach((f, u) => {
        f.addEventListener("click", () => {
          (x(u), I());
        });
      }),
      e.addEventListener("mouseenter", () => {
        window.clearInterval(M);
      }),
      e.addEventListener("mouseleave", () => {
        I();
      }),
      x(0),
      I());
  }
  setupBackToTop() {
    let e = document.querySelector("[data-back-to-top]");
    if (!e) {
      ((e = document.createElement("button")),
        (e.type = "button"),
        (e.className = "pmi-back-to-top"),
        e.setAttribute("data-back-to-top", ""),
        e.setAttribute("aria-label", "Volver arriba"));
      const n = document.createElement("span");
      (n.setAttribute("aria-hidden", "true"),
        (n.textContent = "↑"),
        e.appendChild(n),
        document.body.appendChild(e));
    }
    const i = () => {
      const n = window.scrollY > 360;
      (e.classList.toggle("is-visible", n),
        (e.style.opacity = n ? "1" : "0"),
        (e.style.visibility = n ? "visible" : "hidden"),
        (e.style.transform = n
          ? "translateY(0) scale(1)"
          : "translateY(16px) scale(0.92)"));
    };
    (e.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }),
      i(),
      window.addEventListener("scroll", i, { passive: !0 }),
      document.addEventListener("scroll", i, { passive: !0 }));
  }
  setupForms() {
    document.querySelectorAll(".pmi-form").forEach((e) => {
      e.addEventListener("submit", async (i) => {
        i.preventDefault();
        const n = e.querySelector('button[type="submit"]'),
          o = n.textContent;
        ((n.disabled = !0), (n.textContent = "Enviando..."));
        try {
          const s = new FormData(e),
            c = await this.submitForm(s);
          c.success
            ? this.showFormSuccess(e, c.message)
            : this.showFormError(e, c.message);
        } catch (s) {
          (console.error("Error al enviar formulario:", s),
            this.showFormError(
              e,
              "Error de conexión. Por favor, intente nuevamente.",
            ));
        } finally {
          ((n.disabled = !1), (n.textContent = o));
        }
      });
    });
  }
  async submitForm(e) {
    return (
      await new Promise((i) => setTimeout(i, 1e3)),
      {
        success: !0,
        message:
          "¡Mensaje enviado con éxito! Nos pondremos en contacto pronto.",
      }
    );
  }
  showFormSuccess(e, i) {
    const n = document.createElement("div");
    ((n.className = "pmi-form-success"),
      (n.textContent = i),
      e.parentNode.insertBefore(n, e.nextSibling),
      e.reset(),
      setTimeout(() => {
        n.remove();
      }, 5e3));
  }
  showFormError(e, i) {
    const n = document.createElement("div");
    ((n.className = "pmi-form-error"),
      (n.textContent = i),
      e.parentNode.insertBefore(n, e.nextSibling),
      setTimeout(() => {
        n.remove();
      }, 5e3));
  }
  setupLightbox() {
    (document.querySelectorAll("[data-lightbox]").forEach((e) => {
      e.addEventListener("click", (i) => {
        i.preventDefault();
        const n = e.getAttribute("href"),
          o = e.getAttribute("data-caption") || "";
        this.openLightbox(n, o);
      });
    }),
      document.addEventListener("keydown", (e) => {
        e.key === "Escape" && this.closeLightbox();
      }));
  }
  openLightbox(e, i) {
    const n = document.createElement("div");
    n.className = "pmi-lightbox";
    const o = B(e),
      s = i ? B(i) : "";
    ((n.innerHTML = `
      <div class="pmi-lightbox-overlay"></div>
      <div class="pmi-lightbox-content">
        <button class="pmi-lightbox-close">&times;</button>
        <img src="${o}" alt="${s}">
        ${s ? `<div class="pmi-lightbox-caption">${s}</div>` : ""}
      </div>
    `),
      document.body.appendChild(n),
      (document.body.style.overflow = "hidden"),
      n.querySelector(".pmi-lightbox-overlay").addEventListener("click", () => {
        this.closeLightbox();
      }),
      n.querySelector(".pmi-lightbox-close").addEventListener("click", () => {
        this.closeLightbox();
      }));
  }
  closeLightbox() {
    const e = document.querySelector(".pmi-lightbox");
    e && (e.remove(), (document.body.style.overflow = ""));
  }
  setupSliders() {
    document.querySelectorAll(".pmi-slider").forEach((e) => {
      this.initSlider(e);
    });
  }
  initSlider(e) {
    const i = e.querySelectorAll(".pmi-slide"),
      n = e.querySelector(".pmi-slider-prev"),
      o = e.querySelector(".pmi-slider-next"),
      s = e.querySelectorAll(".pmi-slider-dot");
    let c = 0;
    const l = (m) => {
      (i.forEach((v) => {
        v.classList.remove("active");
      }),
        i[m].classList.add("active"),
        s.forEach((v, y) => {
          v.classList.toggle("active", y === m);
        }),
        (c = m));
    };
    (n &&
      n.addEventListener("click", () => {
        let m = c - 1;
        (m < 0 && (m = i.length - 1), l(m));
      }),
      o &&
        o.addEventListener("click", () => {
          let m = c + 1;
          (m >= i.length && (m = 0), l(m));
        }),
      s.forEach((m, v) => {
        m.addEventListener("click", () => {
          l(v);
        });
      }),
      e.getAttribute("data-autoplay") === "true" &&
        setInterval(() => {
          let m = c + 1;
          (m >= i.length && (m = 0), l(m));
        }, 5e3),
      l(0));
  }
  setupGlobalEvents() {
    (document.addEventListener("click", (e) => {
      !e.target.closest(".pmi-nav-item") &&
        !e.target.closest(".pmi-menu-toggle") &&
        document.querySelectorAll(".pmi-submenu").forEach((i) => {
          i.style.display = "none";
        });
    }),
      document.querySelectorAll('a[href="#"]').forEach((e) => {
        e.addEventListener("click", (i) => i.preventDefault());
      }));
  }
}
window.addEventListener("DOMContentLoaded", () => {
  window.pmiApp = new fe();
});
