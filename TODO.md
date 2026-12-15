# TODO: what is still in progress at Weddy

What Weddy, and the plugins it is built from, do not do yet. When an item is
done, it is **removed from here and moved to the `# Upcoming weddy release`
section of [CHANGELOG-big.md](CHANGELOG-big.md)**, as an entry that links its
commit (then `python3 -I releases/changelog-short.py` regenerates
[CHANGELOG.md](CHANGELOG.md)). This file only ever lists unfinished work.

## WeKan in Go (caddy-wekan-plugin)

- **Every WeKan feature in both Weddy and WeLite's HTML5 view, together**
  (asked 2026-11-26). A feature is added to Weddy (caddy-wekan-plugin) and to
  [WeLite](https://github.com/wekan/welite)'s HTML5 view (`src/wlh5.pas`, the
  same Weddy markup and weddy.js over WeLite's backend) in the same piece of
  work, so WeKan's own Web UI and REST API specs pass against both: this
  repository's `tests/wekan/wekan-specs.txt` and WeLite's
  `tests/wkui/specs.txt` name the same spec lines, and a feature is done when
  its lines are in both.
  Extend shared History coverage to row types beyond those in the changelog.
  Remaining String Template regex work includes deeper capture layouts and
  nested alternation in nullable bodies, and ranges that exceed the current
  expansion budget after accounting for the input length.
- **WeKan's pages as Go Pug templates.** See the
  [template inventory](https://github.com/wekan/caddy-wekan-plugin/blob/main/TEMPLATES.md)
  for started ports and the remaining work across card details, board views,
  Admin Panel, Member Settings, templates, rules, import and export.
- **Admin Panel settings**: Implement the remaining settings panes. Completed Appearance, Support and Accessibility work is
  recorded in [CHANGELOG-big.md](CHANGELOG-big.md).
- **Shop**: extend checkout and private order cards to stock-decrement orders, billing,
  and the remaining payment methods. Stock-decrement checkout needs a storage operation
  that commits the private order and all stock updates together, or a recoverable
  reservation workflow. FerretDB v1 SQLite auto-commits individual writes.
  Its `commitTransaction` and `abortTransaction` commands are compatibility
  no-ops, so wrapping the checkout in a MongoDB driver transaction leaves partial
  writes possible. Billing details beyond the invoicer name, VAT ID, address and receipt footer, and payment methods beyond links, PayPal.Me, SEPA recipient details, bank transfer, cash, cheque, manual invoice and custom instructions still need editing controls. Verify SEPA QR scanning with banking apps.
- **LDAP, CAS and SAML login**: Build and verify each integration with
  WeKan's LDAP_*, CAS_* and SAML_* settings and a test server for each.
  Connect provider sign-in to group synchronization. The independently
  tested administrator group-sync method is in [CHANGELOG-big.md](CHANGELOG-big.md).
- **The rest of WeKan's REST API**:
  Extend custom-field and sprint mappings to export formats still missing
  them, and sprint and release mappings to import
  formats still missing them. Close the remaining Scrum gaps,
  and support imports from API sources and inbound e-mail. Extend the Admin
  Panel to manage OAuth providers and passwordless login as their backend
  support becomes available.
- **Meteor collection writes**: Extend client collection-write compatibility
  to the remaining fields and collections under WeKan's allow rules. Keep
  HTTP 403 for writes without a matching allow rule.

## Tests

- **More of WeKan's own specs against Weddy**: `tests/wekan/wekan-specs.txt`
  lists complete specs or selected tests. Add each WeKan spec or test when
  Weddy supports it. `WEDDY_WEKAN_SPECS=all ./build.sh everything` shows how far it is.
  Open gaps include the List Sync settings popup and its `setListSyncSource`
  method, target configuration, and execution,
  SAML, and specs that depend on the Meteor subscription stream. Some remaining specs also expect controls or content
  the Go pages render differently.
  The linked-card reload case (#1946/#6613) verifies link creation and
  the source label, sticker and custom field on the minicard after a
  fresh load in macOS WebKit. Source avatars on opened linked cards have
  separate shared coverage and passed within the Weddy reload case. The
  opened card renders the source sticker, location and custom fields in
  both apps. Editing the title through the link still leaves the source
  title unchanged. Verify edits before enabling the case in the manifests.
- **Firefox and WebKit**: On macOS, standalone headless probes with
  Playwright Firefox builds 1555 and 1572 now stop at startup with
  `Could not find profile folder`. Earlier probes with isolated app-data
  directories reached `browserContext.newPage()` before crashing. A local
  macOS retest reproduced the profile error on build 1555 with default
  launch settings. Build 1543 with isolated app-data roots reached page
  creation, which was still pending when the probe was interrupted.
  Rerun the unresolved failures from the macOS WebKit baseline.
  The Linux sandbox needs Firefox namespace support and WebKit host libraries
  before running these browsers there.
- **netbsd/arm64**: The SQLite dependencies used by FerretDB and Gitea still
  lack this target. The current modules are modernc.org/libc v1.80.1 and
  modernc.org/sqlite v1.64.0. SQLite has generated NetBSD amd64 sources and
  needs corresponding arm64 sources.

## For the maintainer (on GitHub)

Code scanning alerts are closed by changing the code so the next analysis no
longer finds them - as WeKan and FerretDB closed theirs; a CodeQL workflow of
our own conflicts with GitHub's default setup, and inline codeql[] comments do
not close an alert under it. What the code cannot change is left to dismiss:

- caddy-gitea-plugin's alerts in upstream Gitea's code, reviewed in its wiki's
  [Hall of Fame](https://github.com/wekan/caddy-gitea-plugin/wiki/Hall-of-Fame) as
  not vulnerabilities - #1-#25, #28-#31, #35-#38 and #40-#58 - and #26 and #27
  if they stay open (the access log is given a redacted copy of the request,
  which code scanning may not see as a sanitizer). Dismiss them as "False
  positive" with the reasons there - or, to stop scanning Gitea's code in
  gitea/, switch the repository to the advanced setup with a paths-ignore for
  gitea/, turning the default setup off first.
