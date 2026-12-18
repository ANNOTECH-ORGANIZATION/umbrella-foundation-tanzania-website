/**
 * Seed content used when the build has no admin content (CONTENT_TOKEN unset: local development and
 * previews). Taken from the foundation's questionnaire answers (December 2026),
 * docs/reference/foundation-questionnaire-answers.md.
 *
 * Everything marked `placeholder: true` is waiting on the foundation: consent,
 * photos, proof or wording approval. A production build (STRICT_CONTENT=true)
 * refuses to render placeholder content.
 *
 * Kiswahili text is a draft for review by a native speaker at the foundation.
 * Beneficiary stories are kept in the language they were supplied in (English) and
 * are never machine-translated (TSD Part B §3).
 */
import type { Lang } from "../config/site";
import type { SiteContent, FocusArea, Place, Img } from "../lib/types";

const p = (...paras: string[]) => paras.map((x) => `<p>${x}</p>`).join("");

const focus = (lang: Lang): FocusArea[] =>
  lang === "sw"
    ? [
        {
          lang,
          key: "families",
          slug: "familia",
          order: 1,
          title: "Kusaidia watu na familia zenye kipato cha chini",
          description:
            "Mitaji midogo ya biashara, msaada wa dharura kwa familia, na mafunzo ya kukuza biashara.",
        },
        {
          lang,
          key: "education",
          slug: "elimu",
          order: 2,
          title: "Kukuza elimu na fursa za kujifunza",
          description: "Ada, mahitaji ya shule na msaada wa kuwarudisha wanafunzi masomoni.",
        },
        {
          lang,
          key: "empowerment",
          slug: "uwezeshaji",
          order: 3,
          title: "Kuwawezesha wanawake, watoto na vijana",
          description: "Fursa za kazi, ujuzi na kujitegemea.",
        },
      ]
    : [
        {
          lang,
          key: "families",
          slug: "families",
          order: 1,
          title: "Supporting individuals and families from low-income communities",
          description: "Small-business capital, emergency family aid and business-growth training.",
        },
        {
          lang,
          key: "education",
          slug: "education",
          order: 2,
          title: "Promoting education and learning opportunities",
          description: "Fees, school needs and support for students returning to their studies.",
        },
        {
          lang,
          key: "empowerment",
          slug: "empowerment",
          order: 3,
          title: "Empowering women, children and youth",
          description: "Jobs, skills and the means to stand on their own.",
        },
      ];

const places: Record<string, Place> = {
  dar: { slug: "dar-es-salaam", region: "Dar es Salaam" },
  dodoma: { slug: "dodoma", region: "Dodoma" },
  arusha: { slug: "arusha", region: "Arusha" },
  pwani: { slug: "pwani", region: "Pwani", district: "Bagamoyo" },
};

const fa = (key: string) => focus("en").find((f) => f.key === key)!;

const pending = {
  consentConfirmed: false,
  approvedBy: "",
  approvedOn: "",
  mainImage: null,
  gallery: [] as Img[],
  sourcePostUrl: null,
  placeholder: true,
} as const;

export function seedContent(lang: Lang): SiteContent {
  const en = lang === "en";
  return {
    focusAreas: focus(lang),

    // English only until consent is confirmed and the foundation supplies its own Kiswahili versions.
    stories: [
      {
        lang: "en",
        translationGroup: "haji-udsm",
        slug: "haji-returns-to-university",
        date: "2026-11-03",
        title: "Haji returns to university",
        focusArea: fa("education"),
        place: { ...places.dar!, district: "Ubungo" },
        summary:
          "After years away from his studies, Haji starts his degree at the University of Dar es Salaam with the foundation's support.",
        whatWasDone:
          "A campaign with university leadership to reinstate his studies, and support for fees and living costs.",
        fundedBy: "Wana-Umbrella via M-Pesa",
        outcome: "Haji began his degree studies at UDSM on 3 November 2026.",
        bodyHtml: p(
          "The team met Haji in April 2026. Supporters responded within days, and the foundation worked with the university to help him return to his studies.",
        ),
        ...pending,
      },
      {
        lang: "en",
        translationGroup: "msata-shoes",
        slug: "shoe-drive-in-msata",
        date: "2026-08-13",
        title: "Shoe drive in Msata",
        focusArea: fa("empowerment"),
        place: places.pwani!,
        summary:
          "More than 70 pairs of shoes for children and families in Msata, on the day the foundation announced its registration.",
        whatWasDone: "Collected and distributed over 70 pairs of shoes.",
        fundedBy: "Wana-Umbrella",
        outcome: "70+ people received new shoes.",
        bodyHtml: p("The drive marked the foundation's formal launch as a registered NGO."),
        ...pending,
      },
      {
        lang: "en",
        translationGroup: "umbrella-walk",
        slug: "the-umbrella-walk-arusha",
        date: "2026-09-26",
        title: "#TheUmbrellaWalk in Arusha",
        focusArea: fa("families"),
        place: places.arusha!,
        summary: "A charity walk in Arusha that raised support for 10 people in need.",
        whatWasDone: "Organised a community charity walk with volunteers and supporters.",
        fundedBy: "Wana-Umbrella and CRDB Bank",
        outcome: "Direct support for 10 people.",
        bodyHtml: p("Volunteers and supporters walked together through Arusha."),
        ...pending,
      },
      {
        lang: "en",
        translationGroup: "aziza-udom",
        slug: "support-for-a-student-in-dodoma",
        date: "2026-11-24",
        title: "Support for a student in Dodoma",
        focusArea: fa("education"),
        place: places.dodoma!,
        summary: "Education and living support for Aziza, a student at the University of Dodoma.",
        whatWasDone: "Covered education and living costs for the academic year.",
        fundedBy: "Wana-Umbrella",
        outcome: "Aziza can continue her studies at UDOM.",
        bodyHtml: p("Amount to be confirmed against the foundation's records before publishing."),
        ...pending,
      },
      {
        lang: "en",
        translationGroup: "business-training",
        slug: "business-growth-training",
        date: "2026-12-12",
        title: "Business-growth training for small traders",
        focusArea: fa("families"),
        place: places.dar!,
        summary:
          "A workshop on running and growing a small business, for traders the foundation has supported with capital.",
        whatWasDone: "A financial literacy and business-growth workshop.",
        fundedBy: "The Umbrella Foundation Tanzania",
        outcome: "A group of micro-entrepreneurs trained to keep records and plan growth.",
        bodyHtml: p("The training follows earlier seed-capital support for street vendors in Dar es Salaam."),
        ...pending,
      },
    ],

    timeline: (
      [
        [
          "2025-01-01",
          "year",
          "Mfululizo wa video wa The Umbrella waanza",
          "The Umbrella video series begins",
          "Dar es Salaam: Wana-Umbrella wanachangia mitaji ya biashara na msaada kwa familia.",
          "In Dar es Salaam, the Wana-Umbrella crowdfund small-business capital and family aid.",
        ],
        [
          "2026-04-28",
          "day",
          "Hadithi ya mwanafunzi yasambaa",
          "A student's story spreads",
          "Kampeni na uongozi wa chuo kikuu kumrudisha masomoni.",
          "A campaign with university leadership to help him return to his studies.",
        ],
        [
          "2026-08-13",
          "day",
          "Usajili rasmi wa NGO",
          "Official NGO registration",
          "Pamoja na zoezi la kugawa viatu kwa watu 70+ huko Msata.",
          "Alongside a shoe drive for 70+ people in Msata.",
        ],
        [
          "2026-10-03",
          "day",
          "Kuingia fainali za Tanzania Marketing Awards",
          "Shortlisted at the Tanzania Marketing Awards",
          "Kipengele cha CSR Initiative of the Year.",
          "In the CSR Initiative of the Year category.",
        ],
        [
          "2026-11-03",
          "day",
          "Mwanafunzi aanza chuo kikuu",
          "A student starts university",
          "Kwa msaada kamili wa taasisi.",
          "With the foundation's full support.",
        ],
        [
          "2026-11-13",
          "day",
          "Mshindi: CSR Initiative of the Year",
          "Winner: CSR Initiative of the Year",
          "Tanzania Marketing Awards, Mlimani City, Dar es Salaam.",
          "Tanzania Marketing Awards, Mlimani City, Dar es Salaam.",
        ],
        [
          "2026-12-12",
          "day",
          "Mafunzo ya kukuza biashara",
          "Business-growth training",
          "Kwa wajasiriamali wadogo tuliowasaidia.",
          "For the small traders we have supported.",
        ],
      ] as const
    ).map(([date, prec, tsw, ten, dsw, den]) => ({
      lang,
      date,
      datePrecision: prec,
      title: en ? ten : tsw,
      description: en ? den : dsw,
      proofUrl: null,
      placeholder: true,
    })),

    home: {
      mission: en
        ? "To uplift vulnerable Tanzanians by expanding access to education, funding small businesses, and empowering women, children and youth toward lasting self-reliance."
        : "Kuwainua Watanzania walio katika mazingira magumu kwa kupanua fursa za elimu, kufadhili biashara ndogo, na kuwawezesha wanawake, watoto na vijana kujitegemea kwa kudumu.",
      heroImage: null,
      placeholder: !en, // Kiswahili mission is a draft translation
    },

    about: {
      originHtml: en
        ? p(
            "The Umbrella Foundation Tanzania began in 2025 as <em>The Umbrella</em>, a human-interest video series by broadcaster and content creator Esco Donald Mkandawile, inspired by watching his parents help people in need.",
            "Each episode told the story of an ordinary Tanzanian facing hardship. His followers, the Wana-Umbrella, answered with small contributions: capital for a street vendor, fees for a student, help for a family.",
            "In August 2026 the movement became a registered NGO. Three months later it won CSR Initiative of the Year at the Tanzania Marketing Awards.",
          )
        : p(
            "The Umbrella Foundation Tanzania ilianza mwaka 2025 kama <em>The Umbrella</em>, mfululizo wa video za maisha ya watu ulioandaliwa na mtangazaji na mtengenezaji wa maudhui Esco Donald Mkandawile, akiongozwa na mfano wa wazazi wake waliowasaidia wenye uhitaji.",
            "Kila kipindi kilisimulia hadithi ya Mtanzania wa kawaida anayepitia magumu. Wafuasi wake, Wana-Umbrella, waliitikia kwa michango midogo: mtaji kwa mfanyabiashara mdogo, ada kwa mwanafunzi, msaada kwa familia.",
            "Mwezi Agosti 2026 vuguvugu hili likasajiliwa rasmi kuwa NGO. Miezi mitatu baadaye likashinda tuzo ya CSR Initiative of the Year katika Tanzania Marketing Awards.",
          ),
      founderBio: en
        ? "Esco Donald Mkandawile is a Tanzanian broadcaster and digital content creator. He founded The Umbrella Foundation Tanzania to turn the generosity of his audience into lasting support for people in hardship."
        : "Esco Donald Mkandawile ni mtangazaji na mtengenezaji wa maudhui ya kidijitali wa Kitanzania. Alianzisha The Umbrella Foundation Tanzania ili kugeuza ukarimu wa wafuasi wake kuwa msaada wa kudumu kwa wanaopitia magumu.",
      founderImage: null,
      mission: en
        ? "To uplift vulnerable Tanzanians by expanding access to education, funding small businesses, and empowering women, children and youth toward lasting self-reliance."
        : "Kuwainua Watanzania walio katika mazingira magumu kwa kupanua fursa za elimu, kufadhili biashara ndogo, na kuwawezesha wanawake, watoto na vijana kujitegemea kwa kudumu.",
      vision: en
        ? "A compassionate and thriving Tanzania where every individual has the opportunity, resources and community support needed to live with dignity and economic independence."
        : "Tanzania yenye huruma na inayostawi, ambapo kila mtu ana fursa, rasilimali na msaada wa jamii anaohitaji kuishi kwa heshima na uhuru wa kiuchumi.",
      placeholder: true, // founder name spelling, photo and consent pending
    },

    involved: {
      donateIntro: en
        ? "Every contribution goes to people you can read about on this site. Give by M-Pesa in a few steps."
        : "Kila mchango unawafikia watu unaoweza kusoma hadithi zao kwenye tovuti hii. Changia kwa M-Pesa kwa hatua chache.",
      volunteerText: en
        ? "Volunteers help at charity walks, sort and hand out donated goods, and support field outreach. Tell us where you are and how you would like to help."
        : "Wajitolea husaidia kwenye matembezi ya hisani, kupanga na kugawa vitu vilivyochangwa, na kusaidia kazi za uwandani. Tuambie ulipo na jinsi ungependa kusaidia.",
      partnerText: en
        ? "Companies have partnered with us on events and on jobs for the people we support. We can build a partnership around your goals."
        : "Kampuni zimeshirikiana nasi kwenye matukio na kutoa ajira kwa tunaowasaidia. Tunaweza kujenga ushirikiano unaoendana na malengo yenu.",
      partnerBenefits: en
        ? [
            "A report with photos of the activity you supported",
            "Recognition on this website and our social media",
            "A named contact at the foundation",
          ]
        : [
            "Ripoti yenye picha ya shughuli mliyoifadhili",
            "Kutambuliwa kwenye tovuti hii na mitandao yetu ya kijamii",
            "Mtu maalum wa kuwasiliana naye katika taasisi",
          ],
      placeholder: true, // volunteer requirements and partner package to confirm [Q31, Q32]
    },

    privacy: {
      title: en ? "Privacy and consent" : "Faragha na ridhaa",
      bodyHtml: en
        ? `<h2>What this website collects</h2>${p(
            "Only what you type into the contact form: your name, phone or email, the type of message and the message itself. It is sent by email to the foundation's inbox so we can reply. The website itself stores nothing. If sending fails, your own browser keeps a copy of what you typed in that tab only, so you do not have to type it again; it is deleted when the message is sent or the tab is closed.",
            "The website sets no cookies. We count visits with Cloudflare Web Analytics, which does not use cookies or build profiles of visitors.",
            "To ask what we hold about you, or to have it deleted, contact us using the details on the Contact page.",
          )}<h2>Stories and photos of the people we support</h2>${p(
            "We publish a story or photo only with the person's written consent, and a parent's or guardian's consent for anyone under 18. We use first names and the district, never a street address, and we do not publish health, income or school details.",
            "Anyone can ask for their story to be removed. We remove it within 48 hours.",
          )}`
        : `<h2>Tovuti hii inakusanya nini</h2>${p(
            "Ni kile tu unachoandika kwenye fomu ya mawasiliano: jina lako, simu au barua pepe, aina ya ujumbe na ujumbe wenyewe. Hutumwa kwa barua pepe kwenye sanduku la taasisi ili tukujibu. Tovuti yenyewe haihifadhi chochote. Ujumbe ukishindwa kutumwa, kivinjari chako mwenyewe huhifadhi nakala ya ulichoandika kwenye kichupo hicho tu, ili usiandike tena; nakala hiyo hufutwa ujumbe ukitumwa au ukifunga kichupo.",
            "Tovuti haitumii vidakuzi (cookies). Tunahesabu wageni kwa Cloudflare Web Analytics, isiyotumia vidakuzi wala kutengeneza wasifu wa wageni.",
            "Kuuliza tunachohifadhi kuhusu wewe, au kukifuta, wasiliana nasi kupitia ukurasa wa Mawasiliano.",
          )}<h2>Hadithi na picha za tunaowasaidia</h2>${p(
            "Tunachapisha hadithi au picha kwa ridhaa ya maandishi ya mhusika tu, na ridhaa ya mzazi au mlezi kwa aliye chini ya miaka 18. Tunatumia majina ya kwanza na wilaya, kamwe si anwani ya mtaa, na hatuchapishi taarifa za afya, kipato au matokeo ya shule.",
            "Mtu yeyote anaweza kuomba hadithi yake iondolewe. Tunaiondoa ndani ya saa 48.",
          )}`,
      lastReviewed: null,
      placeholder: true, // legal review pending [Q41]
    },

    partners: [
      { name: "CRDB Bank", url: "https://crdbbank.co.tz", logo: null, permissionConfirmed: false },
      { name: "Safari Avventura Arusha", url: null, logo: null, permissionConfirmed: false },
    ],
    team: [],
    notice: null,
  };
}
