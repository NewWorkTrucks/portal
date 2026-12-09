import { COMPANY_EMAIL_DOMAINS } from "@/constants/weekly-reports";

const EMAIL_ADDRESS_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailAddress(emailAddress: string): boolean {
  return EMAIL_ADDRESS_PATTERN.test(emailAddress.trim());
}

export function isCompanyEmailAddress(emailAddress: string): boolean {
  const emailDomain = emailAddress.trim().toLowerCase().split("@")[1] ?? "";
  return COMPANY_EMAIL_DOMAINS.includes(emailDomain);
}
