export interface ApplicantProfile {
  id: number;
  institution_id: number;
  full_name: string;
  email: string;
  mobile_country_code?: string | null;
  mobile?: string | null;
  status: string;
  email_verified_at?: string | null;
  institution?: {
    id: number;
    code: string;
    name: string;
    slug?: string | null;
  } | null;
}