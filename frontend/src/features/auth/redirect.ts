/** Only same-site paths, never "//evil.com" or full URLs. */
export function safeRedirect(target: string | null): string {
  return target && target.startsWith('/') && !target.startsWith('//') ? target : '/dashboard'
}
