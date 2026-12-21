// Commits are authored by the repository owner only. AI tools must not be
// credited as authors, co-authors or generators (see AGENTS.md).
const FORBIDDEN_ATTRIBUTION = [
  /^co-authored-by:.*\b(claude|anthropic)\b/im,
  /^claude-session:/im,
  /generated (with|by) \[?claude/im,
];

module.exports = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'no-ai-attribution': ({ raw }) => {
          const found = FORBIDDEN_ATTRIBUTION.some((pattern) => pattern.test(raw ?? ''));
          return [
            !found,
            'remove AI attribution trailers (Co-Authored-By, Claude-Session, "Generated with")',
          ];
        },
      },
    },
  ],
  rules: {
    'no-ai-attribution': [2, 'always'],
  },
};
