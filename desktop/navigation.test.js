const test = require("node:test");
const assert = require("node:assert/strict");
const { classifyUrl } = require("./navigation");

const PORTAL_ORIGIN = "https://portal.nwtos.com";
const CASES = [
  ["https://portal.nwtos.com/kanban?task=1", "portal"],
  ["https://portal.nwtos.com.evil.example/", "external"],
  ["https://ufrictpsiwoqaakdcrxd.supabase.co/storage/v1/object/sign/a/b.pdf?token=t&download=b.pdf", "download"],
  ["https://ufrictpsiwoqaakdcrxd.supabase.co/storage/v1/object/sign/a/b.pdf?token=t", "external"],
  // Another Supabase project can serve any file, so only the portal's own downloads in the app.
  ["https://x.supabase.co/storage/v1/object/sign/a/b.pdf?token=t&download=b.pdf", "external"],
  ["https://evil.example/x.dmg?download=1", "external"],
  ["https://evil.example/storage/v1/object/sign/x?download=1", "external"],
  ["https://meet.google.com/abc", "external"],
  ["http://example.com", "external"],
  ["mailto:a@b.co", "external"],
  ["file:///etc/passwd", "blocked"],
  ["javascript:alert(1)", "blocked"],
  ["smb://host/share", "blocked"],
  ["not a url", "blocked"],
  // Its origin equals the portal's, so the protocol has to be checked first.
  ["blob:https://portal.nwtos.com/0b1c", "blocked"],
];

for (const [targetUrl, expectedKind] of CASES) {
  test(`${targetUrl} is ${expectedKind}`, () => {
    assert.equal(classifyUrl(targetUrl, PORTAL_ORIGIN), expectedKind);
  });
}
