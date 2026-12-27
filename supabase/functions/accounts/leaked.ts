/**
 * Staat dit wachtwoord in een bekend datalek? Vraagt het na bij Have I Been Pwned. Enkel de eerste 5 tekens van de
 * SHA-1-code gaan naar buiten, nooit het wachtwoord zelf. Antwoordt de dienst niet, dan gaat het wachtwoord door.
 */
export async function isLeaked(password: string, ask: typeof fetch = fetch): Promise<boolean> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password));
  const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  try {
    const res = await ask(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, { headers: { 'Add-Padding': 'true' }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return false;
    // Elke lijn is "REST_VAN_DE_CODE:AANTAL". Aantal 0 is opvulling.
    return (await res.text()).split('\n').some((line) => {
      const [rest, count] = line.trim().split(':');
      return rest === hash.slice(5) && Number(count) > 0;
    });
  } catch {
    return false;
  }
}
