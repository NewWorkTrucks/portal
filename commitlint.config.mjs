// Conventional Commits drive the version number (release-please). See "Versioning" in CLAUDE.md.
const commitlintConfig = {
  extends: ["@commitlint/config-conventional"],
  // Merge commits with a written subject, such as "Merge dev: ...", release nothing themselves.
  ignores: [(message) => message.startsWith("Merge ")],
  rules: {
    // Subjects may start with a capital, such as a page or product name.
    "subject-case": [0],
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
  },
};

export default commitlintConfig;
