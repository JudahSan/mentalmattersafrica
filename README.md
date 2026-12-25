# Mental Matters Africa - Therapy Website Template

A fast, accessible (WCAG AA), responsive, and culturally grounded website template for mental health practitioners, counsellors, and psychology clinics in Kenya and across Africa.

![Mental Matters Africa Template Preview]()

> **Live Demo:** []()

---

## Features

- **Crisis & Verified Helplines Feature:** Persistent "Need help now?" top bar, quick exit button for privacy, filter chips by need (overwhelmed, abuse, a child, substance use), and verified Kenyan crisis lines (`1199`, `+254 722 178 177`, `116`, `1195`, `1192`).
- **Single Config Customisation (`config.js`):** All practitioner details, credentials, bio, contacts, services, and booking links live in one place. No hunting through HTML.
- **Working Contact & Booking System:** Functional form wired to Formspree, honeypot spam protection, client-side validation, required Kenya Data Protection Act consent checkbox, Cal.com scheduling in East Africa Time (EAT), and WhatsApp click-to-chat.
- **Accessible & Lightweight:** WCAG 2.1 AA compliant, keyboard usable with skip link and a `<main>` landmark, native `<details>/<summary>` FAQ accordion, inline SVG icons, and system fonts fallback (zero heavy frameworks or build steps).
- **Fluid GSAP Motion (`animations.js`):** Self-hosted GSAP + ScrollTrigger (`vendor/gsap/`), no CDN. Scrolling is native. Includes a once-per-session brand intro (self-drawing leaf, skippable with any input, never shown when arriving at an `#anchor`), a word-by-word hero headline, handwritten sticky notes that drop in and follow the pointer, a clothesline of focus-area tags that sway and swing when brushed, a header that becomes a floating pill on scroll, a glossy thread drawn down the page gutters as you read (wide screens), batched card reveals, giant watermark step numerals, a curtain reveal on the portrait, a scroll-scrubbed quote, smooth FAQ height, magnetic CTAs, card spotlights and a scroll progress bar. It is progressive enhancement: with `prefers-reduced-motion` nothing moves; if GSAP fails to load, a lightweight IntersectionObserver fallback takes over; with no JavaScript, all content is visible.
- **Light & Dark Themes:** Follows the device setting, with a header toggle that remembers the visitor's choice (`localStorage` key `mma-theme`). Dark colours are the `html[data-theme="dark"]` block at the end of `styles.css`.
- **SEO Ready:** Keyword-led title and description, canonical URL, robots meta, Open Graph and Twitter cards with a 1200×630 PNG (`images/og-image.png`), web manifest and touch icon, sitemap, and JSON-LD for `WebSite`, `MedicalBusiness` (opening hours, services, area served, `sameAs`), `Person` and `FAQPage`. The static HTML carries the real copy so crawlers see it without JavaScript.
- **Responsive Across All Viewports:** Tested at 360px, 390px, 768px, 1024px, and 1440px with fluid type scaling (`clamp()`) and touch targets ≥44×44px.

---

## Customise in 10 Minutes

You do **not** need a build step, Node.js, or complex tools. Plain HTML, CSS, and JavaScript run directly in any browser.

### 1. Update Practitioner Information
Open `config.js` and edit the `SITE_CONFIG` object:
```javascript
const SITE_CONFIG = {
    practiceName: "Your Practice Name",
    practitioner: {
        fullName: "Full Name",
        title: "Licensed Clinical Psychologist",
        degrees: "MSc in Clinical Psychology",
        registrationNumber: "Your KCPA / Board Licence Number",
        registrationBody: "Kenya Counselling & Psychological Association (KCPA)",
        bioGreeting: "Hello, I'm [Your Name].",
        bioSubtitle: "A Licensed Psychologist passionate about holistic mental wellbeing.",
        bioParagraphs: [
            "Your story, approach, and philosophy...",
            "Your remote care accessibility note..."
        ]
    },
    // ...
};
```

**Going live:** work through the checklist in [LAUNCH.md](LAUNCH.md).

**Keeping the practitioner anonymous:** leave `fullName`, `degrees` and `registrationNumber` empty and the page hides those details. Fill them in to show them, then remove the "will be published here in 2027" line from `config.js`, `index.html` and `privacy.html`.

**What `config.js` controls:** practice name, tagline and sub-tagline, the crisis bar (`showCrisisTopbar`), practitioner profile, bio, credentials and quote, the Services cards *and* the contact-form dropdown (`services`, with icons `brain`, `heart`, `people`, `laptop`, `leaf`, `sun`, `shield` and `chat`), contact email, location and hours, booking and WhatsApp links, the Formspree endpoint, social links (an empty value hides that icon), and the helplines data path. Practitioner, email, phone, services and social values are also synced into the JSON-LD structured data.

> **SEO tip:** Search engines read the static HTML first, so after editing `config.js`, also update the matching default text in `index.html` (hero, services, about, and the JSON-LD block including `openingHoursSpecification`). Then regenerate `images/og-image.png` if your practice name changes.

### 2. Add Your Photo
1. Save your portrait (WebP or AVIF recommended, 800×1000px, aspect ratio 4:5) into the `images/` folder (e.g. `images/therapist.webp`).
2. Update `photoUrl` in `config.js`:
   ```javascript
   photoUrl: "images/therapist.webp",
   photoAlt: "Portrait of [Your Name]"
   ```

### 3. Wire Up Contact & Booking
1. **Formspree:** Create a free form at [Formspree.io](https://formspree.io) and paste your form endpoint in `config.js`:
   ```javascript
   formspreeEndpoint: "https://formspree.io/f/your_form_id"
   ```
2. **WhatsApp:** Add your business WhatsApp number in international format without `+` (e.g., `254712345678` for Kenya):
   ```javascript
   whatsapp: {
       number: "254712345678",
       prefillMessage: "Hello, I would like to inquire about booking a consultation."
   }
   ```
3. **Calendar Booking:** Add your free consultation link from [Cal.com](https://cal.com) or [Calendly](https://calendly.com):
   ```javascript
   booking: {
       url: "https://cal.com/your-username/15min"
   }
   ```

### 4. Customise Brand Colours (Optional)
Open `styles.css` and adjust the variables at the top of `:root`:
```css
:root {
    --color-primary: #9B5642;       /* Your brand terracotta/accent (WCAG AA >= 4.5:1) */
    --color-primary-dark: #7F3F2E;
    --color-secondary: #3D6B3C;     /* Sage/forest green */
    --color-bg: #FCFAF8;            /* Warm off-white background */
}
```

---

## Deployment Guide

### Option A: GitHub Pages (Free)
1. Push your repository to GitHub.
2. In your repository on GitHub, navigate to **Settings** > **Pages**.
3. Under **Build and deployment**, select **Source:** `Deploy from a branch`.
4. Choose the `main` branch and `/ (root)` folder. Click **Save**.
5. Your site will be live at `https://<username>.github.io/<repo-name>/`.

### Option B: Netlify (Free)
1. Sign in to [Netlify](https://www.netlify.com).
2. Click **Add new site** > **Import an existing project** (or drag & drop your project folder).
3. Connect your GitHub repository.
4. Leave the build command empty and publish directory as `.` (root).
5. Click **Deploy Site**.

---

## Helpline Verification Checklist (Quarterly)

To maintain safety and trust for distressed visitors, re-verify all entries in `helplines.json` every quarter:

1. **Test calls / messages:** Call or message each number once to confirm who answers and that active tele-counselling is provided.
2. **Confirm toll-free status:** Confirm lines remain toll-free across major Kenyan networks (Safaricom, Airtel, Telkom).
3. **Check official websites:** Verify operational hours directly on each organisation's official website, not secondary directories.
4. **Update `last_verified`:** Update the date stamps in `helplines.json`.
5. **Remove unreachable services:** Never leave an unreachable or discontinued crisis line published.

---

## Legal & Compliance Notice

This template includes references to Kenya's **Data Protection Act (2019)** regarding sensitive health information collected through contact inquiries. Ensure you have your practice's legal policies (Privacy Policy, Terms of Service, Telehealth Consent) reviewed by a qualified legal professional before accepting client information.
