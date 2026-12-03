---
layout: layout.njk
title: Gallery
tagline: Years of jellyfish, in no particular order.
wide: true
---

<!-- HOW TO ADD PHOTOS
     1. Compress to .webp (a full-size ~2000px copy and a ~900px "-sm" copy)
        and drop both into src/img/events/<event-slug>/
     2. Add an entry for it under that event in src/_data/photos.json
     It shows up here, on the event's own page, and in the Events teasers.
-->

<div class="gallery-bar">
<div class="gallery-view" role="group" aria-label="Gallery view">
<button type="button" class="gallery-view__btn" data-view="drift" aria-pressed="true">Drift</button>
<button type="button" class="gallery-view__btn" data-view="grid" aria-pressed="false">Grid</button>
</div>
<div class="gallery-filter" role="group" aria-label="Filter photos by activation">
<button type="button" class="gallery-filter__chip" data-filter="all" aria-pressed="true">All</button>
{%- for e in events -%}
<button type="button" class="gallery-filter__chip" data-filter="{{ e.slug }}" aria-pressed="false">{{ e.name }} {{ e.year }}</button>
{%- endfor -%}
</div>
</div>

<div class="drift" data-drift hidden>
<div class="drift__layer"></div>
</div>

<div class="photo-grid photo-grid--wall" data-lightbox-group>
{%- for p in photos | wall(events) -%}
<a class="photo-grid__item" style="--r: {{ (p.w / p.h) | round(3) }}" href="{{ p.src }}" data-event="{{ p.event.slug }}" data-lightbox data-caption="{{ p.alt }} · {{ p.event.name }} {{ p.event.year }}"><img src="{{ p.sm }}" alt="{{ p.alt }}" width="{{ p.w }}" height="{{ p.h }}" loading="lazy" decoding="async" style="object-position: {{ p.focus }}"><span class="photo-grid__tag">{{ p.event.name }} {{ p.event.year }}</span></a>
{%- endfor -%}
</div>

<script>
(() => {
  const chips = document.querySelectorAll('.gallery-filter__chip');
  const items = document.querySelectorAll('.photo-grid--wall .photo-grid__item');
  const views = document.querySelectorAll('.gallery-view__btn');
  const drift = document.querySelector('[data-drift]');
  const grid = document.querySelector('.photo-grid--wall');

  chips.forEach(chip => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    let vis = 0;
    items.forEach(it => {
      const hide = f !== 'all' && it.dataset.event !== f;
      it.hidden = hide;
      it.classList.remove('is-refiltered');
      if (!hide) {
        it.classList.add('is-in');
        it.style.setProperty('--stagger', Math.min(vis, 12) * 32 + 'ms');
        void it.offsetWidth;
        it.classList.add('is-refiltered');
        vis++;
      }
    });
    window.JellyDrift?.refresh();
  }));

  // Drift is the default unless the viewer asked for less motion or picked
  // the grid last time (remembered per browser, if storage is available).
  const setView = v => {
    views.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
    drift.hidden = v !== 'drift';
    grid.classList.toggle('is-offstage', v === 'drift');
    try { localStorage.setItem('gallery-view', v); } catch {}
    window.JellyDrift?.refresh();
  };
  views.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  let saved = null;
  try { saved = localStorage.getItem('gallery-view'); } catch {}
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setView(saved || (reduce ? 'grid' : 'drift'));
})();
</script>
<script src="/js/drift.js" defer></script>

More on [Instagram](https://www.instagram.com/the_jellyfish_collective).
