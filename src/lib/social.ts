export interface SocialLink {
  id: "facebook" | "instagram" | "tiktok" | "youtube";
  label: string;
  href: string;
}

export const DEFAULT_WHATSAPP_NUMBER = "923358578628";

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/kingplusmenswear",
  },
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/kingplusmenswear/",
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: "https://www.tiktok.com/@kingplusmenswear",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/@KingplusMenswear",
  },
];
