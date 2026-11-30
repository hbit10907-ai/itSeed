export function isAdminIdentity(userId: string | null, email: string | null, ownerEmail: string | undefined): boolean {
  return !!userId && !!email && !!ownerEmail && email.trim().toLowerCase() === ownerEmail.trim().toLowerCase();
}
