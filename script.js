document.addEventListener('DOMContentLoaded', () => {
    const cfg = typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG : {};
    const root = document.documentElement;

    // Read a dotted path such as "contact.hours" from the config object
    const getPath = (obj, path) => path.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);

    // Build an element with text content only (never innerHTML for config strings)
    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    };

    // Inline SVG icon set for config-driven service cards
    const SERVICE_ICONS = {
        brain: '<path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04Z"></path><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04Z"></path>',
        heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"></path>',
        people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
        laptop: '<rect width="18" height="12" x="3" y="4" rx="2"></rect><line x1="2" x2="22" y1="20" y2="20"></line><line x1="12" y1="8" x2="12" y2="12"></line><line x1="10" y1="10" x2="14" y2="10"></line>',
        leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path>',
        sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>',
        chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>'
    };
    const iconSvg = (name, size = 28) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SERVICE_ICONS[name] || SERVICE_ICONS.leaf}</svg>`;

    // 0. Template Hydration from config.js (single source of truth)
    // 0a. Simple text bindings: <el data-config-text="contact.hours">
    document.querySelectorAll('[data-config-text]').forEach(node => {
        const value = getPath(cfg, node.getAttribute('data-config-text'));
        if (typeof value === 'string' && value.trim()) node.textContent = value;
    });

    // 0b. Crisis top bar visibility
    const crisisTopbar = document.getElementById('crisisTopbar') || document.querySelector('.crisis-topbar');
    if (crisisTopbar) {
        crisisTopbar.hidden = cfg.showCrisisTopbar === false;
        crisisTopbar.style.removeProperty('display');
    }

    // 0c. Practitioner profile
    const p = cfg.practitioner;
    if (p) {
        const setText = (id, value) => {
            const node = document.getElementById(id);
            if (node && value) node.textContent = value;
        };
        setText('practitionerGreeting', p.bioGreeting);
        setText('practitionerSubtitle', p.bioSubtitle);
        setText('practitionerBodyBadge', p.registrationBody);
        setText('approachQuote', p.approachQuote);
        // Credentials stay hidden in the HTML until they are filled in
        const reveal = (id, wrapper, value) => {
            const node = document.getElementById(id);
            if (!node || !value) return;
            node.textContent = value;
            node.closest(wrapper).hidden = false;
        };
        reveal('practitionerDegrees', 'li', p.degrees);
        reveal('practitionerLicenceBadge', '.credentials-badge', p.registrationNumber && `Licence: ${p.registrationNumber}`);
        reveal('practitionerRegistration', 'li', p.registrationNumber && `Registered with KCPA (Reg: ${p.registrationNumber})`);

        const bioContainer = document.getElementById('practitionerBio');
        if (bioContainer && Array.isArray(p.bioParagraphs) && p.bioParagraphs.length > 0) {
            bioContainer.replaceChildren(...p.bioParagraphs.map(text => el('p', null, text)));
        }

        const photoEl = document.getElementById('about-img');
        if (photoEl && p.photoUrl) {
            photoEl.src = p.photoUrl;
            if (p.photoAlt) photoEl.alt = p.photoAlt;
        }
    }

    // 0d. Services grid + contact form dropdown
    const servicesGrid = document.getElementById('servicesGrid');
    if (servicesGrid && Array.isArray(cfg.services) && cfg.services.length > 0) {
        servicesGrid.replaceChildren(...cfg.services.map(service => {
            const card = el('article', 'service-card animate-scale');
            if (service.id) card.dataset.service = service.id;
            const icon = el('div', 'service-icon');
            icon.innerHTML = iconSvg(service.icon);
            card.append(icon, el('h3', null, service.title), el('p', null, service.description));
            return card;
        }));

        const serviceSelect = document.getElementById('service');
        if (serviceSelect) {
            const options = [
                ['consultation', (cfg.booking && cfg.booking.consultationTitle) || 'Free 15-Minute Consultation'],
                ['individual', 'Individual Online Therapy'],
                ...cfg.services.map(s => [s.id || s.title, s.title]),
                ['other', 'General Inquiry']
            ];
            serviceSelect.replaceChildren(...options.map(([value, label]) => {
                const option = el('option', null, label);
                option.value = value;
                return option;
            }));
        }
    }

    // 0e. Contact email
    const contactEmailLink = document.getElementById('contactEmailLink');
    if (contactEmailLink && cfg.contact && cfg.contact.email) {
        contactEmailLink.href = `mailto:${cfg.contact.email}`;
        contactEmailLink.textContent = cfg.contact.email;
    }

    // 0f. Social links: point at configured URLs, hide any left empty
    if (cfg.socialLinks) {
        document.querySelectorAll('[data-social]').forEach(link => {
            const url = cfg.socialLinks[link.getAttribute('data-social')];
            if (url) {
                link.href = url;
            } else {
                link.remove();
            }
        });
    }

    // 0g. Keep JSON-LD structured data in sync with the config
    const jsonLdScript = document.getElementById('structuredData');
    if (jsonLdScript) {
        try {
            const schema = JSON.parse(jsonLdScript.textContent);
            const graph = schema['@graph'] || [];
            const byId = suffix => graph.find(item => typeof item['@id'] === 'string' && item['@id'].endsWith(suffix));
            const org = byId('#organization');

            if (org) {
                if (cfg.practiceName) org.name = cfg.practiceName;
                if (cfg.contact && cfg.contact.email) org.email = cfg.contact.email;
                if (cfg.whatsapp && cfg.whatsapp.number) org.telephone = '+' + cfg.whatsapp.number;
                if (Array.isArray(cfg.services) && cfg.services.length) {
                    org.availableService = [{ '@type': 'MedicalTherapy', name: 'Individual Online Psychotherapy' }]
                        .concat(cfg.services.map(s => ({ '@type': 'MedicalTherapy', name: s.title })));
                }
                if (cfg.socialLinks) org.sameAs = Object.values(cfg.socialLinks).filter(Boolean);
            }
            // The practitioner is only described to search engines once they are named
            if (org && p && p.fullName) {
                const person = { '@type': 'Person', '@id': org['@id'].replace('#organization', '#practitioner'), name: p.fullName, worksFor: { '@id': org['@id'] } };
                if (p.title) person.jobTitle = p.title;
                if (p.degrees) person.hasCredential = { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: p.degrees };
                if (p.registrationNumber && p.registrationBody) person.memberOf = { '@type': 'Organization', name: p.registrationBody };
                org.founder = { '@id': person['@id'] };
                graph.push(person);
            }
            jsonLdScript.textContent = JSON.stringify(schema);
        } catch (e) {
            console.debug('JSON-LD sync error', e);
        }
    }

    // 1. Motion mode. With GSAP present, animations.js owns all motion, including the
    //    reduced-motion variant (via gsap.matchMedia, so it also reacts to mid-visit changes).
    //    Without GSAP, fall back to IntersectionObserver reveals.
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gsapAvailable = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    if (gsapAvailable) {
        root.classList.add('motion-live');
    } else if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        root.classList.add('js-ready', 'motion-live');
    } else {
        root.classList.remove('js-motion');
    }
    // The brand intro needs GSAP; without it, drop the pre-paint cover straight away
    if (!gsapAvailable) root.classList.remove('intro-pending');

    // 1b. Compact header once the page is scrolled
    const siteHeader = document.getElementById('siteHeader');
    if (siteHeader) {
        const updateHeader = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
        window.addEventListener('scroll', updateHeader, { passive: true });
        updateHeader();
    }

    // 2. Set Current Year in Footer
    const yearSpan = document.getElementById('year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    // 3. Accessible Mobile Menu Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links') || document.querySelector('.nav-links');

    if (mobileMenuBtn && navLinks) {
        const headerEl = document.getElementById('siteHeader');
        const backdrop = document.createElement('div');
        backdrop.className = 'menu-backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        document.body.appendChild(backdrop);

        // Row index drives the staggered entrance in CSS
        [...navLinks.children].forEach((li, i) => li.style.setProperty('--i', i));

        const isOpen = () => navLinks.classList.contains('active');
        const focusables = () => [mobileMenuBtn, ...navLinks.querySelectorAll('a')];

        const setMenu = (open, { returnFocus = false } = {}) => {
            if (open === isOpen()) return;
            if (open && headerEl) {
                // The sheet floats just below the header, whatever state (pill or full) it is in
                root.style.setProperty('--drawer-top', `${Math.round(headerEl.getBoundingClientRect().bottom + 8)}px`);
            }
            navLinks.classList.toggle('active', open);
            root.classList.toggle('menu-open', open);
            mobileMenuBtn.setAttribute('aria-expanded', String(open));
            mobileMenuBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
            if (open) {
                const first = navLinks.querySelector('a');
                if (first) first.focus({ preventScroll: true });
            } else if (returnFocus) {
                mobileMenuBtn.focus({ preventScroll: true });
            }
        };

        // Page scroll lock while open. Captured on window so it runs before any other
        // listener; gestures inside the sheet still scroll it when it is taller than the screen.
        const blockPageScroll = e => {
            if (!isOpen()) return;
            const inSheet = navLinks.contains(e.target) && navLinks.scrollHeight > navLinks.clientHeight;
            if (inSheet) return;
            e.preventDefault();
            e.stopImmediatePropagation();
        };
        window.addEventListener('wheel', blockPageScroll, { passive: false, capture: true });
        window.addEventListener('touchmove', blockPageScroll, { passive: false, capture: true });

        mobileMenuBtn.setAttribute('aria-label', 'Open navigation menu');
        mobileMenuBtn.addEventListener('click', () => setMenu(!isOpen()));
        backdrop.addEventListener('click', () => setMenu(false));

        // Close on link click (in-page scrolling then continues as normal)
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => setMenu(false));
        });

        document.addEventListener('keydown', (e) => {
            if (!isOpen()) return;
            if (e.key === 'Escape') {
                setMenu(false, { returnFocus: true });
            } else if (e.key === 'Tab') {
                // Keep keyboard focus inside the open menu (button + links)
                const items = focusables();
                const first = items[0];
                const last = items[items.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        });

        // Growing past the drawer breakpoint closes it, so desktop never inherits a locked page
        const desktopQuery = window.matchMedia('(min-width: 1025px)');
        const onBreakpoint = () => { if (desktopQuery.matches) setMenu(false); };
        if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onBreakpoint);
    }

    // 3b. Light / dark theme. The inline script in <head> picks the starting theme before first
    //     paint (saved choice, else the device setting); this handles the button and live changes.
    const themeToggle = document.getElementById('themeToggle');
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const savedTheme = () => { try { return localStorage.getItem('mma-theme'); } catch (e) { return null; } };
    const applyTheme = theme => {
        root.dataset.theme = theme;
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#1B1512' : '#9B5642');
        if (themeToggle) {
            const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
            themeToggle.setAttribute('aria-label', label);
            themeToggle.title = label;
        }
    };
    applyTheme(root.dataset.theme || (darkQuery.matches ? 'dark' : 'light'));
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            try { localStorage.setItem('mma-theme', next); } catch (e) { /* private mode */ }
        });
    }
    if (darkQuery.addEventListener) {
        darkQuery.addEventListener('change', e => { if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light'); });
    }

    // 4. Quick Exit ("Leave site quickly" - H9)
    const triggerQuickExit = () => {
        // Clear all form inputs on page to protect visitor privacy
        document.querySelectorAll('form').forEach(form => form.reset());
        // Replace location in history so Back button does not return here
        window.location.replace('https://www.google.com');
    };

    const leaveSiteBtn = document.getElementById('leaveSiteBtn');
    if (leaveSiteBtn) {
        leaveSiteBtn.addEventListener('click', triggerQuickExit);
    }

    const quickLeaveBtnTop = document.getElementById('quickLeaveBtnTop');
    if (quickLeaveBtnTop) {
        quickLeaveBtnTop.addEventListener('click', triggerQuickExit);
    }

    // 5. Crisis and Helplines Feature (H1 - H8)
    const helplinesGrid = document.getElementById('helplinesGrid');
    const verifiedDateSpan = document.getElementById('helplinesVerifiedDate');
    const filterChips = document.querySelectorAll('.filter-chips .chip');

    // Built-in copy of helplines.json, used only when that file cannot be loaded (offline, blocked,
    // or index.html opened straight from disk). Keep it in step with helplines.json.
    const FALLBACK_HELPLINES = [
        {"name": "Kenya Red Cross Tele-Counselling", "for": "Emotional support, tele-counselling, and general crisis help", "needs": ["overwhelmed", "suicidal"], "tel": "1199", "sms": null, "whatsapp": null, "hours": "Confirm before launch", "cost": "Toll-free", "last_verified": "2026-11-19"},
        {"name": "Befrienders Kenya", "for": "Suicide prevention, emotional distress, and crisis listening", "needs": ["overwhelmed", "suicidal"], "tel": "+254722178177", "sms": "+254722178177", "whatsapp": "254722178177", "hours": "Mon to Fri, 9am to 5pm", "cost": "Free", "last_verified": "2026-11-19"},
        {"name": "Childline Kenya", "for": "Children, young people, and child protection assistance", "needs": ["child"], "tel": "116", "sms": null, "whatsapp": "254722116116", "hours": "24 hours", "cost": "Toll-free call", "last_verified": "2026-11-19"},
        {"name": "National GBV Helpline (HAK 1195)", "for": "Gender-based violence reporting, crisis intervention, and rescue", "needs": ["abuse"], "tel": "1195", "sms": null, "whatsapp": null, "hours": "24 hours", "cost": "Toll-free", "last_verified": "2026-11-19"},
        {"name": "Gender Violence Recovery Centre (GVRC)", "for": "Survivors of gender-based violence (medical & psychosocial care)", "needs": ["abuse"], "tel": "0800720565", "sms": null, "whatsapp": null, "hours": "Toll-free line reported 24/7 (HQ: +254 719 638 006)", "cost": "Toll-free", "last_verified": "2026-11-19"},
        {"name": "NACADA Helpline", "for": "Substance and alcohol use support and treatment facility referrals", "needs": ["substance"], "tel": "1192", "sms": null, "whatsapp": null, "hours": "24/7", "cost": "Toll-free", "last_verified": "2026-11-19"},
        {"name": "Huduma Kenya Tele-Counselling", "for": "Stress, anxiety, grief, and general psychological support", "needs": ["overwhelmed"], "tel": null, "sms": null, "whatsapp": "254747191919", "hours": "Confirm before launch", "cost": "Free (standard data rates apply)", "last_verified": "2026-11-19"},
        {"name": "LVCT Health Helpline", "for": "General counselling and psychosocial support", "needs": ["overwhelmed"], "tel": "1190", "sms": null, "whatsapp": null, "hours": "Confirm before launch", "cost": "Toll-free", "last_verified": "2026-11-19"}
    ];

    let allHelplines = FALLBACK_HELPLINES;

    // SVG Icons (Accessible, Light, No CDN reliance)
    const phoneIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`;
    const whatsappIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>`;
    const smsIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;

    function renderHelplineCards(items) {
        if (!helplinesGrid) return;
        helplinesGrid.innerHTML = '';

        if (!items || items.length === 0) {
            helplinesGrid.innerHTML = '<p class="no-results">No helplines matched this category. Please check all helplines or call emergency services (999 or 112).</p>';
            return;
        }

        items.forEach((item, index) => {
            const card = document.createElement('article');
            card.className = 'helpline-card';
            card.setAttribute('aria-label', item.name);
            card.style.animationDelay = `${Math.min(index * 0.05, 0.4)}s`;

            // Channel action buttons
            let channelsHtml = '';
            if (item.tel) {
                channelsHtml += `<a href="tel:${item.tel}" class="channel-btn btn-call" aria-label="Call ${item.name} at ${item.tel}">${phoneIconSvg} <span>Call ${item.tel}</span></a>`;
            }
            if (item.whatsapp) {
                channelsHtml += `<a href="https://wa.me/${item.whatsapp}" target="_blank" rel="noopener noreferrer" class="channel-btn btn-whatsapp" aria-label="Chat on WhatsApp with ${item.name}">${whatsappIconSvg} <span>WhatsApp</span></a>`;
            }
            if (item.sms) {
                channelsHtml += `<a href="sms:${item.sms}" class="channel-btn btn-sms" aria-label="Send SMS to ${item.name}">${smsIconSvg} <span>SMS</span></a>`;
            }

            card.innerHTML = `
                <div class="helpline-card-top">
                    <h3>${item.name}</h3>
                    <p class="card-for">${item.for}</p>
                </div>
                <div class="helpline-channels">
                    ${channelsHtml}
                </div>
                <div class="helpline-meta">
                    <div class="helpline-meta-row">
                        <span><strong>Hours:</strong> ${item.hours}</span>
                        <span><strong>Cost:</strong> ${item.cost}</span>
                    </div>
                    <span class="verified-date">Verified: ${item.last_verified}</span>
                </div>
            `;
            helplinesGrid.appendChild(card);
        });

        // Let animations.js stagger the freshly rendered cards
        document.dispatchEvent(new CustomEvent('helplines:rendered', { detail: { grid: helplinesGrid } }));
    }

    function filterHelplines(selectedNeed) {
        if (selectedNeed === 'all') {
            renderHelplineCards(allHelplines);
        } else {
            const filtered = allHelplines.filter(item => {
                if (!item.needs) return false;
                if (selectedNeed === 'overwhelmed') {
                    return item.needs.includes('overwhelmed') || item.needs.includes('suicidal');
                }
                return item.needs.includes(selectedNeed);
            });
            renderHelplineCards(filtered);
        }
    }

    // Set up filter chips
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => {
                c.classList.remove('active');
                c.setAttribute('aria-pressed', 'false');
            });
            chip.classList.add('active');
            chip.setAttribute('aria-pressed', 'true');
            const need = chip.getAttribute('data-need');
            filterHelplines(need);
        });
    });

    // Respects a filter chosen before the data arrived
    const showCurrentFilter = () => {
        const active = document.querySelector('.filter-chips .chip[aria-pressed="true"]');
        filterHelplines(active ? active.dataset.need : 'all');
    };

    // Fetch helplines data
    if (helplinesGrid) {
        fetch(cfg.helplinesPath || 'helplines.json')
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(data => {
                if (data.last_verified && verifiedDateSpan) {
                    verifiedDateSpan.textContent = data.last_verified;
                }
                if (!Array.isArray(data.helplines) || !data.helplines.length) throw new Error('No helplines in file');
                allHelplines = data.helplines;
                showCurrentFilter();
            })
            .catch(err => {
                console.warn('Could not load helplines.json:', err);
                showCurrentFilter(); // the built-in list, still filterable
            });
    }

    // 6. Fallback scroll reveals using IntersectionObserver (only when GSAP is unavailable;
    //    the GSAP timeline lives in animations.js)
    if (root.classList.contains('js-ready')) {
        const scrollObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            root: null,
            rootMargin: '0px 0px -40px 0px',
            threshold: 0.12
        });

        const animElements = document.querySelectorAll('.animate-on-scroll, .animate-slide-left, .animate-slide-right, .animate-scale, [data-hero]');
        animElements.forEach(element => {
            // Only trigger immediate reveal for elements strictly within the hero section on first render
            if (element.closest('#home')) {
                requestAnimationFrame(() => {
                    element.classList.add('is-visible');
                });
            } else {
                scrollObserver.observe(element);
            }
        });
    }

    // 6b. Scroll to Top Floating Button (Accessible across all viewports)
    const scrollTopBtn = document.getElementById('scrollTopBtn');
    if (scrollTopBtn) {
        let isScrollTicking = false;

        const checkScrollPosition = () => {
            if (window.scrollY > 350) {
                scrollTopBtn.classList.add('is-visible');
            } else {
                scrollTopBtn.classList.remove('is-visible');
            }
            isScrollTicking = false;
        };

        window.addEventListener('scroll', () => {
            if (!isScrollTicking) {
                window.requestAnimationFrame(checkScrollPosition);
                isScrollTicking = true;
            }
        }, { passive: true });

        scrollTopBtn.addEventListener('click', () => {
            const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });

            // Return focus to top skip link for accessible keyboard / screen-reader navigation
            const skipLink = document.querySelector('.skip-link');
            if (skipLink) {
                skipLink.focus({ preventScroll: true });
            }
        });

        // Initial check in case page was reloaded midway down
        checkScrollPosition();
    }

    // 7. Booking & WhatsApp Dynamic Configuration (C3, C4)
    const bookingUrl = cfg.booking?.url || cfg.bookingUrl || "https://cal.com/placeholder-therapist/15min";
    const whatsappNum = cfg.whatsapp?.number || cfg.whatsappNumber || "254700000000";
    const whatsappMsg = cfg.whatsapp?.prefillMessage || cfg.whatsappPrefillMessage || "Hello, I would like to inquire about booking a therapy consultation with Mental Matters Africa.";
    const formspreeEndpoint = cfg.formspreeEndpoint || "https://formspree.io/f/xvgzplaceholder";
    const contactEmail = cfg.contact?.email || cfg.email || "hello@mentalmattersafrica.com";

    const whatsappBookingBtn = document.getElementById('whatsappBookingBtn');
    if (whatsappBookingBtn && whatsappNum) {
        whatsappBookingBtn.href = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(whatsappMsg)}`;
    }

    const calBookingBtn = document.getElementById('calBookingBtn');
    if (calBookingBtn && bookingUrl) {
        calBookingBtn.href = bookingUrl;
    }

    // 8. Contact Form Handling & Validation (C1, C2)
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');
    const submitBtn = document.getElementById('submitBtn');

    if (contactForm) {
        const nameInput = document.getElementById('name');
        const emailInput = document.getElementById('email');
        const consentCheckbox = document.getElementById('privacyConsent');
        const honeypotInput = document.getElementById('honeypot');

        const nameError = document.getElementById('nameError');
        const emailError = document.getElementById('emailError');
        const consentError = document.getElementById('consentError');

        function clearErrors() {
            [nameInput, emailInput, consentCheckbox].forEach(el => {
                if (el) el.classList.remove('is-invalid');
            });
            [nameError, emailError, consentError].forEach(el => {
                if (el) {
                    el.textContent = '';
                    el.classList.remove('visible');
                }
            });
            if (formStatus) {
                formStatus.className = 'form-status';
                formStatus.textContent = '';
            }
        }

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearErrors();

            let isValid = true;
            let firstInvalidEl = null;

            // Honeypot check: If filled, silently drop spam
            if (honeypotInput && honeypotInput.value.trim() !== '') {
                console.warn('Spam submission detected by honeypot.');
                if (formStatus) {
                    formStatus.className = 'form-status success visible';
                    formStatus.textContent = 'Thank you! Your inquiry has been submitted.';
                }
                contactForm.reset();
                return;
            }

            // Name validation
            if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
                nameInput.classList.add('is-invalid');
                if (nameError) {
                    nameError.textContent = 'Please enter your full name (at least 2 characters).';
                    nameError.classList.add('visible');
                }
                isValid = false;
                if (!firstInvalidEl) firstInvalidEl = nameInput;
            }

            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailInput.value.trim() || !emailRegex.test(emailInput.value.trim())) {
                emailInput.classList.add('is-invalid');
                if (emailError) {
                    emailError.textContent = 'Please enter a valid email address.';
                    emailError.classList.add('visible');
                }
                isValid = false;
                if (!firstInvalidEl) firstInvalidEl = emailInput;
            }

            // Privacy consent validation
            if (consentCheckbox && !consentCheckbox.checked) {
                consentCheckbox.classList.add('is-invalid');
                if (consentError) {
                    consentError.textContent = 'You must consent to the privacy policy to submit an inquiry.';
                    consentError.classList.add('visible');
                }
                isValid = false;
                if (!firstInvalidEl) firstInvalidEl = consentCheckbox;
            }

            if (!isValid) {
                if (firstInvalidEl) firstInvalidEl.focus();
                return;
            }

            // Valid form submission
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span>Sending inquiry...</span>';
            submitBtn.style.opacity = '0.7';

            const formData = new FormData(contactForm);

            try {
                const response = await fetch(formspreeEndpoint, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                if (response.ok) {
                    contactForm.reset();
                    if (formStatus) {
                        formStatus.className = 'form-status success visible';
                        formStatus.innerHTML = `<strong>Inquiry Received:</strong> Thank you! Your message has been delivered securely. We will respond within 24–48 hours (Mon–Fri).`;
                    }
                } else {
                    const data = await response.json().catch(() => ({}));
                    throw new Error(data.error || `Server responded with status ${response.status}`);
                }
            } catch (err) {
                console.warn('Form submission error:', err);
                if (formStatus) {
                    formStatus.className = 'form-status error visible';
                    formStatus.innerHTML = `
                        <strong>Notice:</strong> We were unable to deliver your message automatically.
                        Please reach out directly via email to <a href="mailto:${contactEmail}">${contactEmail}</a> or message on <a href="https://wa.me/${whatsappNum}" target="_blank" rel="noopener">WhatsApp</a>.
                    `;
                }
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
                submitBtn.style.opacity = '1';
            }
        });
    }
});
