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
  its lines are in both. Verify the upstream linked String Template
  client-store assertions. The Go regex compiler rejects nested finite counts
  above its combined limit, such as a maximum of 1,000 repeated twice.
  Remaining shared coverage includes Scrum, additional History row types,
  TrayBleed's refusal, and portable regex cases beyond those recorded in the
  changelog.
- **WeKan's pages as Go Pug templates.** 21 of WeKan's 174 Jade templates are
  started: sign-in and sign-up, All Boards, the board, its swimlanes, lists and
  cards, a card's title, description and attachments, the profile and the
  language, People, the Cloud Panel, the sidebar's board menu and the Export
  pop-over, comments and activities, and Problems' Recovery, Password length
  Security Report, and Calendar Mode. The other 153 are listed in caddy-wekan-plugin's
  [TEMPLATES.md](https://github.com/wekan/caddy-wekan-plugin/blob/main/TEMPLATES.md):
  the remaining card details, the board header and its menus, the board views, Admin Panel,
  Member Settings, templates, rules, import and export. The card description
  is edited in place, and a list ends with WeKan's "+ Add card".
- **Attachments, the rest**: the Office documents' preview (docx, xlsx and
  pptx - WeKan's @wekan/office-open-xml-viewer is 12 MB, three WebAssembly
  parsers among it, for every one of Weddy's binaries to carry: the
  maintainer's choice whether to embed it or to render server-side),
  thumbnails in WebP as WeKan's (pure Go writes JPEG and PNG; lossy WebP
  without cgo is github.com/gen2brain/webp, libwebp transpiled to Go - MIT,
  but by default it first dlopens a system libwebp through purego, so every
  build would need its nodynamic tag: the maintainer's choice), and the cloud stores (S3 and the others) that Node.js WeKan can
  use.
- **Admin Panel settings**: Implement the remaining settings panes. Completed
  user and People features are recorded in [CHANGELOG-big.md](CHANGELOG-big.md).
- **Shop**: extend checkout and private order cards to stock-decrement orders, billing,
  and the remaining payment methods. Billing and payment methods beyond links, PayPal.Me, bank transfer, cash, cheque and custom manual instructions still need editing controls.
- **LDAP, CAS and SAML login**: OAuth2/OIDC is done with WeKan's OAUTH2_*
  settings; these three need a directory server or an identity provider to test
  against, which the development sandbox does not have - build them with WeKan's
  LDAP_*, CAS_* and SAML_* settings and a test server of each.
- **The rest of WeKan's REST API**: Extend custom-field and sprint mappings to
  export formats still missing them, and sprint and release mappings to import
  formats still missing them. Close the remaining Jira creator and Scrum gaps,
  and support imports from API sources and inbound e-mail. Extend the Admin
  Panel to manage OAuth providers and passwordless login as their backend
  support becomes available. Completed REST work is recorded in
  [CHANGELOG-big.md](CHANGELOG-big.md).
- **Meteor collection writes**: Extend client collection-write compatibility
  to the remaining fields and collections under WeKan's allow rules. Keep
  HTTP 403 for writes without a matching allow rule. The implemented writes
  and attachment upload coverage are recorded in [CHANGELOG-big.md](CHANGELOG-big.md).

## Tests

- **More of WeKan's own specs against Weddy**: `tests/wekan/wekan-specs.txt`
  lists complete specs or selected tests. Add each WeKan spec or test when
  Weddy supports it. `WEDDY_WEKAN_SPECS=all ./build.sh everything` shows how far it is.
  Open gaps include List Sync source and target workflows, SAML, and specs
  that depend on the Meteor subscription stream. Some remaining specs also expect controls or content
  the Go pages render differently.
- **Firefox and WebKit**: On the local macOS host, Playwright Firefox launches
  with isolated app-data directories but crashes during `browserContext.newPage()`,
  including in a standalone blank-page probe that starts neither app. Run the remaining specs awaiting WebKit verification on macOS.
  Completed browser coverage, including Rules imports and editing, card drags and live board updates, scoped imports for cards, lists and swimlanes and scoped exports for lists and swimlanes, card custom-field editors, checklist menu workflows, live Scrum metadata editor refreshes, Multi Board Calendar, the attachment gallery, Time view titles, manual and automatic list width,
  the full registered String Template
  selection and verified Scrum workflows, including native transfer,
  is recorded in [CHANGELOG-big.md](CHANGELOG-big.md).
  The Linux sandbox needs Firefox namespace support and WebKit host libraries
  before running these browsers there.
- **netbsd/arm64**: 19 of the 20 platforms build locally; this one does not,
  for a reason upstream: modernc.org/libc (v1.79.0), under the pure-Go SQLite
  that FerretDB and Gitea use, has no netbsd/arm64 port.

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
