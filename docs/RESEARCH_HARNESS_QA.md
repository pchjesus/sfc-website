# Research Publishing Harness — execution and QA

2026-12-03 KST. Feature-only development; no main merge, Pages deployment,
production database/account/Storage changes or real-report publication authorized.
User supplied an RH-A–RH-F execution instruction. This supersedes historical
RH-A-only start gates for local feature development, not production approval.

## Starting evidence

- main: `9a15a1f` (documentation PR #29).
- Draft PR #27: OPEN, head `670903df26e69e736ebef14d6fd51d7f6a9b4dff`,
  branch `feature/research-harness-v3-pilot`, base main. Compared all 19 changed
  paths; existing rich renderer/RI additions were independently reviewed.
- Latest initial checks: quality 46918275829 and Preview QA 46918275583 failed
  static checks; quality browser also failed. API check metadata was readable;
  downloading detailed Actions logs was denied by the log-host network policy.
- Local initial `npm test` reproduced the over-limit body assertion failure.
  Its zero-block expectation contradicted source-preserving rendering. The test
  now asserts exact full raw preservation, not an empty or truncated result.
- Merged latest main documentation into the pilot branch only. No reset, force
  push or main write. No usable private report was attached: attachments contain
  only the execution instruction. All fixtures remain synthetic.

## RH-A — stabilized

- Parse errors retain the original source and full invalid blocks. Added line
  ranges, non-string input rejection and nested directive errors.
- Chart values reject nonfinite/unsafe/underflowed numbers; original decimal
  spelling/sign/trailing zeros remain visible. Sub-unit bars normalize correctly.
- Escaped pipes/backslashes survive table cells. Removed duplicate publication
  parsing; invalid research still blocks the publication review, not raw draft
  preservation. HTML is rendered as text, never evaluated.
- Actual Reader/Studio semantic DOM equality tested. Invalid publication leaves
  the exact editor input intact with no published mock write.
- Reproduced PDF Escape cleanup race in the existing integrated suite; close now
  clears frame/download resources synchronously and preserves focus return.
- PASS: npm test (static, motion, RI, rich, backup, generated workspace, library,
  SEO), existing 64+11+13+12 = **100 mock browser cases**, extended rich unit
  assertions and synthetic harness browser suite (responsive, decimal precision,
  XSS text, Reader/Studio equality, invalid publication). Browser fixture requests
  are local/network-isolated. `git diff --check` passed.
- Actual JWT/Auth/RLS/Storage/security assessment: **NOT RUN**, not inferred from
  mocks. No original PDF/content verification, physical devices or independent
  security reviewer: **NOT RUN**.

## Stage tracking

| Stage | Implementation | Validation | Dependency / review |
|---|---|---|---|
| RH-A | Stabilization complete | Local npm + 100 existing cases + harness PASS | Draft #27; main review gate remains |
| RH-B | Pending | NOT RUN | Stack on RH-A |
| RH-C | Pending | NOT RUN | Stack on RH-B |
| RH-D | Pending | NOT RUN | Stack on RH-C |
| RH-E | Pending; actual source unavailable | NOT RUN | Synthetic evaluations permitted |
| RH-F | Pending | NOT RUN | No release authorization implied |
