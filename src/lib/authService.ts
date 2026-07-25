export interface LoginPayload {
  email: string;
  password: string;
}

export interface VerifiedUser {
  user_id: string;
  email: string;
  full_name: string;
  company_name?: string;
  subscription_plan?: string;
  phone_number?: string;
  role?: string;
}

export interface AuthUser {
  user_id: string;
  email: string;
}

export function extractErrorMessage(err: any, fallback: string = 'Something went wrong.'): string {
  const detail = err?.response?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((d: any) => (typeof d === 'string' ? d : (typeof d.msg === 'string' ? d.msg : JSON.stringify(d)))).join(' · ');
  }
  if (typeof detail === 'string') return detail;
  if (typeof detail === 'object' && detail !== null) return JSON.stringify(detail);
  if (typeof err?.message === 'string') return err.message;
  return fallback;
}
