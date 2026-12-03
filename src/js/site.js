// Small progressive enhancements. Every feature checks for its own markup
// and leaves the page usable as plain HTML if this file never runs.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  // ── Event hero: crossfade through the extra cover shots ────────────────
  // Extra slides carry data-src so they only download once the first
  // photo is up, then swap every few seconds with a slow push-in.
  document.querySelectorAll("[data-hero-slides]").forEach((stage) => {
    const slides = [...stage.querySelectorAll("img")];
    if (slides.length < 2 || reduce) return;
    const load = () =>
      slides.forEach((s) => {
        if (s.dataset.src) {
          s.src = s.dataset.src;
          delete s.dataset.src;
        }
      });
    if (document.readyState === "complete") load();
    else addEventListener("load", load, { once: true });

    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      const next = slides[(i + 1) % slides.length];
      if (!next.complete || !next.naturalWidth) return; // not loaded yet
      slides[i].classList.remove("is-active");
      i = (i + 1) % slides.length;
      next.classList.add("is-active");
    }, 6500);
  });

  // ── Day / night wipe ───────────────────────────────────────────────────
  document.querySelectorAll("[data-daynight]").forEach((fig) => {
    const range = fig.querySelector(".daynight__range");
    const set = (v) => {
      v = Math.max(0, Math.min(100, v));
      fig.style.setProperty("--pos", v + "%");
      range.value = Math.round(v);
    };
    const fromPointer = (e) => {
      const r = fig.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    };

    range.addEventListener("input", () => set(+range.value));
    fig.addEventListener("pointerdown", (e) => {
      fig.setPointerCapture(e.pointerId);
      fig.classList.add("is-dragging");
      fromPointer(e);
    });
    fig.addEventListener("pointermove", (e) => {
      if (fig.classList.contains("is-dragging") || e.pointerType === "mouse") fromPointer(e);
    });
    const end = () => fig.classList.remove("is-dragging");
    fig.addEventListener("pointerup", end);
    fig.addEventListener("pointercancel", end);

    // One gentle sweep the first time it scrolls into view, so it reads as
    // something you can grab.
    if (reduce || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const keys = [50, 80, 20, 50];
        let t0 = 0;
        const dur = 2200;
        const step = (t) => {
          if (fig.matches(":hover") || fig.classList.contains("is-dragging")) return;
          const p = Math.min(1, (t - t0) / dur) * (keys.length - 1);
          const k = Math.min(keys.length - 2, Math.floor(p));
          const f = p - k;
          const ease = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
          set(keys[k] + (keys[k + 1] - keys[k]) * ease);
          if (p < keys.length - 1) requestAnimationFrame(step);
        };
        setTimeout(() => requestAnimationFrame((t) => { t0 = t; step(t); }), 400);
      },
      { threshold: 0.6 },
    );
    io.observe(fig);
  });

  // ── Masthead scroll state & scroll-progress fallback ───────────────────
  const masthead = document.querySelector(".masthead");
  const progressBar = document.querySelector(".scroll-progress");
  const nativeScrollTimeline =
    typeof CSS !== "undefined" && CSS.supports && CSS.supports("animation-timeline: scroll()");

  let scrollTicking = false;
  const updateScrollUI = () => {
    scrollTicking = false;
    const y = window.scrollY || document.documentElement.scrollTop;
    if (masthead) masthead.classList.toggle("is-scrolled", y > 24);
    if (progressBar && !nativeScrollTimeline) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.setProperty("--scroll-p", p.toFixed(4));
    }
  };
  updateScrollUI();
  addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollUI);
      }
    },
    { passive: true },
  );

  // ── Wrap directional arrows in CTAs & pagers for smooth hover glide ────
  document
    .querySelectorAll(".cta-btn, .mosaic__cta-link, .photo-cta__arrow, .event-pager__dir")
    .forEach((el) => {
      const text = el.textContent;
      if (text.includes("→")) {
        el.innerHTML = el.innerHTML.replace(
          /→/g,
          '<span class="fx-arrow fx-arrow--right" aria-hidden="true">→</span>',
        );
      } else if (text.includes("←")) {
        el.innerHTML = el.innerHTML.replace(
          /←/g,
          '<span class="fx-arrow fx-arrow--left" aria-hidden="true">←</span>',
        );
      }
    });

  if (reduce) return;

  // ── Unified Scroll Reveal Choreography ─────────────────────────────────
  if ("IntersectionObserver" in window) {
    const observed = new Set();
    const register = (el, cls, delayMs = 0) => {
      if (!el || observed.has(el)) return;
      observed.add(el);
      el.classList.add(cls);
      if (delayMs) el.style.setProperty("--stagger", delayMs + "ms");
    };

    // Slides: stagger headlines, body copy, list items, and visuals
    document.querySelectorAll(".slide").forEach((slide) => {
      const text = slide.querySelector(".slide__text");
      if (text) {
        let step = 0;
        [...text.children].forEach((child) => {
          if (child.matches(".slide__headline, .slide__heading")) {
            register(child, "fx-mask-line", step * 95);
            step++;
          } else if (child.matches(".slide__list")) {
            child.querySelectorAll("li").forEach((li) => {
              register(li, "fx-reveal", step * 75);
              step++;
            });
          } else {
            register(child, "fx-reveal", Math.min(step, 6) * 75);
            step++;
          }
        });
      }
      const visual = slide.querySelector(".slide__visual");
      if (visual) register(visual, "fx-media", 120);
    });

    // Full-width photo bands
    document.querySelectorAll(".photo-band").forEach((el) => register(el, "fx-media", 60));

    // 3×2 Mosaics: wave stagger across cells
    document.querySelectorAll(".mosaic").forEach((mosaic) => {
      mosaic.querySelectorAll(".mosaic__cell").forEach((cell, idx) => {
        const cls = cell.classList.contains("mosaic__cell--img") ? "fx-media" : "fx-reveal";
        register(cell, cls, idx * 75);
      });
    });

    // Prose editorial elements
    document.querySelectorAll(".prose > hr").forEach((hr) => register(hr, "fx-hr", 0));
    document.querySelectorAll(".prose > h2, .prose > h3").forEach((h) => register(h, "fx-reveal", 0));
    document.querySelectorAll(".prose > figure, .daynight").forEach((f) => register(f, "fx-media", 40));

    // Setup grids & event pagers
    document.querySelectorAll(".setup-grid").forEach((grid) => {
      grid.querySelectorAll(".setup-item").forEach((item, idx) => {
        register(item, "fx-reveal", idx * 70);
      });
    });
    document.querySelectorAll(".event-pager__link").forEach((link, idx) => {
      register(link, "fx-media", idx * 90);
    });

    // Photo grids, rows, and activation teasers
    document.querySelectorAll(".photo-row").forEach((row) => {
      row.querySelectorAll("a").forEach((a, idx) => register(a, "reveal", idx * 80));
    });
    document.querySelectorAll(".activation-gallery").forEach((gal) => {
      gal.querySelectorAll(":scope > a").forEach((a, idx) => register(a, "reveal", idx * 65));
    });
    document.querySelectorAll(".photo-grid__item").forEach((item) => {
      register(item, "reveal", 0);
    });

    const io = new IntersectionObserver(
      (entries) => {
        let batchIdx = 0;
        entries.forEach((e) => {
          if (e.isIntersecting || e.boundingClientRect.top < 0) {
            const el = e.target;
            if (e.boundingClientRect.top < 0) {
              el.style.setProperty("--stagger", "0ms");
            } else if (el.classList.contains("photo-grid__item")) {
              el.style.setProperty("--stagger", Math.min(batchIdx, 7) * 42 + "ms");
              batchIdx++;
            }
            el.classList.add("is-in");
            io.unobserve(el);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.02 },
    );

    observed.forEach((el) => io.observe(el));
  }

  // ── Scroll-linked Parallax Depth ───────────────────────────────────────
  const parallaxTargets = [];
  const heroImg = document.querySelector(".hero__photo img");
  if (heroImg) parallaxTargets.push({ el: heroImg, box: heroImg.closest(".hero"), range: 44, mode: "hero" });

  document.querySelectorAll(".slide__visual img").forEach((img) => {
    parallaxTargets.push({ el: img, box: img.closest(".slide__visual"), range: 26, mode: "mid" });
  });
  document.querySelectorAll(".photo-band img").forEach((img) => {
    parallaxTargets.push({ el: img, box: img.closest(".photo-band"), range: 36, mode: "mid" });
  });

  if (parallaxTargets.length) {
    let pTick = false;
    const updateParallax = () => {
      pTick = false;
      const vh = window.innerHeight || 800;
      for (const item of parallaxTargets) {
        const r = item.box.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) continue;
        if (item.mode === "hero") {
          const prog = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
          item.el.style.setProperty("--py", (prog * item.range).toFixed(1) + "px");
        } else {
          // -1 at bottom of viewport, +1 at top of viewport
          const center = r.top + r.height * 0.5;
          const norm = ((vh * 0.5 - center) / (vh * 0.65));
          const clamped = Math.max(-1, Math.min(1, norm));
          item.el.style.setProperty("--py", (clamped * item.range).toFixed(1) + "px");
        }
      }
    };
    updateParallax();
    addEventListener(
      "scroll",
      () => {
        if (!pTick) {
          pTick = true;
          requestAnimationFrame(updateParallax);
        }
      },
      { passive: true },
    );
  }

  // ── Bioluminescent Cursor Glow, Card Spotlights & Magnetic Buttons ─────
  if (finePointer) {
    const root = document.documentElement;
    let tx = window.innerWidth * 0.5;
    let ty = window.innerHeight * 0.25;
    let cx = tx;
    let cy = ty;
    let rafId = 0;

    const stepGlow = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      root.style.setProperty("--mx", cx.toFixed(1) + "px");
      root.style.setProperty("--my", cy.toFixed(1) + "px");
      if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
        rafId = requestAnimationFrame(stepGlow);
      } else {
        rafId = 0;
      }
    };

    document.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        tx = e.clientX;
        ty = e.clientY;
        root.style.setProperty("--spot-alpha", "1");
        if (!rafId) rafId = requestAnimationFrame(stepGlow);
      },
      { passive: true },
    );

    document.addEventListener("pointerleave", () => {
      root.style.setProperty("--spot-alpha", "0");
    });

    // Local radial spotlight on interactive cards
    document
      .querySelectorAll(".mosaic__cell--text, .mosaic__cell--cta, .photo-cta, .setup-item")
      .forEach((card) => {
        card.addEventListener(
          "pointermove",
          (e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty("--cx", (e.clientX - r.left).toFixed(1) + "px");
            card.style.setProperty("--cy", (e.clientY - r.top).toFixed(1) + "px");
          },
          { passive: true },
        );
      });

    // Subtle magnetic pull on primary CTAs & lightbox buttons
    document.querySelectorAll(".cta-btn, .mosaic__cta-link, .lightbox__btn").forEach((btn) => {
      const strength = btn.classList.contains("lightbox__btn") ? 0.24 : 0.18;
      const cap = 7;
      btn.addEventListener(
        "pointermove",
        (e) => {
          const r = btn.getBoundingClientRect();
          const dx = Math.max(-cap, Math.min(cap, (e.clientX - (r.left + r.width / 2)) * strength));
          const dy = Math.max(-cap, Math.min(cap, (e.clientY - (r.top + r.height / 2)) * strength));
          btn.style.setProperty("--mag-x", dx.toFixed(1) + "px");
          btn.style.setProperty("--mag-y", dy.toFixed(1) + "px");
        },
        { passive: true },
      );
      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--mag-x", "0px");
        btn.style.setProperty("--mag-y", "0px");
      });
    });
  }
})();
