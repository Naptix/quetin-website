export interface NavItem {
  href: string;
  label: string;
}

/** Main menu. Order follows what customers look for most: the meat, then the season, then the shop. */
export const NAV: NavItem[] = [
  { href: '/ons-vlees/', label: 'Ons vlees' },
  { href: '/dry-aged-beef/', label: 'Dry-aged beef' },
  { href: '/feestdagen/', label: 'Feestdagen' },
  { href: '/over-ons/', label: 'Over ons' },
  { href: '/contact/', label: 'Contact' },
];

export const isCurrent = (path: string, href: string) => (href === '/' ? path === '/' : path.startsWith(href));
