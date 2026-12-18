// Payload-First Security TDD Test Suite for Zyntrova Firestore Rules
// Verifies the "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Non-Owner App Create',
    path: '/apps/malicious-app',
    auth: { uid: 'attacker1', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Email Spoofing Attack (unverified admin email)',
    path: '/apps/spoofed-app',
    auth: { uid: 'spoof1', email: 'rinagb85@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow Field Injection on App',
    path: '/apps/app-1',
    payload: { isOfficial: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Draft Leak List Query',
    path: '/apps (status == draft)',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. ID Poisoning',
    path: '/apps/app-1/reviews/bad id with spaces',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Admin Self-Escalation',
    path: '/admins/attacker1',
    payload: { active: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Review Identity Spoofing',
    path: '/apps/app-1/reviews/rev-1',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Review on Draft/Non-existent App',
    path: '/apps/nonexistent/reviews/rev-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Rating Out-of-Range Poisoning',
    path: '/apps/app-1/reviews/rev-1',
    payload: { rating: 99 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Timestamp Backdating',
    path: '/apps/app-1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Array Exhaustion',
    path: '/apps/app-1',
    payload: { supportedDevices: ['android', 'ios', 'macos', 'windows', 'tv', 'web', 'extra'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Site Settings Hijack',
    path: '/site_settings/storefront',
    auth: { uid: 'attacker1', email: 'attacker@example.com', email_verified: true },
    payload: { announcement: 'Hacked!' },
    expected: 'PERMISSION_DENIED',
  },
];
