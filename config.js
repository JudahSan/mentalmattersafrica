/**
 * Mental Matters Africa - Template Configuration
 * ----------------------------------------------------
 * Customize this single file to adapt the template for any mental health
 * practitioner, counsellor, or clinic in Kenya and across Africa.
 */

const SITE_CONFIG = {
    // 1. Practice & Branding
    practiceName: "Mental Matters Africa",
    tagline: "Nurturing Your Mind, Wherever You Are.",
    subTagline: "Online therapy from Kenya for anxiety, stress, relationships and big life changes. Start with a free 15-minute call and see if it feels right.",

    // Show the persistent "Need help now?" emergency bar above the navigation (recommended: true)
    showCrisisTopbar: true,

    // 2. Practitioner Profile (No hardcoded therapist details in HTML)
    practitioner: {
        // Identity is withheld until 2027. While a value below is empty, the page hides that detail.
        // To reveal: fill these in, update bioGreeting, photoUrl and photoAlt, and remove the
        // "will be published here in 2027" line from bioParagraphs, index.html and privacy.html.
        fullName: "",
        title: "Licensed Clinical Psychologist",
        degrees: "",
        registrationNumber: "",
        registrationBody: "Kenya Counselling & Psychological Association (KCPA)",
        bioGreeting: "Hello, and welcome.",
        bioSubtitle: "I'm a psychologist based in Nairobi, and I work online.",
        bioParagraphs: [
            "Work, family and other people's expectations can pull you in different directions. This is a private place to talk that through, with someone who understands the cultural side of it too.",
            "Every session is online, so you can join from Nairobi, elsewhere on the continent or further away.",
            "My name, photo and registration details will be published here in 2027. Until then, use the free call to ask me anything you'd like to know."
        ],
        approachQuote: "You don't have to know where to start. We can work that out together.",
        photoUrl: "images/therapist-placeholder.svg",
        photoAlt: "Illustration of a leaf"
    },

    // 3. Areas of Focus / Services (rendered into the Services grid and the contact form dropdown)
    //    Available icons: brain, heart, people, laptop, leaf, sun, shield, chat
    services: [
        {
            id: "anxiety",
            icon: "brain",
            title: "Anxiety & Stress",
            description: "Work out what sets your anxiety off, and practise ways to settle yourself when it does."
        },
        {
            id: "transitions",
            icon: "heart",
            title: "Life Transitions",
            description: "A new job, a breakup, a move, a loss. Talk through what has changed and what you want to do next."
        },
        {
            id: "relationships",
            icon: "people",
            title: "Relationship Dynamics",
            description: "For the arguments that keep repeating, the boundaries that are hard to hold, and the things left unsaid."
        },
        {
            id: "digital-wellness",
            icon: "laptop",
            title: "Digital Wellness",
            description: "For when your phone, work messages or social media are taking more out of you than they give back."
        }
    ],

    // 4. Contact & Practice Logistics
    contact: {
        email: "hello@mentalmattersafrica.com",
        location: "Based in Nairobi, Kenya",
        locationSubtext: "Available Worldwide Online",
        hours: "Mon - Fri: 9:00 AM - 6:00 PM (EAT)",   // Keep the JSON-LD openingHoursSpecification in index.html in sync
        timeZone: "East Africa Time (EAT, UTC+3)"
    },

    // 5. Booking & Form Endpoints
    booking: {
        url: "https://cal.com/placeholder-therapist/15min", // [TODO: Replace with your Cal.com or Calendly URL]
        consultationTitle: "Free 15-Minute Consultation",
        consultationDuration: "15 minutes"
    },

    whatsapp: {
        number: "254700000000", // [TODO: International format without '+', e.g., 254712345678]
        prefillMessage: "Hello, I would like to inquire about booking a free consultation with Mental Matters Africa."
    },

    formspreeEndpoint: "https://formspree.io/f/xvgzplaceholder", // [TODO: Replace with your Formspree form ID]

    // 6. Social Links (leave a value empty "" to hide that icon)
    socialLinks: {
        instagram: "https://instagram.com/mentalmattersafrica",
        linkedin: "https://linkedin.com/company/mentalmattersafrica",
        twitter: "https://twitter.com/mentalmattersafrica"
    },

    // 7. Crisis Helplines Data File
    helplinesPath: "helplines.json"
};

// Export for module systems (Node / bundlers) while remaining global for vanilla browser script
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SITE_CONFIG;
}
