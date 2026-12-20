import assert from 'node:assert/strict';
import '../js/cms-usage.js';

const usage = globalThis.SFC_USAGE;

const MB = 1024 * 1024;
const now = Date.parse('2026-12-20T00:00:00Z');
const baseUrl = 'https://example.supabase.co/storage/v1/object/public/sfc-media/';

// 1. Byte formatting and media path extraction
assert.equal(usage.formatBytes(0), '0 B');
assert.equal(usage.formatBytes(512), '512 B');
assert.equal(usage.formatBytes(1536), '1.5 KB');
assert.equal(usage.formatBytes(12.5 * MB), '12.5 MB');
assert.equal(usage.formatBytes(1024 * MB), '1.00 GB');
assert.equal(usage.extractMediaPath(baseUrl + 'reports/2026/sample%20report.pdf?download=1'), 'reports/2026/sample report.pdf');
assert.equal(usage.extractMediaPath('https://other.invalid/file.pdf'), '');

// 2. Healthy usage: classifies active vs trashed vs orphan, flags 30+ day trash and 24+ month / 10MB+ reports
const healthy = usage.classifyUsage({
  now,
  files: [
    { path: 'reports/active.pdf', size: 12 * MB },
    { path: 'reports/old.pdf', size: 4 * MB },
    { path: 'people/chair.webp', size: 1 * MB },
    { path: 'recruit/form.pdf', size: 1 * MB },
    { path: 'reports/trashed.pdf', size: 3 * MB },
    { path: 'reports/orphan.pdf', size: 5 * MB },
  ],
  posts: [
    { id: '1', kind: 'research', title: 'Large recent report', attachment_url: baseUrl + 'reports/active.pdf', published_at: '2026-11-01T00:00:00Z', deleted_at: null },
    { id: '2', kind: 'research', title: 'Old 2023 report', attachment_url: baseUrl + 'reports/old.pdf', published_at: '2023-06-01T00:00:00Z', deleted_at: null },
    { id: '3', kind: 'research', title: 'Stale trashed report', attachment_url: baseUrl + 'reports/trashed.pdf', deleted_at: '2026-10-01T00:00:00Z' },
  ],
  people: [{ id: 'p1', name: 'Chair', photo_url: baseUrl + 'people/chair.webp' }],
  recruitment: { pdf_url: baseUrl + 'recruit/form.pdf' },
  dbBytes: 2 * MB,
  dbMode: 'estimated',
  tableCounts: { cms_posts: 3 },
});

assert.equal(healthy.storage.bytes, 26 * MB);
assert.equal(healthy.storage.fileCount, 6);
assert.equal(healthy.storage.level, 'ok');
assert.equal(healthy.storage.breakdown.activeCount, 4);
assert.equal(healthy.storage.breakdown.activeBytes, 18 * MB);
assert.equal(healthy.storage.breakdown.trashedCount, 1);
assert.equal(healthy.storage.breakdown.trashedBytes, 3 * MB);
assert.equal(healthy.storage.breakdown.orphanCount, 1);
assert.equal(healthy.storage.breakdown.orphanBytes, 5 * MB);
assert.equal(healthy.db.mode, 'estimated');
assert.equal(healthy.db.modeLabel, '콘텐츠 추정치');
assert.equal(healthy.bannerNeeded, false);

const codes = healthy.recommendations.map(r => r.code);
assert.deepEqual(codes, ['trash-old', 'orphan-files', 'old-or-large-reports', 'free-tier-pause']);
assert.equal(healthy.recommendations[2].items.length, 2);

// 3. High usage (>= 85% storage, actual DB RPC mode) triggers danger level and top banner
const critical = usage.classifyUsage({
  now,
  files: [{ path: 'reports/heavy.pdf', size: 900 * MB }],
  posts: [{ id: '1', kind: 'research', title: 'Heavy report', attachment_url: baseUrl + 'reports/heavy.pdf', published_at: '2026-12-01T00:00:00Z', deleted_at: null }],
  dbBytes: 420 * MB,
  dbMode: 'actual',
});
assert.equal(critical.storage.level, 'danger');
assert.equal(critical.storage.levelLabel, '위험');
assert.equal(critical.db.level, 'warn');
assert.equal(critical.db.mode, 'actual');
assert.equal(critical.db.modeLabel, 'PostgreSQL 실측');
assert.equal(critical.bannerNeeded, true);
assert.match(critical.bannerMessage, /Storage 88%/);

// 4. JSON content estimation handles UTF-8 Korean text cleanly
const est = usage.estimateJsonBytes({ cms_posts: [{ title: '상명대학교 금융학회 보고서' }] });
assert.ok(est > 30);

console.log('PASS v3.1 free-tier usage calculator, orphan/trash/report classification and thresholds');
