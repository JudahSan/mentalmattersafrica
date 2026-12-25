# Before you publish

Tick these off as you go (`[x]`). Everything is in `config.js` unless another file is named.

To list what is still unfinished, run this in the project folder:

```bash
grep -nE '2027|254700000000|placeholder|TODO|is a (customizable )?template' config.js index.html privacy.html terms.html telehealth-consent.html
```

Some results are harmless: form hints such as `placeholder="Your name"`, the footer year, and the
`therapist-placeholder.svg` file name until you add a photo.

## Needed to go live

- [ ] **WhatsApp number:** `whatsapp.number`, e.g. `254712345678`. Also change `telephone` and the `wa.me` link in `index.html`.
- [ ] **Booking link:** `booking.url` (Cal.com or Calendly). Also change the `cal.com` link in `index.html`.
- [ ] **Contact form:** `formspreeEndpoint`, from formspree.io. Send yourself a test message.
- [ ] **Email:** check that `hello@mentalmattersafrica.com` exists and receives mail.
- [ ] **Social links:** check that the three accounts in `socialLinks` are yours. Set any you don't use to `""`, and remove them from `sameAs` and the footer in `index.html`.
- [ ] **"Licensed psychologist":** confirm it is true, or change it. It is in `config.js`, `index.html` and `images/og-image.png`.
- [ ] **Wording:** the therapist reads the home page and corrects anything that isn't how they work.
- [ ] **Helplines:** call or check every number again. Last checked date is in `helplines.json` (2026-11-19).
- [ ] **Legal pages:** a Kenyan lawyer reviews `privacy.html`, `terms.html` and `telehealth-consent.html`. Ask whether the practitioner's name can be left out while the form collects personal details. Then remove the template notice from each page and update "Last Updated".
- [ ] **Live check:** on a phone, try the menu, the form, booking, WhatsApp, Quick Exit and the back-to-top button (it should clear the Netlify badge).

## When the identity is revealed

This can happen at launch or later. Empty values stay hidden on the page.

- [ ] `fullName`
- [ ] `degrees`, including the institution
- [ ] `registrationNumber`, and check that `registrationBody` is correct
- [ ] `bioGreeting`, e.g. "Hello, I'm ..."
- [ ] Photo: save it in `images/` (800 x 1000), then set `photoUrl` and `photoAlt`
- [ ] Remove the "will be published here in 2027" line from `config.js` and `index.html`
- [ ] Put the real name and registration number in `privacy.html`

If the reveal moves past 2027, change the year in `config.js`, `index.html` and `privacy.html`.
