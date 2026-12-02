# SFC Research Publishing Harness — RH0–RH5 (pilot specification)

Date: 2026-12-03 KST. Parent baseline main: 16c7026bf5e3ecfdf6585071a0170dcac66d9992. Branch: feature/research-harness-v3-pilot. This file is an implementation proposal and a development record, NOT publication approval.

## Decision and non-goals

The first actual report (a construction/valuation study that preceded the founding of SFC) is an editorial acceptance fixture, **not a mandatory template**. Research articles may be quantitative, qualitative, corporate, macroeconomic, industry-level, multidisciplinary or mixed. Preserve the study's question, methods, evidence, results and limitations, rather than forcing every paper into KPI cards or charts. The website should remain Institutional Finance × Modern Editorial, with accessible content and an optional original PDF.

No framework rewrite, Supabase schema migration, AI API, account/permissions/storage change, new infrastructure, public upload of the source PDF, or production release is authorized by this branch. No real research data belongs in a public Git branch, mock fixture, CI artifact or demo preview before separate publication approval.

## RH0 — Common article contract

Reuse existing CMS columns first: kind=research, title, excerpt, body, research_sector, research_company, research_author, research_method, research_limitations, attachment_url, cover_url, published_at. Differentiate (a) the original research date/data cutoff, (b) website publishing date, and (c) revisions made after the study. Do not invent missing author, institution, methodology, conclusion, metric, confidence interval or source link.

Retain Research Importer schema 0.1 with source, article, evidence, references, issues. Evidence is an editorial review record, **not a verified-public-article field** in current DB. Review status remains unverified/needs_review until manual verification. Preserve a private review export outside GitHub. If studies require persistent evidence trails or multiple authors, evaluate a separate schema change after the first-pilot workflow proves the need.

## RH1 / RH2 — Minimum universal content notation

Keep normal # / ## / ### headings, paragraphs, unordered/ordered lists. Extend research rendering with an optional, bounded authoring subset:

- Standard pipe-separated Markdown tables with header separator (up to 8 columns, 60 rows).
- :::metrics [optional heading] ... :::end, rows: label | value | detail (up to 8 metrics).
- :::bars [optional heading] ... :::end, rows: category | signed number | detail (up to 16 bars).
- :::note [optional heading] ... :::end for disclosure/interpretation/caveats.
- :::formula [optional heading] ... :::end for plain-text mathematical notation.
- > quoted source text.

Plain text stays plain text; HTML is never interpreted or injected. Bars show numbers as text as well as visually and are normalized relative to the largest absolute value in that specific chart. A study with no numeric dataset should not be given charts. The exact notation is an internal authoring contract, not the final UI for nontechnical editors; a future Studio toolbar may generate it without requiring authors to type directives manually.

Implementation: js/research-rich.js and css/research-rich.css, shared through js/cms-core.js for research articles in both public Reader and Studio preview. This is an additive renderer: nonresearch content retains its preexisting rendering. No external chart library or network API.

## RH3 — Studio and editorial process (partially implemented)

The existing S0/S1 draft, recovery, CAS, local preview, conflict comparison, publication checklist, field-by-field RI import and manual-save gate remain the foundation. The mock Studio workspace must be rebuilt deterministically whenever shared Reader code or CSS changes. Additional candidate work after this pilot: a friendly insert-table/metric/chart UI, editorial evidence comparison and export retention; do not persist unverifiable AI-generated claims.

## RH4 — First real report acceptance, local/private only

The supplied report describes a study conducted Sep–Nov 2026, with GS Construction selected from five candidates using market-controlled regressions and financial-rate exposure. It uses a retrospective DCF valuation reference date of 2025-12-31 and models a permanent ±0.5 percentage-point three-year Treasury yield change via the discount rate. The expected editorial presentation should:

1. Show **why the company was selected** rather than implying GS alone had the largest statistically distinguishable market sensitivity (GS and HDC cumulative coefficients both -14.3).
2. Separate rate/stock association from causal claims.
3. Clearly label scenarios (Base 58,491 KRW/share; Bull 64,870; Bear 53,121) and the fixed cash-flow assumption.
4. Present model limitations prominently: terminal value 81% of core EV, Base far above contemporaneous market price, excluded construction-PF/cash-flow channels, and hindsight information relative to valuation date.
5. Preserve the original researchers' identity and the predecessor project context; distinguish this from the later SFC establishment date.
6. Include both a standalone readable web article and an optional approved final PDF, without eager PDF loading.

The underlying report and any derived private editorial JSON remain outside this public branch until separate approval. Publication requires manual numbers/source checks and source-file rights confirmation in the final release record.

## RH5 — Review, release and acceptance gates

**Unit:** parse representative numeric / qualitative / no-chart / malformed inputs; never execute HTML, script, URL or arbitrary source instructions; bound content length and rows. **UI:** review actual Reader and Studio parity, table keyboard scrolling, narrow widths (360, 390, 768, 1440px), 200% zoom, motion preferences and browser errors. **Regression:** npm test, existing browser/mock cases (100 at previous baseline), isolated preview CSP with zero network, plus new feature cases. **Security:** real Auth/RLS/Storage and original PDF visibility remain separate tests on approved staging or production; the public bucket is not draft-private storage.

**Release:** branch -> QA -> independent code/security review when applicable -> owner screenshot/interactive acceptance -> explicit main merge approval -> Pages verification. Actual publication additionally requires actual editor/admin activation approval, verified access controls, content/publication authorization, final public PDF upload and anonymous URL verification. No main merge or publication on completion of this branch alone.

## Initial results / caveats

- An independent renderer, style layer, synthetic two-format preview and unit suite are implemented on the feature branch. This is not a first-report production release.
- Additional features such as persistent source-level citations, reusable rich chart editors, an isolated authenticated staging environment and per-report SEO slug are NOT completed by the initial parser/renderer.
- The synthetic review page is located at preview/research-harness/index.html, with CSP connect-src 'none', no real Supabase client, and no real report.
