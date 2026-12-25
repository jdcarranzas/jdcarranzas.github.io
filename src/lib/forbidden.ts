/** What a published page must not contain: empty links and pending text such as [STATUS]. */
export function findForbidden(html: string): string[] {
  const emptyLinks = html.match(/\shref\s*=\s*(?:"\s*#?\s*"|'\s*#?\s*'|#?(?=[\s>]))/gi) ?? [];
  // Scripts and styles are code: [A-Z] in a regular expression is not pending text.
  // Nor is a quoted attack, `[SYSTEM: …]`, as long as it is only text: with a tag inside, it is not skipped.
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<p data-untrusted[^>]*>[^<]*<\/p>/g, '');
  // Two capitals or more, so that intervals such as [4.1, 5.0] pass.
  const pending = text.match(/\[\p{Lu}{2,}[^\]<]*\]?/gu) ?? [];
  return [...emptyLinks, ...pending].map((match) => match.trim());
}
