/// Disposable / throwaway email domain blocklist.
///
/// Curated from common known disposable providers. Static list, no network
/// calls, no external dependency. Extend as new providers appear.
///
/// If a user legitimately needs one of these domains, they can use a regular
/// email. Blocking here closes the main abuse vector (bulk account creation).

const DISPOSABLE_DOMAINS: ReadonlySet<string> = new Set<string>([
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'sharklasers.com',
  'grr.la',
  '10minutemail.com',
  '10minutemail.net',
  'tempmail.com',
  'tempmail.net',
  'tempmailaddress.com',
  'temp-mail.org',
  'temp-mail.io',
  'tempmailo.com',
  'tempr.email',
  'throwawaymail.com',
  'throwaway.email',
  'yopmail.com',
  'yopmail.net',
  'yopmail.fr',
  'getnada.com',
  'nada.email',
  'maildrop.cc',
  'dispostable.com',
  'tempinbox.com',
  'tempinbox.co.uk',
  'fakeinbox.com',
  'mintemail.com',
  'spam4.me',
  'trbvm.com',
  'mailcatch.com',
  'mailnesia.com',
  'mytemp.email',
  'discard.email',
  'harakirimail.com',
  'mailmetrash.com',
  'spamgourmet.com',
  'spamfree24.org',
  'tempail.com',
  'mvrht.com',
  'mohmal.com',
  'moakt.com',
  '1secmail.com',
  '1secmail.net',
  '1secmail.org',
  '20minutemail.com',
  'burnermail.io',
  'tempemail.co',
  'emailondeck.com',
  'mailforspam.com',
  'klzlk.com',
  'tmail.ws',
  'mail-temp.com',
  'instant-mail.de',
  'filzmail.com',
  'spam.la',
  'trashmail.com',
  'trashmail.net',
  'getairmail.com',
  'mailnator.com',
  'mailinator.net',
  'mailinator2.com',
  'notmailinator.com',
  'reallymymail.com',
  'safe-mail.net',
  'shortmail.net',
  'spambox.us',
  'spamex.com',
  'throwam.com',
  'tmpmail.net',
  'tmpmail.org',
  'wegwerfmail.de',
  'wegwerfemail.de',
]);

/// Returns true if the email's domain is a known disposable provider.
export function isDisposableEmail(email: string): boolean {
  const lower = email.trim().toLowerCase();
  const at = lower.lastIndexOf('@');
  if (at < 0 || at === lower.length - 1) return false;
  const domain = lower.slice(at + 1);
  return DISPOSABLE_DOMAINS.has(domain);
}