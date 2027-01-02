import type { AppRole } from '@/lib/auth'

/** Where an account of each role lands. One place, so no link can disagree. */
export function roleHome(role: AppRole | null | undefined): string {
  switch (role) {
    case 'school':
      return '/app/school'
    case 'agent':
      return '/app/agent'
    case 'admin':
      return '/app/admin'
    case 'parent':
    default:
      return '/app/parent'
  }
}

export const ROLE_AREA_LABEL: Record<AppRole, string> = {
  parent: 'your enquiries',
  school: 'your school’s enquiries',
  agent: 'the leads assigned to you',
  admin: 'the whole board',
}
