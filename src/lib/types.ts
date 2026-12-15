import type { Lang } from "../config/site";

export interface Img {
  url: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
}

export interface FocusArea {
  lang: Lang;
  key: string; // translation group, shared across languages
  slug: string;
  title: string;
  description: string;
  order: number;
}

export interface Place {
  slug: string;
  region: string;
  district?: string;
}

export interface Story {
  lang: Lang;
  translationGroup: string;
  title: string;
  slug: string;
  date: string;
  focusArea: FocusArea;
  place: Place;
  summary: string;
  whatWasDone: string;
  fundedBy: string;
  outcome: string;
  bodyHtml: string;
  mainImage: Img | null;
  /** Up to 6 more photos, each with alt text and an optional caption. */
  gallery: Img[];
  sourcePostUrl: string | null;
  consentConfirmed: boolean;
  approvedBy: string;
  approvedOn: string;
  /** Seed content not yet confirmed by the foundation. */
  placeholder?: boolean;
}

export interface TimelineEvent {
  lang: Lang;
  date: string;
  datePrecision: "day" | "month" | "year";
  title: string;
  description: string;
  proofUrl: string | null;
  placeholder?: boolean;
}

export interface HomePage {
  mission: string;
  heroImage: Img | null;
  placeholder?: boolean;
}

export interface AboutPage {
  originHtml: string;
  founderBio: string;
  founderImage: Img | null;
  mission: string;
  vision: string;
  placeholder?: boolean;
}

export interface GetInvolvedPage {
  donateIntro: string;
  volunteerText: string;
  partnerText: string;
  partnerBenefits: string[];
  placeholder?: boolean;
}

export interface LegalPage {
  title: string;
  bodyHtml: string;
  lastReviewed: string | null;
  placeholder?: boolean;
}

export interface Partner {
  name: string;
  url: string | null;
  logo: Img | null;
  permissionConfirmed: boolean;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  photo: Img | null;
  consentToPublish: boolean;
}

/** Site-wide notice, e.g. "Beware: a fake account is asking for money in our name". */
export interface SiteNotice {
  level: "warning" | "info";
  message: string;
  /** YYYY-MM-DD: first day shown, and the date printed on the notice. */
  from: string;
  /** YYYY-MM-DD: last day shown, or null to show until switched off. */
  until: string | null;
  linkUrl: string | null;
  linkText: string | null;
}

export interface SiteContent {
  focusAreas: FocusArea[];
  stories: Story[];
  timeline: TimelineEvent[];
  home: HomePage;
  about: AboutPage;
  involved: GetInvolvedPage;
  privacy: LegalPage;
  partners: Partner[];
  team: TeamMember[];
  /** The active notice for this language, if any. */
  notice: SiteNotice | null;
}
