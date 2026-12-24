/** What a published page must not contain: empty links and pending text such as [STATUS]. */
export function findForbidden(html: string): string[] {
  const emptyLinks = html.match(/\shref\s*=\s*(?:"\s*#?\s*"|'\s*#?\s*'|#?(?=[\s>]))/gi) ?? [];
  // Scripts and styles are code: [A-Z] in a regular expression is not pending text.
  const text = html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '');
  // Two capitals or more, so that intervals such as [4.1, 5.0] pass.
  const pending = text.match(/\[\p{Lu}{2,}[^\]<]*\]?/gu) ?? [];
  return [...emptyLinks, ...pending].map((match) => match.trim());
}
