export const MENU = [
  { href: '/projects/', label: 'Projects' },
  { href: '/research/', label: 'Research' },
  { href: '/how-i-work-with-ai/', label: 'How I work with AI' },
  { href: '/now/', label: 'Now' },
  { href: '/about/', label: 'About' },
];

/** Menu of a page: only pages that exist, and a way home from every page but the home. */
export function menuFor(pathname: string, pageFiles: string[]) {
  const existing = MENU.filter(({ href }) =>
    pageFiles.some(
      (file) => file.replace(/^.*\/pages/, '').replace(/(\/index)?\.astro$/, '/') === href,
    ),
  );
  if (pathname !== '/') existing.unshift({ href: '/', label: '← Home' });
  return existing.map((item) => ({
    ...item,
    current:
      item.href === pathname
        ? ('page' as const)
        : item.href !== '/' && pathname.startsWith(item.href)
          ? ('true' as const)
          : undefined,
  }));
}

/** What the header shows next to the logo: `jdcarranzas` at home, `projects / slug` elsewhere. */
export function pathLabel(pathname: string): string {
  return pathname.split('/').filter(Boolean).join(' / ') || 'jdcarranzas';
}
