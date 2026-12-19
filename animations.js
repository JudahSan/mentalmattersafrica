/**
 * Mental Matters Africa - Motion Layer (GSAP 3.15 + ScrollTrigger)
 * ----------------------------------------------------------------
 * Loaded as classic scripts, in this order (see index.html):
 *   vendor/gsap/gsap.min.js -> vendor/gsap/ScrollTrigger.min.js -> config.js -> script.js -> animations.js
 *
 * Lifecycle
 *  - Everything is built inside one gsap.matchMedia() condition,
 *    "(prefers-reduced-motion: no-preference)". If the visitor turns reduced motion on
 *    mid-visit, GSAP reverts every tween/ScrollTrigger created in that context, and the
 *    cleanup function below removes listeners, un-splits text and reveals all content.
 *  - Breakpoint- and pointer-specific pieces live in a second matchMedia that the outer
 *    cleanup reverts explicitly (no reliance on implicit nesting behaviour).
 *  - Event listeners use an AbortController per context, so cleanup is a single abort().
 *
 * Content-safety rule: once an element has .is-visible it is never hidden again.
 * Pre-hiding is opacity-only CSS (html.js-motion), set in <head> before first paint.
 *
 * Debugging: append ?motion-debug to the URL to show ScrollTrigger markers.
 * Production needs no change: markers are off unless that flag is present.
 */
document.addEventListener('DOMContentLoaded', () => {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return; // script.js runs the IntersectionObserver fallback

    gsap.registerPlugin(ScrollTrigger);

    const root = document.documentElement;
    const DEBUG = /[?&]motion-debug\b/.test(window.location.search);
    const REVEAL_SELECTOR = '.animate-on-scroll, .animate-scale, .animate-slide-left, .animate-slide-right, [data-hero]';

    gsap.defaults({ ease: 'expo.out', duration: 1.1 });
    ScrollTrigger.defaults({ markers: DEBUG });
    // Don't recalculate every trigger when the mobile address bar shows/hides mid-scroll
    ScrollTrigger.config({ ignoreMobileResize: true });

    // Show everything immediately and permanently (reduced motion, teardown, safety timeout)
    const revealAllNow = () => {
        document.querySelectorAll(REVEAL_SELECTOR).forEach(n => n.classList.add('is-visible'));
        root.classList.remove('js-motion');
    };

    // Content was never pre-hidden (reduced motion at load, or the 3.5s safety timeout fired)
    if (!root.classList.contains('js-motion')) revealAllNow();

    const motion = gsap.matchMedia();

    motion.add('(prefers-reduced-motion: no-preference)', () => {
        root.classList.add('gsap-ready');
        const listeners = new AbortController();
        const on = (target, type, fn, opts = {}) =>
            target.addEventListener(type, fn, { ...opts, signal: listeners.signal });
        const restoreSplits = [];
        const ambient = []; // endless tweens, paused while the hero is off-screen
        let helplineTween = null;

        // ---------- Helpers ----------

        const settle = nodes => {
            nodes.forEach(n => { n.classList.add('is-visible'); n.classList.remove('is-revealing'); });
            gsap.set(nodes, { clearProps: 'opacity,visibility,transform' });
        };

        // fromTo with explicit end values: CSS holds the start at opacity 0, so .from() would no-op.
        // Skips anything already revealed or mid-reveal, so a duplicate trigger call is harmless.
        const reveal = (targets, from, extra = {}) => {
            const nodes = gsap.utils.toArray(targets)
                .filter(n => !n.classList.contains('is-visible') && !n.classList.contains('is-revealing'));
            if (!nodes.length) return null;
            nodes.forEach(n => n.classList.add('is-revealing'));
            return gsap.fromTo(nodes,
                { autoAlpha: 0, ...from },
                { autoAlpha: 1, x: 0, y: 0, scale: 1, overwrite: 'auto', ...extra, onComplete: () => settle(nodes) });
        };

        // One-shot trigger that fires whether the element is reached scrolling down (onEnter)
        // or scrolling up after landing lower on the page via an anchor link (onEnterBack).
        // play() receives the direction: 1 = arriving from below, -1 = arriving from above.
        const onFirstSight = (trigger, play, start = 'top 88%') => ScrollTrigger.create({
            trigger,
            start,
            end: 'bottom 12%',
            onEnter: self => { self.kill(); play(1); },
            onEnterBack: self => { self.kill(); play(-1); }
        });

        // Word-split for headline effects; the original text is restored on cleanup
        const splitWords = (node, wordClass) => {
            if (!node || node.dataset.split) return [];
            const original = node.textContent;
            const text = original.trim().replace(/\s+/g, ' ');
            node.dataset.split = 'true';
            node.setAttribute('aria-label', text);
            node.textContent = '';
            const inners = [];
            text.split(' ').forEach((word, i, all) => {
                const outer = document.createElement('span');
                outer.className = wordClass;
                outer.setAttribute('aria-hidden', 'true');
                const inner = document.createElement('span');
                inner.className = `${wordClass}-inner`;
                inner.textContent = word;
                outer.appendChild(inner);
                node.appendChild(outer);
                if (i < all.length - 1) {
                    // Natural pause: break after a comma on wide screens (hidden on mobile via CSS)
                    if (wordClass === 'hero-word' && /,$/.test(word)) {
                        const br = document.createElement('br');
                        br.className = 'hero-br';
                        node.appendChild(br);
                    }
                    node.appendChild(document.createTextNode(' '));
                }
                inners.push(inner);
            });
            restoreSplits.push(() => {
                node.textContent = original;
                node.removeAttribute('aria-label');
                delete node.dataset.split;
            });
            return inners;
        };

        // ---------- 1. Hero ----------
        const hero = document.getElementById('home');
        if (hero) {
            const title = hero.querySelector('.hero-title');
            const shape = hero.querySelector('.hero-shape');
            const shapeInner = hero.querySelector('.hero-shape-inner');
            const rings = hero.querySelector('.hero-rings');
            const floatCards = gsap.utils.toArray('.float-card', hero);
            const firstView = title && !title.classList.contains('is-visible');

            // Entrance: once per page view (skipped if content was already shown)
            if (firstView) {
                const words = splitWords(title, 'hero-word');
                gsap.set(title, { autoAlpha: 1 });
                title.classList.add('is-visible');

                const intro = gsap.timeline({ delay: 0.15 });
                const addReveal = (target, from, extra, position) => {
                    const tween = reveal(target, from, extra);
                    if (tween) intro.add(tween, position);
                };
                addReveal(hero.querySelector('.badge'), { y: 18 }, { duration: 0.9 }, 0);
                if (words.length) {
                    intro.fromTo(words,
                        { yPercent: 115, rotate: 3 },
                        { yPercent: 0, rotate: 0, duration: 1.25, stagger: 0.07, clearProps: 'transform' }, 0.1);
                }
                addReveal(hero.querySelector('.hero-lead'), { y: 24 }, { duration: 1.1 }, 0.55);
                addReveal(hero.querySelector('.hero-actions'), { y: 22 }, { duration: 1 }, 0.7);
                addReveal(hero.querySelector('.hero-trust'), { y: 16 }, { duration: 1 }, 0.85);
                if (shape) {
                    intro.fromTo(shape, { scale: 0.7, autoAlpha: 0, rotate: -12 },
                        { scale: 1, autoAlpha: 1, rotate: 0, duration: 1.8, ease: 'elastic.out(1, 0.75)' }, 0.2);
                }
                if (rings) intro.fromTo(rings, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 2 }, 0.3);
                if (floatCards.length) {
                    intro.fromTo(floatCards, { autoAlpha: 0, y: 40, scale: 0.9 },
                        { autoAlpha: 1, y: 0, scale: 1, duration: 1.2, stagger: 0.16, ease: 'back.out(1.6)' }, 0.75);
                }
            }

            // Ambient loops. Corners are tweened individually because the
            // "a b c d / e f g h" border-radius shorthand doesn't interpolate.
            const corners = (tl, tr, br, bl) => ({
                borderTopLeftRadius: tl, borderTopRightRadius: tr,
                borderBottomRightRadius: br, borderBottomLeftRadius: bl
            });
            if (shape) {
                ambient.push(gsap.fromTo(shape, corners('58% 55%', '42% 48%', '37% 52%', '63% 45%'),
                    { ...corners('42% 41%', '58% 44%', '63% 56%', '37% 59%'), duration: 7, ease: 'sine.inOut', repeat: -1, yoyo: true }));
            }
            if (shapeInner) {
                ambient.push(gsap.fromTo(shapeInner, corners('45% 50%', '55% 40%', '60% 60%', '40% 50%'),
                    { ...corners('63% 52%', '37% 61%', '44% 39%', '56% 48%'), rotate: 25, duration: 9, ease: 'sine.inOut', repeat: -1, yoyo: true }));
            }
            floatCards.forEach((card, i) => {
                ambient.push(gsap.to(card, {
                    y: i % 2 ? 10 : -10, duration: 3.2 + i * 0.6, ease: 'sine.inOut',
                    repeat: -1, yoyo: true, delay: firstView ? 2.8 + i * 0.35 : 0
                }));
            });
            gsap.utils.toArray('.hero-blob', hero).forEach((blob, i) => {
                ambient.push(gsap.to(blob, {
                    x: 'random(-70, 70)', y: 'random(-50, 50)', scale: 'random(0.9, 1.15)',
                    duration: 'random(8, 13)', ease: 'sine.inOut',
                    repeat: -1, yoyo: true, repeatRefresh: true, delay: i * 0.4
                }));
            });
            const cue = hero.querySelector('.hero-scroll-dot');
            if (cue) ambient.push(gsap.to(cue, { y: 14, autoAlpha: 0, duration: 1.6, ease: 'power2.in', repeat: -1 }));

            // Pause every endless loop while the hero is out of view. Hidden tabs need nothing
            // extra: GSAP's ticker runs on requestAnimationFrame, which browsers suspend.
            ScrollTrigger.create({
                trigger: hero,
                start: 'top bottom',
                end: 'bottom top',
                onToggle: self => ambient.forEach(t => (self.isActive ? t.resume() : t.pause()))
            });
        }

        // ---------- 2. Section headers: badge, heading, copy cascade ----------
        gsap.utils.toArray('.section-header.animate-on-scroll').forEach(header => {
            if (header.classList.contains('is-visible')) return;
            const parts = gsap.utils.toArray(header.children);
            header.classList.add('is-visible'); // container shown; its children carry the reveal
            parts.forEach(p => p.classList.add('motion-part'));
            gsap.set(parts, { autoAlpha: 0 });
            onFirstSight(header, dir => reveal(parts, { y: 30 * dir }, { duration: 1.1, stagger: 0.1 }), 'top 85%');
        });

        // ---------- 3. Card grids and blocks: batched, staggered rise ----------
        const pending = sel => gsap.utils.toArray(sel)
            .filter(n => !n.closest('#home') && !n.classList.contains('is-visible'));

        const batchReveal = (targets, fromBelow, fromAbove) => {
            if (!targets.length) return;
            ScrollTrigger.batch(targets, {
                start: 'top 88%',
                end: 'bottom 12%',
                onEnter: (batch, triggers) => { triggers.forEach(t => t.kill()); reveal(batch, fromBelow, { stagger: 0.12, duration: 1.15 }); },
                onEnterBack: (batch, triggers) => { triggers.forEach(t => t.kill()); reveal(batch, fromAbove, { stagger: 0.08, duration: 1 }); }
            });
        };

        batchReveal(pending('.animate-scale').filter(n => !n.classList.contains('approach-quote-banner')),
            { y: 56, scale: 0.94 }, { y: -40, scale: 0.96 });
        batchReveal(pending('.animate-on-scroll'), { y: 36 }, { y: -30 });

        // ---------- Breakpoint- and pointer-specific pieces (rebuilt when conditions change) ----------
        const responsive = gsap.matchMedia();
        // A conditions object only runs its callback when at least one query matches, so
        // `always` guarantees it runs on small touch phones where every other one is false.
        responsive.add({
            always: 'all',
            wide: '(min-width: 993px)',
            parallax: '(min-width: 769px)',
            finePointer: '(hover: hover) and (pointer: fine)'
        }, ctx => {
            const { wide, parallax, finePointer } = ctx.conditions;
            const local = new AbortController();
            const onLocal = (t, type, fn, opts = {}) => t.addEventListener(type, fn, { ...opts, signal: local.signal });

            // Slides come in from the side on desktop, vertically on stacked layouts
            batchReveal(pending('.animate-slide-left'), wide ? { x: -70 } : { y: 40 }, wide ? { x: -70 } : { y: -30 });
            batchReveal(pending('.animate-slide-right'), wide ? { x: 70 } : { y: 40 }, wide ? { x: 70 } : { y: -30 });

            // How It Works connector: scrubbed, so it tracks scroll in both directions
            if (wide && document.querySelector('.steps-grid')) {
                gsap.fromTo('.steps-track-fill', { scaleX: 0 }, {
                    scaleX: 1, ease: 'none',
                    scrollTrigger: { trigger: '.steps-grid', start: 'top 75%', end: 'bottom 55%', scrub: 0.6 }
                });
            }

            // Scroll-linked hero depth. Values are percentages of each element's own size,
            // so they stay correct after a resize without invalidateOnRefresh.
            if (parallax && hero) {
                gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 } })
                    .to('.hero-text', { yPercent: -12, opacity: 0.35, ease: 'none' }, 0)
                    .to('.hero-visual', { yPercent: -22, ease: 'none' }, 0)
                    .to('.hero-bg', { yPercent: 18, ease: 'none' }, 0);
            }

            if (finePointer) {
                // Ignore touch/pen input on hybrid devices whose primary pointer is a mouse
                const isMouse = e => e.pointerType === 'mouse';

                // Hero pointer parallax: one reusable quickTo per axis per layer. The hero rect
                // is cached (measured on enter/after scroll), never read on every move.
                if (hero) {
                    const layers = [
                        { node: hero.querySelector('.hero-shape'), depth: 18, y: true },
                        { node: hero.querySelector('.hero-rings'), depth: 8, y: true },
                        // float cards bob on y already, so they only follow the pointer horizontally
                        ...gsap.utils.toArray('.float-card', hero).map((node, i) => ({ node, depth: 26 + i * 8, y: false }))
                    ].filter(l => l.node).map(l => ({
                        depth: l.depth,
                        x: gsap.quickTo(l.node, 'x', { duration: 1.2, ease: 'power3.out' }),
                        y: l.y ? gsap.quickTo(l.node, 'y', { duration: 1.2, ease: 'power3.out' }) : null
                    }));
                    let heroRect = null;
                    onLocal(window, 'scroll', () => { heroRect = null; }, { passive: true });
                    onLocal(hero, 'pointermove', e => {
                        if (!isMouse(e)) return;
                        heroRect = heroRect || hero.getBoundingClientRect();
                        const nx = (e.clientX - heroRect.left) / heroRect.width - 0.5;
                        const ny = (e.clientY - heroRect.top) / heroRect.height - 0.5;
                        layers.forEach(l => { l.x(nx * l.depth); if (l.y) l.y(ny * l.depth); });
                    });
                    onLocal(hero, 'pointerleave', () => layers.forEach(l => { l.x(0); if (l.y) l.y(0); }));
                }

                // Magnetic CTAs. Overwrite strategy: quickTo keeps ONE tween per axis and
                // redirects it on every call, so rapid moves never stack or fight. When the pointer
                // leaves (or the hover is interrupted), the button springs home, then a reusable
                // delayedCall clears the inline transform so CSS hover/focus styles apply cleanly.
                document.querySelectorAll('.magnetic').forEach(btn => {
                    const xTo = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
                    const yTo = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
                    const release = gsap.delayedCall(0.75, () => {
                        gsap.set(btn, { clearProps: 'transform' });
                        btn.classList.remove('is-magnetized');
                    }).pause();
                    let origin = null; // resting centre, measured once per hover rather than per move
                    const home = () => {
                        if (!origin) return;
                        origin = null;
                        xTo(0); yTo(0);
                        release.restart(true);
                    };

                    onLocal(btn, 'pointerenter', e => {
                        if (!isMouse(e)) return;
                        release.pause();
                        btn.classList.add('is-magnetized');
                        const r = btn.getBoundingClientRect();
                        // subtract any offset still applied, so the centre is the resting position
                        origin = {
                            x: r.left + r.width / 2 - gsap.getProperty(btn, 'x'),
                            y: r.top + r.height / 2 - gsap.getProperty(btn, 'y')
                        };
                    });
                    onLocal(btn, 'pointermove', e => {
                        if (!origin || !isMouse(e)) return;
                        xTo((e.clientX - origin.x) * 0.28);
                        yTo((e.clientY - origin.y) * 0.35);
                    });
                    onLocal(btn, 'pointerleave', home);
                    onLocal(btn, 'pointercancel', home);
                    onLocal(window, 'scroll', home, { passive: true });
                });

                // Card spotlight: a CSS custom property, written at most once per frame;
                // the card's rect is measured when the pointer arrives, not on every move.
                let spotCard = null, spotRect = null, spotX = 0, spotY = 0, queued = false;
                const paintSpot = () => {
                    queued = false;
                    if (!spotCard) return;
                    spotCard.style.setProperty('--mx', `${spotX - spotRect.left}px`);
                    spotCard.style.setProperty('--my', `${spotY - spotRect.top}px`);
                };
                onLocal(document, 'pointerover', e => {
                    const card = e.target.closest && e.target.closest('.service-card, .step-card, .approach-card, .pricing-card, .helpline-card');
                    if (card !== spotCard) { spotCard = card; spotRect = card ? card.getBoundingClientRect() : null; }
                }, { passive: true });
                onLocal(window, 'scroll', () => { spotCard = null; }, { passive: true });
                onLocal(document, 'pointermove', e => {
                    if (!spotCard || !isMouse(e)) return;
                    spotX = e.clientX; spotY = e.clientY;
                    if (!queued) { queued = true; requestAnimationFrame(paintSpot); }
                }, { passive: true });
            }

            return () => {
                local.abort();
                document.querySelectorAll('.magnetic.is-magnetized').forEach(b => b.classList.remove('is-magnetized'));
            }; // GSAP reverts the tweens/triggers made in this context
        });

        // ---------- 4. Step numbers pop as each card arrives ----------
        gsap.utils.toArray('.step-number').forEach(num => {
            if (num.closest('.is-visible')) return;
            gsap.set(num, { scale: 0.4, rotate: -45 });
            onFirstSight(num, () => gsap.to(num, { scale: 1, rotate: 0, duration: 1, ease: 'back.out(2.2)', clearProps: 'transform' }), 'top 85%');
        });

        // ---------- 5. About: curtain reveal, then a gentle scrubbed parallax ----------
        const frame = document.querySelector('.about-img-frame');
        if (frame && !frame.closest('.is-visible')) {
            const badge = document.querySelector('.credentials-badge');
            gsap.set(frame, { clipPath: 'inset(100% 0% 0% 0% round 24px)' });
            if (badge) gsap.set(badge, { y: 40, autoAlpha: 0 });
            onFirstSight(frame, () => {
                gsap.to(frame, {
                    clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 1.5, ease: 'expo.inOut',
                    onComplete: () => gsap.set(frame, { clearProps: 'clipPath' })
                });
                if (badge) gsap.to(badge, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'back.out(1.4)', delay: 0.6, clearProps: 'transform,opacity,visibility' });
            }, 'top 80%');
        }
        const portrait = frame && frame.querySelector('img');
        if (portrait) {
            gsap.fromTo(portrait, { scale: 1.18, yPercent: -6 }, {
                scale: 1.05, yPercent: 6, ease: 'none',
                scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
            });
        }

        // ---------- 6. Approach quote: words light up as you read ----------
        const banner = document.querySelector('.approach-quote-banner');
        if (banner) {
            onFirstSight(banner, dir => reveal(banner, { y: 50 * dir, scale: 0.96 }, { duration: 1.3 }), 'top 85%');
            const quoteWords = splitWords(banner.querySelector('.approach-quote-text'), 'quote-word');
            if (quoteWords.length) {
                // Starts when the banner's top reaches 75% down the viewport; finishes when the
                // banner's centre passes 45% from the top, so it's fully lit while still readable.
                gsap.fromTo(quoteWords, { opacity: 0.18 }, {
                    opacity: 1, stagger: 0.08, ease: 'none',
                    scrollTrigger: { trigger: banner, start: 'top 75%', end: 'center 45%', scrub: 0.5 }
                });
            }
            const mark = banner.querySelector('.approach-quote-mark');
            if (mark) {
                gsap.fromTo(mark, { yPercent: 30, rotate: -8 }, {
                    yPercent: -30, rotate: 6, ease: 'none',
                    scrollTrigger: { trigger: banner, start: 'top bottom', end: 'bottom top', scrub: true }
                });
            }
        }

        // ---------- 7. FAQ: smooth height for native <details> ----------
        // height is a layout property, but this is one short, user-initiated tween at a time.
        // Rapid toggles: killTweensOf() stops the running tween and the next one starts from
        // the current height, so open/close reverses mid-way instead of queueing or jumping.
        document.querySelectorAll('.faq-item').forEach(item => {
            const summary = item.querySelector('summary');
            const answer = item.querySelector('.faq-answer');
            if (!summary || !answer) return;
            on(summary, 'click', e => {
                e.preventDefault();
                const opening = !item.open || item.dataset.closing === 'true';
                gsap.killTweensOf(answer);
                if (opening) {
                    if (!item.open) {
                        item.open = true;
                        gsap.set(answer, { height: 0, paddingBottom: 0, autoAlpha: 0 });
                    }
                    delete item.dataset.closing;
                    gsap.to(answer, {
                        height: 'auto', paddingBottom: '1.5rem', autoAlpha: 1, duration: 0.55, ease: 'power3.out',
                        onComplete: () => gsap.set(answer, { clearProps: 'all' })
                    });
                } else {
                    item.dataset.closing = 'true';
                    gsap.to(answer, {
                        height: 0, paddingBottom: 0, autoAlpha: 0, duration: 0.4, ease: 'power3.inOut',
                        onComplete: () => { item.open = false; delete item.dataset.closing; gsap.set(answer, { clearProps: 'all' }); }
                    });
                }
            });
        });

        // ---------- 8. Helpline cards: stagger in on load and on every filter ----------
        on(document, 'helplines:rendered', e => {
            if (helplineTween) helplineTween.kill(); // the previous cards are already detached
            const cards = e.detail.grid.querySelectorAll('.helpline-card');
            helplineTween = cards.length ? gsap.fromTo(cards, { autoAlpha: 0, y: 28 }, {
                autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity,visibility'
            }) : null;
            ScrollTrigger.refresh(); // the grid's height changed, so page-length triggers re-measure
        });

        // ---------- 9. Scroll progress bar ----------
        gsap.fromTo('.scroll-progress-bar', { scaleX: 0 }, {
            scaleX: 1, ease: 'none',
            scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 }
        });

        // ---------- Teardown (e.g. reduced motion switched on mid-visit) ----------
        return () => {
            listeners.abort();
            responsive.revert();
            if (helplineTween) helplineTween.kill();
            restoreSplits.forEach(fn => fn());
            document.querySelectorAll('.motion-part, .is-revealing').forEach(n => {
                n.classList.remove('motion-part', 'is-revealing');
                gsap.set(n, { clearProps: 'all' });
            });
            root.classList.remove('gsap-ready');
            revealAllNow();
        };
    });

    motion.add('(prefers-reduced-motion: reduce)', revealAllNow);

    // Trigger positions shift when web fonts swap in and when late images finish loading
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
});
