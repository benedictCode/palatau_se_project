export const roles = ['Student', 'Lecturer'] as const;
export type Role = typeof roles[number];

export interface Profile {
  id: number;
  role: Role;
  name: string;
  email: string;
  institutionalId: string;
  department: string | null;
  office: string | null;
  programme: string | null;
}
