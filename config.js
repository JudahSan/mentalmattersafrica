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
    subTagline: "Compassionate, culturally grounded, and confidential psychological support. Connecting with you digitally from Kenya to help you navigate life's challenges and discover your inner resilience.",
    heroBadge: "Remote Therapy & Counselling",

    // Show the persistent "Need help now?" emergency bar above the navigation (recommended: true)
    showCrisisTopbar: true,

    // 2. Practitioner Profile (No hardcoded therapist details in HTML)
    practitioner: {
        name: "Amani",
        fullName: "Amani [SURNAME]",
        title: "Licensed Clinical Psychologist",
        degrees: "MSc in Clinical Psychology [INSTITUTION]",
        registrationNumber: "[LICENCE NUMBER]",
        registrationBody: "Kenya Counselling & Psychological Association (KCPA)",
        bioGreeting: "Hello, I'm Amani [SURNAME].",
        bioSubtitle: "A Kenyan Psychologist passionate about holistic mental wellbeing.",
        bioParagraphs: [
            "As an African mental health professional, I understand the unique intersection of modern pressures, cultural expectations, and personal ambition. Mental Matters Africa provides a safe, non-judgmental space that honors your background while utilizing evidence-based psychological practices.",
            "Operating entirely remotely, I am dedicated to making quality mental healthcare accessible, flexible, and comfortable. Whether you're in Nairobi, across the continent, or beyond, we can work together to unlock your potential and peace of mind."
        ],
        approachQuote: "Healing is not a linear process, but a courageous journey of self-discovery.",
        photoUrl: "images/therapist-placeholder.svg",
        photoAlt: "Portrait of the licensed psychologist"
    },

    // 3. Areas of Focus / Services (rendered into the Services grid and the contact form dropdown)
    //    Available icons: brain, heart, people, laptop, leaf, sun, shield, chat
    services: [
        {
            id: "anxiety",
            icon: "brain",
            title: "Anxiety & Stress",
            description: "Learn practical tools to map your triggers, regulate your nervous system, and find calm in a fast-paced world."
        },
        {
            id: "transitions",
            icon: "heart",
            title: "Life Transitions",
            description: "Navigate career shifts, relationship changes, or moving to a new phase of life with clarity and confident support."
        },
        {
            id: "relationships",
            icon: "people",
            title: "Relationship Dynamics",
            description: "Improve communication, set healthy boundaries, and foster deeper connections with those who matter most."
        },
        {
            id: "digital-wellness",
            icon: "laptop",
            title: "Digital Wellness",
            description: "Addressing the unique modern challenges of screen fatigue, online boundary setting, and maintaining balance."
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
