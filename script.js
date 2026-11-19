document.addEventListener('DOMContentLoaded', () => {
    // 0. Template Hydration from config.js (T1 - Single Config Source)
    if (typeof SITE_CONFIG !== 'undefined') {
        const p = SITE_CONFIG.practitioner;
        if (p) {
            const greetingEl = document.getElementById('practitionerGreeting');
            if (greetingEl && p.bioGreeting) greetingEl.textContent = p.bioGreeting;

            const subtitleEl = document.getElementById('practitionerSubtitle');
            if (subtitleEl && p.bioSubtitle) subtitleEl.textContent = p.bioSubtitle;

            const licenceBadgeEl = document.getElementById('practitionerLicenceBadge');
            if (licenceBadgeEl && p.registrationNumber) {
                licenceBadgeEl.textContent = `Licence: ${p.registrationNumber}`;
            }

            const bodyBadgeEl = document.getElementById('practitionerBodyBadge');
            if (bodyBadgeEl && p.registrationBody) {
                bodyBadgeEl.textContent = p.registrationBody;
            }

            const degreesEl = document.getElementById('practitionerDegrees');
            if (degreesEl && p.degrees) degreesEl.textContent = p.degrees;

            const regEl = document.getElementById('practitionerRegistration');
            if (regEl && p.registrationNumber) {
                regEl.textContent = `Registered with KCPA (Reg: ${p.registrationNumber})`;
            }

            const bioContainer = document.getElementById('practitionerBio');
            if (bioContainer && Array.isArray(p.bioParagraphs) && p.bioParagraphs.length > 0) {
                bioContainer.innerHTML = p.bioParagraphs.map(para => `<p>${para}</p>`).join('');
            }

            const photoEl = document.getElementById('about-img');
            if (photoEl && p.photoUrl) {
                photoEl.src = p.photoUrl;
                if (p.photoAlt) photoEl.alt = p.photoAlt;
            }

            // Enrich JSON-LD schema dynamically from SITE_CONFIG (S2)
            const jsonLdScript = document.querySelector('script[type="application/ld+json"]');
            if (jsonLdScript) {
                try {
                    const schema = JSON.parse(jsonLdScript.textContent);
                    if (schema && schema['@graph']) {
                        const org = schema['@graph'].find(item => item['@type'] === 'MedicalBusiness');
                        const person = schema['@graph'].find(item => item['@type'] === 'Person');
                        if (org && SITE_CONFIG.contact) {
                            if (SITE_CONFIG.contact.email) org.email = SITE_CONFIG.contact.email;
                            if (SITE_CONFIG.whatsapp && SITE_CONFIG.whatsapp.number) {
                                org.telephone = '+' + SITE_CONFIG.whatsapp.number;
                            }
                        }
                        if (person && p) {
                            if (p.fullName) person.name = p.fullName;
                            if (p.title) person.jobTitle = p.title;
                            if (p.degrees) person.alumniOf = p.degrees;
                        }
                        jsonLdScript.textContent = JSON.stringify(schema, null, 2);
                    }
                } catch (e) {
                    console.debug('JSON-LD sync error', e);
                }
            }
        }
    }

    // 1. Progressive Enhancement: enable scroll animations only when JS is active
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) {
        document.documentElement.classList.add('js-ready');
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
        mobileMenuBtn.addEventListener('click', () => {
            const isExpanded = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
            mobileMenuBtn.setAttribute('aria-expanded', String(!isExpanded));
            navLinks.classList.toggle('active');
        });

        // Close on link click
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
            });
        });

        // Close on Escape key press
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navLinks.classList.contains('active')) {
                navLinks.classList.remove('active');
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
                mobileMenuBtn.focus();
            }
        });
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

    let allHelplines = [];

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

    // Fetch helplines data
    if (helplinesGrid) {
        fetch('helplines.json')
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(data => {
                if (data.last_verified && verifiedDateSpan) {
                    verifiedDateSpan.textContent = data.last_verified;
                }
                allHelplines = data.helplines || [];
                renderHelplineCards(allHelplines);
            })
            .catch(err => {
                console.warn('Could not load helplines.json:', err);
                // Keep static fallback message
                helplinesGrid.innerHTML = `
                    <div class="helpline-card">
                        <h3>Kenya Red Cross (Tele-Counselling)</h3>
                        <p class="card-for">Emotional support and general crisis help.</p>
                        <div class="helpline-channels">
                            <a href="tel:1199" class="channel-btn btn-call">${phoneIconSvg} Call 1199</a>
                        </div>
                        <div class="helpline-meta">
                            <div class="helpline-meta-row">
                                <span><strong>Hours:</strong> Confirm before launch</span>
                                <span><strong>Cost:</strong> Toll-free</span>
                            </div>
                        </div>
                    </div>
                    <div class="helpline-card">
                        <h3>Befrienders Kenya</h3>
                        <p class="card-for">Suicide prevention and emotional distress listening.</p>
                        <div class="helpline-channels">
                            <a href="tel:+254722178177" class="channel-btn btn-call">${phoneIconSvg} Call +254 722 178 177</a>
                            <a href="https://wa.me/254722178177" target="_blank" rel="noopener noreferrer" class="channel-btn btn-whatsapp">${whatsappIconSvg} WhatsApp</a>
                        </div>
                        <div class="helpline-meta">
                            <div class="helpline-meta-row">
                                <span><strong>Hours:</strong> Mon to Fri, 9am to 5pm</span>
                                <span><strong>Cost:</strong> Free</span>
                            </div>
                        </div>
                    </div>
                    <div class="helpline-card">
                        <h3>Childline Kenya</h3>
                        <p class="card-for">Children, young people, and child protection assistance.</p>
                        <div class="helpline-channels">
                            <a href="tel:116" class="channel-btn btn-call">${phoneIconSvg} Call 116</a>
                            <a href="https://wa.me/254722116116" target="_blank" rel="noopener noreferrer" class="channel-btn btn-whatsapp">${whatsappIconSvg} WhatsApp</a>
                        </div>
                        <div class="helpline-meta">
                            <div class="helpline-meta-row">
                                <span><strong>Hours:</strong> 24 hours</span>
                                <span><strong>Cost:</strong> Toll-free call</span>
                            </div>
                        </div>
                    </div>
                `;
            });
    }

    // 6. High-Craft Cinematic Scroll Animations using IntersectionObserver
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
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

        const animElements = document.querySelectorAll('.animate-on-scroll, .animate-slide-left, .animate-slide-right, .animate-scale');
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
            window.scrollTo({
                top: 0,
                behavior: prefersReduced ? 'auto' : 'smooth'
            });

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
    const cfg = typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG : {};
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
