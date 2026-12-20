import assert from 'node:assert/strict';
import '../js/cms-usage.js';

const usage = globalThis.SFC_USAGE;

const MB = 1000 * 1000; // Decimal SI (Supabase Billing/Usage standard)
const GB = 1000 * MB;
const now = Date.parse('2026-12-20T00:00:00Z');
const projectUrl = 'https://sfc-test.supabase.co';
const baseUrl = projectUrl + '/storage/v1/object/public/sfc-media/';
const otherProjectUrl = 'https://other-club.supabase.co/storage/v1/object/public/sfc-media/';

// 1. Decimal SI unit consistency, 0 bytes, abnormal values, and project-scoped URL extraction
assert.equal(usage.STORAGE_LIMIT_BYTES, GB);
assert.equal(usage.DB_LIMIT_BYTES, 500 * MB);
assert.equal(usage.formatBytes(0), '0 B');
assert.equal(usage.formatBytes(500), '500 B');
assert.equal(usage.formatBytes(1500), '1.5 KB');
assert.equal(usage.formatBytes(500 * MB), '500.0 MB');
assert.equal(usage.formatBytes(1 * GB), '1.00 GB');
assert.equal(usage.formatBytes(-1), '—');
assert.equal(usage.formatBytes(NaN), '—');

assert.equal(usage.parseByteCount(0), 0);
assert.equal(usage.parseByteCount('27867857'), 27867857);
assert.equal(usage.parseByteCount(-5), null);
assert.equal(usage.parseByteCount('abc'), null);
assert.equal(usage.parseByteCount(null), null);

assert.equal(usage.extractMediaPath(baseUrl + 'reports/2026/sample%20report.pdf?download=1#p=1', projectUrl), 'reports/2026/sample report.pdf');
assert.equal(usage.extractMediaPath(otherProjectUrl + 'reports/2026/sample.pdf', projectUrl), '');
assert.equal(usage.extractMediaPath('https://example.invalid/file.pdf', projectUrl), '');

// 2. DB unmeasured (RPC not installed): NEVER shows 0% or uses content estimate for status/banner
const unmeasured = usage.classifyUsage({
  now, projectUrl,
  files: [],
  dbStatus: 'unmeasured',
  dbContentEstimateBytes: 490 * MB, // Huge estimate must NEVER trigger DB ok/warn/danger or banner
});
assert.equal(unmeasured.db.status, 'unmeasured');
assert.equal(unmeasured.db.displayCenter, '—');
assert.equal(unmeasured.db.level, 'unmeasured');
assert.equal(unmeasured.db.percent, null);
assert.equal(unmeasured.db.arcPercent, 0);
assert.equal(unmeasured.db.contentEstimateBytes, 490 * MB);
assert.equal(unmeasured.bannerNeeded, false);

// 3. DB error / permission denied
const denied = usage.classifyUsage({
  now, projectUrl,
  dbStatus: 'error',
  dbError: '권한 거부',
});
assert.equal(denied.db.status, 'error');
assert.equal(denied.db.displayCenter, '—');
assert.equal(denied.db.levelLabel, '확인 불가');
assert.equal(denied.bannerNeeded, false);

// 4. DB actual with numeric string bigint + exact 70/80/85/95/100/>100% boundary thresholds
for (const [bytes, expectedLevel, expectedBanner, expectedArc] of [
  ['0', 'ok', false, 0],
  ['349999999', 'ok', false, 69.9999998],
  ['350000000', 'warn', false, 70],
  ['400000000', 'warn', true, 80],
  ['425000000', 'danger', true, 85],
  ['475000000', 'critical', true, 95],
  ['525000000', 'critical', true, 100], // >100%: actual percent shown, arc clamped to 100
]) {
  const res = usage.classifyUsage({ now, projectUrl, dbStatus: 'actual', dbActualBytes: bytes });
  assert.equal(res.db.status, 'actual');
  assert.equal(res.db.level, expectedLevel, `bytes=${bytes}`);
  assert.equal(res.bannerNeeded, expectedBanner, `banner bytes=${bytes}`);
  assert.ok(Math.abs(res.db.arcPercent - expectedArc) < 0.01, `arc bytes=${bytes}`);
  if (bytes === '525000000') {
    assert.equal(res.db.percent, 105);
    assert.equal(res.db.displayCenter, '105%');
    assert.equal(res.db.remainingBytes, 0);
  }
}

// 5. Reference protection: revisions snapshot, body URL, shared file dedup, external project URL ignored
const protectedRefs = usage.classifyUsage({
  now, projectUrl,
  files: [
    { path: 'reports/shared.pdf', size: 12 * MB },
    { path: 'reports/shared.pdf', size: 12 * MB }, // Duplicate page entry must be counted ONCE
    { path: 'reports/revision-only.pdf', size: 8 * MB },
    { path: 'reports/body-embedded.png', size: 2 * MB },
    { path: 'reports/trashed-only.pdf', size: 4 * MB },
    { path: 'reports/unreferenced.pdf', size: 5 * MB },
  ],
  posts: [
    { id: 'p1', kind: 'research', status: 'published', title: 'Published 1', attachment_url: baseUrl + 'reports/shared.pdf', body: `See figure ${baseUrl}reports/body-embedded.png and external ${otherProjectUrl}reports/unreferenced.pdf.`, published_at: '2023-05-01T00:00:00Z', deleted_at: null },
    { id: 'p2', kind: 'research', status: 'published', title: 'Published 2', attachment_url: baseUrl + 'reports/shared.pdf', body: '', published_at: '2026-11-01T00:00:00Z', deleted_at: null },
    { id: 'p3', kind: 'research', status: 'draft', title: 'Old Trash', attachment_url: baseUrl + 'reports/trashed-only.pdf', body: '', deleted_at: '2026-10-01T00:00:00Z' },
  ],
  revisions: [
    { id: 'r1', post_id: 'p1', snapshot: { attachment_url: baseUrl + 'reports/revision-only.pdf', body: '' } },
  ],
  dbStatus: 'actual',
  dbActualBytes: 27867857,
});

assert.equal(protectedRefs.storage.fileCount, 5); // Duplicate path deduplicated
assert.equal(protectedRefs.storage.bytes, 31 * MB);
assert.equal(protectedRefs.storage.breakdown.activeCount, 2); // shared.pdf + body-embedded.png
assert.equal(protectedRefs.storage.breakdown.revisionCount, 1); // revision-only.pdf preserved!
assert.equal(protectedRefs.storage.breakdown.trashedCount, 1);
assert.equal(protectedRefs.storage.breakdown.unreferencedCount, 1); // external project URL did NOT falsely reference unreferenced.pdf
assert.deepEqual(
  protectedRefs.recommendations.map(r => r.code),
  ['trash-old', 'unreferenced-files', 'old-or-large-reports', 'free-tier-pause']
);

// 6. Partial Storage / missing metadata / reference query failure MUST block unreferenced-file cleanup recommendation
const partialRefs = usage.classifyUsage({
  now, projectUrl,
  files: [{ path: 'reports/maybe-orphan.pdf', size: 50 * MB }],
  refsComplete: false,
  refsIssues: ['수정 이력 조회 실패'],
});
assert.equal(partialRefs.storage.breakdown.unreferencedCount, 0);
assert.equal(partialRefs.storage.breakdown.unknownCount, 1);
assert.ok(partialRefs.recommendations.some(r => r.code === 'incomplete-scan'));
assert.ok(!partialRefs.recommendations.some(r => r.code === 'unreferenced-files'));

const partialStorage = usage.classifyUsage({
  now, projectUrl,
  files: [
    { path: 'reports/big.pdf', size: 820 * MB },
    { path: 'reports/no-meta.pdf', size: null },
  ],
  storageComplete: false,
  storageTruncatedReasons: ['파일 수 상한(2000개) 도달'],
});
assert.equal(partialStorage.storage.state, 'partial');
assert.equal(partialStorage.storage.percent, null); // Never claims full bucket %
assert.equal(partialStorage.storage.displayCenter, '≥82%');
assert.equal(partialStorage.bannerNeeded, true); // Confirmed floor >= 80% triggers advisory banner
assert.match(partialStorage.bannerMessage, /최소 82%/);
assert.ok(!partialStorage.recommendations.some(r => r.code === 'unreferenced-files'));

console.log('PASS v3.0.2 free-tier usage calculator: DB states, SI units, thresholds, revision/body refs, partial-scan guards');
