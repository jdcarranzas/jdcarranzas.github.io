/** What line-map.spec.ts expects from the map of each page. */
export const PAGES = [
  {
    slug: 'siembra-futuro',
    requests: ['explain a procedure', 'timeline', 'schools'],
    pieces: 11,
    long: 'explain a procedure',
    order: 'browser api profile db rules explainer db gemini browser',
    faults: [
      ['explain a procedure', 'PostgreSQL 16', 'every request ends in an error'],
      ['timeline', 'PostgreSQL 16', 'every request ends in an error'],
      ['explain a procedure', 'Gemini Flash', 'thrown away'],
    ],
  },
  {
    slug: 'journey-analytics',
    requests: ['run a journey', 'add a new journey', 'check every number'],
    pieces: 14,
    long: 'check every number',
    order: 'ci synth builder explore tables verify truth golden ci',
    faults: [
      ['run a journey', 'explore', '123 duplicated rows'],
      ['check every number', 'second engine', 'gets a different number'],
      ['check every number', 'fingerprints', 'no longer matches its fingerprint'],
    ],
  },
  {
    slug: 'ai-news-agent',
    requests: ['write the newsletter', 'rerun from the files', 'score the filter'],
    pieces: 13,
    long: 'write the newsletter',
    order: 'sources fetch db filter llm filt mcp sumf out',
    faults: [
      ['write the newsletter', '3 public sources', 'The other two carry on'],
      ['write the newsletter', 'MCP server', 'goes out anyway'],
      ['write the newsletter', 'any LLM', 'isn’t valid JSON'],
    ],
  },
] as const;
