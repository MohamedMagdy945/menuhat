/** GET /MenuhatSettings/GetCurrentSettings — Menuhat's public links, support numbers and about text. */
export interface MenuhatSettings {
  id: number;
  androidLink: string | null;
  iosLink: string | null;
  facebookLink: string | null;
  instagramLink: string | null;
  xLink: string | null;
  tiktokLink: string | null;
  websiteLink: string | null;
  technicalSupportNumber1: string | null;
  technicalSupportNumber2: string | null;
  technicalSupportNumber3: string | null;
  whatsAppBotNo: string | null;
  aboutUs: string | null;
}
