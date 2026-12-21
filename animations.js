/**
 * Mental Matters Africa - Motion Layer (GSAP 3.15 + ScrollTrigger + Lenis 1.3)
 * ----------------------------------------------------------------------------
 * Loaded as classic scripts, in this order (see index.html):
 *   gsap.min.js -> ScrollTrigger.min.js -> lenis.min.js -> config.js -> script.js -> animations.js
 *
 * Lifecycle
 *  - Everything is built inside one gsap.matchMedia() condition,
 *    "(prefers-reduced-motion: no-preference)". If the visitor turns reduced motion on
 *    mid-visit, GSAP reverts every tween/ScrollTrigger created in that context, and the
 *    cleanup function below stops smooth scrolling, removes listeners and injected nodes,
 *    un-splits text and reveals all content.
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
        root.classList.remove('js-motion', 'intro-pending');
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
        const injected = [];   // DOM nodes this context created; removed on teardown
        const ambient = [];    // endless tweens, paused while the hero is off-screen
        let helplineTween = null;
        let heroSettled = false; // pointer effects wait until the entrance has finished

        // ---------- Helpers ----------

        const settle = nodes => {
            nodes.forEach(n => { n.classList.add('is-visible'); n.classList.remove('is-revealing'); });
            gsap.set(nodes, { clearProps: 'opacity,visibility,transform,filter' });
        };

        // fromTo with explicit end values: CSS holds the start at opacity 0, so .from() would no-op.
        // Skips anything already revealed or mid-reveal, so a duplicate trigger call is harmless.
        // A blur in `from` is resolved to blur(0) and cleared afterwards (filters are costly to keep).
        const reveal = (targets, from, extra = {}) => {
            const nodes = gsap.utils.toArray(targets)
                .filter(n => !n.classList.contains('is-visible') && !n.classList.contains('is-revealing'));
            if (!nodes.length) return null;
            nodes.forEach(n => n.classList.add('is-revealing'));
            return gsap.fromTo(nodes,
                { autoAlpha: 0, ...from },
                {
                    autoAlpha: 1, x: 0, y: 0, scale: 1, overwrite: 'auto',
                    ...(from.filter ? { filter: 'blur(0px)' } : {}),
                    ...extra,
                    onComplete: () => settle(nodes)
                });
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

        // ---------- 0. Smooth scrolling (Lenis, driven by GSAP's ticker) ----------
        // Wheel input is eased; touch and keyboard scrolling stay native. Lenis scrolls the
        // window itself, so ScrollTrigger reads real scroll positions and only needs a nudge.
        let lenis = null;
        const lenisRaf = time => lenis && lenis.raf(time * 1000);
        if (window.Lenis) {
            lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: false });
            window.mmaLenis = lenis;
            lenis.on('scroll', ScrollTrigger.update);
            gsap.ticker.add(lenisRaf);
            gsap.ticker.lagSmoothing(0);

            // In-page links glide too. Keyboard activation (detail 0) and the skip link keep
            // the native jump so focus handling stays exactly as the browser does it.
            on(document, 'click', e => {
                const link = e.target.closest && e.target.closest('a[href^="#"]');
                if (!link || e.detail === 0 || link.classList.contains('skip-link')) return;
                const hash = link.getAttribute('href');
                const target = hash.length > 1 && document.getElementById(hash.slice(1));
                if (!target) return;
                e.preventDefault();
                lenis.scrollTo(target, { duration: 1.3 }); // honours html { scroll-padding-top }
                if (window.history && history.pushState) history.pushState(null, '', hash);
            });
        }

        // ---------- 1. Brand intro (once per session) ----------
        const hero = document.getElementById('home');
        let startHero = () => {};
        const playIntro = root.classList.contains('intro-pending') && window.scrollY < 40 && hero;

        if (playIntro) {
            try { sessionStorage.setItem('mma-intro', '1'); } catch (e) { /* private mode */ }
            const brand = (document.querySelector('.logo-text') || {}).textContent || 'Mental Matters Africa';
            const words = brand.trim().split(/\s+/);
            const intro = document.createElement('div');
            intro.className = 'mma-intro';
            intro.setAttribute('aria-hidden', 'true');
            intro.innerHTML =
                '<div class="mma-intro-inner">' +
                '<svg class="mma-intro-leaf" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path>' +
                '<path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>' +
                '<div class="mma-intro-word"></div><div class="mma-intro-note">a calm place to begin</div></div>';
            const wordEl = intro.querySelector('.mma-intro-word');
            words.forEach((w, i) => {
                const span = document.createElement('span');
                if (i === words.length - 1 && words.length > 1) span.className = 'accent';
                [...(i ? ' ' : '') + w].forEach(ch => {
                    const c = document.createElement('span');
                    c.className = 'mma-intro-char';
                    c.textContent = ch;
                    span.appendChild(c);
                });
                wordEl.appendChild(span);
            });
            document.body.appendChild(intro);
            injected.push(intro);
            root.classList.remove('intro-pending'); // the real overlay now covers the page
            if (lenis) lenis.stop();

            const leafPaths = intro.querySelectorAll('path');
            leafPaths.forEach(p => {
                const len = p.getTotalLength();
                gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
            });

            let heroStarted = false;
            const handOff = () => {
                if (heroStarted) return;
                heroStarted = true;
                if (lenis) lenis.start();
                startHero();
            };
            const introTl = gsap.timeline({ onComplete: () => intro.remove() })
                .to(leafPaths, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.25 }, 0)
                .fromTo(intro.querySelectorAll('.mma-intro-char'),
                    { yPercent: 70, autoAlpha: 0, filter: 'blur(6px)' },
                    { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 0.7, stagger: 0.022, ease: 'power3.out' }, 0.25)
                .fromTo('.mma-intro-note', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.85)
                .addLabel('lift', 1.75)
                .call(handOff, null, 'lift')
                .to('.mma-intro-inner', { y: -50, autoAlpha: 0, duration: 0.55, ease: 'power2.in' }, 'lift')
                .to(intro, {
                    yPercent: -100,
                    borderBottomLeftRadius: '50% 16vh', borderBottomRightRadius: '50% 16vh',
                    duration: 1.05, ease: 'power4.inOut'
                }, 'lift');

            // Any input skips straight to the lift (never trap someone who wants the page now)
            const skip = () => {
                if (introTl.time() < introTl.labels.lift) introTl.seek('lift', false);
                introTl.timeScale(1.6);
            };
            ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(type =>
                on(window, type, skip, { once: true, passive: true }));
        } else {
            root.classList.remove('intro-pending');
        }

        // ---------- 2. Hero: headline, sticky notes, clothesline ----------
        if (hero) {
            const title = hero.querySelector('.hero-title');
            const notes = gsap.utils.toArray('.hero-note', hero);
            const tags = gsap.utils.toArray('.hero-tag', hero);
            const stringSvg = hero.querySelector('.hero-line-string');
            const stringPaths = stringSvg ? stringSvg.querySelectorAll('path') : [];
            const firstView = title && !title.classList.contains('is-visible');

            // Idle life: tags sway on the line, notes breathe. Started once the entrance ends.
            const startAmbient = () => {
                heroSettled = true;
                tags.forEach(tag => {
                    const a = gsap.utils.random(1.6, 3.2);
                    ambient.push(gsap.to(tag, {
                        keyframes: { rotation: [0, a, 0, -a, 0], easeEach: 'sine.inOut' },
                        duration: gsap.utils.random(4.2, 6), ease: 'none', repeat: -1,
                        delay: gsap.utils.random(0, 1.2)
                    }));
                });
                notes.forEach((note, i) => {
                    ambient.push(gsap.to(note, {
                        rotation: i % 2 ? -1.4 : 1.4, duration: 3.4 + i * 0.7,
                        ease: 'sine.inOut', repeat: -1, yoyo: true
                    }));
                });
                gsap.utils.toArray('.hero-blob', hero).forEach((blob, i) => {
                    ambient.push(gsap.to(blob, {
                        x: 'random(-70, 70)', y: 'random(-50, 50)', scale: 'random(0.9, 1.15)',
                        duration: 'random(8, 13)', ease: 'sine.inOut',
                        repeat: -1, yoyo: true, repeatRefresh: true, delay: i * 0.4
                    }));
                });
            };

            if (firstView) {
                const words = splitWords(title, 'hero-word');
                gsap.set(title, { autoAlpha: 1 });
                title.classList.add('is-visible');
                if (words.length) gsap.set(words, { yPercent: 115 });

                // Hold the decorative pieces at their start state until the timeline plays
                gsap.set(notes, { autoAlpha: 0 });
                gsap.set(tags, { autoAlpha: 0 });
                stringPaths.forEach(p => {
                    const len = p.getTotalLength();
                    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
                });

                const tl = gsap.timeline({ paused: true, onComplete: startAmbient });
                const addReveal = (target, from, extra, position) => {
                    const tween = reveal(target, from, extra);
                    if (tween) tl.add(tween, position); // re-parented: waits for the paused timeline
                };
                const blur = { filter: 'blur(8px)' };
                addReveal(hero.querySelector('.badge'), { y: 18, ...blur }, { duration: 0.9 }, 0);
                if (words.length) {
                    tl.fromTo(words,
                        { yPercent: 115, rotate: 3 },
                        { yPercent: 0, rotate: 0, duration: 1.25, stagger: 0.07, clearProps: 'transform' }, 0.1);
                }
                addReveal(hero.querySelector('.hero-lead'), { y: 24, ...blur }, { duration: 1.1 }, 0.5);
                addReveal(hero.querySelector('.hero-actions'), { y: 22, ...blur }, { duration: 1 }, 0.65);
                addReveal(hero.querySelector('.hero-trust'), { y: 16, ...blur }, { duration: 1 }, 0.8);

                // Notes are slapped onto the desk: drop, overshoot, settle
                if (notes.length) {
                    tl.fromTo(notes,
                        { autoAlpha: 0, y: -160, rotation: i => (i % 2 ? 26 : -22), scale: 1.12 },
                        { autoAlpha: 1, y: 0, rotation: 0, scale: 1, duration: 1.3, ease: 'back.out(1.5)', stagger: 0.16 }, 0.45);
                }
                // The line is drawn across, then each tag drops onto it and swings to rest
                if (stringSvg) {
                    tl.set(stringSvg, { autoAlpha: 1 }, 0.35)
                        .to(stringPaths, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.35);
                }
                if (tags.length) {
                    tl.fromTo(tags,
                        { autoAlpha: 0, y: -36, rotation: -32 },
                        { autoAlpha: 1, y: 0, rotation: 0, duration: 1.8, ease: 'elastic.out(1, 0.32)', stagger: 0.09 }, 0.7);
                }
                // The intro hands over at its lift; without an intro, start right away
                startHero = () => tl.play(0);
                if (!playIntro) gsap.delayedCall(0.15, startHero);
            } else {
                gsap.set([...notes, ...tags, stringSvg].filter(Boolean), { autoAlpha: 1 });
                startAmbient();
            }

            // Pause every endless loop while the hero is out of view. Hidden tabs need nothing
            // extra: GSAP's ticker runs on requestAnimationFrame, which browsers suspend.
            ScrollTrigger.create({
                trigger: hero,
                start: 'top bottom',
                end: 'bottom top',
                onToggle: self => ambient.forEach(t => (self.isActive ? t.resume() : t.pause()))
            });
        }

        // ---------- 3. Section headers: badge, heading, copy cascade (blur-in) ----------
        gsap.utils.toArray('.section-header.animate-on-scroll').forEach(header => {
            if (header.classList.contains('is-visible')) return;
            const parts = gsap.utils.toArray(header.children);
            header.classList.add('is-visible'); // container shown; its children carry the reveal
            parts.forEach(p => p.classList.add('motion-part'));
            gsap.set(parts, { autoAlpha: 0 });
            onFirstSight(header, dir => reveal(parts, { y: 30 * dir, filter: 'blur(8px)' }, { duration: 1.1, stagger: 0.1 }), 'top 85%');
        });

        // ---------- 4. Card grids and blocks: batched, staggered rise ----------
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
            stack: '(max-width: 768px)',
            finePointer: '(hover: hover) and (pointer: fine)'
        }, ctx => {
            const { wide, parallax, stack, finePointer } = ctx.conditions;
            const local = new AbortController();
            const onLocal = (t, type, fn, opts = {}) => t.addEventListener(type, fn, { ...opts, signal: local.signal });
            const localNodes = [];
            const localCleanups = [];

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
            // On phones the notes sit at the bottom of the hero, so they rise less.
            if (hero) {
                gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 } })
                    .to('.hero-text', { yPercent: parallax ? -14 : -8, opacity: 0.3, ease: 'none' }, 0)
                    .to('.hero-notes', { yPercent: parallax ? -18 : -6, ease: 'none' }, 0)
                    .to('.hero-line', { yPercent: parallax ? 12 : 6, ease: 'none' }, 0)
                    .to('.hero-bg', { yPercent: 18, ease: 'none' }, 0);
            }

            // Every touch device and every mouse: tags swing on tap / brush, and scrolling
            // past the hero blows through the line like a breeze (velocity-driven).
            // The impulse lives on .hero-tag-swing, the idle sway on .hero-tag and the breeze on
            // .hero-tag-card, so the three layers never fight over one transform.
            if (hero) {
                const swingTag = (swing, dir, amp) => gsap.to(swing, {
                    rotation: -dir * amp, duration: 0.2, ease: 'power2.out', overwrite: true,
                    onComplete: () => gsap.to(swing, { rotation: 0, duration: 2.2, ease: 'elastic.out(1.1, 0.18)' })
                });
                gsap.utils.toArray('.hero-tag-swing', hero).forEach(swing => {
                    onLocal(swing, 'pointerdown', e => {
                        if (e.pointerType === 'mouse' || !heroSettled) return;
                        swingTag(swing, Math.random() < 0.5 ? -1 : 1, 16);
                    }, { passive: true });
                    if (finePointer) {
                        onLocal(swing, 'pointerenter', e => {
                            if (e.pointerType !== 'mouse' || !heroSettled) return;
                            const r = swing.getBoundingClientRect();
                            const dir = e.movementX ? Math.sign(e.movementX) : (e.clientX < r.left + r.width / 2 ? 1 : -1);
                            swingTag(swing, dir, gsap.utils.clamp(7, 18, Math.abs(e.movementX) * 1.4));
                        });
                    }
                });

                const cards = gsap.utils.toArray('.hero-tag-card', hero);
                if (cards.length) {
                    gsap.set(cards, { transformOrigin: '50% 0%' });
                    let last = 0, lastAmt = 0;
                    ScrollTrigger.create({
                        trigger: hero, start: 'top top', end: 'bottom top',
                        onUpdate: self => {
                            if (!heroSettled) return;
                            const now = gsap.ticker.time;
                            const amt = gsap.utils.clamp(-14, 14, self.getVelocity() / -220);
                            // at most ~12 gusts a second, and only when the wind actually changes
                            if (now - last < 0.08 || Math.abs(amt - lastAmt) < 1.5) return;
                            last = now; lastAmt = amt;
                            gsap.to(cards, {
                                rotation: i => amt * (0.7 + (i % 3) * 0.2), duration: 0.35, ease: 'power2.out', overwrite: true,
                                onComplete: () => {
                                    lastAmt = 0;
                                    gsap.to(cards, { rotation: 0, duration: 2.4, ease: 'elastic.out(1, 0.2)', stagger: 0.05 });
                                }
                            });
                        }
                    });
                }
            }

            // Phones: card lists become a deck. Each card sticks under the header and the one
            // beneath slides over it, while the covered card eases back (a CSS `scale` driven by
            // --stack, so it never collides with the reveal tween's transform).
            if (stack) {
                const header = document.getElementById('siteHeader');
                const setTop = () => root.style.setProperty('--stack-top', `${(header ? header.offsetHeight : 120) + 14}px`);
                setTop();
                ScrollTrigger.addEventListener('refreshInit', setTop);
                localCleanups.push(() => ScrollTrigger.removeEventListener('refreshInit', setTop));
                ['#servicesGrid', '.steps-grid', '.approach-details-grid'].forEach(sel => {
                    const deck = document.querySelector(sel);
                    const cards = deck ? [...deck.children].filter(c => c.matches('.service-card, .step-card, .approach-card')) : [];
                    if (cards.length < 2) return;
                    deck.classList.add('stack-deck');
                    cards.forEach((c, i) => { c.classList.add('stack-card'); c.style.setProperty('--i', i); });
                    cards.slice(0, -1).forEach((card, i) => {
                        gsap.fromTo(card, { '--stack': 0 }, {
                            '--stack': 1, ease: 'none',
                            scrollTrigger: {
                                trigger: cards[i + 1],
                                start: 'top 92%',
                                end: () => `top ${parseFloat(getComputedStyle(root).getPropertyValue('--stack-top')) + (i + 1) * 12}px`,
                                scrub: true
                            }
                        });
                    });
                    localCleanups.push(() => {
                        deck.classList.remove('stack-deck');
                        cards.forEach(c => { c.classList.remove('stack-card'); c.style.removeProperty('--i'); c.style.removeProperty('--stack'); });
                    });
                });
            }

            // A glossy thread that is drawn down the page gutters as you read, section to section.
            // Built from live layout and rebuilt after every ScrollTrigger refresh.
            {
                const main = document.getElementById('main');
                const NS = 'http://www.w3.org/2000/svg';
                const svg = document.createElementNS(NS, 'svg');
                svg.setAttribute('class', 'page-thread');
                svg.setAttribute('aria-hidden', 'true');
                svg.setAttribute('focusable', 'false');
                svg.innerHTML =
                    '<defs><linearGradient id="threadGradient" x1="0" y1="0" x2="0" y2="1">' +
                    '<stop offset="0" stop-color="#9B5642"/><stop offset="0.55" stop-color="#B5664A"/>' +
                    '<stop offset="1" stop-color="#3D6B3C"/></linearGradient></defs>' +
                    '<path class="thread-ghost"/><path class="thread-glow"/><path class="thread-tube"/><path class="thread-core"/>' +
                    `<circle class="thread-bead-halo" r="${wide ? 15 : 11}"/><circle class="thread-bead" r="${wide ? 6.5 : 5}"/>`;
                main.prepend(svg);
                localNodes.push(svg);
                const [ghost, ...drawn] = svg.querySelectorAll('path');
                const core = drawn[drawn.length - 1];
                const beads = svg.querySelectorAll('circle');
                const STEP = 6;
                const state = { len: 0 };
                let samples = [], total = 0, mainTop = 0;

                const build = () => {
                    const W = document.documentElement.clientWidth;
                    const container = document.querySelector('#services .container');
                    const line = hero && hero.querySelector('.hero-line');
                    const contact = document.getElementById('contact');
                    if (!container || !line || !contact) return;
                    const gutter = container.getBoundingClientRect().left + parseFloat(getComputedStyle(container).paddingLeft);
                    if (gutter < 12) { svg.style.display = 'none'; total = 0; return; }
                    const wob = Math.min(18, gutter * 0.3); // wobble stays inside narrow phone gutters
                    // Crossings are kept inside the padding between sections
                    const padOf = (el, side) => parseFloat(getComputedStyle(el)[side]) || 0;
                    svg.style.display = '';
                    mainTop = main.getBoundingClientRect().top + window.scrollY;
                    const docY = el => el.getBoundingClientRect().top + window.scrollY - mainTop;
                    const xs = [W - gutter / 2, gutter / 2]; // right, left
                    const sections = gsap.utils.toArray('#main > section')
                        .filter(s => s.offsetHeight > 0 && docY(s) > docY(hero) && docY(s) < docY(contact));

                    // The path is built from cubic segments we keep in JS, so it can be sampled
                    // here analytically. (getPointAtLength costs ~1ms a call; this costs ~nothing.)
                    const segs = [];
                    let px, py, d;
                    const moveTo = (x, yy) => { px = x; py = yy; d = `M${x} ${yy}`; };
                    const curveTo = (c1x, c1y, c2x, c2y, x, yy) => {
                        segs.push([px, py, c1x, c1y, c2x, c2y, x, yy]);
                        d += ` C${c1x} ${c1y} ${c2x} ${c2y} ${x} ${yy}`;
                        px = x; py = yy;
                    };

                    // Starts where the clothesline leaves the right edge of the hero
                    let side = 0;
                    const lineY = docY(line) + 18;
                    const firstTop = sections.length ? docY(sections[0]) : docY(contact);
                    moveTo(W + 4, lineY);
                    curveTo(xs[0] + 20, lineY + 10, xs[0], lineY + 80, xs[0], Math.min(lineY + 160, firstTop));

                    // Gentle wobble down a gutter, then an S-curve across at each section boundary
                    const runTo = (x, yEnd) => {
                        let n = 0;
                        while (yEnd - py > 60) {
                            const seg = Math.min(380, yEnd - py);
                            const w = (n++ % 2 ? -1 : 1) * wob;
                            curveTo(x + w, py + seg / 3, x + w, py + (2 * seg) / 3, x, py + seg);
                        }
                    };
                    sections.forEach((section, i) => {
                        const bottom = docY(section) + section.offsetHeight;
                        const next = sections[i + 1] || contact;
                        const h = Math.max(24, Math.min(90, 0.85 * Math.min(padOf(section, 'paddingBottom'), padOf(next, 'paddingTop'))));
                        runTo(xs[side], bottom - h);
                        if (i === sections.length - 1) {
                            // Ends just above the contact header, centred
                            const endY = docY(contact) + Math.min(36, h);
                            curveTo(xs[side], bottom, W / 2, endY - h, W / 2, endY);
                        } else {
                            side = 1 - side;
                            curveTo(xs[1 - side], bottom, xs[side], bottom, xs[side], bottom + h);
                        }
                    });

                    svg.setAttribute('width', W);
                    svg.setAttribute('height', main.scrollHeight);
                    [ghost, ...drawn].forEach(p => p.setAttribute('d', d));
                    total = core.getTotalLength(); // one call: the dash length must match the browser's
                    drawn.forEach(p => { p.style.strokeDasharray = `${total} ${total}`; });

                    // Flatten every cubic, then resample at a fixed arc-length STEP.
                    // y is forced monotonic so a binary search can map scroll depth -> length.
                    const pts = [[segs.length ? segs[0][0] : 0, segs.length ? segs[0][1] : 0, 0]];
                    segs.forEach(([x0, y0, x1, y1, x2, y2, x3, y3]) => {
                        for (let k = 1; k <= 32; k++) {
                            const t = k / 32, u = 1 - t;
                            const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
                            const yy = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
                            const prev = pts[pts.length - 1];
                            pts.push([x, yy, prev[2] + Math.hypot(x - prev[0], yy - prev[1])]);
                        }
                    });
                    const scale = pts[pts.length - 1][2] ? total / pts[pts.length - 1][2] : 1;
                    samples = [];
                    let maxY = -Infinity, j = 0;
                    for (let l = 0; l <= total + STEP; l += STEP) {
                        const want = Math.min(l, total) / scale;
                        while (j < pts.length - 2 && pts[j + 1][2] < want) j++;
                        const A = pts[j], B = pts[j + 1] || A;
                        const f = B[2] > A[2] ? (want - A[2]) / (B[2] - A[2]) : 0;
                        const x = A[0] + (B[0] - A[0]) * f, yy = A[1] + (B[1] - A[1]) * f;
                        maxY = Math.max(maxY, yy);
                        samples.push({ x, y: yy, my: maxY });
                    }
                    state.len = Math.min(state.len, total);
                    lenTo(targetLen());
                    render();
                };

                const targetLen = () => {
                    if (!samples.length) return 0;
                    const yWanted = window.scrollY + window.innerHeight * 0.62 - mainTop;
                    let lo = 0, hi = samples.length - 1;
                    if (yWanted <= samples[0].my) return 0;
                    if (yWanted >= samples[hi].my) return total;
                    while (hi - lo > 1) {
                        const mid = (lo + hi) >> 1;
                        if (samples[mid].my < yWanted) lo = mid; else hi = mid;
                    }
                    const a = samples[lo], b = samples[hi];
                    const f = b.my > a.my ? (yWanted - a.my) / (b.my - a.my) : 0;
                    return Math.min(total, (lo + f) * STEP);
                };

                const render = () => {
                    if (!samples.length) return;
                    const len = state.len;
                    drawn.forEach(p => { p.style.strokeDashoffset = total - len; });
                    const i = Math.min(samples.length - 1, Math.floor(len / STEP));
                    const pt = samples[i];
                    beads.forEach(c => { c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); });
                    beads.forEach(c => { c.style.opacity = len > 4 ? 1 : 0; });
                };

                // One reusable tween smooths the tip toward the scroll target (no stacking)
                const lenTo = gsap.quickTo(state, 'len', { duration: 0.9, ease: 'power3.out', onUpdate: render });
                onLocal(window, 'scroll', () => { if (total) lenTo(targetLen()); }, { passive: true });
                ScrollTrigger.addEventListener('refresh', build);
                localCleanups.push(() => ScrollTrigger.removeEventListener('refresh', build));
                build();
            }

            // Giant watermark numerals drift against the cards they sit in
            if (document.querySelector('.step-watermark')) {
                gsap.fromTo('.step-watermark', { yPercent: 40, scale: 0.88 }, {
                    yPercent: -20, scale: 1, ease: 'none',
                    scrollTrigger: { trigger: '.steps-grid', start: 'top bottom', end: 'bottom top', scrub: true }
                });
            }

            if (finePointer) {
                // Ignore touch/pen input on hybrid devices whose primary pointer is a mouse
                const isMouse = e => e.pointerType === 'mouse';

                // Notes follow the pointer at different depths (one reusable quickTo per axis).
                // The hero rect is cached (re-measured after scroll), never read on every move.
                if (hero) {
                    const layers = gsap.utils.toArray('.hero-note', hero).map((node, i) => ({
                        depth: 16 + i * 10,
                        x: gsap.quickTo(node, 'x', { duration: 1.2, ease: 'power3.out' }),
                        y: gsap.quickTo(node, 'y', { duration: 1.2, ease: 'power3.out' })
                    }));
                    let heroRect = null;
                    onLocal(window, 'scroll', () => { heroRect = null; }, { passive: true });
                    onLocal(hero, 'pointermove', e => {
                        if (!isMouse(e) || !heroSettled) return;
                        heroRect = heroRect || hero.getBoundingClientRect();
                        const nx = (e.clientX - heroRect.left) / heroRect.width - 0.5;
                        const ny = (e.clientY - heroRect.top) / heroRect.height - 0.5;
                        layers.forEach(l => { l.x(nx * l.depth); l.y(ny * l.depth); });
                    });
                    onLocal(hero, 'pointerleave', () => { if (heroSettled) layers.forEach(l => { l.x(0); l.y(0); }); });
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
                localCleanups.forEach(fn => fn());
                localNodes.forEach(n => n.remove());
                document.querySelectorAll('.magnetic.is-magnetized').forEach(b => b.classList.remove('is-magnetized'));
            }; // GSAP reverts the tweens/triggers made in this context
        });

        // ---------- 5. Step numbers pop as each card arrives ----------
        gsap.utils.toArray('.step-number').forEach(num => {
            if (num.closest('.is-visible')) return;
            gsap.set(num, { scale: 0.4, rotate: -45 });
            onFirstSight(num, () => gsap.to(num, { scale: 1, rotate: 0, duration: 1, ease: 'back.out(2.2)', clearProps: 'transform' }), 'top 85%');
        });

        // ---------- 6. About: curtain reveal, then a gentle scrubbed parallax ----------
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

        // ---------- 7. Approach quote: words light up as you read ----------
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

        // ---------- 8. FAQ: smooth height for native <details> ----------
        // height is a layout property, but this is one short, user-initiated tween at a time.
        // Rapid toggles: killTweensOf() stops the running tween and the next one starts from
        // the current height, so open/close reverses mid-way instead of queueing or jumping.
        // Page length changes afterwards, so triggers (and the thread) are re-measured.
        const refreshSoon = gsap.delayedCall(0.1, () => ScrollTrigger.refresh()).pause();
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
                        onComplete: () => { gsap.set(answer, { clearProps: 'all' }); refreshSoon.restart(true); }
                    });
                } else {
                    item.dataset.closing = 'true';
                    gsap.to(answer, {
                        height: 0, paddingBottom: 0, autoAlpha: 0, duration: 0.4, ease: 'power3.inOut',
                        onComplete: () => {
                            item.open = false; delete item.dataset.closing;
                            gsap.set(answer, { clearProps: 'all' }); refreshSoon.restart(true);
                        }
                    });
                }
            });
        });

        // ---------- 9. Helpline cards: stagger in on load and on every filter ----------
        on(document, 'helplines:rendered', e => {
            if (helplineTween) helplineTween.kill(); // the previous cards are already detached
            const cards = e.detail.grid.querySelectorAll('.helpline-card');
            helplineTween = cards.length ? gsap.fromTo(cards, { autoAlpha: 0, y: 28 }, {
                autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity,visibility'
            }) : null;
            ScrollTrigger.refresh(); // the grid's height changed, so page-length triggers re-measure
        });

        // ---------- 10. Scroll progress bar ----------
        gsap.fromTo('.scroll-progress-bar', { scaleX: 0 }, {
            scaleX: 1, ease: 'none',
            scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 }
        });

        // ---------- Teardown (e.g. reduced motion switched on mid-visit) ----------
        return () => {
            listeners.abort();
            responsive.revert();
            if (helplineTween) helplineTween.kill();
            if (lenis) {
                gsap.ticker.remove(lenisRaf);
                lenis.destroy();
                lenis = null;
                window.mmaLenis = null;
                gsap.ticker.lagSmoothing(500, 33);
            }
            injected.forEach(n => n.remove());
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
