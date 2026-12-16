# Platforms

- Private Shop orders store the invoicer name, VAT ID, address and receipt footer as structured billing data. The Shop HTTP suite verified that the saved values remain the ones used at checkout after shop settings change. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/2714d483e2ce2df8c643b6eb7a9a059afaefce5b). The same record also stores the original reference, online payment links and manual instructions. The Shop HTTP suite verified the stored payment details. [Payment snapshot](https://github.com/wekan/caddy-wekan-plugin/commit/b26687a79618b0b3c21a6409af70a73b3b21aa42). A Go regression verified that older order records without billing data still decode with their original totals and line items. [Compatibility test](https://github.com/wekan/caddy-wekan-plugin/commit/b88beac7451d87a91f5908308944cd79172d3cd5).

- Changing the Shop payment reference format invalidates an outstanding checkout quote. The Shop HTTP suite verified that changing from RF to a Finnish reference rejects the old quote without creating an order card. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/89a3ef375e0ff3f9775deb7827190d870f79573c).

- Private Shop order cards retain the generated payment link and PayPal.Me link sent to the buyer. The Shop HTTP suite verified that both links are saved on the order card as literal text. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/fed0e7b9c8c5a86f237a9afcb1ef295e3cc4bf20).

- Private Shop order cards retain the manual payment instructions shown to the buyer. The Shop HTTP suite verified that invoice, bank transfer and custom instructions are saved as literal text. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/50c57f04c1234c8be33fdc0f52b938241b5f0b65).

- Shop settings, checkout and receipts use the shared WeKan translations for invoicer details, VAT ID, footer and invoice labels. The Go Shop suite passed after importing the existing translations. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4fd68c3f1c90675c74af08a3b001640196f68f8f). The HTTP regression also verified that Finnish checkout displays localized invoicer and VAT ID labels and retains the same quote as English checkout. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/52f8af2b69ce16238a75ce8bda613993a42b379f).

- Shop checkout review shows the configured receipt footer before submission and includes it in the checkout quote. The Shop HTTP suite verified that the review renders the footer as literal text. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/aefd3270781a43109b4d6f0f94873792fb5a75cf). The HTTP regression also verified that a footer edit rejects the old quote without creating an order card. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/3e3a400d14b3b8c2344b3eef2245be3b623bc669).

- Shop checkout review lists the configured online payment option and PayPal.Me when available. Buyers receive the order-specific payment links on the receipt after submission. The Shop HTTP suite verified both stages. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4b43a0f39b91cab7f77ae207550ca03cce3ccbf7).

- Shop checkout quotes include the configured payment link and PayPal.Me recipient. Changing either destination invalidates an outstanding quote. The Go Shop suite passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d3a78f6616dce3f7f4d5e1d179de3a03623772a9).

- Shop checkout review shows all configured manual payment instructions, including bank transfer, cash, cheque, invoice and custom instructions. The quote includes the displayed instructions. The Shop HTTP suite passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1d43be42811c26caa68c813e85fb179e7e228acc). A further HTTP check verified that changing the instructions rejects the outstanding quote without creating an order card and that checkout succeeds after requesting a fresh quote. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/149bd1aaa404cfb48f4b547135ab2b53181594d9).

- Shop checkout review shows manual invoice instructions before submission and includes them in the checkout quote. The Shop HTTP suite verified that the instructions appear in the review. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/02d69c68c27a47a09a1f3f64ec4aab5b8409131b).

- Shop administrators can offer manual invoice instructions. The Shop HTTP suite verified that the editor preserves the instructions and that they appear in buyer receipts and confirmation emails. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/be5fc210973236ecd08617e69f4454e12db12b60).

- Shop administrators can set an optional receipt footer for private order cards, buyer receipts and confirmation emails. The Shop HTTP suite verified the saved footer and literal rendering on the receipt. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ccbc79e94012d09af918d63d195ced73318ecf24).

- The Shop HTTP suite verified that clearing the invoicer name, VAT ID and address removes all three from the settings editor and preserves the existing payment link. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/99423d839c920101fd5e869f28273435fb08f4a7).

- Shop checkout review shows the invoicer name, VAT ID and address before the buyer submits an order. The Shop HTTP suite verified the displayed details and confirmed that changing the address invalidates an outstanding quote without creating an order card. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/7c271c3de339f921fe4d77e492da5902dcdf118f).

- The Shop HTTP suite verified that retrying an order after billing settings change returns the original invoicer details and sends only one confirmation email, which contains those same details. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/ad94c8c0421455d707d4f80ff62d8e872fc09671). A retry also retains the original receipt footer if the shop later changes it. [Footer regression](https://github.com/wekan/caddy-wekan-plugin/commit/37dd1ef5c90992da2ec418861275e737a400c5d8).

- Shop administrators can set an optional multiline invoicer address for private order cards, buyer receipts and confirmation emails. The Shop HTTP suite verified the saved setting, line breaks on the order card and escaped receipt text. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6d74f38143f400684c3f9dd527225e027c27f96d).

- Shop administrators can set an optional invoicer VAT ID for order cards, buyer receipts and confirmation emails. The Shop HTTP suite verified that the ID survives reloading the editor and appears on the saved card and receipt. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/40c6a882b7bc646905c57186601e4183fa7876ae).

- Shop administrators can set an invoicer name for private order cards, buyer receipts and confirmation emails. The Shop HTTP suite verified settings validation, persistence and escaped receipt rendering. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/acc1fbe71939019b56fdedf3e338bffb44039605).

- Shop checkout quotes now include whether each product tracks stock and whether the shop decrements stock. A policy change invalidates an outstanding quote. The Go Shop suite passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6e00fcff67d13417ba72a20367473bbd5e9a5f4f). The HTTP regression also verified that a tracked order is refused without creating a card when decrements are enabled after checkout review. [HTTP regression](https://github.com/wekan/caddy-wekan-plugin/commit/2b547ded4eadd836ca26a1ee92dfdeaa6b51bc53).

- Shop checkout can create a private order for a stock-tracked product when stock decrements are disabled. The Shop HTTP suite verified that the product retains its original stock quantity. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/249262732c5943ff07fee25bdff2c7fb94ecf143). The HTTP test also verifies that a tracked order submitted with stock decrements enabled returns HTTP 409 and creates no card. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/a6c024d1838f8e90a5ffb03451eadbbbd366c81e).

- Shared macOS WebKit coverage verified that undo restores a null custom field, redo restores its multiline Unicode value, and restoring an earlier History row replaces a later REST edit. The regression passed on Weddy and WeLite.

- All 22 shared History field tests passed in macOS WebKit on Weddy and WeLite. The run included restoring the minicard list-title preference and checking that an invalid spent-time correction is rejected.

- Checklist and item deadline undo and redo work from card details and REST, and item assignee replay restores cleared assignments. Six focused macOS WebKit tests passed, including checklist and item creation and whole-checklist removal. [Fix](https://github.com/wekan/caddy-wekan-plugin/commit/9de044e955de90132015fdab8d36a6a28f453d9d).

- All 63 shared History cases passed in macOS WebKit on Weddy after the checklist replay fix, including attachment, archival, checklist, comment, dependency, list WIP, swimlane position and voting cases.

- Weddy preserves the final consuming capture in greedy, open-ended nullable String Template repeats followed by a delimiter. All 35 shared nullable-capture cases passed in macOS WebKit on Weddy and WeLite. [Go fix](https://github.com/wekan/caddy-wekan-plugin/commit/e27a9c6ab26265be0a9105a2f0dd17513a249af9). The Go regex suite also verifies both anchored and unanchored patterns with a trailing delimiter. [Go regression](https://github.com/wekan/caddy-wekan-plugin/commit/e24eeb267e3593d0833bc374f1c98cd1fc435f73).

- A lazy String Template range with 1,200 required nullable iterations renders an empty nested capture when the final required iteration leaves it unmatched. The shared regression passed on minicards and card details in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/76ac837bc32e79c5835cc7852ac14626181d45cc).

- String Template fields render the final named capture on minicards and card details when a nullable group repeats nested variable-width alternatives. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/c97ea694c373dfaf9ad5b22de9493416404a7ff0).

- Card History search finds a previous title despite different casing and surrounding spaces, and treats a plus sign literally. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/7070f6808c16c9df5eb552ca3750d41b350abf97). Applying the lifecycle filter also retains the search term and returns only rows matching both controls. [Combined filter test](https://github.com/wekan/weddy/commit/b39ce09ee3d1bcfa8e09b869f39fe9c0c7ee101c).

- The Card History lifecycle filter retains deletion and restoration rows and hides unrelated title edits. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/0a99ad43a5e2527372a74a6b23d3ad285bea0be1).

Weddy - Caddy with the Caddy plugins of WeKan kanban, Gitea version control and
rclone - built with xcaddy, at these platforms:

- [Releases](https://github.com/wekan/weddy/releases)
- [Upstream Caddy](https://github.com/caddyserver/caddy)
- [caddy-gitea-plugin](https://github.com/wekan/caddy-gitea-plugin),
  [caddy-wekan-plugin](https://github.com/wekan/caddy-wekan-plugin),
  [caddy-rclone-plugin](https://github.com/wekan/caddy-rclone-plugin)

Every platform in [releases/platforms.txt](releases/platforms.txt): Linux, Windows,
macOS, FreeBSD, OpenBSD and NetBSD, with the source as
`weddy-source-with-history.zip` and `weddy-source-without-history.zip`.

# Upcoming weddy release

- Open Sync in a list menu to see the saved source, project key and whether sync is enabled. The read-only popup identifies unsynced lists. A shared WebKit test checked both states, escaped project names and verified that the token stays out of the page. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/2794e830b26571bb12a3358cb46bd4bcf77c7809). [Test](https://github.com/wekan/weddy/commit/16b6e17bdce112909dc9b026fa440f7099cef46c).

- The shared macOS WebKit test verified that retrospective lists receive distinct List Sync identities. [Test](https://github.com/wekan/weddy/commit/ad1bfa9533bf60dd30b1989e820db61d0a0b032a). Subtask queues also receive an identity that stays the same when another subtask is added. [Change and Go test](https://github.com/wekan/caddy-wekan-plugin/commit/9d0082d7a3fe7445b7876a0b19ee8b8d85723d84).

- Go tests verified that CSV imports assign distinct List Sync identities to new lists and that Jira imports assign an identity to an archived list created from closed sprint history. [Tests](https://github.com/wekan/caddy-wekan-plugin/commit/5accd682402a082a7093e11f29bb531e1123bcb9).

- The shared macOS WebKit test verified that Linear CSV imports give the new list a List Sync identity with no saved source or revision. [Test](https://github.com/wekan/weddy/commit/ac08f4f69e1c1fe17dd9046d6d62da083075828e). [Import changes](https://github.com/wekan/caddy-wekan-plugin/commit/d460b6f318e1f6108bc8f787c7834c7d9dd4fdd3).

- Moving a swimlane to another board gives its copy of a board-wide list a fresh List Sync identity. The shared macOS WebKit test verified that the original alone retains its sync settings. [Test](https://github.com/wekan/weddy/commit/76c73125bdb35a31ed6a5f5cbe6457306a9d589c). [Fix](https://github.com/wekan/caddy-wekan-plugin/commit/50e130b239af157412613a9528f83eed91175a63).

- Lists created through REST receive distinct List Sync credential identities. All 12 shared macOS WebKit tests for list creation, copying and import passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9e66f3f544ba654d3d81df72f1eeec94de2be551). [Shared test](https://github.com/wekan/weddy/commit/57764ae168b10faf48ea54a725216f29a8689326).

- Monte Carlo Forecasts explains when there are too few finished cards to forecast. The shared macOS WebKit test verified that days with zero completions remain visible. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/791aa13b29a794fac621bdc3033df03f9599e070). [Shared test](https://github.com/wekan/weddy/commit/ae2d819e1dfe99081f9429f013c999ce29ac15f8).

- Monte Carlo Forecasts keeps the form available when forecast options are invalid. The shared macOS WebKit test verified that readers can correct a past target date and then download the recalculated report. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0178dc061fb6a3751685b9d1f5483116330d1ebe). [Shared test](https://github.com/wekan/weddy/commit/fddff3efd3290c02bd7533b7c59f34f903924d70).

- Monte Carlo Forecasts lets readers set the target count, target date, and history window from the board. The shared macOS WebKit test verified the updated forecast and that both downloads use the submitted options. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/fb8b7d9da871fe29de442987639930d8ba2ab7d9). [Shared test](https://github.com/wekan/weddy/commit/98c3115823ec43044ce8eb4a467f8c5d5689a269).

- The shared macOS WebKit test verified exact Monte Carlo forecasts for one completion per day and that PDF and Excel downloads carry the target count, target date, and history window. [Test](https://github.com/wekan/weddy/commit/8e1f549a2dc548b06522d57e697f8e25d2dd7211). [Download fix](https://github.com/wekan/caddy-wekan-plugin/commit/6f0c1bb94c939341776ef0d846914219bbfabe1d).

- The Monte Carlo board view displays forecasts and the daily throughput used to calculate them. It offers PDF and Excel downloads. The macOS WebKit test passed for both downloads and the report data. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/86fbe52f64784d75b22290068c05d35ce96840db). [Test](https://github.com/wekan/weddy/commit/b431a90a50d887655ce5934e6b24111a594ca2d6).

- The shared macOS WebKit test verified that a dependency without a recorded start appears as an open episode with unknown duration and contributes zero to known blocked card-days. [Shared test](https://github.com/wekan/weddy/commit/8cfcb5619eb3836c9b7f9af7df9cd975f3529728).

- The shared macOS WebKit test verified that completing a blocking card ends its episode and reopening it starts a new one. [Shared test](https://github.com/wekan/weddy/commit/473958bf47aecf78e24885c3d02a6143d6c48e36). Blocker Analysis now decodes the completion timestamps stored by History. [Fix](https://github.com/wekan/caddy-wekan-plugin/commit/3bc8ee7de48aff4ce2768d511d308a15267348c3).

- The shared macOS WebKit test verified that moving a blocked card closes its episode in the old list and opens one in the new list without double-counting blocked time. [Shared test](https://github.com/wekan/weddy/commit/ecbc9e71d40ab22c64c47e73e34358c0a83d4b28).

- Blocker Analysis is available from the board view menu. It shows blocked card-days by blocker and lists the underlying dependency episodes. The macOS WebKit test verified completed and open episodes and PDF and Excel downloads. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/94366fa641383f62451c8ae493fa362f648f2693). [Test](https://github.com/wekan/weddy/commit/410415a1f5531c176f9b129f9482810e07fa4be3).

- The shared macOS WebKit test verified that undoing or redoing an attachment rename preserves a newer filename and keeps the original file bytes downloadable in both apps. [Shared test](https://github.com/wekan/weddy/commit/17ac32b04bd4650699893cdabf6ccd3b21be2065).

- The Size vs. Cycle Time report lets readers switch between Planning Poker and numeric custom fields from the board. The shared macOS WebKit test verified field selection, updated estimates, and Excel and PDF downloads in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0659ee3ca79237f36fa62b373f131d2f42159882). [Shared test](https://github.com/wekan/weddy/commit/ec0b0509dc6a69be03f75fefc92fc2abd158fbd1).

- Size vs. Cycle Time compares completed-card durations with Planning Poker estimates or a numeric custom field selected through the board URL. PDF and Excel downloads carry the selected field. The shared macOS WebKit test passed in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/55b4e7f4ef0e15614fd4a0e8f0dff12d0e975506). [Shared test](https://github.com/wekan/weddy/commit/bd65b63e4851a040b8c4253cd315bcf7c3c682c3).

- Shared macOS WebKit tests verified that Aging WIP and Process Behavior appear under Kanban flow and reopen from the board URL after selection. [Shared test](https://github.com/wekan/weddy/commit/272e0519fc1435e42297bf25f8570780d7e2536b).

- Process Behavior (XmR) shows completed-card cycle times, moving ranges, control limits, and signals, with PDF and Excel downloads. The shared macOS WebKit test verified the moving range, limits, and both downloads in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8f180fc4e28f9fc154d014705aadc5263b0ae9cc). [Shared test](https://github.com/wekan/weddy/commit/032876ad96e215069ea3c1755fd040c317eb941b).

- The shared macOS WebKit test verified that Aging WIP replays later position history, measures a re-entered stage from the new entry, and includes the completed stay in its historical threshold. [Shared test](https://github.com/wekan/weddy/commit/0f9bbbfbea1c950c0c6639bd21ecbd23ee2a391a).

- Aging WIP reports time in the current stage and flags cards above the stage’s historical 85th percentile, with PDF and Excel downloads. The shared macOS WebKit test verified unknown ages, the threshold, and same-list moves in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4ccacaf3a248bd63d3defb7d9eef900360420fcf). [Shared test](https://github.com/wekan/weddy/commit/8d2a85645e4f65f7fc889be5077e5f4c0521e3b3).

- All 39 shared board-view cases passed without retries on macOS WebKit in both apps, including WIP Run and Cumulative Flow menu placement and reopening either report from the board URL. [Shared suite](https://github.com/wekan/weddy/blob/06da572225560dc96c4a8a7f263277204554774b/tests/wekan/weddy-specs/board-view-menu-groups.e2e.js).

- Cumulative Flow shows daily card counts at or beyond each list, with PDF and Excel downloads. The shared macOS WebKit test verified moves, archives, and restores in Cumulative Flow and WIP Run in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/26d9cc11f9b3e56c01e999fb5073eeb7c7c75072). [Shared test](https://github.com/wekan/weddy/commit/d8a47d9378ee08b051cc797ea04f992320dd2d62).

- WIP Run shows daily work in progress from board activity against the configured list limits, with PDF and Excel downloads. The shared macOS WebKit test verified moves, archives, and restores in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c96dc21e4fbba61922be0fd9dcd225f0c5ba4074). [Shared test](https://github.com/wekan/weddy/commit/228e8b63b134fcb623d4720f7f7c67afab5c87d0).

- Shared macOS WebKit tests verified that Lead Time, Cycle Time, Control, and Flow Efficiency appear under Kanban flow and reopen from the board URL after selection. [Shared test](https://github.com/wekan/weddy/commit/d4338164e04b6a94814b320d5ce2ff442bf7fb0a).

- The shared macOS WebKit test verified large fractional Flow Efficiency hours in the board view and as numeric Excel cells in both apps. [Shared test](https://github.com/wekan/weddy/commit/fd68059e370c6ebf0bd5d3c8705cafcd938f83f6).

- Flow Efficiency compares logged and elapsed hours on completed cards, caps the percentage at 100%, and exports to PDF and Excel. The shared macOS WebKit test passed in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b68503cb63b7a8bf1c60e2fa64bee302bd6bc255). [Shared test](https://github.com/wekan/weddy/commit/b612fa36da65d09db4a9395ed1863c23c5c565eb).

- The shared macOS WebKit test verified that Control Chart drops the oldest sample when the sixth card completes and reports the rolling mean and population standard deviation for the five remaining samples. [Shared test](https://github.com/wekan/weddy/commit/0acb2d7a1cd00ee45164fbc162e3e2a49cae8c91).

- Control Chart shows cycle time with a rolling mean and population standard deviation over up to five completed cards, with PDF and Excel downloads. The shared macOS WebKit test passed in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1cd9ce17df4b373aa7c59bbde2e9b04458b1495e). [Shared test](https://github.com/wekan/weddy/commit/7e33434c0362474b927bd6580b280401bbb10280).

- Lead Time and Cycle Time show completed cards and their durations in days, with PDF and Excel downloads. The shared macOS WebKit test verified the creation and start date calculations in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b2f41c1c907ba42a0be163cb19333d519284c83c). [Shared test](https://github.com/wekan/weddy/commit/ca8ca11bb3dfa69ec13bb40de3f0128d277a3180).

- All 35 shared board-view cases passed without retries on macOS WebKit in both apps, including Throughput Histogram menu placement and reopening a saved histogram from the board URL. [Shared suite](https://github.com/wekan/weddy/blob/30d92f4aea07ac219f26d45333b48b1f1db2ee8c/tests/wekan/weddy-specs/board-view-menu-groups.e2e.js).

- Throughput Histogram shows card completions in Monday-start UTC weeks and exports to PDF and Excel. The shared macOS WebKit test verified the Sunday-to-Monday boundary in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b6c025c2ad8ec3fec745de22f11aa7f093e60eee). [Shared test](https://github.com/wekan/weddy/commit/bdd646026bddf4d01acc7211a3fa0ca615238886).

- Shared macOS WebKit tests verified that Dashboard appears under Overview, respects menu visibility, and reopens from the board URL after selection. [Shared test](https://github.com/wekan/weddy/commit/f3597e664a37037f02cfde37c595d5f34f90be2b).

- Dashboard breaks ties in card counts by display name. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9d8d1bfa745de3508cae2329be2ae66cc69f1607). [Shared test](https://github.com/wekan/weddy/commit/869e4a93e776706e54a931cdc0c8a9d4835f7da1).

- Dashboard exports anonymize unresolved assignee IDs along with known names. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1785e81e283a252c64120c1356497343a9001218). [Shared test](https://github.com/wekan/weddy/commit/b49f9b7a2b31d83a5e65541f835c34b9c8e7a713).

- Dashboard shows card counts and percentages by assignee, label, and list, with PDF and Excel downloads. The shared macOS WebKit test passed in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/155fe78b8ddfd4ae2b4fa1ff1c920e102cec0aa3). [Shared test](https://github.com/wekan/weddy/commit/09962fa7126aff34c4705511f63882b891e7bc76).

- Workload sorts named rows by display name when open card totals tie. The shared macOS WebKit tests passed for tied totals and Excel anonymization. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/02454adf07984c57d9d65dc5532dd207b8d8e2b4). [Shared test](https://github.com/wekan/weddy/commit/97d07e0a4855dc9414558e3e1c0918268e11612b).

- Epic Progress sorts parent cards by title when completion percentages tie. The shared macOS WebKit test passed in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/bdffc0b81e38f3888c8aa62c0568bb57ca8a795f). [Shared test](https://github.com/wekan/weddy/commit/c80757fb3edc2796c2c2b33d48b9e4cac0274e62).

- Distribution orders labels by name when open card counts tie. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/80d9f80b3e95d45c44f715346092117f3d6189d6). [Shared test](https://github.com/wekan/weddy/commit/5e4a9fc761b2a84d905533f1df5a3403bec2cff6).

- The shared macOS WebKit test verified the unlabeled group and open-card percentages for empty legacy label IDs. [Shared test](https://github.com/wekan/weddy/commit/5d7304ce65b024ab86ddc4e2c502e6fd3e8094cb).

- The shared macOS WebKit test verified the Finnish Workload worksheet tab with export anonymization both enabled and disabled. [Shared test](https://github.com/wekan/weddy/commit/e92aca20346e5e43d47c427f777a0af1c148810a).

- The shared macOS WebKit test verified the Finnish Time worksheet tab in both apps. [Shared test](https://github.com/wekan/weddy/commit/f986207d87e6a1c33cf887351a58c832392281d8).

- The shared macOS WebKit test verified the Finnish heading in the Time Excel workbook in both apps. [Shared test](https://github.com/wekan/weddy/commit/ed73effd26d931de5be1bb978ad3dc9509555541).

- The shared macOS WebKit test verified distinct Finnish Workload aliases for a known assignee and an unresolved assignee ID. [Shared test](https://github.com/wekan/weddy/commit/225dd4c6029f9e46ce8c29a635077882ed457249).

- The shared macOS WebKit test verified that disabling exports hides the download menu on Burnup and Time in List and returns HTTP 403 for their direct PDF and Excel downloads. [Shared test](https://github.com/wekan/weddy/commit/07bc694bc131c8ec01bd5bca91b2e1a2953cbe57).

- The shared macOS WebKit test verified that selecting Burnup or Burndown saves the preference for that board and reopens the report from the board URL. [Shared test](https://github.com/wekan/weddy/commit/3769b2875b30a2131c0aad4daa0d49131dcd7bd0).

- Burnup and Burndown are available in the Kanban flow board menu. The shared macOS WebKit tests verified the menu placement and matching first-day values in the board views and Excel exports. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f11365dc2e29a70f6e1daf8d538c5d435e0798f1). [Shared test](https://github.com/wekan/weddy/commit/f722facef68f3f131f9c7aa62a2fcaa843bd9492).

- Shared macOS WebKit coverage verified first-day Burnup and Burndown workbook values when an imported completion predates the report. [Shared test](https://github.com/wekan/weddy/commit/31565bb7a7a619904fe713e5a88a85914f559ad3).

- The shared Distribution test verifies that archived cards without end dates count as completed. Verified in macOS WebKit in both apps. [Shared test](https://github.com/wekan/weddy/commit/d512f8cb2b4dd0b0acff61c9d167afc65cbe1986).

- All 29 shared board-view cases passed without retries on macOS WebKit in Weddy and WeLite. The suite covers menu grouping, audience defaults and visibility, report persistence, calculations, downloads, and Workload Excel anonymization. [Shared suite](https://github.com/wekan/weddy/blob/d1c7d212/tests/wekan/weddy-specs/board-view-menu-groups.e2e.js).

- The shared macOS WebKit test verified that selecting Distribution or Time in List saves the preference for that board and opens the saved report when the board is reopened without a view parameter. [Shared test](https://github.com/wekan/weddy/commit/d1c7d212808a23327d2803355d83a540f4bf30ba).

- Direct links to a board report hidden for the current audience fall back to the board. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/48fd89e0a064295353882f7b01fb9b18c4394f59). Verified in the shared macOS WebKit test. [Shared test](https://github.com/wekan/weddy/commit/a45a6eece879ab216bee93645b594998a843cd63).

- Shared macOS WebKit tests verified that members and public visitors see their configured board reports and that the menu omits Overview when all of its entries are hidden. [Shared test](https://github.com/wekan/weddy/commit/9cd7d3a80e7a0902f356622e51da4536926948e0).

- The shared macOS WebKit test verified the placement of all twelve report entries within Scrum, Kanban flow, and Overview in both apps. [Shared test](https://github.com/wekan/weddy/commit/4c384afb6a9311f5a388d0ca58e713689330cca2).

- The shared macOS WebKit test inspected the Workload Excel workbook and verified that enabling export anonymization replaces both known names and unresolved assignee IDs with distinct aliases. [Shared test](https://github.com/wekan/weddy/commit/be10a9673a029ebb533349d760400bac54ec4349).

- Workload remembers the selected board view. Shared macOS WebKit tests verified assignment fallback, exclusion of completed cards, and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5e3c620642b1bd59575e1e947f97e043cc1f70ee). [Shared test](https://github.com/wekan/weddy/commit/ea9d0c2c6732ac75f52e2aa4ddc10ec6553fb208).

- Time in List remembers the selected board view. Shared macOS WebKit tests verified the time on both sides of a card move, the interpolated percentile, and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8a8fc141c762073d23973346de558426926589c3). [Shared test](https://github.com/wekan/weddy/commit/36bb3cd23f6600c2f8e1171d7e1d014585354ddd).

- Release Burndown remembers the selected board view. Shared macOS WebKit tests verified that each card counts once per release, the finish forecast, and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9dc8d37f14407afe1c2dcf7c6ea254652255b82e). [Shared test](https://github.com/wekan/weddy/commit/02eac90d2cc732a84b919e4b341bdc6c6c9c14cb).

- Dependency Map remembers the selected board view. The shared macOS WebKit test verified the chain length, target status, and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a3bedf7b12cd18f3b4d68ea9cb50890bcaa4765a). [Shared test](https://github.com/wekan/weddy/commit/d5e37a4f79065943dfa34be9b603e0e257a145f4).

- Activity Heatmap remembers the selected board view. Shared macOS WebKit tests verified the hourly counts, the exclusion of older events, and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a0d68f6461b3f19725ca26bd86b612e5813f8f37). [Shared test](https://github.com/wekan/weddy/commit/5c402f86bd3804f44f7c8e30d5ca8a1bb28bd19b).

- Epic Progress remembers the selected board view. Shared macOS WebKit tests verified the subtask counts, percentage, and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1eecf068126d2da1f5f0e6fc0036080bfeb93ae9). [Shared test](https://github.com/wekan/weddy/commit/41f8d80b4cd133391fbe9c28f0240980f32a702d).

- Average Age remembers the selected board view. Shared macOS WebKit tests verified a fractional average, the weekly snapshot boundary, and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a9056c3c14376684ef8831fd8725e5ba12e50720). [Shared test](https://github.com/wekan/weddy/commit/4ed29a7dc90e9d533f019905381ff87d3a6a38b6).

- Due Date Performance remembers the selected board view. Shared macOS WebKit tests verified the weekly row for late and undated completions and both download formats in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1a33946798dbaa344122704ca4a7ea56833be467). [Shared test](https://github.com/wekan/weddy/commit/d34999e98460e97d68c331f78600fa179e3591f3).

- The Throughput Run Chart remembers the selected board view. Shared macOS WebKit tests verified the counts, median and downloads in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6d36a2145cf747e7059b9e6176309d7caee11cd5). [Shared test](https://github.com/wekan/weddy/commit/cf0bdb5e1cf376afcc444777c97f1204b51f90c5).

- Created vs. Resolved and Net Flow remember the selected board view. The shared macOS WebKit tests verified weekly counts and both download formats. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/40e47a0503f5302f936da4dbc5386773737015d9). [Shared test](https://github.com/wekan/weddy/commit/7b9630d31dfb7ff909e9cb9901a2b0d2eb8914e1).

- The shared macOS WebKit test verified PDF and Excel downloads from the Distribution board view in Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/6d70ffa389dc772fe4df72432bff305ea146a9c8).

- Distribution shows open and completed card counts by label and each label’s share of open cards. The shared macOS WebKit test passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/6aa6d0c6e122cb3b5773d65f2c650def1ff116c5). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9eae238331302d94587aad363008b94dc19f8270).

- All seven shared Map cases passed without retries on macOS WebKit in both apps, covering image management, markers, read-only card navigation, per-board preferences and audience settings. [Shared test](https://github.com/wekan/weddy/commit/c836fd73).

- Shared macOS WebKit tests verify that read-only members can open card details from a Map marker and close them without losing the map or the marker. [Shared test](https://github.com/wekan/weddy/commit/c836fd73def43ee41c1794e85663d90c54407ab5).

- Shared macOS WebKit tests verify that board settings can make Map the public default while hiding it from members, using the keyboard controls. [Shared test](https://github.com/wekan/weddy/commit/57877f3391fdc9d5b0a49956d04cf9e92c148035).

- The board-view settings API supports Map visibility and default selection. The shared macOS WebKit test passed in both apps using REST to hide Map and then set it as the board default. [Shared test](https://github.com/wekan/weddy/commit/9f4785dfe7aef3ed759648236fd654bdb8f7ddf9).

- All 18 shared board-view menu and settings tests passed without retries on macOS WebKit in both apps, including Lists view persistence, visibility, defaults, card placement and tied list positions. [Shared test](https://github.com/wekan/weddy/commit/81e39db2).

- Lists and Swimlanes use the same deterministic order when list positions tie. The shared macOS WebKit test passed in both apps. [Shared test](https://github.com/wekan/weddy/commit/81e39db20a8fabcbb5f6f1f5ee1b205ad5c8d7fe). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a3edb30aad20e6aee68fea97eda02ed5f74859ad).

- Shared macOS WebKit tests verify that switching to Lists and back keeps shared-list cards in their original swimlanes without duplicating them. [Shared test](https://github.com/wekan/weddy/commit/f4527329a357cb22e756ffb38d09eb0ee0e6c1dc).

- Lists view no longer exposes swimlane controls or applies a swimlane height. The upstream #6659 and #6660 test passed in macOS WebKit on both apps and now runs in both default suites. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9859ca841827496805085aa1abf49f24628a7ca4).

- The upstream Lists view test verifies that saved list order survives reloads. It passed in macOS WebKit on both apps and runs in both default suites. [Test selection](https://github.com/wekan/weddy/commit/b2bb5b26428d07dd9aeb0cca8001a53f1efde3c4).

- The shared macOS WebKit test passed in both apps for the earliest and latest custom field dates in one list spanning two swimlanes. [Shared test](https://github.com/wekan/weddy/commit/096ee53c7e236f141cd84cc4771b647b93257054).

- Lists view calculates numeric totals and date ranges across swimlanes. A shared macOS WebKit test passed on both apps for a numeric total across two swimlanes. [Shared test](https://github.com/wekan/weddy/commit/d34fb2d5e11fc9bc829eb3d2a41ef8ef069fea2c). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a6ca0fec85c71afb81d746bd5276c9a1590a5f54).

- The shared macOS WebKit test verifies that Lists view displays two cards from different swimlanes in one shared list and counts each card once. [Shared test](https://github.com/wekan/weddy/commit/ae5dfa853f495f91a5038519c70b6a819e321976).

- Lists view card-count badges count the whole list across swimlanes. A shared macOS WebKit test passed on both apps for a list in the second swimlane. [Shared test](https://github.com/wekan/weddy/commit/e8eaaf334d5a8f70db39a8e37f959ef218001bbd). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/fe8c08c398ba9b270ca8f2e442b3344cb178c71a).

- Shared macOS WebKit tests verify that adding a card to a list in a second swimlane from Lists view saves the card in the correct list and swimlane. [Shared test](https://github.com/wekan/weddy/commit/ffe3668cbbead8a9a25c1666ac0a084202df363d).

- Shared macOS WebKit tests verify that opening and closing a card from another swimlane preserves the saved Lists view. [Shared test](https://github.com/wekan/weddy/commit/99de0e3a584a4ea4332bf363e5cf30c073898aba).

- Shared macOS WebKit tests verify that Lists can be the board default, cannot be hidden while it is the default, and falls back to Swimlanes when hidden and requested directly. [Shared test](https://github.com/wekan/weddy/commit/754887b5e9d6f963328fddaea32bd8abf5d3db2a).

- A shared macOS WebKit test verified that Lists view includes a list and card from a second swimlane and stays selected when opening the board without a view parameter. [Shared test](https://github.com/wekan/weddy/commit/2c0bbdb6897da803be7558875fb7e6be61a8547e).

- The Lists board view groups cards by list across swimlanes. Both upstream Lists view rendering and list-order checks passed in macOS WebKit on both apps and are in the default suites. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/54845e3c17997b383ab2ace4bd867fe147f50c2b).

- The default Web UI suite includes WeKan’s upstream check that the swimlane view renders all three lists under the correct swimlane. It passed in macOS WebKit on both apps. [Test selection](https://github.com/wekan/weddy/commit/cfceb7c1a119704c577727cae4d5caa2aacd13c8).

- Scheduled checklist resets send a single refresh event to each affected open board. Tests cover simultaneous resets on the same board and older checklists that identify their board through the parent card. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/e59cbce436e5b91e8483e259000a4214e29b7008). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6db9e0462ac05e10146c0033aa5aa77bb3986270).

- Database initialization creates an index on checklist reset intervals for the hourly scan. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/005e82ae760f632238dae7b41bacbc74f095ff4c).

- All 27 shared checklist History cases passed without retries on macOS WebKit in both apps, including the checklist reset interval controls, restoration and redo conflict coverage. [Shared test](https://github.com/wekan/weddy/commit/c8857527).

- Shared macOS WebKit tests verify that redoing a checklist schedule edit preserves a newer interval and can succeed after the expected interval is reinstated. [Shared test](https://github.com/wekan/weddy/commit/c88575272c823b87be34ed60bf7b704c2ebd3438).

- Shared macOS WebKit tests verify that selecting an older checklist reset interval in History restores it, records the previous and restored intervals, and preserves completed items. [Shared test](https://github.com/wekan/weddy/commit/23e7f70fd031e2aa87c35586e00e55c64ef4a47f).

- History shows localized before and after labels for checklist reset interval changes and supports undo, redo and restore. The shared macOS WebKit regression passed on both apps for labels, undo and redo. [Shared test](https://github.com/wekan/weddy/commit/aa43f3491c063ffc2c1f4a41a65bf21d0d614a9b). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b74589bf4c97daa35da0b392c90a2fa5ed4de266).

- Automatic checklist resets uncheck due items and record the reset time. Daily, weekly and monthly schedules are checked hourly. Weddy checks overdue schedules on startup as well. [Change and test](https://github.com/wekan/caddy-wekan-plugin/commit/54ff6caac7fa7ac0830756c02412c329d9a80e71). A subsequent scan preserves items rechecked before the next reset. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/10a04930740cc6072f45cb5bd87c6bf4ed92ffca). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/90cfc85e8053fd4ce01a3c474020251680e2c7f5).

- Card details can save daily, weekly, monthly or disabled checklist reset settings. Shared macOS WebKit tests passed in both apps for changing and clearing the setting, retaining checked items, and rejecting unsupported intervals. [Shared test](https://github.com/wekan/weddy/commit/10884faeff5f9109e9fd082d6c38d5162a227c33). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/03405f9b321e4cfc2b641143c5bf394b2bf7f235).

- The [WeKan plugin](https://github.com/wekan/caddy-wekan-plugin/commit/dd865306) now includes the 16 missing interface labels across 245 languages. Tests check the selected import option independently of other controls and recognize the language check on comment hints and the final position recorded for a group move.

- [Weddy builds](https://github.com/wekan/weddy/commit/be5b60a7) and the [FerretDB](https://github.com/wekan/caddy-ferretdb-plugin/commit/f8d98b0) and [WeKan](https://github.com/wekan/caddy-wekan-plugin/commit/5152cca1) plugins now use the wire module bundled with the FerretDB fork. The [Plane import fixtures](https://github.com/wekan/caddy-wekan-plugin/commit/5f447010) also check that a single cycle becomes a Scrum sprint.

- Shared macOS WebKit coverage verifies that full WeKan board imports discard old checklist reset timestamps when the schedule is missing or unsupported. [Shared test](https://github.com/wekan/weddy/commit/f3cfa3ade5f770731064c8c6388f7fe60c051989).

- Full WeKan board imports preserve checklist reset intervals and start the clock at import time. The shared macOS WebKit round trip passed in both Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/5f7525ac5c0061811460b1cb8284a58f3ee524ef). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/435eb4d7242c0fb16bab9dc514b9e4b9a03692d6).

- Four shared macOS WebKit round trips passed in both apps, verifying that WeKan JSON and ZIP list and swimlane imports preserve checklist reset intervals and start a fresh reset clock. [Shared test](https://github.com/wekan/weddy/commit/3fef2c5201eeb835a43b3b3fcd7e4aa31bbacc4d).

- Shared macOS WebKit round trips verify that WeKan JSON and ZIP card imports preserve explicitly disabled checklist resets as distinct from an unset interval. [Shared test](https://github.com/wekan/weddy/commit/c6b9aa44337910482c34781dbb942222b34fb8d5).

- Shared macOS WebKit round trips confirm that importing cards from WeKan JSON or ZIP leaves unscheduled checklists without a reset interval or timestamp. [Shared test](https://github.com/wekan/weddy/commit/1a5c0508b491d41f16aa0b415c56ebd3f125ae03).

- Importing a card from a WeKan JSON or ZIP export keeps its checklist reset interval and starts the reset clock at import time. Both shared macOS WebKit round trips passed in Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/d0c8f07b0821c17d78ecf3d4da69b306c912a9fc). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4b3df589215df0fd420f496a49680824e50f54e3).

- Shared macOS WebKit tests verify that redoing a checklist deletion rejects independent changes to the reset interval or last reset timestamp and leaves the checklist and its items intact. [Shared test](https://github.com/wekan/weddy/commit/ab71b580df74bcd5252f873b746b3bb957f731bb).

- Shared macOS WebKit tests verify that History retains and restores the reset interval, exact last reset timestamp, and items of checklists deleted through REST, the collection method, and a rule button. [Shared test](https://github.com/wekan/weddy/commit/7b746b187b9f735c3334e3f1b92de858ad1ac12f).

- Checklist copies and History redo preserve the reset interval and last reset timestamp. The shared macOS WebKit test passed in Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f8ecce9fcfabd94f0fa06c00b056c93426082e5f). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/3262a3c694adb404226d072bce713f61021758b5).

- The shared macOS WebKit regression verifies that restoring an older checklist move leaves the checklist and its items on their newer card and adds no History row. [Shared test](https://github.com/wekan/weddy/commit/69c71b53f1cee9dfac8c81125bbc57154a1a0a8e).

- All 26 shared checklist History cases passed on macOS WebKit in both Weddy and WeLite, covering checklist and item edits, restore, undo and redo, creation, removal, copying and moves. The shared external-tool Export menu check also passed on both apps. [Shared test](https://github.com/wekan/weddy/commit/5396e881a9bf904989fcb94dad904aa8f14e0396).

- Weddy and WeLite now both select the shared Playwright test for downloads from the external-tool Export menu and denial of downloads to users without board access. [Shared test](https://github.com/wekan/weddy/commit/085fe43aa9e511305a16d9a43f6f99dd207307a9).

- Shared WebKit tests verify that History restores checklist and checklist item deadlines with millisecond precision and records the before-and-after values for deadlines edited through card details or REST. [Shared test](https://github.com/wekan/weddy/commit/5396e881a9bf904989fcb94dad904aa8f14e0396).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines restored card date audit labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/e74e4a20b08ae302bcfdf84d966546b9a7c6ae7a).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines removed card date restoration labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/b2ba3e825b3471a243a0618817b5cb01036f74f2).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines stale REST date revision labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/7c5c5950eb8e6cf7f2bbfff2a26b255de019ce8e).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines independent title restoration labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/61281208a8ac05acece78e5c1b0a39e33d701e42).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines independent card date restoration labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/5b5bf146e017a2a408a804487c054671026261c0).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines malformed card date labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/f38f389b248f6371ef34cf416ec725707b83814f).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines invalid card date labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/01637b2844751b2ca6a1cc877846c546313a6e0d).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines equivalent REST date labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/88858618c55dfda1f384d60f3e3181023eec4a74).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines REST date precision labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/6cbb32bc031a78ef00998ba1c33a55e697b1699c).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines repeated list color clearing labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/d3133cd37340851352595edf727d828f2a530a3f).

- The Go REST list-color History test verified that a null color preserves the current value and an empty string clears it. It passed against FerretDB `803f3406`. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/1da2eca2).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines list color input labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/854b88005d284ffa2038443ed11a48e4159e6c35).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines list color undo and redo labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/a8ea9fae5f9212a0703c04bf7a326c8d17b120f3).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines list color clearing labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/1139967a83814c81a2e50a8740b892d0d34a7797).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines subject whitespace labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/fad029de7311ba73dd33b5ae024fe753963f81d1).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines card link and footer labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/668da7e957ec82b545d1a9b0f7cab6ecb5466df5).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linking card Scrum visibility labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/745c1a0070c7348fb09f999714c63167d8906b34).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linked-board String Template labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/e0eb13828cde869e27c19fe3812c76c5b5471a48).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linking card color and primary location labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/31468e74336a3ce911c6201a977e11a4a6769f37).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linking card text note labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/ffbdf79d27e715bdf339659830d22f799c965ccf).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linking card people labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/faf6de46ac58d65011128e512aa2e6a1e42db15a).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linking card sticker and location labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/d165a57dbbefcbc7b55fba482473e7f2b641224c).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linked-board card relationship labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/88e749c1ea493bdc2cd02e19af1a9e8ddb12961f).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linked-board custom field labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/6f624bea34f77dab2fc498f4bc47ff5d6c6832a3).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linking card number and creator labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/389889ab91d189699fb6d3c7157bb14b1b0a83d2).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linking card label labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/210574646b34797d9734bc6774dacfb983786105).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linked-board local detail labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/20592d2c6a2dbcd37e99afd6966b9d2f10b990d3).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines admin-only custom field labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/f3b3015f11082e1a7a34a3bafc78b020267172c9).

- The shared macOS WebKit SMTP test on WeLite verified that Rules email combines missing object attachment labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/84df9cd46d3397d73059b58bdc0b0904cce3250f).

- The shared macOS WebKit SMTP test  that Rules email combines object storage provider labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/94758c7cffa7c55bd963709015f1ecae4548fffe).

- The shared macOS WebKit SMTP test  that Rules email combines tenant object storage labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/e27bb6c5c7224e9614aaa4557886f86f1e03f1bf).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines linked-board card discussion labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/b97b7003941fd070aa590832abc28b05985fd88a).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines attachment opt-out labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/73428e45c150a630f08a3acc5c182dab8be74779).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines GridFS cover labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/3198ae58a921a937e25e65f44dbd9956e5d48977).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines GridFS uploader labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/767e29b4db6d3789f069af9e0439583417c69e32).

- The shared macOS WebKit SMTP test verified through Weddy SMTP and in the WeLite queue that Rules email combines GridFS upload timestamp labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/26a200326dab4d74a06435b7a1c6b57f8cdbf6d9).

- The shared macOS WebKit SMTP test delivered through Weddy SMTP and inspected in the WeLite queue verified that Rules email combines requester and assigner labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/375b90228227aeb2cdbd11f914020f11322056c1).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines GridFS attachment labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/c6265ee7707ce08e3a3259e29dd49d6638102826).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines filesystem attachment labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/8a53bf60afe6c00bb74785d2d4e1e5ff80c890fc).

- The Rules email worker delivers attachments in queued messages and removes their payload from finished receipts. A Go SMTP test verified the delivered filename and bytes. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5be53ea3915e3f258ccfdc1cdf41406187a5a377).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines source card text note labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/2ca008fbfd415f90b5e73cec34cc5cc78eb01b5c).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email combines dependency and Gantt labels for the same readable card and omits the private dependency title. [Shared test](https://github.com/wekan/weddy/commit/635904770be8d6050b5074da36133b6c78d91789).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email shows a readable parent once, includes a subtask linked through the parent list, and omits the private parent title. [Shared test](https://github.com/wekan/weddy/commit/91401b10dfd65008426ec38ad077f7a84b53862e).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email shows multiple source card locations, retaining a zero coordinate and omitting missing address and coordinate fields. [Shared test](https://github.com/wekan/weddy/commit/dba58bfeff6d77da1cc836fc336b25c1fb8d8a0c).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email includes the source card sticker’s name, icon, highlight setting and position. [Shared test](https://github.com/wekan/weddy/commit/b1e8472d196cfdbbdb3c00be5ad53cc63dd5320e).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email shows the source card’s public voter name and omits the tally and voter names while planning poker is open. [Shared test](https://github.com/wekan/weddy/commit/cd94ea3705a2ede771c7f1c22f0d493f6750fb82).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified the source card’s list-entry timestamp, Flowtime interruptions and completed Pomodoro intervals. [Shared test](https://github.com/wekan/weddy/commit/ad6a91ae0d12f8a6ef3aa7e2ad392ff38a1ad59b).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that linked-board Rules email shows a private vote’s count without voter names and includes the completed poker tally and voter name. [Shared test](https://github.com/wekan/weddy/commit/ebb234cadd15b2fd8883d19f12486fd60a4ec79a).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified the linked board’s due date, spent time and overtime flag. [Shared test](https://github.com/wekan/weddy/commit/0d9817ea6bf201b1e3503f005d26c53b6b6142f7).

- The shared macOS WebKit SMTP test on Weddy and WeLite verified that Rules email includes a readable linked-board card’s title and comment when discussion is enabled. [Shared test](https://github.com/wekan/weddy/commit/ea085cc8aa9083adbaf6b873b7bd440376901042).

- Rules email for a linked board lists active members by display name in the details. The shared macOS WebKit SMTP test on Weddy and WeLite captured the active member in both people fields and confirmed that the inactive member was omitted. [Shared test](https://github.com/wekan/weddy/commit/a81c3cf49a96c44e9851f58502718475a76bdb25).

- Rules email triggered on a linked-board card uses the readable board’s title and description. The shared macOS WebKit SMTP test on Weddy and WeLite captured the board title and description and confirmed that stale copied card content was omitted. [Shared test](https://github.com/wekan/weddy/commit/8eb4149eddb2a40e1fd870a37a756fabed868986).

- Rules email card details include the Scrum issue type, acceptance criteria, and backlog rank when the board enables each field. The shared macOS WebKit SMTP test on both apps verified that the linked card’s local issue type and backlog rank appear and that hidden acceptance criteria are omitted. [Shared test](https://github.com/wekan/weddy/commit/a5b3577c8607294142b58199308cf2ec0136600a).

- The shared macOS WebKit SMTP test verified that Rules email shows visible sprint and release names for the linked card on its own board. Duplicate release references appear once, and hidden past sprints and foreign-board release names are omitted. [Shared test](https://github.com/wekan/weddy/commit/1b2bc9572d5789579b4bc32e726c8d38fa024459).

- The linked-card local details section in Rules email includes the Flowtime and Pomodoro users’ display names. The shared macOS WebKit test captured both fields through local SMTP on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/a8e67147b19de22a08754c96bd5ca594e8799166).

- The linked-card local details section in Rules email includes recurrence, Flowtime and Pomodoro metadata. The shared macOS WebKit SMTP test passed on Weddy and WeLite and verified the recurrence interval, Flowtime start and interruption count, and Pomodoro phase, interval count and duration. [Shared test](https://github.com/wekan/weddy/commit/0853967e733e12bfbf7caf2e010739db8223b155).

- Rules email with card details enabled includes the linked card’s own placement, lifecycle timestamps, sort values, and last move reason in WeLite. The shared macOS WebKit SMTP test on both apps verified that the local section shows the linked card’s own move reason. [Shared test](https://github.com/wekan/weddy/commit/1f44023d9896770ae86f76af02a38e2183340803).

- Rules email triggered on a linked card can use the readable source card’s variables, details, checklists, and comments. The shared macOS WebKit test captured the source content through local SMTP on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/94ee09b8cdfd77a84dcddb5134b17bf32bcde317).

- The Rules email card-details option renders String Template fields with card context, URL encoding, and the configured separator. The shared macOS WebKit test captured the formatted value through local SMTP on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/ddd72f673c55b89a9099f13ad64048e1d8f76fe6).

- The Rules email card-details option includes checkbox and date custom fields. The shared macOS WebKit test captured an unchecked value as false and a UTC date with milliseconds through local SMTP on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/d5cd17092dd95aa0364ad0c7bed008d8c90dd0a2).

- The Rules email card-details option shows multi-select dropdown names in selection order and currency values with their configured currency code. The shared macOS WebKit test captured both fields through local SMTP on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/3c854133fe04e15bef34fb9e89a40d6665713815).

- WeLite’s Rules email card-details option includes ordinary text, number and dropdown custom fields. The shared macOS WebKit SMTP test verified that a regular board member’s trigger includes the ordinary text value and omits the admin-only value on both Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f83e0673d3ad2792455bdf65a187051157aae75c).

- The Rules email card-details option includes scalar card metadata in WeLite, including card number, archive and due completion flags, timestamps, sort values, move reason, time spent, and location. The shared macOS WebKit SMTP test verified the card number, due completion, time spent, and move reason on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/eb9be827a02d0571a35b566c2413ab10ab6d1946).

- The Rules email card-details option includes display names for card members, assignees, requesters and assigners. The shared macOS WebKit test captured all four fields through local SMTP on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/1315fab6555f19d02bf2b5c814cd08ac8248eee0).

- The Rules email card-details option includes board, list, swimlane, card dates, creator and labels in WeLite. The shared macOS WebKit SMTP test verified the label and UTC due date on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/343dcd655ebd24e1873939153e7d30a2e3659327).

- Rules email with the discussion option includes comment reaction counts. The shared macOS WebKit SMTP test passed on Weddy and WeLite and confirmed that duplicate reactions from the same user count once and reactor names are omitted. [Shared test](https://github.com/wekan/weddy/commit/daf8233c0076c5fce46f690451d794cde9266613).

- Rules email with the discussion option includes the title of a converted subtask when the rule actor can read it. The shared macOS WebKit test captured the readable title through local SMTP on both apps and confirmed that the title of a subtask on an inaccessible private board was omitted. [Shared test](https://github.com/wekan/weddy/commit/b22acf8b651b8af772e1198b26a55ffe33e97c77).

- Rules email with the discussion option includes the checklist reset interval and its last reset time in UTC. The shared macOS WebKit test captured both fields through local SMTP on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/051866ef7984dd719618cdb2b2edc3a834c0a663).

- The Rules email discussion option includes checklist titles, item completion, and comment text with author names. The shared macOS WebKit test captured the message through local SMTP on Weddy and through the shared worker on WeLite. It verified that the comment author’s email address is omitted. [Shared test](https://github.com/wekan/weddy/commit/680df7a136a839086296324654127df57aa3bf22).

- The shared macOS WebKit test verified delivery from a WeLite Rules action through the Weddy worker to a local SMTP sink. The direct address, card creator and active board member each received one message with expanded card text. The test queues mail before starting the worker against the shared store. [Shared test](https://github.com/wekan/weddy/commit/0ba554da461facb281cd7397e6a44511db66a377).

- The shared macOS WebKit Rules email test checks captured SMTP recipients for a direct address, the card creator and an active board member. It verifies that repeated addresses are deduplicated and a username outside the board is excluded. [Shared test](https://github.com/wekan/weddy/commit/bd3f570141a31c89d62bd779e4f1da2ab5b73d83).

- The shared worker delivers queued Rules email to an explicit address. A Go test verified one delivery to a local SMTP sink and removal of the delivery payload from the sent receipt. [Worker and test](https://github.com/wekan/caddy-wekan-plugin/commit/9fab3e7ccde486272f3f9668ef1bb381a865cda8).

- All eight Go tests for the Rules sendEmail action passed against a local SMTP sink. They cover recipient resolution, single-line subjects, card details, checklists and comments, attachments, voting and Scrum data, String Templates, and linked cards and boards. [Tests](https://github.com/wekan/caddy-wekan-plugin/blob/de6bf4581ee86a41f4fe0edd4e5ab7f2f1d55add/web/rule_mail_test.go).

- Choosing Map saves the view for the current user and board. Returning to that board opens Map, while other boards keep their own views. The shared macOS WebKit test passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/0ce3456a2ae34ca73a826a655608dac217f71837). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/de6bf4581ee86a41f4fe0edd4e5ab7f2f1d55add).

- Map follows the board’s visibility settings. A hidden Map is unavailable through the menu or a direct view URL, and a visible Map can be the board default. The shared macOS WebKit test passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/1d3cac4c41394d36c504d40c014faf44999b8f85).

- Board admins can upload and remove the Map image. Members can view the uploaded image, and the server denies their upload and removal requests. All four shared Map tests passed on Weddy and WeLite in macOS WebKit. [Shared tests](https://github.com/wekan/weddy/commit/5d3d1a6725d76882d3f3f13b732f2a0e7fb12528). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/dd0f251d1788448103a6ebb47316277ac281dce0). The macOS WebKit test also verified that a file without a supported image signature leaves the map empty and that a valid upload still succeeds afterward. [Upload validation test](https://github.com/wekan/weddy/commit/ae0270b749f518b3cf09fe9927946f4a023a2523).

- Editors can select a card and click its position on the Map, or drag a card or marker to change its position. Both apps deny position changes by read-only members. Three shared macOS WebKit tests passed on Weddy and WeLite using a seeded image reference. [Shared tests](https://github.com/wekan/weddy/commit/b987947321fbd830cc4bf959e646f27cfde478be). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ce109d1e37cc315de0a83292b4a2032cec967a7c).

- The Map entry in Board View displays saved markers at their percentage coordinates. Read-only members can open cards from markers. Both macOS WebKit tests passed on Weddy and WeLite using a seeded image reference. [Shared tests](https://github.com/wekan/weddy/commit/4b9557a262c57c11f68c38aeb61c676939d6181e). [Weddy Map view](https://github.com/wekan/caddy-wekan-plugin/commit/1eeb86027419e6e77e4488a52d6242897b3f5be3).

- The shared macOS WebKit test passed on Weddy and WeLite. Board View Settings opens within the viewport, supports dragging by the title and resizing by keyboard or pointer, and stays within the viewport when dragged past its edge. [Shared test](https://github.com/wekan/weddy/blob/5b2ba6d5f4a604f7b540fe566c11da37a79d3bb4/tests/wekan/weddy-specs/board-view-settings-popup.e2e.js).

- Importing a scoped export into occupied swimlanes leaves the board watcher’s tray unchanged. The shared macOS WebKit test passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/8e4fba6c98abc32012bdb1ffe34a1fc933261bf5). The test also checks that the import creates no whole-board activity. [Activity assertion](https://github.com/wekan/weddy/commit/54db24e755c46003933552d935c66fb740ae8d28).

- REST bulk card moves within and across boards send the destination list watcher one tray notification per moved card and exclude the author. Both shared macOS WebKit tests passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/4ae6de84dc12914a1bd2eb36dee8199fdcd90a20). The tests also verified that stale revisions return a per-card conflict without recording a move activity. [Conflict coverage](https://github.com/wekan/weddy/commit/2fea13b286e08ca013cfa3247f461adace35b23c). In a mixed batch, other cards still move, and retrying the conflicted card with its current revision delivers one notification. [Mixed batch test](https://github.com/wekan/weddy/commit/23ebb9041c2a899b3987a9d3ffede36c5a908d4a).

- Moving two selected cards across boards in HTML5 sends the destination list watcher one tray notification per card and excludes the author. The shared macOS WebKit tests passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/f068c0a0cce4f30a7f6516ca2468fa7f6ae7e136).

- REST card deletion sends one tray notification to a list-only watcher or a card watcher, excludes the author, and shows the deleted title without a broken card link. Both shared macOS WebKit tests passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/bc2427bec3ee66cf7b0b035f678be29a8aea5ab8).

- Nineteen shared macOS WebKit tests passed on Weddy and WeLite. They verified notifications for HTML5 and REST card title, description and date changes, custom field creation and value changes, REST custom field deletion, and ZIP import into an existing board. REST import into a new board records one activity without notifying the importer. [Shared tests](https://github.com/wekan/weddy/blob/8ba13c4c9c8f5888ac5ff6b515c6bcd78c0279bc/tests/wekan/weddy-specs/container-creation-notifications.e2e.js#L810).

- The shared macOS WebKit suite verified that HTML5 and REST card creation, archive and restore notify list watchers. It also verified single-card REST moves within and across boards and HTML5 selection moves within a board, plus a single selected card moved across boards. REST deletion notifies card watchers and retains the card title without a link. [Shared tests](https://github.com/wekan/weddy/blob/840472690672ce97f2d25d9bf894589ecaec9db8/tests/wekan/weddy-specs/container-creation-notifications.e2e.js#L625).

- Eleven shared macOS WebKit tests passed on Weddy and WeLite. They cover tray notifications for HTML5 label changes, HTML5 and REST card membership, REST assignees, checklist and item changes, HTML5 and REST comment creation, editing and deletion, and HTML5 attachment upload and REST deletion. Comment notifications retain the saved text, and attachment notifications retain the filename. [Shared tests](https://github.com/wekan/weddy/blob/fa827e9e1d02107b9acd2daea31f028fa5661ef8/tests/wekan/weddy-specs/container-creation-notifications.e2e.js#L318).

- Board creation through HTML5 and REST records one activity without notifying the creator. REST member additions and removals notify board watchers once per change, name the affected member, and exclude the author. Both shared macOS WebKit tests passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/blob/a645a2766bb79802c1c798bf81c7177717bbf394/tests/wekan/weddy-specs/container-creation-notifications.e2e.js).

- Archiving a swimlane from its menu and restoring it each send one tray notification to the board watcher and exclude the author. Restoring the swimlane reopens cards archived with it and preserves separately archived cards. The shared macOS WebKit tests passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/768471a30a5f05e4cdff0c87ea87c7035d0d7724).

- Renaming a board, list or swimlane through HTML5 or REST sends one tray notification to the board watcher and excludes the author. Repeating the same title creates no duplicate. Both paths passed the shared macOS WebKit tests on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/67f12eeb2f2636bf395b0b5c5d5cc968a585330e).

- Creating lists and swimlanes through HTML5 or REST delivers one tray notification to the board watcher and excludes the author. Both paths passed the shared macOS WebKit tests on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/eb003147a66ed998689b8554563fb3bac62a6c45).

- All 56 tests in the shared live notification suite passed on Weddy in macOS WebKit, including live tray preferences and assigned-only access.

- The shared macOS WebKit regression verifies that disabling notifications for the instance suppresses live new-list tray notifications and that re-enabling notifications restores delivery on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/536669d57c3601799f4e32342aee1024605cf92d).

- A shared macOS WebKit regression verifies that assigned-only board members receive no new-list tray notifications until they have ordinary board access on Weddy and WeLite. Both apps send a live card title update to an assigned-only watcher when the card is assigned to them and suppress it for an unassigned card. Shared macOS WebKit tests cover the HTML5 and REST paths. [REST test](https://github.com/wekan/weddy/commit/9ed0c10e68e494d540072dea94892ef4fb8359bd). [Card edit test](https://github.com/wekan/weddy/commit/f49b3e941dfa6b97866d64513ce7cc47173ce0c4). [Shared test](https://github.com/wekan/weddy/commit/175367fccad19e4a69e2c1d55af529a29e8c9327).

- The shared macOS WebKit regression verifies that new-list tray notifications follow the instance default when the board and member leave their settings unset on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/9a6b9c859f989ee034627171db90ffcca544760b).

- The shared macOS WebKit regression verifies that a member’s tray setting overrides the board setting for new-list notifications in both directions on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/8206d0c962d6906d5e2a73ebee2e7092b4efa77c).

- The macOS WebKit regression verifies that Weddy suppresses new-list tray notifications while the board’s tray override is off and resumes delivery when it is on. [Shared test](https://github.com/wekan/weddy/commit/90fc0c27).

- The shared macOS WebKit regression verifies that a board watcher can mute new list tray notifications and receive them again after clearing the mute on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/09f05f733d0468f3e2ac75c2c88d37f3e1e97a2b).

- Two shared macOS WebKit tests verify that recovery refuses pending intents with an unsupported version or missing writer ID. Both apps deliver exactly once after the test corrects the intent metadata. [Shared tests](https://github.com/wekan/weddy/commit/ff8a0a38c5637492aa271b72fc1827928dd6d854).

- The shared macOS WebKit regression verifies that recovery refuses a pending intent keyed to a different activity on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6a775a0bfecd766a68e4f50dc56cbf0af077a436). [Shared test](https://github.com/wekan/weddy/commit/c524593381d8d8b9b8f1fa1d6dd2b93c69d760ef).

- The shared macOS WebKit regression verifies that recovery reports a missing source activity, leaves its intent pending, and neither recreates the source nor delivers the saved notification on Weddy and WeLite. Both apps also refuse delivery when the stored source differs from the intent snapshot. [Changed source test](https://github.com/wekan/weddy/commit/d84cfe226ba3ef64ebb084690d319f84310601e7). [Shared test](https://github.com/wekan/weddy/commit/bbef2aa558b178730aed297543a2cf53f053a6f8).

- Recovery returns database read errors when loading an activity, intent or pause control. An unavailable pause control stops delivery until it can be checked. The macOS WebKit bulk retry regression passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d2898c7ebab404d185c0202393015195b83c283f).

- The shared macOS WebKit regression verifies that a saved email plan remains pending while its recipient opts out of email. Recovery queues one job after the recipient opts back in on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/a677f8dbd2f5e04d6ffefaae3d09f6ea33e2cb30).

- The shared macOS WebKit regression verifies that activity recovery reuses an existing outbox job without replacing its subject, body, retry count or next attempt time on Weddy and WeLite. Both apps also preserve an already-sent receipt without restoring its message body or scheduling another send. [Sent receipt test](https://github.com/wekan/weddy/commit/abaf6ac4370634a8ef682ebe41c165298ca23cb5). [Shared test](https://github.com/wekan/weddy/commit/529b32b59843aee8f6993e941e5df61cd8788cb9).

- Seven shared macOS WebKit tests verify that rebuilt board email plans preserve card grouping, interval and daily schedules, timezone fallback, and quiet hours on Weddy and WeLite. Weddy also passed the saved-plan check that excludes previous-list watchers from another board. [Cross-board test](https://github.com/wekan/weddy/commit/67840036). [Scheduling tests](https://github.com/wekan/weddy/commit/36dadb25536304b6cb1da065268322043d74992e).

- Recovery can deliver a saved move notification to a watcher of the previous list when that list belongs to the activity board. Three shared watch-scope tests passed in macOS WebKit on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/2092dd7a2659b4ab20c41cf605f35c8451b9fca7). [Shared tests](https://github.com/wekan/weddy/commit/8cd721c036d599ce9d2188e6438e4f04200b61a4).

- The shared macOS WebKit regression verifies that bulk activity recovery completes eligible plans, skips paused plans, and reports the number still pending on Weddy and WeLite. The test also checks the count displayed in Weddy’s recovery report. [Display test](https://github.com/wekan/weddy/commit/82cba04c8e2d870d16395f92bd2cee1c809d77ff). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4eca927d6eef1588e65c629dd061c83b6540580f). [Shared test](https://github.com/wekan/weddy/commit/16715c189040c61b9506775e937f639a6e65a8bf).

- The shared macOS WebKit regression verifies that recovery completes an empty saved activity plan and replaces it with a compact receipt on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/32e8e786de06c7c605c04e1cec2b882d0385def9).

- The shared macOS WebKit regression verifies that recovery completes an activity without a board or saved plan and records the checksum of the empty recipient plan on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/149f2dfe83101976bbd2f0bbcbcd9e04b27952b4).

- Three shared macOS WebKit tests verify that recovery rejects saved email jobs with mismatched activity, board or card references. Weddy and WeLite leave the activity pending and queue one job after the plan is corrected. [Shared tests](https://github.com/wekan/weddy/commit/6f865680ad532d2fa2b1aa55d0e1f56ff2cf356a).

- Recovery verifies that each saved email job refers to the activity and its board and card before delivery. The macOS WebKit outbox and local SMTP tests passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8487c1f8d5166ccb9bcca104da5e6d01c4da011a).

- A macOS WebKit regression verifies that Weddy sends one recovered activity email to a local SMTP sink and removes the message body from the sent outbox record. [Test](https://github.com/wekan/weddy/commit/4d55be98034f74fcc3ea79822317b0ad4fc89574).

- The shared macOS WebKit regression verifies that recovering a saved email plan queues one compatible outbox job at exactly the planned delivery time and completes the intent on Weddy and WeLite. [Schedule test](https://github.com/wekan/weddy/commit/b53dd9b7571c1a04739a95117c0d574abad804fd). [Shared test](https://github.com/wekan/weddy/commit/24de2aeea1ec0d7b4b77beffad0252a40b377b97).

- Recovery rejects saved notification plans with unsupported versions or duplicate recipient IDs. Four shared macOS WebKit tests passed on Weddy and WeLite, including delivery after the saved plan is corrected. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/12852d3a23f54a3c2bd6067f384fef358119429b). [Shared tests](https://github.com/wekan/weddy/commit/91147568d7e84fc331c4997be212190e4cfec8b1).

- Two shared macOS WebKit tests verify that recovery rejects saved notification plans with a mismatched activity hash or dispatch user, even when the plan checksum is valid. Both apps leave the intent pending and deliver exactly once after the plan is corrected. [Shared tests](https://github.com/wekan/weddy/commit/56f2be78989efe667de4eee617caf8486b5180b9).

- Recovery verifies that a saved delivery plan matches the activity snapshot and dispatch user before delivery. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8b3f39a7deff065acacb9d052b93eb49ef8af4f3).

- Recovery keeps an activity pending when saving its delivery plan fails. If another writer already saved a plan, recovery uses that plan and checks current recipient eligibility. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/68df73696720f5ba6438d70e7930a145b6f23abf).

- The macOS WebKit recovery suite completed with 32 passed, 12 skipped. Recovery fixtures now publish activities with their intended plan state before the background worker can pick them up. [Shared tests](https://github.com/wekan/weddy/commit/184669a1332e48d2bd09266d31d58326c25b9e73).

- Recovery rechecks board, list and card watches before delivering a saved plan. Shared macOS WebKit tests verified that a board mute blocks delivery and that adding an explicit list or card watch allows the pending plan to complete on Weddy and WeLite. Changing from muted to tracking also lets recovery deliver a saved notification. [Board tracking test](https://github.com/wekan/weddy/commit/646ea58e00bf45aee96a742205b289545d746381). [Card watch test](https://github.com/wekan/weddy/commit/03c48afd909320954272848d52bc63ba9d4aed9a). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0313fedda9c0df24f6110b2a38660e09cb846101). [Shared tests](https://github.com/wekan/weddy/commit/fcf7afc81066f3708b85c4279cba42dfa739fb29).

- Recovery honors members’ per-activity mute preferences when rebuilding a notification plan and checking saved recipients. The shared macOS WebKit test verified that a watcher who muted card creation is skipped while another watcher receives the notification on Weddy and WeLite. Both apps also preserve an existing plan without sending any tray notifications while one recipient has muted card creation. After clearing the mute, retry delivers exactly once to each recipient. [Saved-plan test](https://github.com/wekan/weddy/commit/5aff663e217f730bfb022674b2c45970072da705). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5c8214826bb6e3845e3add94cb7f9a2d15a0bc17). [Shared test](https://github.com/wekan/weddy/commit/c705250ce9cc85ab1ea682fc759a5891fd441094).

- The shared macOS WebKit regression verifies that a named mention of another member preserves delivery to a commenter who explicitly watches the list. The test passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/a4e58fb95c731b9255202dcef08442e026da6f86).

- The shared macOS WebKit regression verifies that recovery includes the commenter when a valid board-member group mention selects them. Ordinary comments and malformed mentions leave the commenter excluded. A board-assignee mention includes a commenter assigned on another card in the same board, while a card-assignee mention only uses assignments on the commented card. An email-style prefix leaves the commenter excluded. Both apps ignore assignments from other boards when recovering a board-assignee mention. [Cross-board assignment test](https://github.com/wekan/weddy/commit/109429f7ebe7de57f6013aa30942e5c3a12cd093). [Assignee scope test](https://github.com/wekan/weddy/commit/c00b1a700e72bc3ba9fbf602c22d9bde0cf40949). The test passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/1030f67af9326b4b8030d6cee97fd3785aa32083).

- The shared macOS WebKit regression verifies that a saved notification plan remains pending when the card is deleted and its recipient can only read assigned cards. The retry returns an access denial and sends no notification on Weddy or WeLite. Both apps preserve the plan and deliver exactly once after the card deletion marker is cleared. [Retry test](https://github.com/wekan/weddy/commit/33d1162a39b541e8bac604a6faa58a2881d3aff1). [Shared test](https://github.com/wekan/weddy/commit/44542bfa99c72de20e48f71fc1a15e48169512ff).

- Two shared macOS WebKit tests verify that recovery suppresses assignment notifications for a muted board unless the assignee explicitly watches the card. Both passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/57f73eaca70b2ac8c9f75cb8522731c692a40f9c).

- The shared macOS WebKit regression verifies that retrying a saved tray plan delivers missing notifications without duplicating existing ones on Weddy and WeLite. Weddy also preserves the pending intent and saved plan when a tray write fails, then completes delivery after the record is repaired. The macOS WebKit test verified a retry after an earlier recipient had already received the notification. Both recipients ended up with one copy. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/e140d64ba3dbd08640631c648cb53523d1ea916f). [Tests](https://github.com/wekan/weddy/commit/9b5611962066f82f1104298982b5f494ca37cbaa). [Partial delivery test](https://github.com/wekan/weddy/commit/cf6df673bb121b5d865c0522ee1d3dd90d1c066d).

- Recovery validates the saved tray plan before sending any notifications. The shared macOS WebKit regression verified that one recipient opting out leaves the plan pending without partial delivery. After opting back in, each recipient receives one notification on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/37ce1723509aad65d93776c1a04d7f74c86d73c8). [Shared test](https://github.com/wekan/weddy/commit/f79f5b7ec2f7530df6b02d0e826c70ba21c19f22).

- Recovery leaves an activity pending while the instance has disabled activities or notifications. Four shared macOS WebKit tests passed on Weddy and WeLite. They verified that recovery preserves saved plans and resumes delivery after re-enabling either setting. [Saved-plan tests](https://github.com/wekan/weddy/commit/9e9dcd89e4dd36b141117235ab4a26de3ebf8a31). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/cbfe0383ca3e36bbf1ca7c7ea84da75c3e65f8e6). [Shared tests](https://github.com/wekan/weddy/commit/edcad09e51e1b52f84761a36587a6839bf330e8e).

- Shared macOS WebKit tests verified that recovery honors `NOTIFY_ON_ASSIGN=false` and that `BIGEVENTS_PATTERN=^moveCard$` reaches eligible tracking members for matching events while respecting muted boards. Both tests passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/98128ce63b0581fa317f7b50b0faa42d3bd98866).

- The shared macOS WebKit regression verifies that recovery completes without notifying a watcher of a card on another board. It passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/72118081b38ab51351d6ba1feafb167fb957bf63).

- Four shared macOS WebKit regressions verified that removed-card recovery uses the saved watcher and member snapshots and respects a card-member mention only when its comment belongs to the removed card and its board. All cases passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/d32ac05dd2def25e0f1bf89660679eaa1b97a762).

- Three shared macOS WebKit regressions verified recovery delivery to previous-list watchers on the activity board, exclusion of previous-list watchers from another board, and delivery to eligible previous-swimlane watchers on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/7b60c2b0b784c87b84d5e579b9a233a4a7e2e507).

- The shared macOS WebKit regression verifies that a newly rebuilt notification plan delivers to the assigned-only watcher once the assigned card’s deletion marker is cleared on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/90a777797e2bed5fd6784cbb890563f345957bdf).

- The shared macOS WebKit regression verifies that recovery delivers to an assigned-only watcher for a live assigned card and excludes that watcher for unassigned or deleted cards on Weddy and WeLite. Other eligible watchers still receive the notification. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6946b39f6de3a2fe913fccb7e8606c85b73a9c4c). [Shared test](https://github.com/wekan/weddy/commit/617dfbaaa9122c998b658a3f093b7885c6b4cf0d).

- Recovery respects assigned-only membership when rebuilding a notification plan. The shared macOS WebKit regression verified delivery for an assigned card and ordinary delivery to other watchers for board-wide activities on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/3f2fc610cc380221bd892530e153e1ee7e6f1091). [Shared test](https://github.com/wekan/weddy/commit/a2238108880928345dc5c282c61aec38681cb6c8).

- Recovery can rebuild a plan and deliver to eligible board watchers when another watcher has a disabled account. The shared regression passed on Weddy and WeLite in macOS WebKit. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a801079135c931a74278a36b233d05a949fda3bd). [Shared test](https://github.com/wekan/weddy/commit/cca9aa011f758667c16642c2f26c25edee1f2b35).

- Notification recovery preserves ordinary delivery when an activity mentions an empty card-member or assignee group. The shared macOS WebKit regression passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/7d3595997c997cd4aaa2ea93fb5e1f7b44a82de1). [Shared test](https://github.com/wekan/weddy/commit/75885d5716bf3700386415463ce00f3e0e821e0c).

- Recovery preserves mention handling for inactive board members. The shared macOS WebKit regression verifies that such a mention suppresses ordinary board-watch delivery and that the inactive member receives nothing. An unknown name leaves ordinary board-watch delivery in place. [Shared test](https://github.com/wekan/weddy/commit/c28c0237708e17d033d5140f269bc3cff08c016d). Mentioning an existing user outside the board also leaves ordinary board-watch delivery in place and sends that user nothing. Verified on both apps in macOS WebKit. [Nonmember test](https://github.com/wekan/weddy/commit/3298cf7415fc5697ef42052e40170ee536e47085).

- A shared macOS WebKit regression verifies that a regular member cannot open Admin Appearance or change the legal notice URL by submitting its form. Weddy and WeLite preserve the administrator’s saved link. [Shared test](https://github.com/wekan/weddy/commit/d311921b4e4e5a6ceb3b5a3e0d1154a7a680c873).

- Admin Appearance can save and clear the authentication legal notice URL with JavaScript disabled. The shared regression passed in macOS WebKit on both apps and verifies the resulting link on sign-in and registration. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/209d1e63154f52e4d8a31d79962ac23ed3fa8f91). [Shared test](https://github.com/wekan/weddy/commit/917e2d9b4995d804aa9a110318d0f59268239095).

- The shared macOS WebKit regression verifies changing Support visibility from public to signed-in only to disabled with JavaScript off. Both Support save tests passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/46ea58765832eb7702a817f1adceda5c6d314717).

- Administrators can save the Support page title, content and visibility in Appearance with JavaScript disabled. Both shared macOS WebKit save tests passed on Weddy and WeLite, including rejection of a regular member’s form submission. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/71ed17b530115c11f6623e74f4fff95d3efd14d4). [Shared test](https://github.com/wekan/weddy/commit/df72dc309911e6ad782a300ffac72c77ff618930).

- A shared macOS WebKit regression verifies that the configured legal notice stays visible after an unsuccessful sign-in on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/0191e382657fe576f6adb5946a9b022b4ef189b0).

- A shared macOS WebKit regression verifies that the registration form retains its configured legal notice link after an invalid submission on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/e8e6aabb7ec260af9015c0ac40b6f8957da03624).

- Registration displays the configured legal notice link alongside sign-in. The shared regression passed in macOS WebKit on both apps and verifies both pages when the setting is saved, cleared, or contains an unsupported scheme. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8e76de9910a6a83b7674301e966703b29a3ae577). [Shared test](https://github.com/wekan/weddy/commit/87364e8a3b60718ea8ad112f587bc2e26fd31d1c).

- Admin Appearance can configure a legal notice URL for the sign-in page. The shared regression passed in macOS WebKit on both apps and verifies saving the link, hiding unsupported schemes, and clearing the setting. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/41a6b349275c370a5657aaa1e20447ac7eacaf9d). [Shared test](https://github.com/wekan/weddy/commit/e06f106cd0355649fdafbfeea5025831e1514172).

- Card details round fractional personal widths and apply the supported bounds when reading existing preferences. All three shared width tests passed in macOS WebKit on both apps, including verifying that opening cards preserves the stored values. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1cdd90d158428f48b22927de3683ef2e4b2057bb). [Shared test](https://github.com/wekan/weddy/commit/c9164252ba3414468d1c073b10c76512271223f4).

- A shared macOS WebKit regression verifies that cancelling a card details resize restores the previous visible width and preserves the saved preference on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/e626e94438ef41573b70ed35f04b6c9b2634209c).

- Card details retain the saved personal width when resize controls are used on screens too narrow for the minimum width. The shared macOS WebKit regression passed on both apps at a 280-pixel viewport. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/55d9845a791cd3691c673aa0b2f76636932e0a5b). [Shared test](https://github.com/wekan/weddy/commit/f2e01b2ea3c6d9692f42943bba65540fcc5f4ea1).

- A shared macOS WebKit regression verifies that the right arrow widens card details and the left arrow narrows them in the Arabic interface. The personal width is saved on both Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/31863dd90b21ee1407f9b17206008f816f9039d5).

- A shared macOS WebKit regression verifies that a member’s saved card details width leaves another member on the site default, even on the same board. The administrator and personal width tests passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/a07b13eae23ed9545f3b9316f2f54991f9343287).

- A shared macOS WebKit regression verifies that a saved personal card width fits a narrow viewport and returns to the saved width when the viewport widens on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/b1747cd81dcd01bcb6e0d0f8abf40af1aa27bc47).

- The focused card details resize control responds to the left and right arrow keys and saves the personal width. The shared macOS WebKit test passed on both apps and verifies the keyboard edit and reset. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/db22da471b23ceb853446e621820734297bb401c). [Shared test](https://github.com/wekan/weddy/commit/95e828e709c236c2907443a02763b9248669d7dd).

- Signed-in users can resize card details and carry that width to other cards. Reset width returns to the site default. The shared drag, persistence and reset test passed in macOS WebKit on both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d34c261ef64438692f38cd1f5a0eb826848771ee). [Shared test](https://github.com/wekan/weddy/commit/2ea05b7a6ffcb7d96cf398ee0e2a110af4452d9c).

- Site administrators can set or clear the default card details width in Appearance. The shared macOS WebKit test passed on both apps and measured a 780-pixel panel at 65 percent of a 1,200-pixel viewport. It also verified validation and administrator permissions. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4d638af51ec4fa90357cc3dadceb5be08acf0fc8). [Shared test](https://github.com/wekan/weddy/commit/e568644f7ba4b1ca7c426f94b2729e23f723d4ce).

- A shared macOS WebKit regression verifies that a British English viewer sees the regional comment hint when configured and falls back to the base English hint once the regional hint is cleared. [Shared test](https://github.com/wekan/weddy/commit/4c2738b3f764568542dfc77d25b66724ffb9618f).

- Admin Appearance can select and edit localized comment hints with JavaScript disabled. The shared regression passed in macOS WebKit on Weddy and WeLite, including loading existing Finnish text and preserving the default hint when saving. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/e83bbc041d0d725e0f1f82a85d80b2de22b1fc79). [Shared test](https://github.com/wekan/weddy/commit/c73647231fc300450386de4f30ccec333c143330).

- A shared macOS WebKit regression verifies that comment hint saves reject unknown languages, multiline text and values over 300 UTF-16 code units. Saving and clearing Finnish text preserves the default hint on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/9ac2f4cd0a5c5f49e29995a34184b165e530bab8).

- Admin Appearance keeps the selected comment hint language after saving or clearing its text. Both shared comment hint tests passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f5078db7c5816dcab81ad5d8998e912ebca1525a). [Shared tests](https://github.com/wekan/weddy/commit/46a8179fd4993f41d9930401384c604dfc2fdb89).

- Site administrators can save and clear localized comment editor hints in Admin Appearance. Both shared WebKit tests passed on Weddy and WeLite, including authorization and plain-text rendering. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5349a79501a9c29119453ec922a9d14aa83272db). [Shared tests](https://github.com/wekan/weddy/commit/9fdd8caa3b296d84fba22502af1c312cb383cad6).

- Card comment editors display configured hints as plain text in the viewer’s language and associate the hint with the comment field. The shared regression passed in macOS WebKit on both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f4288b41a21fcdfdbd86f00c9c987d89b7bc4ab3). [Shared test](https://github.com/wekan/weddy/commit/a537660ec9a480772040d8fd7a4e91e7609a0bd4).

- A shared macOS WebKit regression verifies that restoring a Scrum event from its creation row restores the event type, schedule, timebox and follow-up cards and records one restoration row on both apps. [Shared test](https://github.com/wekan/weddy/commit/6313543a79d2912e8458e67f230c6e8793116d60).

- Scrum History reports the number of follow-up cards added or removed on simple edits as well as replacements. The regression passed in macOS WebKit on both apps and verifies the first addition and its removal after undo. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c3d2d8a04f2c84452b3291892ecba7a839b0325f). [Shared test](https://github.com/wekan/weddy/commit/a041601848ea07c588ecd70cea23f08a480ce028).

- Scrum History reports additions and removals when an event edit replaces follow-up cards and changes the total at the same time. The shared regression passed in macOS WebKit on both apps and verifies the counts after the edit and undo. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/dcb264590a32e04d976740162861f822783f3d03). [Shared test](https://github.com/wekan/weddy/commit/0664cfaecc22dfd42270aa8fa5a85914995c4566).

- Scrum History reports how many event follow-up cards were added and removed when the total stays the same. The same-count replacement regression passed in macOS WebKit on both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/e4e4ce0d38e55c3f1da08df6ed3d559e47510c90). [Shared test](https://github.com/wekan/weddy/commit/d073414b48c8d9012b50e064c4e8ed88db7437a4).

- Scrum History shows the follow-up card count for events. The shared regression passed in macOS WebKit on both apps and verifies the count after adding a follow-up card and undoing the edit. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0d76c6ad5c77ac890fbdc01b426f1fd4e1ff92bd). [Shared test](https://github.com/wekan/weddy/commit/385fe48cd90c43e652deb86dce4ed4afbe84dc9f).

- Scrum History shows when a sprint was started, closed or cancelled. Shared macOS WebKit tests on both apps verify those timestamps and their removal after undoing a close or cancellation. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/3a03b7dec54326ae7777604052f83701dfe9bd10). [Shared test](https://github.com/wekan/weddy/commit/b8f06bf432c0d1621699abd82ab17a2d5d6a550b).

- Shared macOS WebKit coverage verifies that Scrum History shows both event types when a named event changes from Sprint Review to Sprint Planning and shows the reverse transition after undo. [Shared test](https://github.com/wekan/weddy/commit/386d32c36404825aed363427df33902baaff0ce2).

- Scrum History shows the previous and new sprint capacity and estimate unit. The shared regression verifies changing 0 points to 12.5 hours and reversing the edit. All six shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/2f0b62eff8f98fa0c482cb63432b36145b1412de). [Shared test](https://github.com/wekan/weddy/commit/16990e1518e1bca1628112dbf96ec3b11f31f00c).

- Scrum History shows planned sprint and release dates and the release timestamp. The shared regression verifies setting sprint dates, undoing the edit and displaying the release timestamp. All six shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/46d85eee291c3e0a192ca289c8e1f33daeec213e). [Shared test](https://github.com/wekan/weddy/commit/4bc023a2df09e4a7832cb4f25b7087d0862eb7e5).

- Scrum History shows the previous and new event times after rescheduling using the existing History date format. The shared regression verifies rescheduling and undo. All six shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5a5aaf3c0ad9e42e913cc13663e8bbc04a3252ca). [Shared test](https://github.com/wekan/weddy/commit/964960d1a3d67f39eb90c324bfb71fca04b0cdca).

- Scrum History includes event timeboxes and shows the previous and new durations. The shared regression verifies changing a zero-minute timebox to 25 minutes and undoing the edit. All six shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/558af91b483bda8b071d64448906239de5c3ab8f). [Shared test](https://github.com/wekan/weddy/commit/71379acbd46a0bf7828558dda2bde20962b503e3).

- Scrum History shows why a sprint was cancelled and records the reason being cleared when the cancellation is undone. All five shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/393763b2d094ec239cfc1665f734a0778ee24ce1). [Shared test](https://github.com/wekan/weddy/commit/b166806dce2d89374d4d2b17b40e06d1489b8c9d).

- Scrum History includes planning goals and shows the previous and new text when a goal changes. The shared regression verifies editing a sprint goal and undoing the edit. Four shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/bd29ea8f8190a0d3a929bb6101e9389e79f07130). [Shared test](https://github.com/wekan/weddy/commit/a00dffb4b95a7b59696dc3e722c52758600221d8).

- Scrum History includes release and event notes and shows both values when notes change. The shared regression verifies adding release notes and clearing them through undo. Four shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/acca26de042f14fee5fc0a4116feae17012841d4). [Shared test](https://github.com/wekan/weddy/commit/e5b56664d892dd5165b6b85ae6f0950d470210b4).

- Scrum History shows the previous and new names for renamed planning records. The shared regression verifies a release rename and the reverse transition after undo. Four shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/973f9eace3f57da2d3e7ee267b7d13540e7b4448). [Shared test](https://github.com/wekan/weddy/commit/4e9814ae6cc64ee2618c51e56adcbf26458988ae).

- Scrum History shows the previous and new translated status on planning records when the status changes. The shared test verifies Planned → Released and the reverse transition after undo. Four shared Scrum History cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/038f7638e62be29edc5b6ab104371ac16ad60439). [Shared test](https://github.com/wekan/weddy/commit/bd65c23d7e9e4a733483c106fcca41eb8dd669f6).

- Scrum History uses translated sprint and release status labels. Four shared Scrum History cases passed in macOS WebKit on each app, including the planned sprint and released version labels. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/65c03fc9cbb9fd1cf66de6d3c5826669e45997f5). [Shared test](https://github.com/wekan/weddy/commit/a79580620f72409ab2bd757d70d8a365b0c07b10).

- Scrum History includes the translated event type alongside a custom event name, including on removal rows. It shows the label once when the event name matches it. Three shared cases passed in macOS WebKit on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/24a4dae46935cd7b9452eee7fcb9124eaccbea9e). [Shared test](https://github.com/wekan/weddy/commit/6799cc3a53f9c506e808c4983073c8e3b4e7078d).

- Scrum History uses the translated event type for unnamed events, including the removal row created by undo. The shared regression passed in macOS WebKit on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a9bbf9642757cf7268eb2a112985f5e5ce40a639). [Shared test](https://github.com/wekan/weddy/commit/aed79f9b8e20fd8a2b189db2cde053ef6a835c4e).

- Scrum History retains the release name on the removal row after undo and after redo restores the release. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/d439d50fca3362fa912929329a10ef95d5594e2f).

- Plane imports preserve the Scrum selection through the member mapping step. The shared WebKit test passed on Weddy and WeLite with Scrum cleared and the original Cycle field retained. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/c2349e91228d96df371d272b8b55fcfcd2d689f2). [Shared test](https://github.com/wekan/weddy/commit/87a315eb69a957af1bc0daceffd6673168d568e5).

- Plane imports assign an issue with one distinct cycle to a Scrum sprint when Scrum is selected. Issues with several cycles retain the full Cycle field. Three Plane import tests passed in macOS WebKit on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/47ff56bd0033eebc017f082924a513fa2befacef). [Tests](https://github.com/wekan/weddy/commit/bf73b8d5f672a4ddb3accc578948216077c67575). The ZIP test verifies that JSON and CSV projects in the same archive share one sprint for the same cycle name. [ZIP test](https://github.com/wekan/weddy/commit/40fa53ca4fce3222b39aa7dc5290fe46f0408d16). Shared WebKit tests verify that plain names and named cycle objects resolve to the same sprint and invalid entries are skipped. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/8d6e18cc02529a94d5065dc708ad402f2f21e17f). [Shared test](https://github.com/wekan/weddy/commit/bed0a0cf9294bc28f99555efc251b28d9197c65d).

- Trello JSON and ZIP import can omit Scrum planning while preserving ordinary card notes. Both shared WebKit tests passed on Weddy and WeLite with Scrum selected and cleared. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/85287a8744f4342b7e17054fa0042c5d4189f818). [Tests](https://github.com/wekan/weddy/commit/efa2e9834522628f1425231fda2fc30dc13e156c).

- Trello JSON and ZIP reimport restores sprint assignments and release order while preserving ordinary card notes. Both shared WebKit round-trip tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/26830d3f100fcfbcdc5c3a7b5d9e0883a619e0d1). [Tests](https://github.com/wekan/weddy/commit/cd667586f3f00e2146326ac0d2a95b3cbe7e1ccb).

- Trello JSON and ZIP exports include sprint names and ordered release names in card notes when Scrum is selected. Four WebKit tests passed on Weddy and WeLite, covering field selection and omission of cancelled releases. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/595d2e6b147778feae5a5fcb268cca671a4c2420). [Tests](https://github.com/wekan/weddy/commit/f10c26022523c8c5e108021661c7f4c18f2d91dd).

- GitHub, Gitea and Forgejo issue JSON preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Six selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/dc09d986e61044da545162b0a5d4ad58516ccd5a). [Tests](https://github.com/wekan/weddy/commit/da102c5a2f28feb74f07571cfe7b05a8cc8c0aea).

- Vikunja ZIP preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d977f6f7d1f578e35d1d921803d92d894db94a33). [Tests](https://github.com/wekan/weddy/commit/7a2a043e82e5b1899c44a5c1da731f4cd78e0a84).

- Nextcloud Deck JSON preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Three selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/e615db109aba61e537be05360efdd384cb73d8a4). [Tests](https://github.com/wekan/weddy/commit/7111aa69fcd0dbb48bb9b0a2f953d2b84a4549de).

- Kanboard JSON preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ff6546d4780f0d6d5ae6d7dc3605df64797b0c70). [Tests](https://github.com/wekan/weddy/commit/1015f1933b3abc903ac05f217a9f03f1a6c3316f).

- Tasks.org JSON preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Three selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f3872c7b4a3602b4ceac72f9f6594fa2bbcea596). [Tests](https://github.com/wekan/weddy/commit/e0b792428983dbbfd15ad0341f272ce20670fae1).

- Super Productivity JSON preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Three selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/df5c6c677ba754ede657ba1829a5f0199404cbca). [Tests](https://github.com/wekan/weddy/commit/a86e29ed8ac281e4ad010899331243123340a34d).

- Zenkit JSON preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b23c8eb577080a765e4395fcc7b7998c04aad2f9). [Tests](https://github.com/wekan/weddy/commit/74b7b88ee0ecf1afba89512b115e4af631cdb7f8).

- Focalboard JSONL preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Three selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/21e768c6f8f4ffe895ad05c893a3419aa9367b57). [Tests](https://github.com/wekan/weddy/commit/d383b8d6975e6dd7912314de079a1f64f6506ecc).

- Notion CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/62a4e7f24c2d9aefcb655ee3126244997e6759b4). [Tests](https://github.com/wekan/weddy/commit/3264f25e5205830d9ab4b9847ee1ce85f819881c).

- TickTick CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Three selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8699ab77cc9e383c128268031609f808b836a71c). [Tests](https://github.com/wekan/weddy/commit/dbef9c28eeac147223a8a671e89e9b4cdda22ae0).

- ClickUp CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/12fbf278237fea3aff93a1a49df317ec5bb1e4d5). [Tests](https://github.com/wekan/weddy/commit/69712091a031bb9b70280500cac295b4cff18cbf).

- Redmine CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d1492eca35d2ce141920165dc23ccf091109ed52). [Tests](https://github.com/wekan/weddy/commit/4eb04ecc5c34535b149e2d853da44c00add692e3).

- Quire CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/24cb8840d0d1823bd696962d2b780b86f58a9c8e). [Tests](https://github.com/wekan/weddy/commit/38fc1c9c8267d135d16a4c793c368d0a7a763b0b).

- MeisterTask CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/2f1251ed8be7d809bb80991cd8e84b0ffa0342c3). [Tests](https://github.com/wekan/weddy/commit/115b26c312c58bfebf4645f50525a268afeabbe3).

- Todoist CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ee548915edcfe3ca92a5523365285a0d9af12aca). [Tests](https://github.com/wekan/weddy/commit/9c935fca1c84017ae1e965be8b279e898bb1eb06).

- Azure DevOps CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/efb887f20b47e0afb9dad2fad030aa23d74e2646). [Tests](https://github.com/wekan/weddy/commit/b6abbd8007ea003a86747de8dfdada8df6dd45b5).

- Microsoft Lists CSV preserves sprint assignments, release order, and ordinary card notes through export and reimport. The import form can omit Scrum. Both selected WebKit tests passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/14bf062931d22d774de335efb87e1dbaed53e3f6). [Tests](https://github.com/wekan/weddy/commit/a3a3d2c9fca96283968b52263760ae6fea0c6c52).

- Workbook imports recognize Scrum markers with CRLF line endings and preserve the line breaks between ordinary notes. All five shared macOS WebKit round-trip tests passed on Weddy and WeLite. [Test](https://github.com/wekan/weddy/commit/691a89f6). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f1a7f64d).

- monday.com, Teamwork.com, Businessmap, Microsoft Planner and Wrike workbook imports restore sprint assignments and ordered release assignments while preserving ordinary card notes. The import form can omit Scrum. All five shared macOS WebKit round-trip tests passed on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/afbab68c6ad1ac321676bb5343b3581a9c6c557a). [Tests](https://github.com/wekan/weddy/commit/b26e72dacd9a4ef8b68b16396dd4f7962000dedf).

- monday.com, Teamwork.com, Businessmap, Microsoft Planner and Wrike workbook exports include sprint names and ordered release names in card descriptions when Scrum is selected. Ten macOS WebKit tests passed on each app and verified independent field selection and omission of cancelled releases. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9dadb940ac9e2e5b3926f3966db2a5efb482adf1). [Tests](https://github.com/wekan/weddy/commit/cc2584598b17e381b4e6f50e6cbc2476420c0a9d).

- Taskwarrior exports and imports preserve planned Scrum assignments, release order, and ordinary card notes. The import form can omit Scrum. Five macOS WebKit tests passed on each app, including a release-only import that enabled Scrum without creating a sprint. [Release-only test](https://github.com/wekan/weddy/commit/0cf465e3f4244eebb37d12fa217fba1251865ee0). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ccf9cb861cf8be06f68960d69cde09e0050830a7). [Tests](https://github.com/wekan/weddy/commit/392fc22312755ab967335aa6134246a38c40a246).

- Kanri exports and imports preserve planned Scrum assignments, release order, and ordinary card notes. The import form can omit Scrum. Seven selected macOS WebKit tests passed on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/902b49e669832ae19c3565ad8ae6bf69b14fe36b). [Tests](https://github.com/wekan/weddy/commit/e625480a5504e070a9e5a74583d75e9ea78dc9c3).

- Nullboard exports and imports preserve planned Scrum assignments, release order, and ordinary card notes. The import form can omit Scrum. Six selected macOS WebKit tests passed on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/de31b0fd962dce562c5ee7a22d3ac4f160141a97). [Tests](https://github.com/wekan/weddy/commit/d9e4c247d639423b50415139ed634bae781c8c9d).

- Leo outline exports and imports preserve planned Scrum assignments, release order, and ordinary card notes. The import form can omit Scrum. Seven selected macOS WebKit tests passed on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/79438b85709104f28f83aeb830a1a187a58b398d). [Tests](https://github.com/wekan/weddy/commit/849ac777063ce0b8a8c9d2698b3f3c2b6a619057).

- OPML exports and imports preserve planned Scrum assignments, release order, and ordinary card notes. The import form can omit Scrum. Six selected macOS WebKit tests passed on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/60b47a68d2cc98b7aa20f340a182e560fd30fc44). [Tests](https://github.com/wekan/weddy/commit/541f1b9311636503153cdcea5855ea2554cce7ea).

- Org mode exports mark sprint and release assignments so that importing the board restores them in order and preserves ordinary card notes. The import form can omit Scrum. Ten selected macOS WebKit tests passed on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c281ee5406759a58e040d404165c294149d10276). [Tests](https://github.com/wekan/weddy/commit/5187ce97ac9f10a502625d306e5b1f99982ebc06).

- Obsidian Kanban exports mark sprint and release assignments so that importing the board restores them in order and preserves ordinary card notes. The import form can omit Scrum. Six selected macOS WebKit tests passed on each app. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4d53ab76494ae3ad62557c3c57d577011449c8e9). [Tests](https://github.com/wekan/weddy/commit/16010c97ad61e270c3539d4124be3db0007cac58).

- Markdown exports preserve repeated spaces in sprint and release names. The shared macOS WebKit round-trip regression passed on Weddy and WeLite. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/88cdd7422087f23dffef9e2e535d19afd89ecbca). [Test](https://github.com/wekan/weddy/commit/737faf6c986773f6e73f1da0a16c8a2e020892ae).

- The shared macOS WebKit test passed on both apps for exporting a Markdown board and importing the downloaded file into a fresh board. It verified that ordinary card notes, a shared sprint and the order of multiple release assignments survive the round trip. [Test](https://github.com/wekan/weddy/commit/d0b89006d2a900302028dad219cc56d19c4a06e1).

- The Markdown import form lets users omit Scrum assignments. The shared macOS WebKit tests passed on both apps and verified that deselecting Scrum preserves ordinary notes while omitting sprint and release records. Leaving Scrum selected restores the marked assignments. [Tests](https://github.com/wekan/weddy/commit/db901fbd338dc1554c58e410226ee604629e063e). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/cde3bc97e318f02c195f0a3320db41e43ab43ac2).

- Markdown exports mark sprint and release notes so that Markdown imports can restore planned Scrum assignments while preserving ordinary card notes. Three shared macOS WebKit tests passed on each app for export selection, release order, and import of marked assignments. [Tests](https://github.com/wekan/weddy/commit/19aacd43d16c39108db886f8b07b9e17dfd8da76). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/efebf66e0ec463316da5092ad93b3e2a3584ffa5).

- Markdown exports include release names in card notes in assignment order when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled releases, and sprint placement in the Markdown, Org mode and Obsidian exports. [Tests](https://github.com/wekan/weddy/commit/c5282c05952434ff1d2ce0b49a332e1f63270a6f). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a23525c15a090ebbce0b27ebe80c97d9febc4961).

- The shared macOS WebKit tests verified that both the todo.txt form and the importBoard method can omit Scrum records while preserving task titles and due dates. [Tests](https://github.com/wekan/weddy/commit/d051b45d1596584b423d4cc58de380ced8eed7b1).

- The todo.txt import form lets users omit Scrum assignments. The shared macOS WebKit tests passed on both apps and verified that deselecting Scrum preserves the task and due date while omitting sprint and release assignments and their records. [Tests](https://github.com/wekan/weddy/commit/c11b3e20b60d508f7153193350125ab0dd674171). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/275ada586dc600c9bd1fc67a23842c7db4ba2cff).

- The shared macOS WebKit todo.txt test passed on both apps and verified that deselecting Scrum removes sprint and release tokens, and that cancelled releases and releases from other boards are omitted without changing the order of eligible releases. [Test](https://github.com/wekan/weddy/commit/4ce1fb467f1b83d0f82586553acef97040970a4a).

- todo.txt imports and exports preserve multiple release assignments in order using repeated `release:<name>` tokens. The shared macOS WebKit round-trip test passed on both apps and verified that repeated names are deduplicated and the first release remains primary. [Test](https://github.com/wekan/weddy/commit/16f8bbbdeaa9353ed7d29392b21fc06d2957cfdc). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/43e04254a04ca325cb24d4ed61ce9743388fb5bf).

- todo.txt imports and exports preserve the primary release assignment using a `release:<name>` token. The shared macOS WebKit round-trip test passed on both apps and verified that cards share one imported planned release and can retain independent sprint assignments. [Test](https://github.com/wekan/weddy/commit/3e26e9677d5350a5aa941d55d09f15fe9dcdd976). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/fa53c825be35feb7bcbe96bbd5ba0f2724760f41).

- todo.txt sprint assignments preserve literal underscores, colons and percent signs. The shared macOS WebKit round-trip test passed on both apps and distinguished sprint names with spaces from names with literal underscores. [Test](https://github.com/wekan/weddy/commit/f68d9ef410a08c93f3a7426151d948a918a91ca6). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a668725e1d27d322eb776f8a09eaf1a0afe6eb2a).

- todo.txt imports create planned Scrum sprints from `sprint:<name>` tokens. A shared macOS WebKit test passed on both apps, verifying that open and completed tasks share one sprint, keep their titles and dates, and export the sprint token again. [Test](https://github.com/wekan/weddy/commit/3f028c599835c706130b7e9f242bce0a1bbb0539). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8476425b4d3e08c8df03645806484ce17a57948b).

- todo.txt exports include assigned sprint names as `sprint:<name>` tokens when Scrum is selected. Three macOS WebKit tests passed on each app for sprint selection, omission of cancelled and other-board sprints, and existing priority, date and list syntax. [Tests](https://github.com/wekan/weddy/commit/7a0458b1444491019243bb220b74a2c6e417adce). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4c8a0e2d0af20aa39c613de3e155303ddcea2035).

- Notion CSV exports include assigned sprint names in descriptions when Scrum is selected. Three shared macOS WebKit tests passed on each app for independent field selection, omission of cancelled and other-board sprints, and existing Notion CSV and ZIP imports. [Tests](https://github.com/wekan/weddy/commit/2a56a8aa34165afc4d51c91a21d63cf30db61064). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0cc8086bf8f56ec1b47a290af2c305907588958a).

- Vikunja ZIP exports include assigned sprint names in task descriptions when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and existing custom field export. [Tests](https://github.com/wekan/weddy/commit/2135ace3c27d4a0e3d1b09ea6bf00d24a88ce1ea). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5deb9251708bda287076c57ed3a8bfaa0cf10d78).

- monday.com, Teamwork, Businessmap, Microsoft Planner and Wrike workbooks include assigned sprint names in description cells when Scrum is selected. Five shared macOS WebKit tests passed on each app for independent field selection and omission of cancelled and other-board sprints. [Tests](https://github.com/wekan/weddy/commit/9af3459063ee880f947463b7e42ae480f9af01dd). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/66a7f83ba8b3c31b00d2c8ddf54386d3a4816e61).

- Tasks.org and Super Productivity exports include assigned sprint names in task notes when Scrum is selected. Four shared macOS WebKit tests passed on each app for independent field selection, omission of cancelled and other-board sprints, and the existing backup workflows. [Tests](https://github.com/wekan/weddy/commit/6d26413b3e47a35409832684eae678a37f3a6e5b). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0e492647dab63718a2df55345f2504a7136fc1ed).

- Obsidian Kanban exports include assigned sprint names in card notes when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and the existing import and export workflow. [Tests](https://github.com/wekan/weddy/commit/1183703c0cca8ee45ce4e9af3025cb2254105865). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/aa4536f1c983f62c7a7eb1a33868f6c157e477c6).

- Microsoft Lists and Azure DevOps CSV exports include assigned sprint names in descriptions when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection and omission of cancelled and other-board sprints. [Tests](https://github.com/wekan/weddy/commit/7654e75e2410f9f0a8cab4ced930ea8a8a7eecd8). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/fdef132859ec9394e97e3d3b0ad85d54b9858eac).

- Redmine CSV exports include assigned sprint names in issue descriptions when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and the existing import and export workflow. [Tests](https://github.com/wekan/weddy/commit/9c127819dbe16a2a5dbc9fd9e852a963e53fe1c3). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c2f15c95be0c030dc776b8cc630fd08c361e27ab).

- Quire CSV exports include assigned sprint names in task descriptions when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and the existing import and export workflow. [Tests](https://github.com/wekan/weddy/commit/351ec8f2a74c49b87775ded2815c5bafb432220f). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/020c336fbee90f793c2f087362166c7c4f856fd3).

- ClickUp CSV exports include assigned sprint names in Task Content when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and the existing import and export workflow. [Tests](https://github.com/wekan/weddy/commit/24291a0fee3886bda2a1be84fd20ff2db7fd0e3b). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ac58243e6a78cc1f5c6438ba3c6dfc847496b39c).

- Focalboard exports include assigned sprint names in card text blocks when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and the existing import and export workflow. [Tests](https://github.com/wekan/weddy/commit/5441858cc866777630d18095c4c6296852fef1a5). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ac20826d9a88fabbb57258d375496a6309904def).

- Org mode exports include assigned sprint names in card notes when Scrum is selected. Three shared macOS WebKit tests passed on each app for independent field selection, omission of cancelled and other-board sprints, and existing planning and custom field behavior. [Tests](https://github.com/wekan/weddy/commit/80b7b5a0276eca4d6c43478e1e22fece99c2589d). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0f0a010c9fc95141a0f793b9d9771740cbb492f2).

- Taskwarrior JSON exports include assigned sprint names in the WeKan description field when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and the existing Taskwarrior import workflow. [Tests](https://github.com/wekan/weddy/commit/88e4c877d801627ddda9b6cb37788ee4145bc754). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/39af7b07fdb41dc04c58b5777e0da4683cb92a92).

- TickTick CSV exports include assigned sprint names in task content when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and the existing TickTick backup workflow. [Tests](https://github.com/wekan/weddy/commit/2db2407f85cebac5c5c0e3c4e4ed826fa9845a2b). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/cfae9d4b371b2531c11594927c275bc8abfeb463).

- MBOX and ENEX exports include assigned sprint names in message and note bodies when Scrum is selected. Shared macOS WebKit tests passed on both apps, verifying independent field selection and excluding cancelled and other-board sprints. [Tests](https://github.com/wekan/weddy/commit/af043bacf172743c22139cabcf76b712fe295081). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/262b64ae670181f7966bfcae3e248dd624c8257c).

- Kanri and Nullboard exports include assigned sprint names in card descriptions or notes when Scrum is selected. Four shared macOS WebKit cases passed on each app, covering independent field selection, omission of cancelled and other-board sprints, and existing card and list data. [Tests](https://github.com/wekan/weddy/commit/3992abd7b939bded8ea91abada7cc1435df05989). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b6727484c14612c095910693b2f6b4b36c0e2e2d).

- Todoist and MeisterTask CSV exports include assigned sprint names in task descriptions or notes when Scrum is selected. Four shared macOS WebKit cases passed on each app, covering independent field selection, omission of cancelled and other-board sprints, and existing CSV round trips. [Tests](https://github.com/wekan/weddy/commit/df5f8fc93445eb0e8a8f15bddab38564889a880e). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/22d1d26b9dc9fa1a139490afaa43fad9ab4cae0d).

- OPML and Leo exports include assigned sprint names in card notes when Scrum is selected. Four shared macOS WebKit cases passed on each app, covering independent field selection, omission of cancelled and other-board sprints, and existing outline metadata. [Tests](https://github.com/wekan/weddy/commit/7580759bd64cdb4273de841764ce9f81704035b6). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5d3737774819f52c77db66e2584b51e27fe8aabe).

- Markdown exports include the assigned sprint name in card notes when Scrum is selected. Shared macOS WebKit tests passed on both apps for independent field selection, omission of cancelled and other-board sprints, and existing Markdown task details. [Tests](https://github.com/wekan/weddy/commit/3a8fbe5cb6d91cf722a3c2f11a98d856a214a022). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/7122f9cc9f8496283421dc8cf7bffd33a58f33d9).

- GitHub, Gitea and Forgejo issue exports preserve the assigned sprint name in the issue body when Scrum is selected. Shared macOS WebKit tests passed on both apps for these formats and GitLab's native iteration and milestone export. [Tests](https://github.com/wekan/weddy/commit/41527fd5ebe66c7a536649d03c3fec0df9789efc). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8041156b7de1c28f80c47d4b11a80bf91dba197d).

- Trello ZIP exports preserve the assigned sprint name in card descriptions inside `board.json` when Scrum is selected. Shared macOS WebKit tests passed for Trello JSON and ZIP on both apps, verifying independent field selection and excluding cancelled sprints and sprints from other boards. [Tests](https://github.com/wekan/weddy/commit/ac99c3b50992ed7c1c6a4c1a7733077e8f901c2d). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ca1d8131ab179d45b5e45fe32a34169c8b1dad16).

- Trello JSON preserves the assigned sprint name in card descriptions when Scrum is selected. Shared macOS WebKit tests passed for Trello, Zenkit, Kanboard and Deck on both apps, verifying independent field selection and excluding cancelled sprints and sprints from other boards. [Tests](https://github.com/wekan/weddy/commit/687ce2881d2b1fa78dd6fc3f7dacdc21766d5797). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/58a0c6f9d4735cb47c60bcb0ed7463d26febc208).

- Zenkit JSON preserves the assigned sprint name when Scrum is selected. Shared macOS WebKit tests passed for Zenkit, Kanboard and Deck on both apps, verifying independent field selection and excluding cancelled sprints and sprints from other boards. [Tests](https://github.com/wekan/weddy/commit/5f43148318b880fe2b69a879b0bf669be0dbc217). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/acd3392c0be4f8eda3895893cd46f4ffa031930b).

- Kanboard JSON preserves the assigned sprint name in task descriptions when Scrum is selected. Shared macOS WebKit tests passed for Kanboard and Deck on both apps, verifying independent field selection and excluding cancelled sprints and sprints from other boards. [Tests](https://github.com/wekan/weddy/commit/8df2b274e83d01f042d488d275b7fea2c7d07882). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c8383312dff9fe16d2f0d0e7f32e01ec14c08fd9).

- Nextcloud Deck JSON preserves the assigned sprint name in card descriptions when Scrum is selected. The shared macOS WebKit test passed on Weddy and WeLite. It verified that the description and sprint can be selected independently and that cancelled sprints are omitted. The shared test also verified that cards referring to another board’s sprint omit that sprint name. [Scope test](https://github.com/wekan/weddy/commit/ff5ef3f5cd7cad9e92f57f2b23abdbccb81d9b84). [Test](https://github.com/wekan/weddy/commit/abadc2402ad7466dfd75ba986c1d800a1ad79b89). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b5c1fedbaefd827b9793e0e9cac2206f4656579c).

- The Go notification test verified that a comment from another board leaves ordinary watcher delivery intact even when the comment carries the activity card ID. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/852aafe608d965890aefae2d1b412a4b0998f8bd).

- Activity notification parsing recognizes mentions immediately after quoted mentions. Go tests covered adjacent mentions, malformed quotes and email addresses. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0ab4d624adf9cfaf300d18eebed946c90213babc).

- Notification planning retains the author when a board mention selects them and their watch settings allow delivery. The Go notification suite verified this alongside ordinary author suppression. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8dbfafc68397618b2b868b37a292a5725577d2d0).

- Card-move notification planning includes eligible watchers of the previous swimlane. Go tests verified delivery to a tracking member for a same-board swimlane and exclusion for a swimlane on another board. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4f05d1419573ea8211d94d3f31893f4d21f7d7f3).

- Activity notification selection honors `BIGEVENTS_PATTERN` while applying board membership and watch settings. Go tests verified a match, a nonmatch, an invalid pattern and an unset pattern. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/e7b43b442588bf3c14359748194ad9f2505889f7).

- Direct assignment notifications use the assignee when the activity also supplies a separate member ID. The Go notification suite verified that ordinary tracking still reaches both eligible recipients when there is no mention. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ce41ff78cd72d58e3f2800d9f978f2537bf153ae).

- A focused Go test verified that a direct assignment respects a muted board and that an explicit card watch still delivers the notification, matching the corresponding WeLite Recovery browser cases. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/39bb802f4e3cd898403eef9162e762ee2ba0bcdf).

- Activity notification planning reads mentions only from comments on the activity’s board and card. A focused Go test verified that a mention on another card leaves ordinary board-watch delivery intact. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/b3a44d81b20104f985e6617b26b0dfc5a40abf47). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ac0d1efaa4514d209327df5359c84a06d2223d66).

- Activity notification planning uses list and card watchers from the activity’s board and honors the assignment notification opt-out. A focused Go test verified the direct assignment recipient with the setting enabled and disabled. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/2df1eb214ac9a88fd20f479cdedfabb0a2149612). Go tests verified that both live-card and previous-list watchers are selected only from the activity board. [Watcher tests](https://github.com/wekan/caddy-wekan-plugin/commit/66ef6245d657ec5db405c035756f30a84525aa10). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6b0458d5caada2703ae8d240fc3e1160c422c950).

- The shared macOS WebKit SMTP test passed on both apps. It verified that pause holds new mail, resume delivers it, repeated cancellation preserves later jobs, and a busy control can be retried after the delivery lease clears. [Shared test](https://github.com/wekan/weddy/commit/d6db0dc85972da4b6aa15955343d08629fc3bb6b).

- The shared macOS WebKit test passed on both apps. It verified that Email Recovery groups and paginates recipient jobs, includes paused recipients with empty queues, exports aggregate counts, and denies access to non-admins. [Shared test](https://github.com/wekan/weddy/commit/0c729939873f1023826a993aef0cf2e286bdc190).

- Two shared board-loading tests passed on Weddy and WeLite in macOS WebKit without retries. They verify that the board loads within ten seconds and renders all three seeded lists.

- Board Table respects the board’s card dragging setting. The shared macOS WebKit test passed on both apps and verified that turning off dragging leaves the Move form available. [Shared test](https://github.com/wekan/weddy/commit/5b8d204d242917c4656d869e59fec6b53d82115d).

- All eight shared Board Table cases passed together in macOS WebKit on Weddy and WeLite without retries. The suite covers filtering, responsive columns, sorting, search and pagination, card creation and moves, date settings, swimlane grouping, and History undo and redo for date edits and moves.

- Board Table hides date columns disabled in both card and minicard settings and displays minicard-only dates without an editor. The shared macOS WebKit test passed on Weddy and WeLite. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/968a1e462f8e81369568b739eafd9df61fbfd7b8). [Shared test](https://github.com/wekan/weddy/commit/ab698cf91e33378231b0f60d54b0ac6faaa00dc1).

- The shared macOS WebKit test verified that Board Table creates exactly one card-creation activity with the correct author, list, and swimlane. [Shared test](https://github.com/wekan/weddy/commit/ed24ac2ace4695efd4953f6d3c2979c55087e2e5).

- The shared macOS WebKit test verified that Board Table move forms record one History row per successful move. Undo and redo of a cross-swimlane move restore the exact list, swimlane, and sort position. [Shared test](https://github.com/wekan/weddy/commit/d8b63c3de49821f6504f6fafb473c0025d6fa4e1).

- Board Table drag-and-drop records the card position before and after the move in one History entry. The shared macOS WebKit test passed on both apps and verified that undo and redo restore the exact list and saved order. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/8b3b06be436fee0641874aa8d9b19680a51d403c). [Shared test](https://github.com/wekan/weddy/commit/4353825cac74b7592c21edf800b1ccb6f26fc70b).

- The shared macOS WebKit test verified that setting and clearing Received, Start, Due, and End dates from Board Table records the exact timestamps in History. Undo restores the original timestamp after clearing it, and redo clears it again. [Shared test](https://github.com/wekan/weddy/commit/6e2f38356d5e4eb10b8881431fdbb4fe8800cd01).

- Dragging a Board Table row onto another card moves it immediately before the target in its list and swimlane. The shared macOS WebKit test passed on both apps, verifying destination, card order, and search retention. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/86e678fe000fc0ca9782d4893cf75d2f4ec4264f). [Shared test](https://github.com/wekan/weddy/commit/70f7f8624a99c4492df2dd27671534e36ba3edce).

- Board Table has sortable Received and End columns with inline date pickers. Two shared macOS WebKit tests passed on both apps, verifying that all four date fields can be set and cleared without losing the search and that narrow screens hide the date columns. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/d03e6328b6ca027309e7f0fbf1323f9ece733f0f). [Shared test](https://github.com/wekan/weddy/commit/0456ce29770169991016c7ec17943c7e6bde519a).

- Board Table can set and clear Start and Due dates using the card date picker. The shared macOS WebKit test passed on both apps and verified that changes persist and the active search survives. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/a25852c9117eaeeb43d6abebcc446959a4e62fce). [Shared test](https://github.com/wekan/weddy/commit/6cec7c2c4ef0984cd37c36aa10decd1dfc8ec7fe).

- Board Table hides date, member, assignee, and label columns at widths up to 800 pixels. The shared macOS WebKit test passed on both apps and verified that title, list, swimlane, and move controls stay visible and that widening the viewport restores the columns without clearing title wrapping. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/056def6d28bc976a9e07cf2fd8afe80950cb7921). [Shared test](https://github.com/wekan/weddy/commit/effddd814263406a99e8082ed873cbeff7844c06).

- All six shared Board Table cases passed together in macOS WebKit on Weddy and WeLite without retries. They cover label filtering, title wrapping, sorting, search and pagination, card navigation, creation and moves, invalid destinations, and swimlane grouping. [Template inventory](https://github.com/wekan/caddy-wekan-plugin/commit/2f9ff49478f0c7219e82d0230f5c2e1f4700bc0c).

- The shared macOS WebKit test verified that Board Table rejects card creation when the destination list belongs to a different swimlane and creates the card after a valid destination is selected. [Shared test](https://github.com/wekan/weddy/commit/bbc1875f474d6ca2343d2dda4764a310996904b0).

- The shared macOS WebKit test verified moves to another swimlane, preservation of the table search, and rejection of a mismatched list and swimlane without moving the card. [Shared test](https://github.com/wekan/weddy/commit/de1ab1b9871b3bfb04439088790b06526efff5c9).

- Board Table lets users move a card to another list or swimlane on the same board while preserving the table search. The shared macOS WebKit test passed on Weddy and WeLite. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/b993cd559006815ac59bc9d1930f43367f48ab28). [Shared test](https://github.com/wekan/weddy/commit/5be32acf04e944c9884bd05015f6ff15676f97c5).

- Board Table lets users add a card to a selected list and swimlane while preserving the table search. The shared macOS WebKit test passed on Weddy and WeLite. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/ad58d10a64e39877e1a094aca2a408f87ebfe01d). [Shared test](https://github.com/wekan/weddy/commit/f422baa7d762928309e1b894463447514ce07f85).

- The shared macOS WebKit test verified that Board Table preserves the selected label filter and title sort while opening and closing a card, and restores hidden rows when the filter is cleared. [Shared test](https://github.com/wekan/weddy/commit/0358bbeef2a463a4cf7f4b691b30dead5d19cf86).

- The shared macOS WebKit test verified that Board Table search matches the displayed color of an unnamed label on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/823b472aadc444a043e167364939acfdf35400a1).

- Opening and closing a card from Board Table preserves its search query and page. The shared macOS WebKit test passed on Weddy and WeLite. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/69f7bf0d25ba469388926f8b39b64d8597219256). [Shared test](https://github.com/wekan/weddy/commit/192e10d1c0b3284a7fe333a3f878166990eb0285).

- Board Table can search card titles, lists, swimlanes and labels, with up to 25 matches per page. The shared macOS WebKit test passed on Weddy and WeLite. It verified that the query survives pagination and that changing it can show an empty result. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/ff41931e21c8d4dfe3a01cb9900e13f6f6232f06). [Shared test](https://github.com/wekan/weddy/commit/13f45236915543867fc55c0840e681c320f31e37).

- Board Table shows sortable Members, Assignees and Labels columns. The shared macOS WebKit test passed on both prototypes and verified username and label-color display and sorting in both directions. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/07e16004615794223628c12f9778e7d218cc46c1). [Shared test](https://github.com/wekan/weddy/commit/3280134950b49ec55051b74f796a61702db4c335).

- Board Table shows Start and Due dates and sorts both columns by timestamp. The shared macOS WebKit test passed on Weddy and WeLite, covering same-day times, undated cards, and both sort directions. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/47e231e381bbb0a11e71674e81122ce5b3fdeb6d). [Shared test](https://github.com/wekan/weddy/commit/db7186f9c1acd8bc5fcbced4148b8984fe664995).

- The shared macOS WebKit regression verified that reloading Board Table preserves descending title order and its sort indicator on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/ea4607b5639f4f16d4cdd6b149113351b8e7d344).

- Table view restores the saved swimlane grouping when reopened from a plain board URL. The shared macOS WebKit test passed on Weddy and WeLite after enabling and disabling grouping. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6009019050e77a0c62cc5129244dc90af88ed15f).

- All four shared Board Table regressions passed together in macOS WebKit on Weddy and WeLite without retries. They cover label filtering, saved view selection, full-width title wrapping, sorting, and swimlane grouping.

- Board Table fills the available width and lets users wrap long card titles. The shared macOS WebKit test passed on Weddy and WeLite, verifying ellipses before toggling and wrapping after reload. [Shared test](https://github.com/wekan/weddy/commit/1849322b141ae00a39750104cc746ddcda986427).

- Board Table can group cards by swimlane. The shared macOS WebKit test passed on Weddy and WeLite, verifying group headings, card rows, and persistence on reload. [Shared test](https://github.com/wekan/weddy/commit/176a479399727a573a534d1a0e429ed57c26ffb3).

- Board Table headings support ascending and descending sorting. The shared macOS WebKit test passed on Weddy and WeLite, verifying title order in both directions and the ascending indicator when switching to List. [Shared test](https://github.com/wekan/weddy/commit/9b9052ca5480021b7290a12a3da0468aca488884).

- Choosing Table view saves it as the personal view for that board. The shared macOS WebKit test passed on Weddy and WeLite and verified that Table view stays visible after reopening the board and while opening and closing a card. [Shared test](https://github.com/wekan/weddy/commit/749472e508e40618c20e989495ec7f8966d201ff).

- The board menu opens a Table view with card titles, lists, and swimlanes. The shared macOS WebKit regression verified that selecting a label filters the rows and clearing it restores the hidden rows. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/02cb14d3df0418b8978e5e11a1ac1ba953a6be00).

- The shared macOS WebKit test verified that board label filtering keeps the selected label checked and shows only matching cards on Weddy and WeLite. Clearing the filter restores the hidden cards. [Shared test](https://github.com/wekan/weddy/commit/1a8d86b6c318d83b8afd039f28691008bcbb8152).

- The shared macOS WebKit test verified that selecting a member in the board filter sidebar keeps matching cards visible, hides other cards, and restores them on reset in Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/9908a0ce6a9b73a04f4c3674f76d1d2f245f0a38).

- The shared macOS WebKit test verified that board title filtering keeps the matching card visible and that clearing the filter from the sidebar brings other cards back on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/06daba20b00c2ea324246542ea38e905b6f4ece1).

- The shared macOS WebKit test verified that moving a card from the second page of global search preserves both the query and page number on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/364e59ff39e9aec118bce6344c1b3b1ed624a9bf).

- The shared macOS WebKit test verified that moving a card from global search saves the new list and keeps the card visible under the same query on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/134a4b6e598e43a0e543bece3866759bf4c7c3a4).

- The shared macOS WebKit test verified that opening the second page of global search directly preserves the query and results on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/dbeee929707ec6131a67002012b724a0a3a9e648).

- The shared macOS WebKit regression verified stable global search pagination on Weddy and WeLite when all results have the same due date. Cards keep their ID order across page changes. [Shared test](https://github.com/wekan/weddy/commit/d9d8c7cf99d1dd27a5f48bc09a4900b79ec17fc1).

- Global search exposes the shared Previous control. The macOS WebKit test passed on Weddy and WeLite, paging forward and back for both a title predicate and a text query with explicit due-date sorting. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1a424b27ea3d2d8b5473a444b63c91a6c0d06fba).

- The shared Haitian Creole attachment search test passed in macOS WebKit on Weddy and WeLite. It verified the translated help, attachment predicate, and negation.

- Shared macOS WebKit tests verify that Activity Recovery restores row controls when a delivery reservation clears and leaves idle reports alone. Both cases passed on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/e85dec35e48fda746454ae435032aef1bbc3a53a).

- Card History search finds the previous comment text despite different casing and surrounding spaces. The shared macOS WebKit tests applied the Comments filter, verified that only the matching row remained, and restored the earlier text after edits from both the card and REST. Both cases passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/885ea802f35d4f8b343808e603e636d91d98bcfd).

- Shared search help tests passed in macOS WebKit on Weddy and WeLite. They verified that Corsican help explains missing due dates, descending sort and case-insensitive text, and that Southern Sotho help explains positive and negative integer values. [Shared test selection](https://github.com/wekan/weddy/commit/5f3b06275a382b085296a82fbdba41cbdb0c2106).

- The card menu accepts custom hex colors. The shared macOS WebKit regression verified saving, rendering, reopening and removing a custom color in both apps. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/23391144426b56f6991d862a395683ddaf4b934a).

- The card color picker shows a translated Unset option for uncolored cards. The shared Tamazight macOS WebKit test verified the initial selection, the separate Remove action, and the Indigo workflow in both apps. [Weddy implementation](https://github.com/wekan/caddy-wekan-plugin/commit/f4ada74e5a3c1269e93a0b259f4edca22c3807bb).

- The card color picker opens with the saved named color selected. The shared Tamazight macOS WebKit test verified selecting Indigo, reopening the picker, and removing the color in both apps. [Weddy implementation](https://github.com/wekan/caddy-wekan-plugin/commit/234202fcdd08f92c457c1bed77eec101a11839fb).

- The card color picker offers all 25 supported named colors with translated labels. The board template parses and its options match the server palette. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b73693743600daab50e9e87c954fa92c594eeb2c).

- The card menu can set or remove a card color. The Tamazight macOS WebKit regression verified the translated removal label, saved color and updated card header. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/bc2a73bec75fee56584b5acfbb21d69a4a1cfacc).

- The list menu opens a translated archive confirmation and reuses the list archive operation. The shared Tamazight macOS WebKit test verified cancelling and confirming in both apps and is enabled in both manifests. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f24baaf57dd132bb28527a1d85937817a7b5eba0).

- Board headers translate the default swimlane title. The shared Tamazight swimlane title and numeric total tests passed in macOS WebKit in both apps and are enabled in both manifests. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/3f132b2f818125c75ede4959fac2034b63236c5d).

- The shared macOS WebKit regression verified that a linked-card rename returns HTTP 403 when the source board is read-only for the editor. Both stored titles were preserved in both apps.

- Editing a linked card title updates both the link and its source when the user can edit both boards. The shared linked-card reload and title-edit regression passed in macOS WebKit in both apps and is enabled in both manifests. [Weddy implementation](https://github.com/wekan/caddy-wekan-plugin/commit/c1af087d93d5c6b901adc5ff8d2e2ab5d4e85e8b).

- Opened linked cards show read-only custom fields from readable source cards. The macOS WebKit reload runs verified a source text field in both apps. [Weddy implementation](https://github.com/wekan/caddy-wekan-plugin/commit/bb635eb698232237825b55aa907f68822d9af479).

- Opened linked cards show locations from readable source cards when the board allows locations. The macOS WebKit reload runs verified the source location and sticker in both apps. [Weddy implementation](https://github.com/wekan/caddy-wekan-plugin/commit/a0cffe627c9f300ce5dbe47fd7433d9a8b59c586).

- Opened linked cards render stickers from the readable source card when the board allows stickers. The macOS WebKit reload case found the source sticker on the opened card.

- Opened linked cards show member avatars from the source card when the viewer can read it. Both apps passed the shared macOS WebKit regression. [Weddy implementation](https://github.com/wekan/caddy-wekan-plugin/commit/0092e11220429c24831e06c0d438bc41eae7b218).

- Opened cards show stored member avatars alongside usernames. The shared regression verified the rendered URL in macOS WebKit. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ce133b4e8721ff3ee1f2cf5154514439f2eb5c08).

- The shared macOS WebKit regression for cross-board card moves is enabled in the test manifest. Both apps verified that moved cards receive a unique finite position and stay visible.

- The 18 card operations cases selected in the local test runs passed in macOS WebKit on both apps, including checkbox toggling and editing, card movement and archiving, and multi-selection updates. [Checkbox test timing fix](https://github.com/wekan/weddy/commit/f0f1a21).

- The test manifest now runs the full card opening and view-mode suite. All 10 cases passed in macOS WebKit on both apps, including mobile Search navigation, full-screen card links and Markdown links in minicard titles.

- All 10 board membership browser tests passed in macOS WebKit, including board visibility, adding and removing members, and changing roles. The test manifest now lists the full suite once.

- All 10 shared Recovery summary and export browser tests passed in macOS WebKit on both apps, including report navigation, cancellation receipts and email queue controls. [Shared suite](https://github.com/wekan/weddy/blob/2a475c0/tests/wekan/tests/playwright/specs/recovery-summary-export.e2e.js).

- The shared macOS WebKit tests verified that email and activity Recovery report searches ignore surrounding spaces in both apps. [Shared test](https://github.com/wekan/weddy/commit/d06f3a8dc9016ead1546ec8b2935646fe55f7b0c).

- The shared macOS WebKit regression verified 1,400 multiline String Template replacements across alternating branches with CRLF delimiters. [Shared test](https://github.com/wekan/weddy/commit/417e58f7e74e3e41e8b874a2bb651c4ecf42f902).

- The shared macOS WebKit test verified all 500 replacements across alternating String Template branches with CRLF delimiters on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/51eab4938f2a3efeb6e2b593944e74820434daaf).

- A large lazy String Template range now clears an optional fixed-width capture when the final required iteration is empty. The Go regex suite and shared macOS WebKit regression passed. [Matcher fix](https://github.com/wekan/caddy-wekan-plugin/commit/bb5b5f40a603e0b67183e536c65ddbb9d000b65c). [Shared test](https://github.com/wekan/weddy/commit/4c74333e5278b3f00aadf3e010b6a9cb72647969).

- The shared macOS WebKit test verified that deeper String Template alternatives clear inactive named captures between global matches across mixed LF and CRLF, on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/0001c1fdef3a003c490288695a138c425c273c3a).

- The shared macOS WebKit regression verified enclosing and branch-specific String Template captures across nested alternatives with their own variable-width newline delimiters. All 30 cases in the shared spec passed on both apps. [Shared test](https://github.com/wekan/weddy/commit/17276d8e5d9722e3915a78bd94ee9a616c6a7333).

- The shared macOS WebKit test verified that named captures retain their values when alternatives use different bounded repeats followed by a variable newline or a literal LF, on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/d8db8f28ab4cc26ad46b7dcf3c998ae1773c2f40).

- The shared macOS WebKit test verified branch-local captures across a variable newline in one String Template alternative and a literal LF in another, on minicards and opened cards. [Shared test](https://github.com/wekan/weddy/commit/454bc333b94c1bf69dd9103705ad69c145ab7c59).

- String Template replacements accept the leading `(*LF)` directive. The Go regex suite verified multiline matching and combinations with UTF and newline-atom directives. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a665d222fc762dde25e41857575bf9cbf42ccc05). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/0d0ce3916ea90755fa34c9f5c0d1b55f8df0d052).

- String Template replacements accept the leading `(*UTF)` directive. The Go regex suite verified Unicode character matching, combination with a newline directive, and rejection of `(*UTF)` after pattern text. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/99e44748da29f91033f940ade18b58f27154aebe). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/267c8b6a6c7f0f346c06a8e1d7f920dc458f6d04).

- String Template replacements support the `(*BSR_ANYCRLF)` and `(*BSR_UNICODE)` newline matching directives. The Go regex suite verified that the last directive determines which newline forms `\R` matches. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0c0b98d49f3d728f61397aa4e5cf0a9c9baf4ca6). Both shared macOS WebKit cases passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/0ea60eecee205d9f1d4b6077fcda596cc1488275).

- String Template newline expansion respects character class boundaries, including POSIX classes and classes beginning with a literal closing bracket. The Go regex suite verified valid newline atoms after those classes and rejection inside them. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/84740f5ddbc31a05ca3913bf4fd6451f6ad9605a). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/6e0021a4f353b66a7c04f886f194797f50761e0e).

- String Template replacements retain the variable-width newline atom (`\R`) when expanding wide repeats. The Go regex suite verified a 1,200-character capture between mixed CRLF and LF delimiters. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/eb05c81a87abe8f20ce439cc7e0816a859d6fc3a). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/931eaaebb8cd98494b52312b151a7107a19cf8ec).

- String Template replacements support the variable-width newline atom (`\R`). Go regressions verified mixed LF and CRLF delimiters, preservation of named captures, and literal backslashes. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/7416bcf7539f0d393aaa578887929a3209d47eee). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/67c0de07d6f31fa784f1a8c692b0264f1f0de817).

- Global multiline String Template replacements preserve both the enclosing named capture and each branch’s named capture when the group is surrounded by CRLF delimiters. The Go regression passed. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/b67a163fed28172e0a3b423ed9464d3d479e35d3). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/7c3683c206d9ad7b81af81dc59a694df2ebfecef).

- Global multiline String Template replacements retain branch-specific named captures when nested variable-width alternatives have shared CRLF prefixes and suffixes. The Go regression passed. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/5dd4fce6e472c502a3c5a079669e63f55a4aee2c). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/b63bdda40723117dbe8b289630659d67677453e6).

- Global multiline String Template replacements retain branch-specific named captures when nested variable-width alternatives follow a shared literal newline prefix. The Go regression passed. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/fa4acf13948043f6f88cbcb25b63360baef6eb97). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/a5cd3a12027050a5f6ca16dfbcf93ae2ae3f5c20).

- Global multiline String Template replacements retain branch-specific named captures when nested variable-width alternatives share a literal newline suffix. The Go regression passed. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/b60a89eaaa6560883b3b28bbc4cb0012542c539a). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/43b9a9754ba8907914db60bf6c25d92a6808712d).

- A String Template regression verifies that a lazy range with 1,200 required nullable iterations clears both the enclosing and nested captures when the final required iteration is empty. The Go regression passed. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/a3b9f2ca943449ed90526dc425aa877b34fa03e2). The shared macOS WebKit test passed on minicards and opened cards in both apps. [Shared test](https://github.com/wekan/weddy/commit/5724d403b894be5f949db07a2ffe95c3fa17c847).

- The minicard Planning Poker badge identifies the viewer’s participation in its accessible label while keeping the ballot value private. The Go rendering test verified the participation cue on a linked card. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c8579ab611dfac471d586bf80ba6682e535999f8).

- Minicard vote badges identify the viewer’s own vote in their accessible label using the translated Me label. The Go rendering test verified the viewer’s vote on a linked card. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/53dad06c10952ed97c671a33511808422292184f).

- Viewers who cannot edit card completion see a translated Completed badge when the board enables completion on minicards. The Go rendering test verified the read-only status. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/48f09160bc5d75ba2a3238a3048dbf21b6fab943).

- When a card has one comment, its minicard comment count badge exposes the tooltip preview as an accessible description. The Go rendering test verified the preview and count. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/163f3ad2caf8678e4d992507c4b1b962673cb909).

- The compact minicard description badge exposes its tooltip text as an accessible description. The Go rendering test verified the accessible name and description. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d3411d198a3064f3a2ab37146d0b565da3183a64).

- Minicard avatars appear in groups with translated Members and Assignees labels for assistive technology. The Go rendering test verified both labels and board visibility settings. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f4dc72fa929b53b3ea14fcda187c1bb7ac11675b).

- Minicard creator avatars are grouped under the translated Creator label for assistive technology. The Go rendering test verified local and linked creators and source visibility. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/be19909f9196f30c4ca4140bc3b5ec3f2824fbf9).

- Minicards expose the translated Parent card label and the displayed parent name or path to assistive technology. The Go rendering test verified both placements and escaped titles. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/2c6d446e7981dac260ce45e6173193c3e397e9b8).

- Minicard attachment names expose the translated Attachments label and filename to assistive technology. The Go rendering test verified escaped filenames. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/40fb07243f5493c7f7786363c86109c12e6f57f4).

- The Go invitation regression verifies that a request containing an allowed board and a private board the caller cannot grant is rejected in full. It checks that no invitation code is saved and no message is sent. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/51cd5f218bf27f42e6a825a4f99c1b35e2c14e88).

- Nonempty minicard checklists display and announce 0% progress before any item is finished. The Go fold-state test verified the accessible progress value. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/053c43554e60940e64962263dfe37b76370e4077).

- Minicard checklist due dates expose the translated Due label and displayed date to assistive technology. The Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ba3f2f717a52cdd27ac06dd835133f2a700adfde).

- Minicard checklist fold controls include the checklist title in their accessible name. The Go fold-state test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4f304f3a50e1f9999d0d2a088cb893a121b33b27).

- Activity Recovery reports a saved plan without a recipient list as inconsistent, even when its checksum matches. The Go test verified that Retry is disabled for that plan. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/84075f5417e1b36cce8b697207b0a6d90cfe531e).

- Activity Recovery marks a pending intent invalid if its saved activity snapshot no longer matches its digest. The Go report test verified that Retry is disabled for that intent. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/e8c91dea4463d6596b9f246aec177ba20463974e).

- Activity Recovery checks the saved recipient plan checksum before offering Retry. The Go report test verified that a valid plan is retriable and a checksum mismatch is reported as inconsistent with Retry disabled. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/814ccb74a963634869416749227e3292947bb58a).

- Activity Recovery supports administrator retry for a single intent or all pending intents. The Go tests verified the Retry all control and that running it twice queues each eligible notification only once. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/10912e25cd73c6441ccd6671995399dfb3dff03f).

- The minicard fold control exposes its expanded state and translated action to assistive technology. The Go fold-state test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/0596cf8debb5957f9da95d276c413dedf097075c).

- Minicard links to cards expose the destination card title in their tooltip and accessible label. The Go rendering test verified escaped titles and destination visibility. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9717d26d610c8479ba4268d2e206012f50491d18).

- Minicard links to boards expose the destination board name in their tooltip and accessible label. The Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5a07571528bc1a20b2c979d353b081570945b114).

- The minicard Planning Poker badge announces the question and includes the estimate when the round has ended. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f2175730ce21fded347f80af506c370e5879adcd).

- Minicard labels expose their names to assistive technology when visible label text is hidden. The Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8c2368817ca425806375b6382ee12ff632bdaa99).

- Minicard custom checkbox badges expose the field name and translated Yes or No state to assistive technology. The Go rendering test passed for both states. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f321fb068fbfd778c274dbc958cf5f4fe31d47ec).

- The minicard work item type badge exposes its translated label and displayed value to assistive technology. The Go Card Settings test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/795dbbc551be7b571bd4d6a6076bf8ffbbe5fe93).

- Minicards expose translated labels for card numbers and sorting numbers to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d45878a8e7236494673d8ecf7d4ec1a4351f6f26).

- Minicard requester and assigner badges expose translated group labels. Initials-only avatars expose the person’s name to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5a6e188da4a43d1ffa5ebaa8fb588eb12f829f4b).

- Minicard list and swimlane names expose their translated context to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9e0f3bca0ae6ac4ead71c5014a91170d1684bec1).

- Minicard locations and last activity expose their translated names and displayed values to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ace43d9fde4971a4df23ae4adbdd29fcbd16d99d).

- Minicard dates expose the translated field name and displayed date to assistive technology. The focused Go date test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ab07f47b71d9a4aaea146df13365f89d5707885d).

- The minicard text note badge exposes its translated name and count to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/7737bc5503dc6283450b213d1556bc781865c85a).

- The Go rendering test verifies the accessible labels for Flowtime interruptions and completed Pomodoros. [Test](https://github.com/wekan/caddy-wekan-plugin/commit/2ebcdf8b5caffae8c8a076c440e15a54baa15459).

- Minicard time badges expose time spent, overtime, Flowtime interruptions and completed Pomodoros to assistive technology. The focused Go rendering test verified the overtime label. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/55244285a66934f06fc3f86cb2c450bcfd49598f).

- Minicards expose translated blocked reasons, class of service, MoSCoW priority and WSJF scores to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/21e8855c344a39b1aa0e8e049da408f9ed33a1f5).

- The minicard completion action exposes the translated Mark as complete or Mark as incomplete label to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/21d00a3419b17da539be3e4fdb6a0ad7e4d9a19b).

- The minicard forecast badge exposes the forecast probabilities and dates to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/77d58fda0d4cc07f4431c797f6d6fdcf163864d4).

- The minicard At risk badge exposes its translated label and reason to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d9ba63da6465cbadb8e42f9a0e239cfb5cfd5b9f).

- The minicard subtask badge exposes its translated name and completed and total counts to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/20bf743295946019f7d391a9674531027d504bdc).

- The minicard checklist badge exposes its translated name and completed and total counts to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/092821e9b49e7dd5aad9307b6f40e5660f32137a).

- The minicard attachment badge exposes its translated name and count to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/4ac83bd02c0f818a2f7f5009e3b867775b970de7).

- The minicard comment badge exposes its translated name and count to assistive technology while retaining its tooltip. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/a1c4b3178abba50d115827b464e536394c7b2a5f).

- The minicard vote badge exposes its question and translated totals for and against. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/e63a77d20a3a14703e9aae400efa4286b25648ee).

- The Planning Poker minicard badge exposes its translated name and the estimate after voting ends. The Go rendering test verified the label on a linked minicard. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/46bb12d57890d4187d8f9dcfc6a1637da4a65894).

- The minicard dependency badge exposes its translated name and count to assistive technology. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/b5fbfe106bdb34609a413d2f92cc9af8a883d8d8).

- Minicard stickers expose their names to assistive technology while retaining tooltips. The focused Go rendering test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/29745ceab1ffdb7f6cc6d7e3ec9d2ed6787c21e7).

- The minicard description badge has a translated accessible name, and its decorative icon is hidden from assistive technology. The focused Go rendering test verified the name and preserved tooltip. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6214092beeb5ebef29641b4b2d0aea4d41b1de51).

- All four shared group-sync cases passed in macOS WebKit. Repeated team sync preserves legacy scalar entries alongside manually assigned memberships. [Shared test](https://github.com/wekan/weddy/commit/030f2457478e1953ae27449621ed3b98a988b99d).

- The shared macOS WebKit regression verified that syncing a team preserves a newly synced user’s direct read-only board membership. [Shared test](https://github.com/wekan/weddy/commit/0a225808a7be56af5b9740a123e237f94e08b6f5).

- Repeating a sync for an existing team membership preserves board grants that were removed after the first sync. The shared regression passed on Weddy and WeLite in macOS WebKit. [Shared test](https://github.com/wekan/weddy/commit/e65d3b37448da240c22821ee513a9a0f61dac479).

- All four shared sign-in group method tests passed on macOS WebKit. The new case verifies that syncing an existing team grants board access only to the selected user, preserves existing board members and creates no duplicate grant. [Shared test](https://github.com/wekan/weddy/commit/a4e0509a40947555e6085588fb18ec6f681a70a9).

- All three shared sign-in group synchronization method tests passed on Weddy and WeLite in macOS WebKit. [WeLite implementation](https://github.com/wekan/welite/commit/f05c7efc45aee9790c4da8fea9ed387bbf4f5957).

- All five shared organization and team feature method cases passed in macOS WebKit, including add-only organization membership propagation. [Shared test](https://github.com/wekan/weddy/commit/bd6ba039aad33c2d6b8e31e5a4e4f1a93d2a0319).

- Three shared macOS WebKit cases verified organization and team feature setting through the browser methods, including bulk organization updates and a non-admin no-op.

- The shared macOS WebKit test verified that email Recovery retains a recorded pause even when its timestamp and administrator are absent. WeLite also displays the pause in the table. [Shared test](https://github.com/wekan/weddy/commit/cd2e6424b25a84fd67ae66d284df68923ff448d2).

- The shared activity Recovery test verified that a stale pause shows a conflict and refreshes the control to Resume delivery. [Shared test](https://github.com/wekan/weddy/commit/660a0aa9f6de38a891b76323a27b8e6c5a2abc38).

- Shared macOS WebKit tests verify that refreshing either Recovery report shows new matching rows on the current page. [Shared tests](https://github.com/wekan/weddy/commit/e8ab301f544228d9826a9d3b91529790be2c2a97).

- The shared activity Recovery test verified that a delivery lease blocks a pause without writing a control record and that pausing works after release. [Shared test](https://github.com/wekan/weddy/commit/902b3eb6bf5299ca4bcb3881574cffbb76e35962).

- Shared WebKit coverage verifies that resuming a paused email recipient during a delivery lease shows a busy message, keeps the recipient paused, and succeeds after the worker releases the lease. [Shared test](https://github.com/wekan/weddy/commit/c7dd7b5f5e751f0da19fe279546c5b5e3ce727c3).

- Shared macOS WebKit coverage verified that an administrator can resume delivery for a paused recipient with an empty email queue. The row disappears after resuming and the action creates no email job. [Shared test](https://github.com/wekan/weddy/commit/1eb3dca543ff0030eb6cb32f074c10d6157b6bc5).

- The shared suite now verifies that WeLite’s email Recovery table displays the last cancellation action alongside its timestamp. [Shared test](https://github.com/wekan/weddy/commit/a8e322f11d71db46af5f52e663168a71c683f209).

- The shared email Recovery test now verifies that the administrator report identifies the latest retry action and the administrator who requested it. [Shared test](https://github.com/wekan/weddy/commit/23350cc9541df6bfa281a214185d4497dd015981).

- The shared SMTP retry test now verifies the displayed permanent rejection label and count. [Shared test](https://github.com/wekan/weddy/commit/8352a83208faaa9f8dfb72e07e6968faeb480db7).

- Shared macOS WebKit tests verify that email and activity Recovery show an empty message when a search has no matches. [Shared tests](https://github.com/wekan/weddy/commit/96cd4e5427391bb19d3e829f7b6bb2c4fcbcea82).

- The shared Recovery suite now checks out-of-range links for WeLite’s server-rendered reports. [Shared tests](https://github.com/wekan/weddy/commit/27e1a2fbe657f1b12026040d2f998c979bc3a9f0).

- The shared WebKit regression verified that cancelling older activity notifications preserves intents with active delivery leases and counts them as remaining. [Shared test](https://github.com/wekan/weddy/commit/0986d974304d05585131f6a8a94ec45433a1c47e).

- Shared macOS WebKit coverage verified that site admins can cancel older activity notifications while preserving newer intents. [Shared test](https://github.com/wekan/weddy/commit/9abbc6d4ae2b134840c547c9eccc96c3ed01d9fc).

- Shared macOS WebKit tests verified that site administrators can search the activity notification and email queue Recovery reports and page forward and back through matching rows. [Shared tests](https://github.com/wekan/weddy/commit/f71b53eb704c746b47548182a7d3962b91fef527).

- The shared macOS WebKit test verified that a permanent SMTP rejection stops email delivery until a site administrator clicks Retry failed messages. The worker then delivers the message and clears its queued body. WeLite used Weddy’s SMTP worker with the shared SQLite queue. [Shared test](https://github.com/wekan/weddy/commit/17d2944d9757bb70b10cc16e0ef4d04eeacdb97e).

- All five shared Recovery cases passed in macOS WebKit on Weddy and WeLite. The activity test verifies pause and resume, rejection of stale revisions, compaction of cancelled intents and their plans, safe cancellation replay, and rejection of resume after cancellation. [Shared test](https://github.com/wekan/weddy/commit/12b24d3d847475aa53c4c70e075b8895c44d28e3).

- All four shared Recovery cases passed in macOS WebKit without retries on Weddy and WeLite. The added queue test verifies retry preserves lifetime attempts, resets cycle attempts, and records the retry request. Cancellation removes the queued payload, preserves newer mail, and can be replayed safely. [Shared test](https://github.com/wekan/weddy/commit/ba8759603df9247342afd576a90175f0ad096a0b).

- The shared compact email cancellation regression passed without retries on Weddy and WeLite in macOS WebKit. It verifies successful replay, rejection of the same request ID for a different action, and preservation of newer queued mail. [Shared test](https://github.com/wekan/weddy/commit/b8cc5ae5362b0ace9fd62afdba837939948f6f76).

- The shared Recovery report test passed on both apps in macOS WebKit without retries. It verifies that a pending intent with an unsupported version is marked invalid, valid orphan intents report missing source activity, and neither can be retried. [Shared test](https://github.com/wekan/weddy/commit/35683873fa10622923425615bdf9bc1759894664).

- Both shared read-only Recovery summary cases passed in macOS WebKit without retries on Weddy and WeLite. The regular manifests now cover literal search, final-page clamping, CSV downloads, omission of message content, and rejection of ordinary users. [Shared tests](https://github.com/wekan/weddy/commit/e09fb3f3f02a44e0c5de2ca58c0102e11b60897b).

- Site admins can download CSV summaries of pending activity notifications and the email delivery queue from Recovery. Both exports omit message content and respect the global export switch. Five focused macOS WebKit cases passed without retries, covering pagination, paused recipients with zero queued messages, rejection of ordinary users, and single delivery after recovery. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/1675556061bdae54ff8ff8ad728a5a42e4cdb011).

- The stored notification recovery case passed in macOS WebKit without retries. The test waits for visible pause feedback, verifies that a disabled recipient receives no job, and confirms that recovery queues exactly one email and removes the finished plan from the report. [Shared test](https://github.com/wekan/weddy/commit/6ca051ea9a18b081a0a22f50d83fd6fb95c5ad83).

- Scrum planning transfers honor the global import switch for previews and imports into an existing board. The English macOS WebKit regression passed on both apps without retries. It verifies no sprint or release is written while imports are disabled, and reimporting the same planning data after enabling imports creates each record once. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/0746c4ca62839b137395fac954eff524d5873d17).

- Site admins can download an aggregate CSV from Admin Panel / Problems / Password length. It reports account and login counts and observation times for short and fixed passwords. The shared macOS WebKit test passed on both apps and verified that account identifiers are absent and an ordinary user is denied. The shared list, swimlane and card CSV scope case also passed on both apps. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/f42a5133b6fff990229e281339336b2210c8b177).

- Eight shared import and export audit cases passed in macOS WebKit without retries across the initial and focused runs on both apps. The OpenProject hierarchy test now waits for the imported board through the UI and selects the active-board export. It verifies parent links, dependency direction, and selected export fields. The audit also covers comments, checklists and card fields in six import formats and Jira export field selection. [Shared test](https://github.com/wekan/weddy/commit/0b770573fb432596146ea65b5464cd229cd0908f).

- Site admins can set separate defaults for member full names beside avatars on cards and minicards. Board admins can override each default in Card Settings. All four shared Card Settings cases passed without retries in macOS WebKit on both apps, including live name updates and an explicit board override of the site default. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/5b00a57dba253dd09dd740571ee75f4103b9f3e2).

- The macOS WebKit baseline failure for closed GitLab iterations is resolved. The shared test accepts both report phrasings and verifies that the report explains the missing commitment and close snapshots, no sprint is created, and the supported milestone still imports. All eight GitLab Scrum cases passed without retries on both apps. [Shared test](https://github.com/wekan/weddy/commit/49b90cc).

- Four shared Jira and OpenProject import/export cases passed in macOS WebKit without retries on both apps. They verified board JSON round trips, selected work-package fields, and separate same-name date and datetime fields. Weddy now excludes source author paths when People is deselected and imports scoped update timestamps only with Dates selected. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/c179d6e545350f12c34a48d0e5f6adf20698e4d9).

- The shared date-format cascade passed in macOS WebKit on Weddy and WeLite without retries. The test verifies global, board and member overrides through their settings controls, rejection of unauthorized and invalid changes, and preservation of the stored due date. It also checks alignment of the member override status in both states. [Shared test](https://github.com/wekan/weddy/commit/a01de28).

- Both shared card-comment scope cases passed without retries in macOS WebKit on Weddy and WeLite. Opening a card shows its stored comment once, and a comment carrying another board ID stays out even when it references the same card. [Shared tests](https://github.com/wekan/weddy/commit/ebf81faa9156821460b05c17543399fcf2298867).

- Card dependency edits accept an explicit empty field as a reset to its default and return WeKan-compatible validation errors. The Board Settings auto-archive label sits above the days input. Both apps passed the shared dependency CRUD, unauthenticated rejection, and English auto-archive tests in macOS WebKit without retries. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/f70c82d0631eaafa4faa490acc0d6fe6696e12f7).

- Three shared card drag regressions passed in macOS WebKit without retries on Weddy and WeLite. Dragging near the bottom scrolls a long list and accepts the drop (#761), dragging away from edges preserves the lane and board scroll positions (#6558), and expanded lists accept and release cards after repeated collapse and reload (#6705). [Shared tests](https://github.com/wekan/weddy/commit/d082141).

- All three shared swimlane list-header tests passed in macOS WebKit without retries on Weddy and WeLite. They verified that the first swimlane shows the shared desktop header row, cards stay in their own swimlane, scrolling stays synchronized, and disabling the setting restores separate lists and scrolling. [Shared test](https://github.com/wekan/weddy/commit/b1eda75cb15d4cebd712da3beda56ca7e6a6ce1c).

- Excel table exports include the selected custom-field columns and values. All five shared macOS WebKit tests passed without retries, including field exclusion, private-board access, and deleted-board handling. [Shared tests](https://github.com/wekan/weddy/commit/f09e3eea14ebdec65c385231257301f4aec0a5b4).

- The shared board menu Excel test passed in macOS WebKit without retries. It verifies an XLSX attachment and a plain-text 404 without a download header after the board is deleted. [Shared test](https://github.com/wekan/weddy/commit/80772c28a6c6d5b84dd8ab74fc08582b9c580522).

- The same-board mirror label test passed three consecutive times without retries in macOS WebKit. It adds a label through the source card editor, verifies it appears on the mirror, and removes it through the mirror editor. [Shared test](https://github.com/wekan/weddy/commit/01fbc50c331d3b160f96a7bf8bd596eb2f120fcd).

- All three Office attachment cases skipped by the baseline passed in macOS WebKit without retries with the viewer assets embedded. Uploaded DOCX, XLSX, and PPTX files opened in the Office overlay. This completed supplemental coverage of all 28 cases skipped by the baseline. Each ran with its required browser or configuration.

- The four email recovery cases skipped by the baseline passed without retries in macOS WebKit with their required server settings. The greeting, idle, and total SMTP timeout cases verified that the socket closes and the delivery remains available for retry. The retention case verified that replaying an old cancellation preserves later mail.

- All four organization and team feature-toggle tests passed without retries in serial macOS WebKit execution. They covered per-record and bulk updates and verified that a non-admin call leaves the flag unchanged.

- The global search icon renders in the board header. All 12 Chromium viewport cases passed without retries, covering phone, foldable, tablet, laptop, and large-touchscreen layouts. The five protocol-driven keyboard and drag cases skipped by WebKit were also verified in Chromium. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5d613d8f).

- With desktop drag handles disabled, the open-card caret supports mouse and touch dragging while a tap still collapses the card. All three shared Chromium window-drag tests passed without retries, including handle mode and popup dragging. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/b7359601a37bbbedc2ec9ec37672fe96f8501168).

- Card Settings inline menu buttons sit clear of the pane scrollbar and popup resize grip. The shared macOS WebKit test verified opening and closing the panel by pointer, switching sections, and dismissing the panel with Escape. All 11 Card Settings section tests passed without retries, including reordering, responsive panes, resizing, and inline custom fields. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/f9cfafb11ce81f2b96312ea64c1ae4b3d9a449c0).

- The shared Card Settings section parity case passed in macOS WebKit without retries. With all fields enabled, it verifies that the rendered card includes Scrum and follows the Card Settings pane's section order.

- The full selected macOS WebKit suite finished its baseline run with 2,335 passes, 135 failures, one flaky case, and 28 skips. The baseline used an earlier build and test snapshot. Focused reruns on newer builds are recorded below.

- The shared due-date filter test passed in macOS WebKit without retries. It verifies that Due today returns the card dated today, No due date includes both null and missing dates, and Overdue uses the current time. [Shared test](https://github.com/wekan/weddy/commit/658aedb0d044afe77751d17e62dc7b2b11325f99).

- The shared Latin due-date filter test passed in macOS WebKit without retries and is enabled in the regular test selection. It verifies the labels for undated cards and cards due today, and that choosing one clears the other. [Shared test](https://github.com/wekan/weddy/commit/8c23614962e099b0c107bd7db7eba59260bc43f4).

- The shared checklist copy test passed in macOS WebKit without retries and is enabled in the regular test selection. On a destination board with more than 500 cards, the picker shows only cards in the chosen list and copies the checklist once to the selected card. [Shared test](https://github.com/wekan/weddy/commit/f4d57068babb73e3c4820aa7e23d30e4f7416cb2).

- Both shared checklist text selection cases passed in macOS WebKit without retries and are enabled in the regular test selection. A selection anchored inside the checklist keeps the card open on an outside click, and a plain outside click closes it. [Shared tests](https://github.com/wekan/weddy/commit/da1ec03f53cf9769196bdd3402fe8f55b284c048).

- The shared rename notification test passed in macOS WebKit without retries. Renaming a board, list, or swimlane notified the board watcher once, and submitting the same title again sent no duplicate notification. [Shared test](https://github.com/wekan/weddy/commit/1282f428fcb0144ec82742e6cad08a848a3f2cd3).

- Both shared custom-field notification tests passed in macOS WebKit without retries. They verified that setting and clearing a value through HTML5 or REST notifies the watcher once per change, and that REST rejects an unauthorized write to an admin-only field. [Shared tests](https://github.com/wekan/weddy/commit/1aec2ab9c8e74eb0010234d79a5d418b2daa09ad).

- Eight shared REST notification tests passed in macOS WebKit without retries. They verified notifications for moves within and across boards and for title, description, received, start, due, and end date changes. [Shared tests](https://github.com/wekan/weddy/commit/63ceb0ba32cea38c17df86eb379274c5cb21a151).

- The shared linked-board composer test passed in macOS WebKit without retries. Both submit controls leave exactly one linked-board card in the destination list and swimlane. [Shared test](https://github.com/wekan/weddy/commit/0229116936682ec865cbce08f67581d25bc13b53).

- All four shared REST smoke tests passed without retries. They verified sign-in, listing boards, lists and cards, card creation, editing and deletion using the current revision, and rejection of missing, invalid and unrelated credentials. [Shared tests](https://github.com/wekan/weddy/commit/f682a453b03825e823f025ea665c7a3cd8404bb3).

- The shared external export-menu audit passed in macOS WebKit without retries. It checked the offered downloads and rejection of an unrelated user, including opening the Trello ZIP and verifying the card in its board JSON. [Shared test](https://github.com/wekan/weddy/commit/ffac3f0bb6517b355072f8b9848029aada50b58d).

- The shared checklist suite passed all six cases in macOS WebKit without retries across the full and focused runs. The export case verified that JSON includes only the selected checklist and its items and that the Excel and PDF links carry the same checklist scope. [Shared tests](https://github.com/wekan/weddy/commit/892019a08d1c31058efba8376151bd4f99ae5e3c).

- Three shared due-date shortcut tests passed in macOS WebKit without retries. They verified that hovering a minicard honors the keyboard shortcut preference and that pressing D during card navigation opens the correct editor after the response. [Shared tests](https://github.com/wekan/weddy/commit/af8f35832904aa18b0d2441e0772b23dc3f3001d).

- The shared date-format test passed in macOS WebKit without retries. It verified global, board, and member precedence, guest board formatting, and alignment of the member override status in both states. [Shared test](https://github.com/wekan/weddy/commit/a01de2871084654ad04e23229019f6cb835be0ac).

- The shared GitLab import test passed in macOS WebKit without retries. The import reported the missing commitment and close snapshots, skipped the closed iteration, and preserved the release without assigning the card to a sprint. [Shared test](https://github.com/wekan/weddy/commit/3f2b8895a32260750f68ed9186a6690006b3590c).

- Both shared #6430 card drag tests passed in macOS WebKit without retries. They paused the move request and verified that a cross-list drop immediately fills the target and that reordering within a list shows the card only at its new position.

- Both opened-card checklist reorder tests passed in macOS WebKit without retries. They verified that a third-position drop follows the placeholder and retains its saved order after reload, with desktop drag handles enabled and disabled. [Shared tests](https://github.com/wekan/weddy/commit/a2eb445f08ec44ad7d5c1d56543766f5db479582).

- Both shared Board Settings reorder tests passed in macOS WebKit without retries. They verified dragging and arrow-key reordering in Card and Board View settings, including separate card and minicard order and the desktop drag-handle preference. [Shared tests](https://github.com/wekan/weddy/commit/6cece6ef061978e2faa567aa6ed6f60d9407da99).

- The shared sign-in accessibility test passed three consecutive times without retries in macOS WebKit. It verified that Option-Tab reaches the password visibility button and that Enter and Space toggle visibility without submitting the form.

- Scoped reimport of a portable Jira export preserves card titles. The shared Jira round-trip test passed in macOS WebKit without retries and verified boolean list split settings, threaded comments and their reactions, and the remapped split-list reference. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/54d46013ba0de717959b4f52117aa6ca58fd88b4).

- Both shared multiple-release tests passed in macOS WebKit without retries. They verified Product Backlog and card-details edits, per-release counts, History undo and redo, and editing cards with legacy single-release data. [Shared tests](https://github.com/wekan/weddy/commit/5bf13bb15e4463c6d5aed2fb2ebb3aae104ccd10).

- The shared Pivotal Tracker CSV audit passed in macOS WebKit without retries. It verified that export retains the source iteration number and dates and leaves the iteration blank for a finished story without an imported sprint. [Shared test](https://github.com/wekan/weddy/commit/9fd526e525c26a1f7307a5cfb5744a8024f83a17).

- The shared Linear CSV audit passed on macOS WebKit without retries. It verified that export retains the source cycle number, names the invalid start date in the import report, preserves the valid end date, and omits both dates for a reversed range. [Shared test](https://github.com/wekan/weddy/commit/28ecaf3502c1fd8c66499ea706e18e02b88a4828).

- Two shared export-menu audits passed in macOS WebKit without retries. They verified that external formats export active-board content, reject unrelated users, and that Jira exports honor the selected issue fields. [Shared tests](https://github.com/wekan/weddy/commit/28d3f16123fca6f972eab9c6c019db52a776a7b9).

- The shared macOS WebKit test verified that a Trello ZIP with two boards shows a link to each imported board and that each board exports only its own bytes for a same-named attachment. [Shared test](https://github.com/wekan/weddy/commit/b2dd1020b783026505db4ea7d92c106441479840).

- The shared Jira and OpenProject UI import audits passed in macOS WebKit without retries. They verified imported comments, Jira checklist items and creator metadata, and OpenProject custom-field values including the selected dropdown label. [Shared test](https://github.com/wekan/weddy/commit/091e8db58a0976b8c4cb177f40e9e9a6b24fba86).

- The shared OpenProject hierarchy test passed in macOS WebKit on Weddy and WeLite. It verified that the exported blocking relation appears once with the correct direction and work-package IDs. [Shared test](https://github.com/wekan/weddy/commit/764ec086bb3785ebf23dc221bbaff4f8de8dfd68).

- The shared macOS WebKit regression verified that Jira status names matching JavaScript object properties appear as visible list titles and preserve their Scrum categories. It also checked that the valid issue dependency survives import and unmatched issue references are omitted. [Shared test fix](https://github.com/wekan/wekan/commit/eff52c6780f1b5b345afa4a1753501fdaed2769f).

- All seven shared CSV export tests passed in macOS WebKit without retries. They verified public and private column selection across comma, semicolon, and tab delimiters, private-board access checks, and scoped rows from the export menu. [Shared spec](https://github.com/wekan/weddy/commit/199b589).

- CSV exports can target a list, swimlane, or card. The shared macOS WebKit test verified the selected rows, rejection of an empty scope, the intersection of card and list filters, and the CSV returned by the list export menu. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/ae25e45cda16bfc0b59b1008523d56d672ab6220).

- All 26 shared submit-on-Enter tests passed in macOS WebKit without retries. The tests covered both preference values in 12 editors, IME composition, and changing the shortcut in Member Settings without a page reload. [Shared spec](https://github.com/wekan/weddy/commit/37c9772).

- The shared macOS WebKit tests verified the add-swimlane editor with submit-on-Enter enabled and disabled, including newline entry, IME composition, and saving with the configured shortcut. [Shared test fix](https://github.com/wekan/wekan/commit/2e4d57728519c60fe80878e07622ad43a966f911).

- Weddy passed all 70 board drag-settings tests in macOS WebKit without retries after the Card Settings layout fix. The run covered 67 locales, board permissions, and checklist dragging with desktop handles enabled and disabled. [Layout fix](https://github.com/wekan/caddy-wekan-plugin/commit/fca17468ba7e99d3ff2233f7eee720bd7c0a3d59).

- Card Settings reserves scrollbar space in each pane. Nine focused macOS WebKit pointer cases passed without retries across Kurdish, Samoan, and South African Zulu. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/fca17468ba7e99d3ff2233f7eee720bd7c0a3d59).

- The shared macOS WebKit tests verified that disabled checklist items stay in order on minicards and opened cards, with desktop drag handles enabled or disabled. Re-enabling dragging restored reordering in the opened card. [Shared test](https://github.com/wekan/weddy/commit/c5b3020).

- The shared board drag settings suite passed all 70 cases in macOS WebKit without retries. It verifies translated labels and independent settings persistence across 67 locales, rejects unauthorized changes and drag moves when disabled, and checks that disabled checklist items stay in place with or without desktop handles. [Shared tests](https://github.com/wekan/weddy/commit/c5b3020).

- The shared macOS WebKit regression verified that Escape closes the inline list composer both before and after creating a list. The test targets the composer directly so that hidden rename fields cannot intercept its assertions. [Shared test fix](https://github.com/wekan/wekan/commit/23c449dd7bdfc1e599139755f2396837652e7efb).

- The shared card drag-sort spec passed all nine applicable tests in macOS WebKit. The tenth test uses Chromium touch emulation and passed separately in macOS Chromium, verifying that a fast touch drag moves the card without opening it. [Shared spec](https://github.com/wekan/weddy/blob/d0821413d6ac99ba299e92c2139ed7ca20d62604/tests/wekan/tests/playwright/specs/37-card-drag-sort.e2e.js).

- The shared macOS WebKit regression verified that dragging a card away from the board edges leaves the lane, board canvas and page scroll positions unchanged. [Shared test](https://github.com/wekan/weddy/commit/d0821413d6ac99ba299e92c2139ed7ca20d62604).

- The shared macOS WebKit regression verified that cards can be moved into and out of a reopened list after repeated collapses and reloads. Both moves were verified in stored card data. [Shared test](https://github.com/wekan/weddy/commit/b072fc1).

- The shared macOS WebKit tests held the card move request open and verified that the card appeared exactly once in its destination, both across lists and when reordering within a list. The tests also verified the saved order after releasing the request. [Shared test](https://github.com/wekan/wekan/commit/9d9761dd499cbc2297ceea3abac477857cb60ba3).

- Dragging a card to the visible edge of a long board scrolls the active container. Weddy and WeLite passed the shared macOS WebKit regression for scrolling and saving the reorder. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/afaf9ae35bf879c7e0b94d3a9b824d28accef1c2).

- Weddy and WeLite render one hidden attachment viewer per board, with named native controls. The shared macOS WebKit audit verified the viewer before opening a card, while a card is open, and after returning to the board. The PDF navigation regression also passed. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/0f19eae458032ba878cfa7827ede79feaa7a94d8).

- The shared sign-in audit passed in macOS WebKit. Option-Tab reaches the password visibility button, and Enter and Space toggle visibility without submitting or clearing the password. [Shared test fix](https://github.com/wekan/wekan/commit/e7b885ffa039d476f8975ff035be6c0f54461be0).

- Weddy and WeLite passed the shared macOS WebKit regression for previous and next attachment navigation. It verified that changing or reopening a PDF creates a fresh native viewer. [Weddy change](https://github.com/wekan/caddy-wekan-plugin/commit/497bef8651ff05769938c230e274cfc55e7ef2e0).

- Weddy creates the native PDF viewer on demand and removes it when the attachment overlay closes. The shared macOS WebKit overlay test passed. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ab914161137f9cc238071a45ea2a886435ba5a31).

- Weddy's sign-up keyboard test passed in macOS WebKit using Option-Tab to reach the native password visibility buttons. It verified that Space and Enter toggle visibility without submitting and that Enter in the confirmation field creates the account. [WeKan test fix](https://github.com/wekan/wekan/commit/240975a427305c18fb1ad0670f761ec7d2988e8e).

- Weddy passed all 10 board membership tests and all 10 configured card viewing tests in macOS WebKit on ARM64. The run covered board access and member roles, opening and maximizing cards, copy links, and minicard title navigation. [WeKan test snapshot](https://github.com/wekan/weddy/commit/a645a2766bb79802c1c798bf81c7177717bbf394).

- Language menu labels identify their own language and reading direction. The shared LTR and RTL flag-layout cases passed in macOS WebKit and Chromium on Weddy and WeLite. Both apps retain the af_ZA catalog ID and expose af-ZA as the Afrikaans label’s HTML language tag. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/029ba95b5f762113c249b599d5fcd23c43c4b2bc).

- Private Shop orders retain the stock field ID used for each stock-tracked product at checkout. The Shop HTTP suite verified the stored ID. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/90570bc062c23d81677045975233fcb342fa0863).

- Changing the Shop stock custom field invalidates an outstanding checkout quote, even when both fields have the same quantity. The Go Shop suite passed. The [HTTP regression](https://github.com/wekan/caddy-wekan-plugin/commit/433cd9768e2c588bdf3bd535aa51b5b87998675f) verified HTTP 409 and confirmed that no order card was created. A [stock assertion](https://github.com/wekan/caddy-wekan-plugin/commit/5884bfbe8e3c481f15a5b17eafc9d963bda8fcf6) also verified that both product stock fields stayed unchanged. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c8442476b62da6ad5af7c0aaa712e4a998f327ab).

- Shop checkout and receipts offer SEPA only for euro orders. The Shop suite verified that other manual methods remain available in non-euro checkout. The [HTTP regression](https://github.com/wekan/caddy-wekan-plugin/commit/76d673276679dbd2612646c59c6583e82eccd2ff) verified that the USD checkout still offers invoice instructions and a checkout quote. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/9cd3e75bf85ce12932ef32b2c3df06337ca0360a).

- Shop SEPA QR receipts include the selected Finnish payment reference in the remittance text. The Shop test suite verified Finnish, Belgian, RF and reference-free payloads. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ea63b2accab30e8ebd44ad946c2b0a7282d45446).

- Shop SEPA QR receipts reserve four white modules around the code at every symbol size. The Shop test suite checked the generated PNG border and finder pattern. A macOS Core Image scan decoded the exact checkout payload from a generated receipt PNG. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6e9db7ceb4fa9f15cad8d93f47c2e8250dc65c5e).

- Private Shop order cards retain the original SEPA QR payload in structured billing data. The Shop HTTP suite verified the saved recipient, amount and reference. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/f24d15f76d14b42ba7067b27b9f77a0dcd8a0183).

- Story and task minicard badges expose their translated names to assistive technology. The board rendering test verifies both names. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c24b9d9189b5d7d47a9e9e63f14f7ceaef1ccbae).

- The Shop HTTP suite verified that resubmitting an existing order returns the original SEPA QR image even after the shop removes SEPA from its payment settings. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/c99e76218ecb32d9c6fe4f2e6f534e4f6232bae2).

- The Shop SEPA editor uses the shared WeKan translations for Account holder, IBAN and BIC. The Shop HTTP suite verified Account holder in English and Tilin omistaja in Finnish. [Finnish regression](https://github.com/wekan/caddy-wekan-plugin/commit/25289a8a6d015f7fe08446ebdfa3d6a2b15250ab). A catalog audit confirmed that all additions across 237 catalogs match the canonical WeKan values and that existing translations were preserved. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8ef15a4b7c3df08e89a28e35e85d9a33362b7e3e).

- The Shop receipt places the SEPA QR image alongside its recipient details. The image can shrink to fit narrow pages, and print styles ask the browser to keep each payment section together. The Shop HTTP suite verified the receipt markup. A macOS Chromium check loaded the QR image at 320 pixels, verified the print break rule and exported the receipt as an A4 PDF. The macOS Vision reader decoded the SEPA QR from the rasterized PDF and verified the recipient, EUR amount and RF reference. The Shop HTTP suite also checks that the served stylesheet contains the QR sizing and print rules. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/59a5f670100d5b974ab523087c35e3358cc4d290). [Change](https://github.com/wekan/caddy-wekan-plugin/commit/8deb40d26c40f83d69798120ba267352dbc39879).

- The Shop suite verified that clearing an optional SEPA BIC preserves the saved account and that the EPC QR payload keeps the BIC field empty without shifting subsequent fields. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/74ccafe3fe4adeaaea3e4d3f64d791f252652fca).

- Shop checkout and receipts normalize lowercase or spaced SEPA bank identifiers from saved settings. The Shop HTTP suite verified the normalized text and the receipt QR image. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ac77a0df07598e2c5ea65e0743ba7fd05775aa9a).

- The Shop settings HTTP regression verified that clearing all SEPA recipient fields removes the SEPA method and preserves the other payment options. The same HTTP suite verified that adding a replacement generates a new method ID and makes the replacement available to checkout. [Creation regression](https://github.com/wekan/caddy-wekan-plugin/commit/8cee155756f450d4dac5abecddfeb6f99959d08a). [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/70b2d0b2d6b6748c69db267540ce85546a59b3c8).

- The Shop SEPA editor checks recipient details against the receipt QR payload rules, including room for the maximum amount and order identifier. The Shop suite verified that both paths reject recipient names containing control characters. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/2f7bf6c2e5a06e6ddb214ba8021b9f6cad6d2bb5).

- Shop SEPA QR payloads require EUR amounts with two decimal places. The regression accepted 0.01 and 999999999.99 EUR and rejected zero, amounts above the maximum and malformed decimal amounts. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6b28f6bacb0a92b2f7cdd3c9d71778338ed1bd85).

- The Shop SEPA payload regression verifies that RF uses the structured reference field, Belgian references use the remittance text field, and a Finnish or absent reference uses the order number in that field. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/9210f49e6f5d24b93959e687753e71dde721be55).

- EUR Shop receipts show a locally generated SEPA QR code when valid recipient details are enabled. The Shop suite verified the EPC payload and the embedded PNG in the HTTP receipt. The macOS Vision barcode reader independently decoded generated images for RF references, Belgian references and order-number remittance, and each decoded payload matched the generated text. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/5cb1aab4f7aaa21498d1de2abf1d2492224ae2e6).

- The Shop HTTP suite verified SEPA details in checkout, the receipt, the confirmation email and the private order record. Disabling SEPA invalidated the outstanding checkout quote without creating an order card. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/cceff37f70b5ffaca7d0f3c212c5b35d1b1a17b6).

- Shop admins can edit SEPA recipient details and enable the method. Checkout includes the enabled recipient details as text. The Shop HTTP suite verified IBAN normalization, checksum validation and preservation of the existing payment method ID. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/ce3aa4097a8f460b9a3bb19e98e3d0aaf12993bd).

- The Shop settings HTTP regression verified that saving other payment options preserves an existing SEPA method, including its enabled status, ID and recipient details. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/18bbe82304e90d01cbd67f1f7cd509b0816ebdc4).

- The Shop checkout HTTP regression verified that disabling a payment link, PayPal.Me, or bank transfer rejects an outstanding quote without creating an order card. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/b6fcc14d389b068fb1f4a5ad6f1365f60420944a).

- Shop admins can enable or disable bank transfer, cash, cheque, manual invoice and custom payment methods while keeping their saved instructions. The Shop HTTP suite exercised the shared control with cash payments. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/14ef613ae194b17d7a81ccb8146eab3465143896).

- Shop admins can enable or disable PayPal.Me while keeping the saved recipient. The Shop HTTP suite verified both changes through the settings form. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/7ca5946df291c5042162470046caa92ed895bc60).

- Shop admins can enable or disable a payment link without clearing its URL or label. The Shop HTTP suite verified that the settings form controls whether checkout can offer the link. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/6c65e03a55bb25ba6411280a557fe22a4757a688).

- The Shop settings HTTP regression verified that changing a disabled payment link preserves its ID, keeps it disabled and saves the revised URL and label without adding another method. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/55c878ff50bdd7a574dfea84ea556e88e8e578d5).

- The Shop editor can edit existing disabled payment methods while preserving their disabled status. The Go Shop suite verified that checkout still excludes those methods and that the editor prefers the active entry if both exist. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/d6976fadde91446ad2e3d7cd6d20f039574974c2).

- The Admin Attachments HTTP regression verified that simultaneous S3 bucket and region edits survive a secret rotation. A blank secret submitted with the bucket edit preserved the rotated value. [Regression](https://github.com/wekan/caddy-wekan-plugin/commit/ce412466744982ced11efe449d68852193158930).

- The Admin Attachments API writes only the submitted provider fields. This preserves updates to unrelated fields and keeps stored secrets when the submitted value is blank. The HTTP regression also verified that an empty provider configuration preserves existing settings. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/df0655f35730435dbc4f9bce953fbf9d71a3f9eb).

- The Admin Attachments API validates local storage settings against each provider’s schema. The HTTP regression verified that filesystem paths and GridFS write settings save correctly and that fields from other providers are rejected. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/c54451ab644d3462f1ba34ea36f21382a6ed2a4a).

- The Admin Attachments API enforces the WeKan ranges for migration batch size, delay and CPU threshold. The HTTP regression accepted both endpoints of each range and rejected values immediately outside it. [Change](https://github.com/wekan/caddy-wekan-plugin/commit/aedbfe1343f33d79b39004497893a61463bc1b79).

- OpenProject export uses the first eligible target version as the primary version when the original primary release is missing. The shared regression verified that both links point to the remaining version in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/6c72a1e81373d5fe1d840387a04f13296b679dca). [The shared cancelled-version regression](https://github.com/wekan/weddy/commit/028ab40311e9a52f3dd68b92228f2f5c3cb0b780) verifies that a cancelled primary release is excluded and both links point to the remaining version. It passed in macOS WebKit on both apps. [The shared ordering regression](https://github.com/wekan/weddy/commit/a78250f69f72fc0f17fcff3ca86971a79c5f9196) verifies that multiple eligible versions retain the card's assignment order when the primary version is missing. It passed in macOS WebKit on both apps. [The shared duplicate assignment regression](https://github.com/wekan/weddy/commit/b465c8fe5c0e600df05ce78b40421b42ffece3fc) verifies that each target version is exported once while preserving assignment order. It passed in macOS WebKit on both apps. A shared macOS WebKit test on both apps also verified that reimporting and exporting again preserves assignment order and the fallback primary version. [Round-trip test](https://github.com/wekan/weddy/commit/1cb2dfa7b254f7be2d25755a12a500ee86f7325d).

- GitLab export uses the first eligible milestone when the primary release is cancelled or missing. The shared regression verified that a cancelled release gives way to the next release and that the milestone ID and IID survive reimport. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/13a1535cf92a0cf50bdf7e641cefbb5b8b413ba7). [The shared regression](https://github.com/wekan/weddy/commit/30c6d608f358318aeab5b46d178f51f7e467216d) verifies the same fallback and round trip when the primary release is missing. It passed in macOS WebKit on both apps.

- Linear CSV export uses the first eligible milestone when the primary release is cancelled or missing. The shared regression verified that a cancelled primary release gives way to the next release and preserves its source milestone ID. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/8531a007b3e8b310b9ca299ce4463db2f532a19a). [The shared regression](https://github.com/wekan/weddy/commit/19543cd66409f2930967170e743739ffd65a0ad6) verifies the same fallback when the primary release is missing. It passed in macOS WebKit on both apps.

- Linear CSV export leaves the cycle name blank when an issue is assigned to an excluded sprint, even if a Cycle custom field contains its old name. The shared cancelled-cycle regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/0af6a856e63b629864d52f19388001ad78e2069e). [The shared regression](https://github.com/wekan/weddy/commit/5bb5e3e5d1cbab99585c2f01b1902ec67d97e070) verifies that missing sprint and release targets also leave planning fields blank while retaining the issue. It passed in macOS WebKit on both apps.

- The shared Linear CSV export test verifies that excluding Scrum leaves cycle numbers, cycle dates and milestone fields blank while keeping the issues. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/98b788b4c7e404fc2fd0e61d92369b834e2db548). [The shared custom field regression](https://github.com/wekan/weddy/commit/28aaedf1631eb4ec682499d83601c27af3ebbbd9) verifies that selecting Custom Fields still exports the stored cycle name without its Scrum assignment. It passed in macOS WebKit on both apps.

- The shared Linear CSV round-trip test verifies that two issues assigned to the same project milestone re-export with its original ID and name. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/53addb5f2d04a4e092878bd74abf1d722efdb510).

- Linear CSV export preserves valid source cycle numbers and reserves them before numbering local sprints. The shared regression verified that both issues from imported cycle 4 export with that number in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/9b04c859d3d01f49e550db99c59dbe4573f3ebf3). [The scoped export regression](https://github.com/wekan/weddy/commit/917eee1aacaa74216b72d49005707e4250ad9a97) verifies that a local sprint receives cycle 2 even when the imported sprint claiming cycle 1 is outside the card selection. It passed in macOS WebKit on both apps. [The collision regression](https://github.com/wekan/weddy/commit/799d2d57d83502d8de0bb147f00ef4c0764e33d5) verifies that two imported sprints claiming cycle 1 receive distinct numbers on export. It passed in macOS WebKit on both apps. [The safe integer regression](https://github.com/wekan/weddy/commit/345d5f59c92958507e18cd2345ca6567e892c04d) verifies that the largest safe number is preserved while an out-of-range value receives a generated cycle number. It passed in macOS WebKit on both apps.

- Linear CSV import combines the first valid start and end dates supplied by issues in the same cycle. The shared regression verified that a later valid end date is kept after an invalid value and that both issues are assigned to the same sprint. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/c7be1a7248067ddb94c053e87a713f2795ca6d8e). [A second shared regression](https://github.com/wekan/weddy/commit/b67de6e336559038a4cd37bf10c57de49d948a36) verifies that reversed dates split across issues are reported and omitted while both issues keep their sprint assignment. It passed in macOS WebKit on both apps.

- Linear CSV import preserves a valid cycle date when the other date is malformed and identifies the omitted date in the import report. The shared regression verified a valid start and invalid end in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/281ef877ee6189f8f724f4f0762214c56d3cb319).

- The shared Jira importBoard regression verifies that selecting Scrum creates a sprint and a release and links the issue, while excluding Scrum keeps the issue without those records. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/47679ab47823c3ca6febffdc09d1fa0cca4151f4).

- The shared Asana importBoard regression verifies that selecting Scrum creates a release and links the milestone card, while excluding Scrum keeps the card without a release. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/2e0f7224302c795556501956f0ad2cf25510128c).

- The GitLab importBoard method honors the Scrum selection in importFields. The shared regression verified that excluding Scrum keeps issues and skips iterations, milestones and their card assignments. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f5864989b32fbd78045f83795156dbcfc59cbe6f). [The shared regression](https://github.com/wekan/weddy/commit/04e816573c248e31f30114e920aba40d723256d2) verifies that selecting Scrum for the same GitLab, Taiga and Linear inputs creates planning records and card assignments. All three cases passed in macOS WebKit on both apps.

- The Linear CSV import form lets users omit Scrum planning while keeping issues. The shared regression verified that clearing Scrum settings skips cycles, milestones and their card assignments. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/c85e85abe6b8d7f5fbc2e0626368112b4a8682e8). The importBoard method honors the same Scrum selection when importFields is supplied. [Shared method tests](https://github.com/wekan/weddy/commit/069e26a74954b11bea01de0addb574dd8b632ada).

- The Taiga JSON import form lets users omit Scrum planning while keeping stories. The shared regression verified that clearing Scrum settings skips milestones, sprint assignments and backlog ranks. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/9f1db98b8f981589e36483bdd1697d3708c2e69a). The importBoard method honors the same Scrum selection when importFields is supplied. [Shared method tests](https://github.com/wekan/weddy/commit/069e26a74954b11bea01de0addb574dd8b632ada).

- The OpenProject JSON import form lets users omit Scrum planning while keeping work packages. The shared regression verified that clearing Scrum settings skips sprints, versions and their card assignments. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/ae421ec6045048abf696f6d79a459b7cd85084a4). [The shared importBoard regression](https://github.com/wekan/weddy/commit/51097a68617734106daf6391f4a382ffdb22d4ba) verifies both including and excluding Scrum through importFields on the same input. It passed in macOS WebKit on both apps.

- Pivotal CSV import lets users omit Scrum planning while keeping imported story estimates. The shared regression verified that clearing Scrum settings skips sprints, assignments and the estimate source while preserving the Story points value. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/5f38918299855540e5d7cf379e0e687cc02a2346). The importBoard method honors the same selection when importFields is supplied. [Shared method regression](https://github.com/wekan/weddy/commit/0acf8cc7ba300738e22a232ef7f9a50ed6f0fdae). [The shared Scrum-enabled test](https://github.com/wekan/weddy/commit/04d68885c6f97bdf9161f0a491ebfff2985f0f08) verifies that selecting Scrum for the same CSV imports the sprint and assigns the card, and uses the new Story points field for estimates. It passed in macOS WebKit on both apps. [The shared people mapping regression](https://github.com/wekan/weddy/commit/d3699d5b9fe124ff3f96c5885d7b1d002411d25a) verifies that mapping an external owner to an existing user preserves the Scrum exclusion. It passed in macOS WebKit on both apps.

- The shared Pivotal CSV regression verifies that excluding Scrum omits the Iteration column and excluding Description leaves the description blank. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/85c124ab57c5c8642dfcc9b12ec318135a9746ca).

- The shared Pivotal CSV test verifies that selecting Comments exports the comment text, mapped author and original date, and excluding Comments omits the column. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/0f7e9fa9fc9af265fbafcadbdf61da7d51d7f031).

- Pivotal CSV import assigns each label once per story, including when a label repeats the story type. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/b9a9cf54616c7c70ab5a7d5a2fef3a5418a6ca22).

- Pivotal CSV import orders lists by workflow state even when stories arrive in a different order. The shared regression verified Unscheduled before Unstarted in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/1c17f4e5edbdf1c8d1569017114e6a573cba88c3).

- Pivotal CSV import reports unsupported columns. The shared regression verified that an extra column appears in the report without creating a custom field. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/2f270adb861b8b30312c4809825ed7596bbdce18).

- Pivotal CSV import reports stories skipped because they lack a title. The shared regression verified that the other stories still import in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/9e41abcadd8fe6a0e878185f74cb0b6eca6e6784).

- Pivotal CSV import reports invalid story dates. The shared regression verified that an impossible deadline appears in the report and leaves the card due date unset in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/77a8196e3da8433ebd1d98bed518530004e97d94).

- Pivotal CSV import reports invalid estimates and priorities while accepting -1 and none as absent values. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/8d25c4fd9ea3b38991e151c0a1afa204d38cc35d).

- Pivotal CSV import uses the feature label for blank and unknown story types, reports unknown types, and recognizes known types regardless of case. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/cfa445610ac52726ea8b25ee1e90749fc28f2dd4).

- Pivotal CSV import places stories with a blank state in Unscheduled and stories with an unknown state in Unstarted. The import report identifies the unknown state. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/99de6417a6d6fec8971f8967cb619d5f93755ddc).

- Pivotal CSV import reports skipped Git branch and pull request references by story. The shared regression verified both warnings in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/7cd713e06d12ffa6fb15e0f30526068c76b2d43b).

- Pivotal CSV import preserves unresolved blockers that reference one imported story as card dependencies. The shared regression verified the new local card link and that a resolved blocker creates no dependency. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/96be9ded3049aa71c841fd1dba4ce2bda854ef27). [The shared import report regression](https://github.com/wekan/weddy/commit/fe40b44302dda96f91197eb5c0d0587bb98f5eff) also verifies warnings for resolved blockers and blockers that reference multiple stories. It passed in macOS WebKit on both apps. [The missing-target test](https://github.com/wekan/weddy/commit/2b65f8f4b1740104d25ce333e92ed06e2cac1e7f) verifies that both importers report a blocker whose target is absent from the CSV and leave it unlinked.

- Pivotal CSV import preserves checklist completion when Task and Task Status columns are grouped separately. The shared regression verified both completed and incomplete tasks in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/016435735c825a91b53707dad8c20e4720dda4c8). [The round-trip regression](https://github.com/wekan/weddy/commit/1c387d5a4b4cbfa961ddc5fc8b4206034367eeb3) verifies that selecting Checklists re-exports the items in order with their original completion status. It passed in macOS WebKit on both apps. [The field selection regression](https://github.com/wekan/weddy/commit/401773f250be75f92fdf935f3dbf344f6bcdc62d) verifies that both apps omit Task and Task Status columns when Checklists is excluded.

- Pivotal CSV import sets the board's Scrum estimate source to the imported Story points field and uses points as the unit. The shared regression verified the new field ID in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/a57d0f9f9eb9c8e875b7874f96a28314a80924b1). [A second shared test](https://github.com/wekan/weddy/commit/6c633f0b11f3465572b6b956a122d486168a82c2) verifies the same settings for a fractional estimate on a board without iterations, with Scrum left disabled. It passed in macOS WebKit on both apps.

- The shared Pivotal CSV round-trip test verifies that selecting Custom Fields exports a zero estimate and valid priority, and leaves the fields blank for the unestimated sentinel and an invalid priority. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/dd4d8296dab36cfd9e6c185a54811b463bd1b805). [The field selection regression](https://github.com/wekan/weddy/commit/ab806f619ffc289ba1a7eb01bd762e6d0f59c4f7) verifies that both fields remain blank when Custom Fields is excluded.

- Pivotal CSV import restores text starting with an equals sign from spreadsheet-safe exports. The shared regression verifies that a description keeps its original text on import and receives the protective apostrophe on re-export. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/a702ef2e2ca3752960bb25c2eb7abf02e588583f).

- The shared Pivotal CSV test verifies that the Make them all me option maps the imported story owner to the importing user and re-exports that username in Owned By. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/8b52c06636d43a63d7405edf8df501aabbd58d13). [The shared regression](https://github.com/wekan/weddy/commit/a2c37c846458e7e95f6dd9c9811e37e45c49116e) also verifies that two source owners mapped to the same user produce a single Owned By column on re-export.

- The shared Pivotal CSV test verifies that an external requester name survives import and re-export with the People fields selected. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f6d56a9104adbb93e1dd0bce13a43bef00cb68d2). [The field selection regression](https://github.com/wekan/weddy/commit/9cf7086ce9b55b6458085b623adc25baae852bde) also verifies that excluding People leaves Requested By and Owned By blank.

- The shared Pivotal CSV round-trip test verifies that a release retains its deadline and an ordinary story exports with a blank Deadline field. The test passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/e3ca1705fa44b35ad40d014e5b76bdb1c90e90e9). [The field selection regression](https://github.com/wekan/weddy/commit/66111e123123e4c57e32e59babf073800263de39) verifies that both apps retain the release type and leave Deadline blank when Dates is excluded and Labels is selected.

- Pivotal CSV import preserves accepted stories as completed cards. The shared regression verifies that an iteration containing only accepted stories is skipped while its cards are still imported. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/6a2b74d289760c08d2f3142e5e38e14b2869f271). [The round-trip regression](https://github.com/wekan/weddy/commit/cd010b357252bb6d0d6116e46697ed64e441f41f) also verifies that both apps re-export the card as accepted with its original acceptance date and no iteration assignment.

- Pivotal CSV import preserves the full comment text when its apparent author and date suffix contains an invalid date. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/cf6576b991a411ba763ac1b02713b5d7a31f10f5).

- Pivotal CSV import recognizes numeric dates in comment metadata and keeps the comment body separate. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/ead8835b3b96a18b5024065c4e508e5e4b6a9cd2).

- The shared Pivotal CSV test now verifies numeric iteration dates split across stories. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/d8ea6f8331881c31df672fc5aa4fb33d77565f1f).

- The Weddy macOS WebKit import form test verifies service-specific attachment credential fields for Jira, Deck, OpenProject, Asana and GitLab, and confirms that Trello, Zenkit and Gitea omit them. Token fields start empty and use password inputs with the new-password autocomplete hint. [Test](https://github.com/wekan/weddy/commit/cc19a686ebba020cea3212e93afc62513f02c8ae).

- Two Weddy macOS WebKit tests verify that site admins can save the instance's tray grouping and board admins can schedule an individual webhook without changing the board's delivery defaults. The tests restore the original settings and remove the test webhook. [Tests](https://github.com/wekan/weddy/commit/4a4224b34718843cdb1067d1c333b6ce0119e3a4).

- Two Weddy macOS WebKit tests verify that the notification recovery report re-enables its controls after a delivery lease is released without a page reload, and stops polling when no delivery is active. The test releases the lease after the browser displays the reservation. [Tests](https://github.com/wekan/weddy/commit/801b9adf37431562a069ab02b92a122c09b90a5b).

- The Weddy macOS WebKit test verifies that a board admin can grant read-only members permission to add cards to one list. The other list hides the composer and refuses the same form submission. [Test](https://github.com/wekan/weddy/commit/d030f153a985e9188a9c7d8c9c733799bb04193e).

- The shared History test verifies that selecting a REST label deletion in the History table restores the board label, its card assignment, and its original position. It also checks the author and source shown in the table and verifies the restore audit row. The test passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/4e06e665db2f6c90793315fb7d0735df8a6bb5e5).

- Pivotal CSV import preserves planned start and end dates when different stories supply them for the same iteration. Both stories keep their sprint assignment. When dates supplied on different rows form a reversed range, import drops both dates and preserves both assignments. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/2fdbc723850c9680af5bc742bc07a0fe3295ee73).

- The shared Pivotal export test verifies that the largest safe iteration number is preserved while an out-of-range source number receives a generated value. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/8078d7ce5508f4b3101c6665ecd900d0e8635690).

- The shared Pivotal CSV regression verifies that two imported sprints claiming the same iteration number receive distinct numbers on export. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/06f228f92f4d606c81f8b27e256e43798abe6dd4).

- The shared Pivotal CSV test verifies that exporting one card preserves its full-board iteration number, even when a sprint outside the scope reserves a conflicting number. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f11c5c9136182ada3a0d20757747694126557c50).

- The shared Pivotal regression verifies that an imported iteration keeps its number even when a local sprint sorts earlier and would otherwise take that number. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/c16478835f802d59d3b5d73e8b3b3addac947e58).

- Pivotal CSV exports preserve original iteration numbers when available and reserve them before numbering local sprints. The shared regression verified original number retention through reimport in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/51b1bd5551ae44342cc2270c4388055ef6101210).

- The shared Taiga import test verifies that a valid sprint start date is retained when the end date is malformed, and that the report identifies the invalid end date field. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/c42d73b863b16a4db157cca8243fee574ef823c2).

- The shared Taiga test verifies that import retains the story assignment when reversed sprint dates are omitted, and re-export leaves out the undated milestone. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/e5576cb95e3600d377c82dec284e64e963745cf4).

- Taiga imports preserve planned sprints with reversed date ranges, omit the invalid dates and explain the omission in the import report. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/5ac1d10b9ef07b000be89cee42d5f08d7b08f74d).

- The shared Taiga import test verifies that a nested reference with a stale slug is reported and leaves the story in the backlog, even when its name matches a current milestone. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/e02467386bbdbd6ee797b1eb48bf5235d311b4a1).

- Taiga imports resolve milestone references supplied as objects. A supplied slug takes precedence over the name, so an older name can still resolve to the correct sprint. Both shared Taiga regressions passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/6d8f8b475d1669296a00dff7da760a7f4b6fae1a).

- The shared Taiga import test verifies that distinct open milestones with a duplicate slug remain assignable by name, while a story using the ambiguous slug stays in the backlog. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/8662d5ebeeda10f3890a707739e57fabb13c2ff1).

- Taiga imports leave stories with an ambiguous milestone slug in the backlog and include the original slug in the import report. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/e33a8f014da9ffc0a35b72ba093489fb8acf04fe).

- Taiga imports resolve story sprint assignments by milestone name or unique slug. The two shared Taiga import and round-trip cases passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/3266e9f669d0f4111a451ddaed1cca1539498752).

- Taiga milestones retain the same names and slugs in full-board and scoped exports, even when a milestone outside the scope reserves a conflicting slug. Both shared Taiga regressions passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/315efc5ed583ddcc06ee08449a4c863bdee06ea1).

- The shared Taiga export test verifies that selecting a card assigned to a cancelled sprint produces no milestone and leaves the exported backlog disabled. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/ff774e673342758a306633b4cf75861bf6ddce0a).

- Scoped Taiga exports include only milestones referenced by exported cards. The two shared Taiga regressions passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/9a94fa5b1f8c8191d29bd7dab8f0f501072dc4ba).

- Taiga exports reserve original milestone slugs before generating new ones, so an earlier sprint cannot take the slug of a later imported milestone. Both shared Taiga regressions passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f3952fe3422ed08e672f65c829fe5a088dc3307d).

- Taiga milestone exports keep generated slugs within 50 characters when duplicate names require a suffix. The shared round-trip passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/b98e1525c398eee836555647b60571f61c674a6e).

- The shared retrospective creation test verifies that exactly one board creation activity is attributed to the creator on the new board. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f6c7bb05a6f9d6e36763db5b760cfcae41da2faa).

- The shared retrospective creation test verifies the redirect, private board, creator membership, default swimlane and four ordered meeting lists. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/df42a2fdb7cce52a90b2467ffca0d48e34f7629a).

- Retrospective creation returns 403 when disabled at the site or board level and 404 for archived boards. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/af9a566f5e7a84d3acc4a19de859ca8b305e23a9).

- The shared Scrum meeting test verifies that either a site or a board switch can disable its helper, including when the two switches disagree. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/dd79ba6b7911feb1811955c8b4ee0298c30c6fca).

- The shared Scrum meeting test verifies independent standup and retrospective settings at both the site and board levels. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/49d38e73d6f7db0be259020a443f4727dedb3226).

- The shared board Scrum settings test verifies that disabling standup and retrospective helpers is reflected in the meeting availability endpoint. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/ce9986d4cdde95ada61ffa2580d53935c2ca11e9).

- The meeting availability endpoint returns 404 for archived boards, including requests from board members. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/6e5fd8d8a33f093c0e601f741ef578e7a96aa007).

- The shared Admin Panel test verifies that site-wide standup and retrospective switches reach board members through the uncached meeting availability endpoint. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/b1016f18b07e8cfd5611b03ebe49347c69879c48).

- The shared Card History test verifies that redo preserves a newer cover and succeeds when retried after the conflict is cleared. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/18f623632d781ea8f4f7f36061edbe54e6aa56dc).

- The shared Card History test verifies that undoing a cover change preserves a newer cover and can be retried after the conflict is cleared. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/628ee88ad8ee84f6ba74e0a18f77e2ec4a5d2d48).

- The shared Card History test verifies that restoration skips a cover attachment belonging to another card and preserves the current cover. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/268bfe913877155acc2c22ed3a8fddc321ea29c6).

- The shared Card History test verifies that restoring Show List on Minicard updates the visible badge and records the source History entry. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/a1e4852b5cd050115e1700e07326becfdfdbd003).

- The shared Card History test verifies native undo and redo for Show List on Minicard. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/3c468136f85e07cc00559fc6eba19359f3d6576c).

- Card History records changes to Show List on Minicard, displays the previous and current values, and restores a selected value. The shared regression passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/be83302028902619be9fa04fcb430b1efa3c7e26).

- The shared tests verify that repeated REST and board-method copies give each copied list a distinct List Sync credential identity. Both cases passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/7e65d742ebb1957fafb9ae29d79c5496c06a9d0f).

- The shared board-copy tests verify that REST and board-method copies leave List Sync credential records linked to the original list. Both cases passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/3cdc5d8548d24eb8f268501f3efb5da4ffa47cb9).

- The shared cross-board REST list-copy test verifies that reusing a matching destination preserves both existing cards’ List Sync bindings while the new card has its own local state. The test passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/f8396804cdb4a2918a35d73e0f4816dfe49d95d4).

- The shared board-copy tests verify that REST and board-method copies leave List Sync credential generation, the credential fence and write-back errors on the original list. Both cases passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/00e7d8f3c82977e40f776c7198de89d1a046d6e3).

- The shared History test verifies that undoing and redoing WIP enablement through board methods preserves the configured limit and soft flag. Both WIP History cases passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/16581db5412bc18c10fea81451253dd4ffe9ac71).

- The shared list History suite verifies that undo and redo of a REST WIP edit restore the limit value and both enabled and soft flags together. Both WIP History cases passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/6b756616ba1c107f8b46f27bee8ab6f8dc92f54d).

- The shared Asana regression verifies that Subtasks exports parent links and Checklists exports embedded checklist items. Both field selections passed independently in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/afd38a020b6867180cba51779e9f56128d148653).

- Asana exports retain explicit task completion when Dates is deselected and omit the completion timestamp. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/955b2672233e71a982d732f9c6d9e7e52c0304e9).

- The shared Asana round-trip verifies that the task permalink survives alongside the notes in the card description. It passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/a524c8b53b13166dc8b64232a738f56e93f7506c).

- The shared Asana regression verifies that a board with no cards retains its release, planned end date and source ID across repeated transfers. It passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/65f7a274059f44b1982b48b3c0bd796ad498b482).

- Asana reimport restores release assignments and ignores card parent and blocker links that point to milestones exported solely to represent Scrum releases. All three shared Asana cases passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/d435825bcd11b406ba9cc9aa8d634ed8a27fb57a).

- Asana round trips preserve the order of secondary releases assigned to a card. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/dbe21da1f0a9f86e9edf48f75a181d4e3695cedc).

- The primary release of a card with multiple release assignments survives an Asana export and reimport. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/b0832dfe81ef543139197332185e550f81fa9b02).

- Asana imports and exports preserve multiple release assignments per card. All three shared Asana tests passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/7e33a7e069ce4d03ee951631077b3fb98c45e925).

- Full-board Asana exports with Scrum selected preserve cancelled releases and restore their state on reimport. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/b6178d31dd6fca82ebd2e757476586d15a7eb341).

- Milestones generated for Scrum releases restore releases and assignments without adding milestone cards on reimport. All three shared Asana tests passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/ed6afe20a7cbccf1d4c184066f3727b9f237c319).

- Asana milestone exports reuse the original milestone ID when available and unique in the export. The shared regression verified original ID retention after reimport in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/ac5f45e02735a00afbf2476a5dcec64d0e71fc0b).

- Full-board Asana exports with Scrum selected include unassigned releases. Scoped exports include only milestones linked to the exported cards. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/85d89d093dfddbe5336a6475ee99d1a6a4aafbe4).

- With Scrum selected, Asana exports include assigned releases as milestones, with release dates and dependencies that restore card assignments on reimport. All three shared Asana tests passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/2771e5c450e948a3522f7d67ddf3b4ecf961e706).

- Asana exports carry the board title as the project name, and imports use the project name as the board title. The shared round-trip passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/30ecb9fb1b02fa2b9025d6ae0106aca5b12284af).

- Asana imports accept recorded minutes supplied as numbers or numeric strings. The shared round-trip verified that 75 minutes imports as 1.25 hours and exports as 75 minutes in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/fd7d8157c82d499ac946de894337d79812de3670).

- Asana exports include section IDs so cards in distinct sections with the same title remain in separate lists after reimport. All three shared Asana tests passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/10642549d83d7a8042e0d075d14f8e16c31c4097).

- Asana transfer preserves explicit completion and completion dates independently of section titles when Dates is selected. All three shared Asana cases passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/240c60be0776a204973801cf3853acfd11e9fb2c).

- The shared Asana round-trip verifies text and numeric custom fields, including zero, when exported field entries contain names without Asana IDs. It passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/2c6cb3faaefcad3b29b999c8a1e9d771680034cf).

- The shared Asana round-trip verifies that parent links, blockers and completed checklist subtasks survive export and reimport. It passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/31032ec74fc7039ba6a9584ad8c50ad1747482d6).

- Asana imports preserve blockers listed under either dependencies or dependents and store a single link when both describe the same pair. All three shared Asana import tests passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/87198f6f5bb9bbcef683c594de652ff44594de31).

- Shared Asana import coverage verifies parent links, blockers and checklist-only subtasks. All three shared Asana import tests passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/30b54bcd495a201e917f3a788a3c484e68d4a9f3).

- The Asana import form can omit Scrum planning while keeping milestones and their blockers as cards. Both Asana import cases passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/e79cc4a98df3959259c1633094d629269be9649c).

- The shared Asana import test verifies warnings for missing blockers, overlapping milestone assignments and reversed milestone dates in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/45dc3cf841317bd91d387d2b2c334039923252a5).

- The shared Asana import test verifies milestone dates and states, plus card assignments from dependencies and dependents. It passed in macOS WebKit on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/commit/b924b9e8d6065e670f3339991257b05dc2c5b8da).

- Generated GitLab planning IIDs stay within the safe integer range when an imported IID reserves the maximum value. Both shared planning regressions passed in macOS WebKit on Weddy and WeLite. [Boundary test](https://github.com/wekan/weddy/commit/f0e441f8a668ba133956f3048aa5ad23dbbe65f1).

- GitLab export reserves imported iteration and milestone IIDs before assigning generated IIDs to local records. The shared collision regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/41f06ef38d6a60bfb98ec97047616aeda9b207af). Reimport and re-export preserved original and generated IDs, IIDs and issue assignments. [Round-trip test](https://github.com/wekan/weddy/commit/fe9402356b22f3df14bd1e32faa7664c14f1841a).

- GitLab iteration and milestone transfers retain the original IID alongside the global ID when the two differ. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/707e8c806d0c7e284e655767661543383aecb9c3).

- GitLab exports retain original numeric iteration and milestone IDs when Scrum is selected. Issues sharing an assignment export the same planning ID. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/bb0371cb0f6d646bb098eda87f86581802757c2d). The shared test also verifies that locally created sprints and releases receive IDs that do not collide with imported ones. [Mixed planning test](https://github.com/wekan/weddy/commit/bd863f3c13289605feec35415510153839e95f09).

- GitLab task completion round-trips through the Tasks custom field, including zero completed tasks. Exports omit it when custom fields are deselected or the issue has no task counts. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/4d8ec48c356c52eba299af8a97af7deca772f00c).

- GitLab issue weight round-trips through the numeric Weight custom field, including zero. Exports omit it when custom fields are deselected or the issue has no weight. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/376a860fbe5234d79a7d2e849c51760a584ebb9a).

- WeLite imports GitLab recorded spent time in hours alongside the estimate and exports both back in seconds when selected. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/7329c516267640e428b4365934f3cba0504d77ba).

- WeLite imports GitLab, GitHub, Gitea and Forgejo issue estimates as numeric hours and exports them back in seconds. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/ddbc648bdef58986b5d9934fb2f1df5054d218a0).

- GitHub, Gitea and Forgejo exports convert selected legacy decimal-string time estimates from hours to seconds. WeLite now matches Weddy for these stored values. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/58439d7e9ba1eb378e2df4b8dad966beb93e4d7f).

- WeLite GitLab exports map the selected Time estimate (hours) custom field to time_estimate in seconds, alongside total_time_spent when Dates is selected. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/e9c649758e597844d2809ab7b6b833d0d43dcc12).

- Zenkit exports preserve selected typed custom fields, including numeric zero, unchecked checkboxes and dropdown labels, and omit them when deselected. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/c984ea2577a4bc7c692bb4aabd52375588dc1979).

- Scoped imports with cards and swimlanes but no lists create one fallback list per occupied swimlane. Cards keep their swimlane and each fallback list gets a distinct List Sync identity. All ten shared scoped export and import cases passed in macOS WebKit on both apps, including the single- and multi-swimlane fallback cases. [Shared tests](https://github.com/wekan/weddy/commit/c39fad016d8ba840bf76c2323f4a060cf22e0bf1).

- Scoped swimlane imports from JSON and ZIP now create lists in the imported swimlane on both apps. The new lists get fresh List Sync identities and the original lists retain their settings. All eight shared scoped export and import tests passed in macOS WebKit on both apps. [Shared tests](https://github.com/wekan/weddy/commit/b6b686678d65dbe9a86a9cd092624ca01d9ef74a).

- Scoped list imports from JSON and ZIP give the new list a fresh List Sync identity and leave the source settings and status mapping on the original list. Both cases passed in macOS WebKit on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/4c99f3e568f6c8557e5f2ca19bf8acdb35fabd26).

- Weddy and WeLite create a fallback list with a fresh List Sync identity when a board import supplies cards without any lists. All 11 shared List Sync copy and import tests passed in macOS WebKit on both apps. [Shared tests](https://github.com/wekan/weddy/commit/3a1f4a7dc265613ed12f5dc48824ea887013b951).

- Full board copies through REST and the board copy method give copied lists fresh List Sync identities and leave source settings, status mappings and card bindings on the original board. Both shared regressions passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/f6d8283d4353d2db2c1b7f76324ae36da5c4ac12). [Method test](https://github.com/wekan/weddy/commit/923a2c218ad0803aadb47a38f04205c2a04dfa51).

- Cross-board swimlane copies leave List Sync status mappings on the original lists. Shared macOS WebKit tests passed for both REST and method copies on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/da1790e70146500b656eba47cca2877ac69e7b06).

- A cross-board REST list copy that reuses a matching destination list preserves that list's own List Sync status mapping. Shared macOS WebKit coverage passed in both apps. [Shared test](https://github.com/wekan/weddy/commit/bfc48dc65583f359bfc508a3e3a835d1ea84863a).

- Board imports and standalone and REST list copies leave the source's List Sync status mapping behind. All three shared regressions passed in macOS WebKit on Weddy and WeLite. [Shared tests](https://github.com/wekan/weddy/commit/b1c35771b85d39108eacc7c4a1bee7edec9788fb).

- WeLite shared-storage imports assign a fresh List Sync credential identity to each new list, including imports without Scrum data. The shared macOS WebKit regression verifies that importing the same board twice creates distinct, nonempty identities and leaves both lists detached. [Shared test](https://github.com/wekan/weddy/commit/ba3b7724d984522df54c2200864fc62c4db03683).

- All eight shared List Sync copy and import tests passed in macOS WebKit on both apps. Coverage includes card, list and swimlane copies, invalid REST copy options, reuse of matching lists and source detachment on board import. [Shared tests](https://github.com/wekan/weddy/commit/198909d815c1b628935c07de4cc193f3d1db2315).

- Lazy String Template ranges with a greedy optional literal-alternative body can cap long required counts by subject width while preserving the final empty iteration. All 17 shared wide-repeat regressions passed in macOS WebKit on both apps, including the case with 1,200 required iterations. [Shared test](https://github.com/wekan/weddy/commit/70102d7e74282f32ded44bf1bd769ff653ba7f5a).

- Wide nullable String Template ranges clear earlier nested captures when the last required iteration matches empty. The shared regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/95ef0b7a2789eed98b8f11a32b1d852f0b798000).

- Portable String Template regex supports open-ended nested repeats of nullable literal branches within the existing work budget. Optional iterations must consume text, so subject length bounds their number. The Pascal suite passed with PCRE2 loading disabled and the shared browser case passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/4e0edfb1471658c52ff4f303ff10964035d22ba4).

- Portable String Template regex supports finite nested repeat ranges with nullable literal branches. Required iterations may match empty and optional iterations must consume text. The Pascal suite passed with PCRE2 loading disabled, and the shared case passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/145ea47df18f4d5920ca36bf30c9af320f25d9f4).

- Portable String Template regex supports fixed nested repeats with literal branches that can match empty. The Pascal suite passed with PCRE2 loading disabled, and the shared case passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/c656a96b594e15291dcb0bbbc84ce336dae5f791).

- Wide nullable String Template repeats can use the number of viable start positions to limit expansion when the shortest branch gives an overly broad bound. The shared short-suffix regression passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/e7f2593b9dd8ce551f907c6c81249ef4d66f949f).

- Portable String Template regex accepts zero-minimum and open-ended quantifiers on nested noncapturing alternatives whose branches consume text, within the existing work budget. The Pascal suite passed with PCRE2 loading disabled and the shared open-ended case passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/6c1b61b90034501868351ec9001bb100c98e3294).

- Shared macOS WebKit coverage verifies wide nested String Template repeats on minicards and card details in Weddy and WeLite. Weddy expands small noncapturing group counts when RE2 rejects their combination with long inner runs. [Shared test](https://github.com/wekan/weddy/commit/290369b954c1282075f6fddf9f3cb1cdc9f479c4).

- Portable String Template regex supports positive bounded quantifiers on nested noncapturing alternatives in literal sequences. The Pascal suite passed with PCRE2 loading disabled, and a shared macOS WebKit test passed on both apps. [Shared test](https://github.com/wekan/weddy/commit/d6da139eac102ae2d3018c2e8a1417568b501a80).

- Portable String Template regex supports nested noncapturing alternatives inside literal sequences in nullable repeats. The Pascal suite passed with PCRE2 loading disabled, and all nine shared wide-repeat cases passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/642dd5efa78dbde77d44caf93c044941bb56e6e4).

- The portable String Template matcher supports alternatives made of sequences of literal runs in nullable repeats, including greedy and lazy run lengths. The Pascal suite passed with PCRE2 loading disabled, and all eight shared wide-repeat cases passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/2c5d01e638d8761810e84164bbc79eac2957e5e7).

- The portable String Template matcher supports variable-width single-literal runs as alternatives in nullable repeats. It honors branch order and greedy or lazy run lengths. The Pascal suite passed with PCRE2 loading disabled, and all seven shared wide-repeat cases passed in macOS WebKit on both apps. [Shared test](https://github.com/wekan/weddy/commit/60e3728663f1a3faa802aa102ab0a37f9c17dd0d).

- Wide nullable String Template repeats clear nested captures omitted by the final consuming iteration. Shared macOS WebKit coverage verified bounded and open-ended cases on minicards and card details in both apps. [Shared test](https://github.com/wekan/weddy/commit/7ea929c43198fad9881535272ce531a688718199). [Open-ended test](https://github.com/wekan/weddy/commit/ac3c855c0c95f07965d82282e1f188afb51229d0).

- Open-ended nullable String Template repeats also preserve the final capture across fixed literal branches of different widths. The portable Pascal suite passed with PCRE2 loading disabled, and macOS WebKit verified the result on minicards and card details in both apps. [Shared test](https://github.com/wekan/weddy/commit/da978723a25c4788837dbbc1c93f359badc8e617).

- Wide nullable String Template repeats now preserve the last capture across fixed literal alternatives of different widths in WeLite's portable matcher. The full portable regression suite passed with PCRE2 loading disabled. Shared macOS WebKit coverage passed on minicards and card details in both apps. [Matcher](https://github.com/wekan/welite/commit/cdbebacc9b1a80e86e3b06b5a1d1f0e287cbbbb8). [Shared test](https://github.com/wekan/weddy/commit/ab005be425f3321f83729a17831c7aa91dc41a6d).

- The shared [card copy dialog test](https://github.com/wekan/wekan/blob/1e44a1ffc174b4e7070c4421e4a67e0cd45f9f3f/tests/playwright/specs/card-copy-boundary.e2e.js#L59) passed in macOS WebKit on both apps. The dialog creates one card with the new title and preserves the source title.

- All 21 [shared History field tests](https://github.com/wekan/weddy/commit/ca4c879041769669c5205c6def1f50da6f9ed68b) passed in macOS WebKit on Weddy and WeLite. Coverage includes restoring card text, dates, people and labels, swimlane colors, completion and overtime flags, and exact spent time. The suite also verifies list and swimlane deletion summaries and the back arrow in both text directions.

- REST bulk label requests update valid cards and list missing IDs in notFound. Shared macOS WebKit coverage verifies both outcomes in one request. [Shared test](https://github.com/wekan/weddy/commit/74fa8d1dfcdb3b6adbb9648539aea7d4709363b9). Requests containing only missing cards return HTTP 200 with an empty updated array and list every missing ID in request order. [All-missing test](https://github.com/wekan/weddy/commit/e03cf4938adc85be1b79894c2240bc728e16e690).

- Bulk selection responses now include saved fields in updated and a notFound array while retaining cardIds. Shared macOS WebKit coverage verifies that the REST bulk label response returns the saved labels in request order. [Shared test](https://github.com/wekan/weddy/commit/191482f9e30a975dcbea5ea756f1bc3830079ab6).

- Shared macOS WebKit coverage verifies that a bulk member request retains a member listed for both addition and removal on every selected card. [Shared test](https://github.com/wekan/weddy/commit/4cb2ece00bcd5cd0580845d659f9c31bcfa2d16d).

- Shared macOS WebKit coverage verifies that a bulk label request retains a label listed for both addition and removal, matching WeKan’s remove-then-add order. An unrelated label stays in place and the added label appears only once. [Merge assertions](https://github.com/wekan/weddy/commit/be78b9478ba1a072085aed70adfeeee700d052f0). [Shared test](https://github.com/wekan/weddy/commit/78dc708ad01b57ad35972b15cfa2e9885d307fbf).

- Shared macOS WebKit coverage verifies that REST bulk label additions and removals update every selected card without creating label activity or watcher notifications. [Shared test](https://github.com/wekan/weddy/commit/cfb222359c2263cd960fcbd498839db10c158f43).

- Shared macOS WebKit coverage verifies that toggling a missing card label returns HTTP 404 and creates neither label activity nor watcher notifications. Successful changes notify a user watching both the card and the board once per change. [Overlapping watcher test](https://github.com/wekan/weddy/commit/03861298fd4dfe6d2b9f18818c2d9c941783428e). [Notification assertion](https://github.com/wekan/weddy/commit/aa79078f287582dcec6e38bf932d0914cdccfe78). [Shared test](https://github.com/wekan/weddy/commit/da4326ff7c2275efdc827f7e530b554266cdb535).

- Shared macOS WebKit coverage verifies that deleting the last text note hides the minicard count badge and restoring a note brings it back after reload. [Shared test](https://github.com/wekan/weddy/commit/2fc550ad7898f04d0dfc65482bc39e4717d70574).

- Shared macOS WebKit coverage verifies that a cross-board REST list copy preserves the matching destination list’s sync configuration, credential cleanup state and previous write-back error. [Shared test](https://github.com/wekan/weddy/commit/198909d815c1b628935c07de4cc193f3d1db2315).

- Copied and imported lists discard the original list’s last List Sync write-back error. All eight shared macOS WebKit copy and import tests pass. [Shared tests](https://github.com/wekan/weddy/commit/7ea9e8a4e28552965fc7b6be6e179a1cf418bcbe).

- New lists created by copying or importing start without the original List Sync credential cleanup generation and fence. All eight shared macOS WebKit copy and import tests pass. [Shared tests](https://github.com/wekan/weddy/commit/0245ec0cf245284221ccd28924e61ef8dd243411).

- All eight shared macOS WebKit tests for List Sync copy and import passed, covering card, list, swimlane and board copies, reuse of a configured destination list, and repeated REST board import. [Shared spec revision](https://github.com/wekan/weddy/commit/9b42913).

- Shared macOS WebKit coverage verifies that two REST imports of the same board create distinct board, list and card IDs and that both imports discard the original List Sync bindings. [Shared test](https://github.com/wekan/weddy/commit/9b42913d745f1306470260d8edf3c21a6d6039bc).

- Shared macOS WebKit coverage verifies that REST board import preserves card content while discarding external issue bindings and synchronization state. [Shared test](https://github.com/wekan/weddy/commit/a9f48be3b31e8195d18eecd16ec73df631ca5781).

- Shared macOS WebKit coverage verifies that a REST board import creates a new list identity and discards incoming List Sync source configuration, revision and credential identity. [Shared test](https://github.com/wekan/weddy/commit/66aee79169e20e1d7c37d86b56b0c0cce9c615d2).

- Board imports and copies now omit the original List Sync source and credential revision. Shared macOS WebKit coverage verifies that a full board copy leaves List Sync configuration and credentials on the original list. [Shared test](https://github.com/wekan/weddy/commit/d2812a284285ed9d82a181873def7a81d817de8f).

- New REST list copies drop the original List Sync source configuration and credential revision. Shared macOS WebKit tests verify that standalone and REST list copies retain the original list’s settings only on the source list. [Shared tests](https://github.com/wekan/weddy/commit/c7fd0a4efde864011348d2a3575569bd0a86df76).

- Shared macOS WebKit coverage verifies that cross-board swimlane copies through REST and the method leave the original List Sync settings intact and detach the copied lists. [Shared tests](https://github.com/wekan/weddy/commit/3cd9c4c65325544e76c78cc3195ca99665a099bd).

- Shared macOS WebKit coverage verifies that a cross-board REST list copy preserves the matching destination list’s credential record, revision and acting user. [Shared test](https://github.com/wekan/weddy/commit/a93a6a6b99b444d2b16a0d681345281858814764).

- Shared macOS WebKit coverage verifies that copying a list across boards into a matching destination preserves existing card content and sync bindings while leaving the new copy detached from source sync. [Shared test](https://github.com/wekan/weddy/commit/4a430531f7842a4cbc8154b1e0d88259db382a41).

- Shared macOS WebKit coverage verifies that Enter activates the focused minicard completion control and that its accessible name reflects the action available in each state. [Shared test](https://github.com/wekan/weddy/commit/7de8262771023f91c7489e8a1bc2bbc8db1a2fcd).

- Shared macOS WebKit coverage verifies that restoring a selected completion entry in card History updates the saved completion value and the minicard control. [Shared test](https://github.com/wekan/weddy/commit/981fd788865ecae76e2dd426e316f7e593ebb94a).

- Shared macOS WebKit coverage verifies that History undo and redo restore the saved completion value and that the minicard control reflects it after reload. [Shared test](https://github.com/wekan/weddy/commit/905f468e191613094df5b02650d8aff33ddc5835).

- Shared macOS WebKit coverage verifies that marking a minicard complete or incomplete records the old and new completion values in card History. [Shared test](https://github.com/wekan/weddy/commit/09598758a52002de37a691a4ca10476ddba97b6d).

- Shared macOS WebKit coverage verifies that the minicard completion control is hidden by default and can mark the card complete or incomplete after it is enabled. Both changes persist after reloading. [Shared test](https://github.com/wekan/weddy/commit/bd07aa146e964e281379991d8b42f22896e1b6e8).

- Shared macOS WebKit coverage verifies that an attachment can serve as the minicard cover only on its own card, even when another card on the same board references it. [Shared test](https://github.com/wekan/weddy/commit/1d66f8096371ae5e3f8a04bb380b2ff435d68226).

- Minicards only show covers backed by a live image attached to the card. Shared macOS WebKit coverage verifies that a stale reference to a deleted attachment stays hidden on the minicard and in card details. [Shared test](https://github.com/wekan/weddy/commit/c740782e0357d00fac8fa6df2d8ba56f303b6a8b).

- Shared macOS WebKit coverage verifies that deleting a cover attachment removes it from the minicard and card details. [Shared test](https://github.com/wekan/weddy/commit/6d7bd6972d29fd67c8ff8d5ead04cd8171c2fa02).

- Shared macOS WebKit coverage verifies that turning off the minicard cover preserves the saved attachment and the cover in card details. [Shared test](https://github.com/wekan/weddy/commit/6a15c08d92f10b887da2600d36f22dd818735a22).

- Shared macOS WebKit coverage verifies that turning the minicard dependency badge off and back on preserves the dependency count and custom icon. [Shared test](https://github.com/wekan/weddy/commit/2113e570f63c3262a333f27e4534a9e5983b0761).

- Shared macOS WebKit coverage verifies that the minicard vote badge updates its totals and highlights the viewer’s vote when it changes from positive to negative. Disabling and re-enabling the badge preserves the saved vote. [Shared test](https://github.com/wekan/weddy/commit/2072d390f1f0671174b60c00490eaedfb4ca4358).

- Shared macOS WebKit coverage verifies that linked minicard forecasts use finished cards from the source board and disappear when the viewer loses access to that board. [Shared test](https://github.com/wekan/weddy/commit/2d5f6300521b06d4820194d9b79c9b5d4034c635).

- Shared macOS WebKit coverage verifies that completing a card hides its minicard forecast and reopening it restores the forecast when enough finished cards remain. [Shared test](https://github.com/wekan/weddy/commit/8f26690c02097293d071375ae4ee425b6562d024).

- Align the WeKan plugin build with FerretDB by requiring Go 1.27.5 and using the selected golang.org/x/net version. Verified a read-only module build and the linked-minicard browser spec on macOS. [Plugin commit](https://github.com/wekan/caddy-wekan-plugin/commit/d9562b640cce9d9f1fcf2989ee1dcb61cf221a4e).

- Shared macOS WebKit coverage verifies that linked-board minicards show a folder icon pointing to the target board and hide the link when the setting is off or access is revoked. [Shared test](https://github.com/wekan/weddy/commit/bead6f19202fb2af5d1a3cafb1346fa88b3079a7).

- Restore the missing icons for linked cards and boards on minicards. Shared macOS WebKit coverage verifies the linked-card icon and source URL and confirms that the icon disappears when the setting is off or source access is revoked. [Shared test](https://github.com/wekan/weddy/commit/010a9466e81ed1568d899ff80b516d68c939e916).

- Shared macOS WebKit coverage verifies that turning off the Planning Poker minicard badge preserves the card details panel and the saved question and estimate. [Shared test](https://github.com/wekan/weddy/commit/34d3010626f8e93886859a021769c7b9210b66ef).

- Shared macOS WebKit coverage verifies that minicards show multiple locations in order, display angle brackets as text, and honor the location and recent activity settings independently. [Shared test](https://github.com/wekan/weddy/commit/717d15c404ca0ca668162c40dd791882ebeca247).

- Shared macOS WebKit coverage verifies that hiding completed checklist items preserves the minicard checklist count and completion styling. Turning off the count setting hides the badge. [Shared test](https://github.com/wekan/weddy/commit/d78714473d8694c340f736b89633403f02db3d56).

- Shared macOS WebKit coverage verifies that a subtask on another private board counts toward minicard progress only after the viewer gains access to that board. [Shared test](https://github.com/wekan/weddy/commit/5ac2cd4c322d8cde2207917baf3638b0631edc06).

- Shared macOS WebKit coverage verifies that linked minicards show attachment counts and names from readable source cards and hide both after source access is revoked. [Shared test](https://github.com/wekan/weddy/commit/6544f2b14acbfdfa90a78f405ed2036a2ccbfc81).

- Shared macOS WebKit coverage uploads two files, deletes one, and verifies that the minicard attachment count and names omit the deleted file and follow independent board settings. [Shared test](https://github.com/wekan/weddy/commit/82397d1084a688e1748d5926867c365481ca4cea).

- Shared macOS WebKit coverage checks the last named capture in a lazy repeat that matches each alternative in succession. [Shared test](https://github.com/wekan/weddy/commit/269f788f6c690ac017e23aa5c43bc24a55649b7c).

- Shared macOS WebKit tests verify that minicards and card details render named captures for lazy repeats of nested optional groups, including mixed CRLF and LF, and preserve the input when a required suffix is absent. [Shared tests](https://github.com/wekan/weddy/commit/d174255611fa9a3ee9b95bbb198842375a14edbf).

- Shared macOS WebKit tests verify that repeating a requester or assigner addition or removal preserves the card’s people list and creates no duplicate History row. Both tests also exercise undo, redo and restoration. [Shared tests](https://github.com/wekan/weddy/commit/68543ddaa3cafd3ac63f2e73e6101fe8eceba79e).

- Shared macOS WebKit coverage verifies that History displays member names when card members are added or removed and that restoring either row updates the card membership and records the restoration. [Shared test](https://github.com/wekan/weddy/commit/ca4c879041769669c5205c6def1f50da6f9ed68b).

- Shared macOS WebKit coverage verifies that a negative spent-time correction leaves the card unchanged and creates no History row. A valid correction still appears in History and can be restored. [Shared test](https://github.com/wekan/weddy/commit/f13c379140f915725b20090e3e3c85663d2d6979).

- Minicard member and assignee badges show the profile avatar when available and use initials as the fallback. Shared macOS WebKit coverage checks both avatar URLs and alternative text. [Commit](https://github.com/wekan/weddy/commit/2106fde4f36bfc050966f33845c73d06f62595c9).

- Shared macOS WebKit coverage verifies that member and assignee badges use the board-wide settings on older boards and honor separate minicard overrides. [Commit](https://github.com/wekan/weddy/commit/abdac310b117834802f2daa6f42eb05951261885).

- Verify the minicard issue type badge in macOS WebKit. The shared test checks the User Story icon and color, the fallback for a custom type, and that turning off the badge preserves the saved issue type. [Commit](https://github.com/wekan/weddy/commit/3d1950ecb73e912124aa9e8d824826449c3bdcbd).

- Verify the minicard sorting number in macOS WebKit. The shared test checks that the badge is hidden by default, displays fractional sorting numbers when enabled, and disappears when board-wide sorting numbers are disabled while preserving the stored number. [Commit](https://github.com/wekan/weddy/commit/2ff6379bdf7040184262d3ffba32f4367804a6ca).

- Verify minicard comment counts and previews in macOS WebKit. The shared test checks that the preview shows the latest three comments from the card and board, truncates long comments with an ellipsis, and can be enabled independently of the count. [Commit](https://github.com/wekan/weddy/commit/545c8416bb4cd387161c796ca3bb3a361345270b).

- Verify the minicard text note count in macOS WebKit. The shared test checks that the count includes only live notes for that card and board and that turning off the board setting hides the badge. [Commit](https://github.com/wekan/weddy/commit/19d27aeb86d58b5b8152944949647eee8fc43840).

- Verify the minicard creator badge in macOS WebKit. The shared test checks initials, avatar URL and alternative text, and confirms that disabling the badge preserves the card creator. A second shared test verifies that linked minicards show the source creator while the viewer can read the source card and hide it when access is revoked.

- Verify the minicard spent-time badge in macOS WebKit. The shared test checks duration formatting, overtime color, and hiding the badge for zero time or when the board setting is off. A second shared test verifies that linked minicards show the source card’s duration and overtime color while the viewer can read it. Shared macOS WebKit coverage also verifies Flowtime interruption and Pomodoro completion counts on minicards with active timers, and that both badges disappear when the timers are inactive. Turning off either display setting hides its badge while preserving the active session and count.

- Verify minicard stickers in macOS WebKit. The shared test checks sticker names, fallback names and highlight classes, then disables stickers through the saved board setting. A second shared test verifies that linked minicards show source stickers only while the viewer can read the source card.

- Board View uses two columns on desktop and one on narrow screens. Shared macOS WebKit tests verify English and Arabic layouts and open Time from the narrow menu. List Actions uses the same responsive columns. The shared test opens Set Width after switching to a narrow viewport. Swimlane Actions also adapts to the viewport. The shared test saves a swimlane color after switching to the narrow menu. Card Actions also adapts to the viewport. The shared test verifies the address passed to Copy Link from the narrow menu. Board Settings also adapts to the viewport. The shared test opens Date Settings from the narrow menu. Member Settings also switches between two columns and one. The shared test opens Edit Profile from the narrow menu. Card label pickers with at least eight labels use two columns on desktop. The shared test selects a label and opens Create Label from the narrow picker. Card Members adds a full-width search field and displays eight or more members in two columns on desktop. The shared regression filters the list without resizing the menu and adds the matching member. It also verifies the single-column layout on narrow screens and that clearing a search with no matches restores the full member list. Card Members now displays a localized No results status when the filter finds no matches and clears the status when results return. Pressing Down Arrow in the search field focuses the first match so it can be selected with Enter. Opening the picker focuses search, and Escape returns focus to Add Members.

- Long list titles wrap within the header while the collapse and menu controls stay on the same row. The shared macOS WebKit tests verify English and Arabic board layouts and confirm that the menu remains usable. The rename textarea also stays within the title column, and the same tests save a renamed list.

- Verify that Copy Link uses the browser address. The shared macOS WebKit test opens the board through a second hostname and follows the copied URL back to the same card.

- History shows both swimlane names when a card moves between swimlanes. When the list changes too, the row pairs each swimlane with its list. Shared macOS WebKit tests verify both REST moves and the displayed move reason. Cross-board History rows show board, swimlane and list names on boards the viewer can read. A shared macOS WebKit test seeds a cross-board row and checks both access cases. Shared macOS WebKit tests verify that REST and HTML5 card moves between boards record one History row on the destination board with both positions, including the REST move reason. The shared tests also verify undo and redo of both moves, including the saved card order. They also verify restoring both moves from the History table and recording the restore. Replay requires write access to both boards. The shared regression revokes access to the original board, verifies that undo leaves the card and undo state intact, then restores access and retries. Undo also reports a conflict when the card order has changed since the move and preserves the newer order.

- New card composers preserve unfinished titles when closed or reloaded in the same tab, and saving clears only the submitted draft. Shared macOS WebKit tests verify list and account separation. Drafts also persist on the server by account, list, swimlane and composer position. Shared macOS WebKit tests restore and clear a draft from a fresh browser context. Both apps also open, edit and clear Meteor-compatible draft documents in shared FerretDB while preserving other accounts’ drafts.

- Verify checklist text wrapping in card details. The shared macOS WebKit test opens a real card at desktop and mobile widths and checks that checklist paragraphs fill the item title and wrap long words without horizontal overflow.

- [Keep shared swimlane resize handles in view while scrolling](https://github.com/wekan/caddy-wekan-plugin/commit/9f0caed7ba6195297a72e93fb5ee5e855071948c). Shared macOS WebKit coverage checks both edges at the start, halfway and at the end of the scroll range, then resizes from the far edge in both English (left-to-right) and Arabic (right-to-left).

- [Verify that card comments honor plain-link display](https://github.com/wekan/weddy/commit/1c66383a9fbefe1fa6489aa8e64fca756c49cdf1). Shared macOS WebKit coverage checks that formatted comments link to the intended destination and that the plain-link setting preserves the label while removing the link.

- [Copy rendered code blocks from card comments](https://github.com/wekan/caddy-wekan-plugin/commit/d0294106fee9a8a07dbdeb33fb162ace715853c8). Shared macOS WebKit coverage posts a comment, copies its code and verifies confirmation without opening the comment editor. [The test also verifies that ordinary line breaks remain visible alongside rendered code.](https://github.com/wekan/caddy-wekan-plugin/commit/3b5508b5013177a110554746d017ebd11b22a1c9)

- [Verify code copy controls honor plain-source display](https://github.com/wekan/weddy/commit/e04f61fe6a0af2f18eff6ef75181c3c9ba7ac67a). Both apps preserve Markdown fences and omit copy controls in plain-source descriptions, and restore the control when formatted display is enabled again.

- [Report code-copy success and failure](https://github.com/wekan/caddy-wekan-plugin/commit/471caf46b4b2f636aff099a183f7b76f0a020142). The card description announces the outcome and permits another attempt if copying fails. Shared macOS WebKit coverage exercises both clipboard API outcomes. [A separate test copies and pastes a code block using the real WebKit clipboard.](https://github.com/wekan/weddy/commit/f17e40601e217833f0d3fb0befd3cafa962af77d)

- [Copy code blocks from card descriptions](https://github.com/wekan/caddy-wekan-plugin/commit/0dbd2c7bbb4e6083033fe1e354ed79f2e05d697b). Shared macOS WebKit coverage checks the text sent to the clipboard API, including indentation, and verifies that copying leaves the card open without entering edit mode or opening a tab.

- [Verify per-member focus outline preferences](https://github.com/wekan/weddy/commit/b94fff45c151cd83679e4b9ae5f69e909d22f89b). Shared macOS WebKit coverage verifies that the Member Settings switch persists after reload, applies only to the member who changed it, and can be reversed. The test also checks the rendered focus ring on the Board View control for both members.

- [Expose the selected state of Board View settings controls](https://github.com/wekan/caddy-wekan-plugin/commit/609d3eb8c1f87795614d9ed7ffba30403354d606). The shared macOS WebKit regression sets the private default with Enter and checks the pressed state after reopening the settings. The same test uses Space to change and save visibility.

- [Verify headings for Board View settings](https://github.com/wekan/weddy/commit/338b2942f90aca01b541efe1b0f8970d74031a03). Both apps show translated headings above the public and private default and visibility controls, plus the Description column.

- [Verify atomic Board View REST updates](https://github.com/wekan/weddy/commit/6662a6225d5eade0589f870f638b80325dd09254). Both apps save list width, defaults, visibility and order together and preserve all previous settings when a combined request attempts to hide the active default.

- [Advertise supported Board View REST settings keys](https://github.com/wekan/weddy/commit/bfc457de643800adeddb8a2d042746940a60ac7e). Shared coverage verifies that the keys, order and visibility settings describe the same views and that each endpoint accepts its own settings snapshot.

- [Verify stale Board View REST revisions are rejected](https://github.com/wekan/weddy/commit/e11bed660ed358fe18a346e36a81f3001a959bb7). Both apps return HTTP 412 for a stale If-Match header and preserve the more recently saved default.

- [Read and save board view order through REST](https://github.com/wekan/weddy/commit/ef78dc768957f8d784629c18f3f9b65138ef0a87). Shared coverage verifies deduplication, appending omitted views, rejecting unknown keys, and applying saved order within menu groups.

- [Read and save per-view visibility through REST](https://github.com/wekan/weddy/commit/f551f31ddc884930949a63a3cabd7692d2272648). Shared coverage verifies independent audience flags, changing a default and hiding the previous default together, and rejection of requests that hide the active default.

- [Read and save audience board view defaults through REST](https://github.com/wekan/weddy/commit/98caf11bf97bd90c7246e9553d418b0b35a5ed5a). The shared regression verifies both defaults through GET and conditional PUT and checks that an unknown view leaves the saved settings intact.

- [Edit board view defaults and visibility from Board Settings](https://github.com/wekan/caddy-wekan-plugin/commit/6b219cd626f8f5bbd3df7668d90b47ebc1510cd2). Shared macOS WebKit coverage verifies that a board admin can save Time as the private default, hide Calendar and see the updated Board View menu. [The same regression verifies that a signed-out visitor opens the saved public default and sees only publicly visible views.](https://github.com/wekan/weddy/commit/1631f3af9510196e1ceb8afa81320e3e43be42a0)

- [Remember personal Scrum board views](https://github.com/wekan/caddy-wekan-plugin/commit/b3d9be0416c425255da1f971a4b569fe3e70cf5e). Shared macOS WebKit coverage verifies that choosing Sprints, Product Backlog, Velocity or Sprint Report saves it for that board and that a plain board link reopens it.

- [Remember Time as a personal board view](https://github.com/wekan/caddy-wekan-plugin/commit/208c79af6c77e11bbd0288d4d55ddff863f9ea34). Shared macOS WebKit coverage verifies that choosing Time saves it for the current board and that a plain board link reopens it.

- [Fall back to the board default when a personal view is hidden](https://github.com/wekan/weddy/commit/c9727c560a4003cd136d5138f2b1b963e4f6e29b). The shared macOS WebKit regression verifies that a visible personal view takes precedence and that hiding it leaves the preference saved for later use.

- [Use saved audience defaults when opening board links](https://github.com/wekan/caddy-wekan-plugin/commit/2bdff418c135201461129cdc442669a9fe60616d). Shared macOS WebKit coverage verifies that a member without a saved preference opens Time, a signed-out visitor opens Calendar on the same board, and explicit view and card links still work.

- [Honor saved visibility in the Board View menu](https://github.com/wekan/caddy-wekan-plugin/commit/96d1e9b77a006af4863d9061af4a13398217e913). Shared macOS WebKit coverage verifies that hidden views disappear for board members and headings disappear when their group has no visible views. [A separate regression verifies that signed-out visitors and members of the same public board see their respective view settings.](https://github.com/wekan/weddy/commit/5aff4f8fd705cbe4918e08cc15396d1a0e528ca5)

- [Honor saved view order within Board View menu groups](https://github.com/wekan/caddy-wekan-plugin/commit/c2e9075755ffc7fad892eb616764b5a8dc95226c). Shared macOS WebKit coverage verifies that a board can reorder its calendar and Scrum views within their groups while the heading order remains fixed.

- [Group available views in the Board View menu](https://github.com/wekan/caddy-wekan-plugin/commit/f61c31d604d62fbd7e5f8147317ff09e30f72c9c). The headings use WeKan translations. Shared macOS WebKit coverage verifies heading order, view placement and that clicking a heading leaves the menu open.

- [Reset skipped captures in open-ended lazy String Template repeats](https://github.com/wekan/caddy-wekan-plugin/commit/39cdeba67f318ac87d4693c3e3e96a4816220635). Tests cover nested optional captures, empty required iterations, skipped captures in later repetitions and across global matches, and lazy ranges of 2 to 1,200 repetitions with a required delimiter. Shared macOS WebKit tests verify rendering on minicards and in card details. The matcher tests cover the third iteration when the delimiter requires it and preserve the original text when the delimiter is missing.

- [Verify String Template captures in an open-ended lazy repeat with three unequal optional terms](https://github.com/wekan/weddy/commit/2915a3524d244e20e069f6e873f3df1d834a4c56). The shared macOS WebKit regression checks the final named capture on minicards and in card details.

- [Verify PCX, PFM and Sun Raster attachment previews](https://github.com/wekan/weddy/commit/b64143723c251d2caf8e1f8c8b655df684d6ea3b). Shared macOS WebKit coverage checks generic uploads, decoded thumbnail dimensions, original download bytes and embedded Excel previews.

- [Verify History replay for label edits through cross-board mirrors](https://github.com/wekan/weddy/commit/94179cd8bb72b4b5cff8851cfa96dc31ad4cc0d6). The shared macOS WebKit regression checks that History records the edit on the source board and undo and redo update the source card. [The regression also verifies the source History summary when the mirror removes the last label.](https://github.com/wekan/weddy/commit/1cf5af036268c291bacb5c1fb095f1155719f26a)

- [Preserve translucent colors in WebP thumbnails](https://github.com/wekan/caddy-wekan-plugin/commit/4fab411aac56058820c16248ce1fea1b644446a6). Use lossless WebP when a thumbnail contains transparency. The shared macOS WebKit regression checks decoded color and opacity for QOI, farbfeld and PAM.

- [Verify portable raster previews in Excel exports](https://github.com/wekan/weddy/commit/f726af87b0ec72bd9a3a5db528321d9433b5f96a). The shared macOS WebKit regression adds XBM, PAM and TGA uploads and checks that the board workbook embeds previews for all seven valid uploads while excluding the damaged QOI.

- Verify generic QOI, farbfeld, WBMP and PPM uploads in shared macOS WebKit coverage. The test checks decoded thumbnail dimensions and byte-for-byte original downloads, including a damaged QOI upload.

- [Verify the PDF thumbnail route with Poppler](https://github.com/wekan/caddy-wekan-plugin/commit/33e8f74255d43614a19bdd10ee32df90633b2822). Both apps use pdftoppm when installed and fall back to sips on macOS. Shared macOS WebKit tests with Poppler 26.12.0 verified private thumbnails, damaged and oversized document fallback, and unchanged download bytes. Separate macOS runs verified the sips fallback.

- [Prevent duplicate mirrors in the card composer](https://github.com/wekan/caddy-wekan-plugin/commit/5a02acb8155f846ca7e5e7aa3c6eac0b0e4775db). Shared macOS WebKit coverage verifies that the picker hides already-mirrored sources and simultaneous submissions create only one mirror.

- [Filter and sort the linked-card picker](https://github.com/wekan/caddy-wekan-plugin/commit/a466ca7e2b2ce253ebdd7d4df314fa3818ed28c7). Shared macOS WebKit coverage checks swimlane and list filters, natural numeric title ordering, and selection resets when the source board changes.

- [Link whole boards from the card composer](https://github.com/wekan/caddy-wekan-plugin/commit/9f195dae1e91f4cd6bd6dd237a5455662ff2d85d). The Link button and Done with an empty card selection can create a board link. Shared macOS WebKit tests verify creation, duplicate prevention, and self-link prevention.

- [Verify source-label permissions on cross-board mirrors](https://github.com/wekan/weddy/commit/c17bf6c3e871d006c1ea267fbff4071622a68fda). Shared macOS WebKit coverage verifies that the label picker uses the source board and that a read-only source membership preserves label visibility while denying edits.

- [Synchronize labels between source cards and their mirrors](https://github.com/wekan/caddy-wekan-plugin/commit/7d2bcea52c1fd2d2f8d81f24bc032fcea0504dc4). Shared macOS WebKit coverage verifies that a source label appears on a same-board mirror and that removing it through the mirror updates the source card.

- [Choose linked card sources across editable boards](https://github.com/wekan/caddy-wekan-plugin/commit/23aa7aa347ff81514da39f6ed309ae226a70b553). Shared macOS WebKit coverage verifies cross-board mirrors, excludes read-only source boards, and checks that changing source boards clears the selected card.

- [Link existing cards from the same-board composer](https://github.com/wekan/caddy-wekan-plugin/commit/559eb835ba5dca4f5f2f64f876f778730aa0e495). Shared macOS WebKit coverage verifies that the Link popup creates a mirror of the chosen card and that submitting an empty choice does not create a board self-link.

- [Reject linked cards as REST mirror sources](https://github.com/wekan/caddy-wekan-plugin/commit/d5402804208e3c44f57cc7cef54c1efa716d713f). Shared macOS WebKit coverage verifies creating a same-board mirror through REST and rejecting a mirror as the source of a second link.

- Verify card-number allocation when adding cards from the browser. Shared macOS WebKit coverage checks that a board with an older counter and an existing card numbered 500 assigns 501 and 502 to the next two cards.

- Verify that the board webhook editor returns 404 while webhooks are paused, even when opened directly. The shared macOS WebKit regression also checks WeLite’s authenticated HTML4 board and editor with JavaScript disabled.

- [Expose Turn off all webhooks in Admin Features](https://github.com/wekan/caddy-wekan-plugin/commit/11ebc26c9793754e6b3a7e2fe9823c9584958f80). Shared macOS WebKit coverage verifies that the switch persists, refuses new webhook writes, preserves saved webhooks, and restores the board menu when switched off.

- [Place Flow visibility switches in Admin Panel Settings → Features](https://github.com/wekan/caddy-wekan-plugin/commit/7b87b17bafd76a358984e68ec51e659105afc378) to match WeKan. Verified from the Features pane in both apps on macOS WebKit.

- [Add site-wide Flow field visibility switches to Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/d9ddf6be9ad482156382f3de7cb80049c8c761b0). Shared macOS WebKit coverage verifies that hiding or restoring each Flow field updates open cards and minicards in another browser session. Both test manifests now include the full upstream Flow fields spec.

- [Edit Class of Service in opened cards](https://github.com/wekan/caddy-wekan-plugin/commit/a76c623f6692b1ce8f1311239742149fb98960a3). Shared macOS WebKit coverage verifies editing all four Flow fields together, refusing a second open Expedite card, and freeing the Expedite slot by clearing the first card.

- [Edit WSJF components in opened cards](https://github.com/wekan/caddy-wekan-plugin/commit/6119bccc8d46dc2cee3c8bc4024c03a616c8a885). Shared macOS WebKit coverage verifies score recalculation on the card and minicard, clearing an individual component, and rejection of off-scale values.

- [Edit MoSCoW priority in opened cards](https://github.com/wekan/caddy-wekan-plugin/commit/01e80a0c784b4657f50d3ac131297278f29b007b). Shared macOS WebKit coverage verifies all four priorities, clearing the priority, minicard updates, and rejection of an invalid value.

- [Edit the Blocked field in opened cards](https://github.com/wekan/caddy-wekan-plugin/commit/ad5ab02ccbf49de9836c2d29b9a00e73bfc050dd). Shared macOS WebKit coverage verifies blocking a card, saving its reason, updating the minicard, and clearing the block.

- [Open Markdown card links from editable descriptions in the same tab](https://github.com/wekan/caddy-wekan-plugin/commit/2b6ec911f15553ddd10074916d3dd95b2c52cd56). The upstream macOS WebKit test passed in both apps.

- [Match the WeKan Creator toggle in minicard settings](https://github.com/wekan/caddy-wekan-plugin/commit/6a6f930121e8e0302dfe3fa958dec4505cccea35). The upstream macOS WebKit test verifies that older boards show the creator avatar only after the user enables it.

- Run the upstream regression for Flow fields hidden by default. The shared macOS WebKit test verifies that Blocked, Class of Service, MoSCoW, and WSJF stay hidden in card details until the board enables them.

- [Render the Add List icon in list headers](https://github.com/wekan/caddy-wekan-plugin/commit/618149bca8ddae67cc329cb946b5cdbb6128e30d). Shared macOS WebKit coverage verifies the icon, accessible name, and inline list creation.

- [Render the minicard checklist count icon](https://github.com/wekan/caddy-wekan-plugin/commit/50ef991ba4bb76bd2429da59ff9c0b4cf9309e66). Shared macOS WebKit coverage verifies the checkbox icon and the count updating when an item is completed.

- [Render both voting icons on minicards](https://github.com/wekan/caddy-wekan-plugin/commit/4661a4a01828dc250596a6c531cf33417b8e7354). Shared macOS WebKit coverage verifies both icons, their respective counts, and the board setting that hides the badge.

- [Render location, activity and Planning Poker minicard icons](https://github.com/wekan/caddy-wekan-plugin/commit/236383cb8aa8170b7bcebad9c602ba3b2d3a4cd8). Shared macOS WebKit coverage verifies all three icons and checks that location and activity stay hidden until enabled.

- [Render Story and Task minicard icons](https://github.com/wekan/caddy-wekan-plugin/commit/5b2ccb16d538e26f092c41306bcb4bec504a3fae). Shared macOS WebKit coverage verifies that the badges show distinct icons and that cards without a kind show neither badge.

- [Render WeKan dependency icon choices on minicards](https://github.com/wekan/caddy-wekan-plugin/commit/3bd27a85825dda7b9f6dab1c876ae3265435f2bf). Shared macOS WebKit coverage verifies that all 16 dependency icon choices render.

- [Render the default minicard dependency icon](https://github.com/wekan/caddy-wekan-plugin/commit/bc433aaa68af57223ca7ff8045b1c1eb8a9c8b01). Shared macOS WebKit coverage verifies that adding a dependency shows the link icon and count and removing it clears the badge.

- [Render the forecast chart icon on minicards](https://github.com/wekan/caddy-wekan-plugin/commit/be870cba93f9ad3f282c561e0b82608f29b0129f). Shared macOS WebKit coverage verifies that the enabled badge shows the chart icon with five finished cards and disappears with four.

- [Render the numeric sort icon on minicards](https://github.com/wekan/caddy-wekan-plugin/commit/896f46c4960b117d141c7791d79e48b4c4da74b7). Shared macOS WebKit coverage verifies that the icon and sort number appear when both board sorting settings are enabled.

- [Render the Flowtime minicard icon](https://github.com/wekan/caddy-wekan-plugin/commit/3b4ce4c10c54bd0b080c6eb11b20304af69a6ec1). Shared macOS WebKit coverage verifies that enabled Flowtime badges show a lightning icon and interruption count while the timer is active.

- [Render at-risk minicard warning icons](https://github.com/wekan/caddy-wekan-plugin/commit/7a7e3dbe43ae6d8dc14b7d30f1fd195b08dac8bf). Shared macOS WebKit coverage verifies that overdue cards show a warning triangle and completing the due date removes it.

- [Render class-of-service and WSJF minicard icons](https://github.com/wekan/caddy-wekan-plugin/commit/4a77acbe225a33d584e14ea35c6c762cdd6f8b84). The shared macOS WebKit test passed in both apps for regular cards and readable linked cards.

- Verify all six Persian minicard checklist fold variants after the browser goes offline, returns online and reloads the board. The shared macOS WebKit test passed in both apps.

- Verify six shared minicard checklist fold cases on Persian boards. Both apps passed on macOS WebKit, covering linked cards, multiple checklists, 300 earlier folds, and both swimlanes with shared list headers.

- [Render minicard issue-type icons using character fallbacks](https://github.com/wekan/caddy-wekan-plugin/commit/732bb81343135b1b15301e8f2d0d739860f573ad). The shared macOS WebKit test passed in both apps for Bug, a custom issue type, and a card with no issue type. A second shared test verifies that Board Settings hides the badge across a reload and restores the icon when re-enabled.

- Verify all 17 manifest-selected attachment thumbnail cases on macOS WebKit in both apps. The document fallback regression scrolls each lazy-loaded tile into view before checking its extension.

- [Show first-slide text thumbnails for legacy PowerPoint attachments](https://github.com/wekan/caddy-wekan-plugin/commit/1afc5430921c4350706ee161e5863e2a3d7debb1). The shared macOS WebKit test passed in Weddy and WeLite, verifying private thumbnails, fallback for a damaged presentation and byte-for-byte original downloads.

- [Show first-worksheet thumbnails for legacy BIFF8 Excel attachments](https://github.com/wekan/caddy-wekan-plugin/commit/b692d48ca6de38264783fa39aef6a9b79e6c260b). The shared macOS WebKit test passed in Weddy and WeLite, verifying private thumbnails, fallback for a damaged workbook and byte-for-byte original downloads.

- [Show text thumbnails for legacy Word attachments](https://github.com/wekan/caddy-wekan-plugin/commit/b7a4531784dedfd19641e43ce094079b220c5be9). The shared macOS WebKit test passed in Weddy and WeLite, verifying private previews, fallback for encrypted Word documents and byte-for-byte original downloads.

- [Decline DXF thumbnails for incomplete polylines](https://github.com/wekan/caddy-wekan-plugin/commit/dc3217e2747f0840aa1c6838db46e445deb06a09). The shared macOS WebKit test passed in both apps and verifies the original bytes remain downloadable.

- Verify original downloads remain byte-for-byte intact when DXF and PDF attachments exceed their 2 MiB and 16 MiB thumbnail limits. The shared macOS WebKit test passed in both apps.

- [Render model geometry from ASCII DXF attachments](https://github.com/wekan/caddy-wekan-plugin/commit/d07d1cc38170e1d1b14e7dad23b78510955c395d). The shared macOS WebKit test passed in Weddy and WeLite, verifying private thumbnails and the extension fallback for binary DXF. It also verifies that a generic DXF attachment renders model-space geometry without paper-space geometry and retains its exact original bytes.

- Verify PDF previews for generic uploads. The shared macOS WebKit test passed in both apps for an uppercase PDF extension and verified that the preview uses the first page’s aspect ratio and the original download retains both pages.

- [Show PDF thumbnails in the card gallery](https://github.com/wekan/caddy-wekan-plugin/commit/0eeb2c8c2b9d86d889580669bf8b634d11c7b67c). The shared macOS WebKit test passed in both apps for private previews, extension fallback after a failed render and the board preview setting. A signed-in nonmember receives 404 even when supplying the preview ETag.

- [Render first-page thumbnails through the private PDF attachment route](https://github.com/wekan/caddy-wekan-plugin/commit/c97f63b608e4924c1cb45c2231a3bf1ea0cda2d4). The shared macOS WebKit test passed in both apps for valid PDFs, damaged PDFs and anonymous access. macOS uses sips. Other hosts require pdftoppm.

- [Show document extensions when thumbnails are unavailable](https://github.com/wekan/caddy-wekan-plugin/commit/fbbfb8c7b7800b03813c7ed92a4ac173785fb43b). The shared macOS WebKit test passed in both apps for PDF, DXF and legacy Office attachment tiles and download links.

- Verify all nine committed raster attachment tests on macOS WebKit in both apps, including private download behavior, thumbnail fallbacks and Excel embedding. The test manifests name these cases explicitly.

- [Preview BMP attachments uploaded as image/x-bmp](https://github.com/wekan/caddy-wekan-plugin/commit/79a24ca93b9a4acaa46ec1139d32ca7a18192a09). The shared macOS WebKit test passed in both apps for thumbnails, three Excel previews and original downloads across generic and legacy BMP MIME types.

- [Preview JPEG attachments uploaded as image/x-jpeg](https://github.com/wekan/caddy-wekan-plugin/commit/935b7176bdd06e133bac4b941c7f3d1162a43851). The shared macOS WebKit test passed in both apps for thumbnails, three Excel previews and original downloads across image/jpg, image/x-jpeg and image/pjpeg.

- Verify thumbnails and Excel embedding for valid uploads using standard PNG, JPEG, GIF and BMP MIME types. The shared macOS WebKit test passed in both apps and confirmed four embedded images and byte-for-byte original downloads.

- [Validate raster attachments before embedding in Excel](https://github.com/wekan/caddy-wekan-plugin/commit/09cd41fd59ce6cfcef08a32ef80fbf0ea6a293e3). The shared macOS WebKit test passed in both apps for invalid BMP, PNG, JPEG and GIF uploads with standard MIME types and verified that original downloads preserve their bytes.

- [Decode image/jpg attachments before embedding them in Excel](https://github.com/wekan/caddy-wekan-plugin/commit/b12ee354b4a5aa3549098de2c7183de0c72e40ef). The shared macOS WebKit test passed in both apps for invalid BMP, TIFF, PNG and JPEG uploads and verified that Excel omits damaged files while original downloads preserve their bytes.

- [Preview JPEG attachments uploaded as image/jpg](https://github.com/wekan/caddy-wekan-plugin/commit/f401c652c956bcd2b2c411b1a67ef2fccf774037). The shared macOS WebKit test passed in both apps for thumbnails, Excel embedding and byte-for-byte original downloads.

- [Recognize the legacy PNG MIME type for previews](https://github.com/wekan/caddy-wekan-plugin/commit/ed449184cdffd1d5895ce293d948564be180d474). The shared macOS WebKit test passed in both apps for thumbnails, Excel embedding and byte-for-byte original downloads.

- [Recognize the legacy TIFF MIME type for previews](https://github.com/wekan/caddy-wekan-plugin/commit/d30f36c101baf6af890757edf2e76853f46afd8c). The shared macOS WebKit test passed in both apps for thumbnails, Excel embedding and byte-for-byte original downloads.

- [Recognize Windows bitmap MIME type for previews](https://github.com/wekan/caddy-wekan-plugin/commit/1b3657b5eef190ab32b0ee3fc199e511d49d4618). The shared macOS WebKit test passed in both apps for thumbnails, both embedded Excel previews and byte-for-byte original downloads.

- [Preview JPEG attachments with JFIF and JPE extensions](https://github.com/wekan/caddy-wekan-plugin/commit/44b2228a713ad95fa1bda4a5daee9e43f6921b40). The shared macOS WebKit test passed in both apps for generic uploads, thumbnails, Excel embedding and byte-for-byte original downloads.

- Verify selected custom fields in Vikunja archives. The shared macOS WebKit test passed in both apps and verifies Boolean completion, numeric priority, bounded progress and escaped custom notes.

- Verify selected custom fields in Wrike workbooks. The shared macOS WebKit test passed in both apps and verifies normalized priority, duration, typed values and reserved columns.

- Verify selected custom fields in Businessmap workbooks. The shared macOS WebKit test passed in both apps and verifies normalized priority, typed values, parent card IDs and reserved columns.

- Verify selected custom fields in Teamwork workbooks. The shared macOS WebKit test passed in both apps and verifies priority, minute rounding and completion status.

- Verify selected custom fields in monday.com workbooks. The shared macOS WebKit test passed in both apps and verifies the Priority column, native zero and false cells, and suppression of reserved columns.

- Verify Planner workbook mapping for selected Progress, Priority and Completed By fields. The shared macOS WebKit test passed in both apps and verifies the late flag and completion cells.

- [Include selected custom fields in Mailbox and Evernote exports](https://github.com/wekan/caddy-wekan-plugin/commit/3c9c06f31a61f6668803b80df8ca129de9594a44). The shared macOS WebKit test passed in both apps for custom fields alone, descriptions alone, and both together.

- Verify that Pivotal Tracker CSV exports retain a lone iteration start or end date and omit cancelled iterations. The shared macOS WebKit regression passed in both apps.

- Verify the localized Export all boards popup. The shared macOS WebKit tests verify the workbook and ZIP explanations in Haitian Creole, Malagasy, Irish, Scottish Gaelic and Igbo.

- Verify that restoring a cleared card cover from History removes the current cover and records the previous attachment and cleared value. The shared macOS WebKit test passed in both apps.

- Verify that History redo of a checklist item move preserves a newer item position and succeeds once the expected position returns. The shared macOS WebKit test passed in both apps.

- Verify redo of checklist item reordering from History. The shared macOS WebKit regression checks both item positions after undo, redo and explicit restore.

- [Validate advanced expressions before applying saved filters](https://github.com/wekan/caddy-wekan-plugin/commit/57efeb0a). The shared macOS WebKit suite passed all 135 checks in both apps, covering preset ownership, board access and rejection of invalid expressions in 67 locales.

- Verify saving, applying, replacing and deleting localized board filter presets. All 67 locale cases passed in both apps on macOS WebKit.

- [Keep keyboard focus on people and due-date filters after a board redraw](https://github.com/wekan/caddy-wekan-plugin/commit/13259dd447b7c37e868b61fbf9f8d2f5395e7362). The shared keyboard-filter test passed in both apps on macOS WebKit.

- [Verify literal card text filtering and board access](https://github.com/wekan/caddy-wekan-plugin/commit/639863fe160f063f867effcf7bb66bc72c4e001a). The shared macOS WebKit test passed in both apps. Board rendering respects assigned-only card access.

- Verify that switching to Calendar preserves the direct-subtasks filter. Both apps passed the macOS WebKit test for a direct subtask stored through parentIds, with the parent and grandchild excluded from events.

- [Keep list-age and parent filters when switching calendar views](https://github.com/wekan/caddy-wekan-plugin/commit/7cdb60c81c8beda1f59418592735c6714811f39b). The focused macOS WebKit test passed in both apps and verifies the list-age filter still excludes older cards from Calendar events.

- [Reject invalid list ages when saving filter presets](https://github.com/wekan/caddy-wekan-plugin/commit/cf94b865865d610c7dd7674e7ee56c3730e370aa). An invalid age leaves the saved preset intact. The focused macOS WebKit test passed in both apps with zero, fractional and above-limit ages.

- [Refresh list-entry time when undo or redo changes a card’s list](https://github.com/wekan/caddy-wekan-plugin/commit/f98e93ff7fab66076db21248824dfdd4ff7cf353). The focused History browser regression passed in both apps on macOS WebKit, verifying a fresh entry timestamp after both undo and redo.

- Run the shared list-age filter regression. It passed in both apps on macOS WebKit, covering old cards, unknown entry dates, title edits, moves and clearing the filter.

- [Record list-entry time when a card is created](https://github.com/wekan/caddy-wekan-plugin/commit/b9f59654c522acdc6b138981a2888b677a53f361). The focused macOS WebKit test passed in both apps and verifies the stored timestamp and visibility under a one-day list-age filter.

- Verify list age after a cross-board move. The focused macOS WebKit test passed in both apps and confirms the moved card is treated as newly entered while old cards already in the destination list stay hidden.

- [Refresh list-entry timestamps during board bulk moves](https://github.com/wekan/caddy-wekan-plugin/commit/38f0b965f628a6a0e57b487238d5c1f6873198b7). Cards already in the destination list keep their entry times. The focused macOS WebKit test passed in both apps and verifies the resulting list-age filter.

- [Refresh list-entry timestamps when cards change lists](https://github.com/wekan/caddy-wekan-plugin/commit/8974dd47ea81393ef82be6ac8df701216caa0400). The focused test passed in both apps on macOS WebKit. It verifies that a REST title edit preserves the timestamp and moving a card away and back makes it visible under the list-age filter.

- [Hide older cards in a selected list and save the filter as a preset](https://github.com/wekan/caddy-wekan-plugin/commit/00d674092142d1f53124aed677134d8ea44583b6). Cards in other lists and cards with unknown entry dates stay visible. All four shared preset tests passed in both apps on macOS WebKit.

- Verify that presets created in WeKan with multiple parents restore every selected parent. The focused macOS WebKit test passed in both apps using a WeKan-format saved preset.

- [Select and save multiple parent cards in board filters](https://github.com/wekan/caddy-wekan-plugin/commit/46e7eeaff85819457727baad40d88d9d6a2c1274). The filter shows direct subtasks of any selected parent. All five shared parent-filter and preset browser tests passed in both apps on macOS WebKit.

- [Include legacy parentIds relationships in the Subtasks filter](https://github.com/wekan/caddy-wekan-plugin/commit/68ba5483a0c55be570a9ae8b4ae09ff0682ab9a8). Both apps find direct subtasks and show valid parent choices for cards stored with parentId or parentIds. The board-admin and read-only-member cases passed on macOS WebKit.

- [Save and restore parent-card selections in board filter presets](https://github.com/wekan/caddy-wekan-plugin/commit/c2af29da327fc4a38bccc627b853da352922b179). All three shared preset browser tests passed in both apps on macOS WebKit, including restoring the direct-subtasks filter after clearing it.

- [Keep the Subtasks filter active when a card has no children](https://github.com/wekan/caddy-wekan-plugin/commit/7897f520276a25bb5daa0417c9a531951e8954b9). The selected parent stays available to clear in the sidebar. The empty-result, board-admin and read-only-member cases passed in both apps on macOS WebKit.

- [Open the parent filter from the card’s Subtasks menu](https://github.com/wekan/caddy-wekan-plugin/commit/6fbc6663134681ad4d8e818ccbfcb2f7e2a008d1). Board admins and read-only members can close the card and show its direct subtasks without changing any cards. Both shared browser cases passed on macOS WebKit.

- [Filter board cards by their direct parent in the sidebar](https://github.com/wekan/caddy-wekan-plugin/commit/16173e6abaf2a5188abf395526aa73236954ca8a). The focused macOS WebKit test passed in both apps. The filter survives reload and clearing it restores the board view.

- Verify checklist folding on linked minicards in right-to-left layouts. Both apps passed the macOS WebKit test for saving and restoring a linked minicard’s fold state independently of the source card.

- Verify that minicard checklist folds persist on right-to-left boards. The focused macOS WebKit test passed in both apps and checks collapse and expansion across reloads on a Persian board with shared list headers.

- [Allow sidebar edits to filters loaded from board links](https://github.com/wekan/caddy-wekan-plugin/commit/f06f457f385f0e522e9ccbaece0c925e874a9b44). The focused test passed in both apps on macOS WebKit and verifies removing a linked member filter and switching a linked label from included to excluded.

- [Support member usernames and label names in board filter links](https://github.com/wekan/caddy-wekan-plugin/commit/10a87cad1fe9f76b3d762b8cfa7cb667639325b1). Unknown values clear only the affected filter. The new browser case and all three existing assignee URL cases passed in both apps on macOS WebKit.

- [Keep assignee username filters after refreshing a board](https://github.com/wekan/caddy-wekan-plugin/commit/fd2d2918172cd0034cd04774702adb19a81a0cd4). Both apps resolve the signed-in member and other active members by username, and clear unknown assignee filters. All three WeKan regression cases passed in both apps on macOS WebKit.

- [Offer to save unsaved card descriptions on Escape](https://github.com/wekan/caddy-wekan-plugin/commit/e07401498df24ce22aba87f4af6f68dcb5a0bec1). Members can enable the prompt in Change Settings. The focused macOS WebKit test passed in both apps and verifies both discarding a draft and saving it across a reload.

- [Verify member list card counts in mobile mode](https://github.com/wekan/welite/commit/29d080997146af0de5272a37968b3fd644ac3810). The focused test passed in both apps on macOS WebKit and checks compact and expanded list headers.

- [Show list card counts above each member’s chosen threshold](https://github.com/wekan/caddy-wekan-plugin/commit/9be8f473baf9a73072506a5aa46d930d5cbf4bcf). Members can set the minimum in Change Settings. A list with exactly the threshold number of cards keeps its count hidden. Verified in both apps on macOS WebKit.

- [Expose the private-only board setting in Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/8a081fdabe3e0aab3f4b7207d91363975561b721). The board page hides existing public and instance boards while the setting is active, and the visibility picker offers only Private. The two board policy browser tests passed in both apps on macOS WebKit.

- [Let site admins restrict board creation from Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/aa7618e63b80e5711abc01cedc95a98b41611a16). Both apps use the shared board creation setting. The focused macOS WebKit test verifies that enabling it hides creation controls for regular users and clearing it restores them.

- [Translate Appearance controls using the shared WeKan catalogs](https://github.com/wekan/caddy-wekan-plugin/commit/8db7b247dee2a412e71aafd210ba1a1667c45afa). Use the translated All Boards visibility group and system-wide announcement label. All nine Support, Accessibility and Appearance browser tests passed in both apps on macOS WebKit.

- [Customize private and public descriptions in the board visibility picker](https://github.com/wekan/caddy-wekan-plugin/commit/7178a30989607275953e80409960cf2fa030d1cb). Instance admins can set the descriptions in Appearance. Clearing either field restores the translated default. Verified in both apps on macOS WebKit.

- [Show member avatars on opted-in All Boards tiles](https://github.com/wekan/caddy-wekan-plugin/commit/0fea46ba682e890310c628a467e1fb480fd35a85). Board admins can enable avatars from the board menu. The instance Appearance setting hides and restores them across boards. Verified in both apps on macOS WebKit.

- [Let board admins enable per-list card counters on All Boards](https://github.com/wekan/caddy-wekan-plugin/commit/1936dccfd031fc1185db018ab04df049d7d81e20). The focused test passed in both apps on macOS WebKit and verifies that the board menu can enable counters and that the instance-wide setting still controls their visibility.

- [Show per-list card counters on opted-in board tiles](https://github.com/wekan/caddy-wekan-plugin/commit/f66fd53a8c15dca465429eace28538313d5eb94e). The focused test passed in both apps on macOS WebKit and verifies that the administrator can hide and restore counters on All Boards.

- [Skip loading hidden board activity rows](https://github.com/wekan/caddy-wekan-plugin/commit/b8999912199d2b8a1999290b3345c35792956ee2). The focused test passed in both apps on macOS WebKit and verifies that clearing the instance setting restores the Activities section while preserving the saved board preference.

- [Allow site admins to hide the board activities section](https://github.com/wekan/caddy-wekan-plugin/commit/a0a58d2d02e09e9bd4b4805a6f6a6a497b1958c4). The focused test passed in both apps on macOS WebKit and verifies that the instance setting hides the board sidebar section while preserving each board’s saved setting.

- [Edit and display instance announcement titles](https://github.com/wekan/caddy-wekan-plugin/commit/5baf06ddc7a898505a58723e7d950d819cc25b77). The focused test passed in both apps on macOS WebKit and verifies that a title-only edit redisplays a dismissed notice.

- [Verify stale dismissals preserve updated announcements](https://github.com/wekan/weddy/commit/e2dfd9bb4d0b0446b3455aca4826b5bcb14038ed). The focused test passed in both apps on macOS WebKit and verifies that dismissing a previous version leaves the updated notice visible.

- [Persist per-user dismissal of instance announcements](https://github.com/wekan/caddy-wekan-plugin/commit/2087023b9ca1c4d4cf7182df4856d96f9081acc8). The focused test passed in both apps on macOS WebKit and verifies dismissal persists after reload, applies only to the current user, and clears when the notice changes.

- [Configure instance announcements from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/a925f179df08cf5b1494e5fb30286923bc6fd2b7). The focused test passed in both apps on macOS WebKit and verifies admin-only saves, Markdown rendering for signed-in members, and removal when disabled.

- [Verify unsupported logo files leave the selection intact](https://github.com/wekan/weddy/commit/72e9f3bd6af66edc7933d3fad6a4c76118e57c99). The focused test passed in both apps on macOS WebKit and checks that rejecting a text file leaves the selected PNG available to save.

- [Select local logo images in Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/c64744af00ee554dfc6a3a1047bef75c01e4b41d). The editor saves selected images as data URLs. The focused macOS WebKit test passed in both apps and verifies PNG selection and rendering on the sign-in page and header.

- [Choose contrasting text for sign-in instructions](https://github.com/wekan/caddy-wekan-plugin/commit/75a1956a01bcf6285c1dc0e06104dc5de3d11eff). The focused test passed in both apps on macOS WebKit and verifies white text on a dark background and black text on a light background.

- [Apply the sign-in background to the entire page](https://github.com/wekan/caddy-wekan-plugin/commit/bc472f3b80adc314fa6c4398f3855d2b00ffce30). The focused test passed in both apps on macOS WebKit and verifies the computed page background color and the invalid-value fallback.

- [Verify sign-in logo alternative text](https://github.com/wekan/weddy/commit/e9bc13d21206d170e10936d27696c8829e8b5f0a). The focused test passed in both apps on macOS WebKit and verifies the signed-out logo uses the same product name as the header logo.

- [Configure the instance product name from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/b85c9844a8b596ac502292078b26002a0a8946c9). The focused test passed in both apps on macOS WebKit and verifies the custom name in the sign-in browser title and header logo alternative text.

- [Show configured Help in the member menu](https://github.com/wekan/caddy-wekan-plugin/commit/4a3ba41afae0bd2926b330291c84b40659c4329b). The focused test passed in both apps on macOS WebKit and verifies the saved destination and new-tab behavior.

- [Configure the custom Help destination](https://github.com/wekan/caddy-wekan-plugin/commit/8c2fb429993ba6227a70b68df63e2d6a90fdaf7b). The focused test passed in both apps on macOS WebKit and verifies the saved destination and external link attributes in the signed-in header.

- [Verify rendered sign-in background and invalid color fallback](https://github.com/wekan/weddy/commit/970f08a2c67c404cf74f980f27a40018d84e3bf9). The focused test passed in both apps on macOS WebKit and checks the computed color before and after an invalid stored value.

- [Configure sign-in background color from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/4f98d88947a7095c2aa39d8b24be1500ee1df64e). The focused test passed in both apps on macOS WebKit and verifies the saved hexadecimal color on the anonymous sign-in page.

- [Apply the configured header logo height in the browser](https://github.com/wekan/caddy-wekan-plugin/commit/21e5fc983c42936bf56b94cce34998571c110020). The focused test passed in both apps on macOS WebKit and checks the computed image height.

- [Configure header logo height from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/91b86552a61a431bfffccb8c3733ae2da4712194). The focused test passed in both apps on macOS WebKit and verifies the saved height on the header image.

- [Configure logo destinations from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/0e4d87c7e0796c689bf89a8b6d7ae2fec85c5551). The focused test passed in both apps on macOS WebKit and verifies the saved HTTP or HTTPS links on the sign-in and header logos.

- [Verify header logo rendering and visibility](https://github.com/wekan/weddy/commit/a7b3cae9c3d15bbe56d87b13a99189a175827a01). The focused test passed in both apps on macOS WebKit and verifies that the board header renders the saved URL and omits the logo when Hide Logo is enabled.

- [Edit login and header logo URLs from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/43fdce6996fad1d783be5b729d1a64be9f39e911). The focused macOS WebKit test passed in both apps and verifies the saved header URL and the sign-in image URL in the anonymous response.

- [Verify sign-in text after a failed login](https://github.com/wekan/weddy/commit/7ec409f329927b946aad98aa2fcf4c89c50e5233). The shared macOS WebKit test passed in both apps and verifies that the page shows both the login error and the configured Markdown instructions.

- [Configure sign-in page text from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/914194e1821d11c3cd25fa69bbb678c9795527d4). The shared macOS WebKit test passed in both apps and verifies saving the text and rendering it as Markdown on the anonymous sign-in page.

- [Link to the saved Support page from its editor](https://github.com/wekan/caddy-wekan-plugin/commit/afa1ed31765e3d8c72e50a77101a4d2fae2777cb). The shared edit-to-preview check passed in both apps on macOS WebKit.

- [Link to the saved Accessibility statement from its editor](https://github.com/wekan/caddy-wekan-plugin/commit/88afc52919175174c41bf1c38442bce3d82a2973). The shared edit-to-preview check passed in both apps on macOS WebKit.

- [Offer an Accessibility statement draft](https://github.com/wekan/caddy-wekan-plugin/commit/53d8a4fca8b0339b193e58a2a8c24ae3ed25842b). The editor inserts section prompts into empty content and preserves existing text. All four shared Support and Accessibility tests passed in both apps on macOS WebKit.

- [Edit the Accessibility statement from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/fb1c7b7e629f411a361aa46e2f08b0a80dd9c1fd). Site admins can enable the statement and save its title and content. All four shared Support and Accessibility tests passed in both apps on macOS WebKit, including refusal of a regular member’s save.

- [Link to Accessibility from the board sidebar](https://github.com/wekan/caddy-wekan-plugin/commit/a6b47d84267f700a440f19b99bdad23aefd84ffd). The shared macOS WebKit tests passed in both apps and verify that the sidebar link opens the enabled statement and is absent when the statement is disabled.

- [Render the configured Accessibility page](https://github.com/wekan/caddy-wekan-plugin/commit/67f260c6827b5f732ea31a333f8e3d26c2ac14ae). The shared macOS WebKit test passed in both apps and verifies the configured title and statement, signed-out redirects and the disabled state.

- [Display the configured Support page heading](https://github.com/wekan/caddy-wekan-plugin/commit/b7269d8fa6877ccde5b9ddd8e9a5dd768a10943f). The shared Support tests passed in both apps on macOS WebKit and verify the visible heading and private title visibility.

- [Show a readable message for private Support pages](https://github.com/wekan/caddy-wekan-plugin/commit/dbbc35e0041589b33bfc932d695bf93d0aa648f7). The shared Support tests passed in both apps on macOS WebKit. Signed-out responses show the sign-in message and omit the private title and text.

- [Show a message when Support content is empty](https://github.com/wekan/caddy-wekan-plugin/commit/2363cbbd3d90969423ef713bb9be9f049640a62f). The shared Support tests passed in both apps on macOS WebKit.

- [Edit Support settings from Admin Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/d45beb087f33c07014cb59322a563503f3fe97d7). Site admins can set enablement, public visibility, the title and content. Both shared Support tests passed in both apps on macOS WebKit.

- [Link to Support from the member menu](https://github.com/wekan/caddy-wekan-plugin/commit/a56774c14d938e3f55bb6c5872a4cff599140763). The shared macOS WebKit test passed in both apps and verifies navigation when Support is enabled and link removal when it is disabled.

- [Render the configured Support page](https://github.com/wekan/caddy-wekan-plugin/commit/3e1e40cb1a375f62bb64d267fd985b40cd50a752). The shared macOS WebKit test passed in both apps and covers public, signed-in, private and disabled visibility.

- [Verify the health probe with a disconnected database](https://github.com/wekan/caddy-wekan-plugin/commit/f62325e31bd2b89729fc5a643722bbfc3119be38). The Go regression test checks for an empty HTTP 503 response with caching disabled.

- [Add the anonymous database health probe](https://github.com/wekan/caddy-wekan-plugin/commit/3d04732c0ce3caa4af53bfe11618809edc433e5d). The upstream health probe spec passed in both apps on macOS WebKit.

- [Verify card sort values on REST list copies](https://github.com/wekan/weddy/commit/927776f6caec4ac4391232edaa2338a300548a50). All seven shared List Sync copy tests passed in both apps on macOS WebKit, including preservation of fractional sort values when the destination list already exists.

- [Verify card order on REST swimlane copies](https://github.com/wekan/weddy/commit/d023cbbc17d80e4a196651c530bd14538a409254). All seven shared List Sync copy tests passed in both apps on macOS WebKit, including preservation of card sort values when the first swimlane includes legacy cards.

- [Verify list ordering on REST swimlane copies](https://github.com/wekan/weddy/commit/fd0e8b89e4b96bf5d15e076185106bae548564f1). The focused test passed in both apps on macOS WebKit and verifies that the copied lists retain their original sort values.

- [Verify default and invalid REST list copy options](https://github.com/wekan/weddy/commit/76d3060938642885ef8cc06f1d0346fec8b9e454). All seven shared List Sync copy tests passed in both apps on macOS WebKit. The new case verifies that malformed JSON and invalid option types return HTTP 400 without creating a list.

- [Verify destination lists for copied swimlane subtasks](https://github.com/wekan/weddy/commit/f0d7ea2c93e671ce5c02156e3f03a3747e3badb8). The focused test passed in both apps on macOS WebKit. It verifies the destination list and parent ID when the source subtask belongs to a list in a different swimlane.

- [Verify unrelated cards stay outside REST swimlane copies](https://github.com/wekan/weddy/commit/33718e858edfcdfe6b26e4fbe1261cb57759a4f7). The focused test passed in both apps on macOS WebKit. A cross-swimlane subtask follows the copied parent, while an unrelated card in the same list stays on the source board.

- [Verify cross-swimlane subtasks on REST copies](https://github.com/wekan/weddy/commit/771e9e4a795ceb411e7a9fdb1bdfc28b382ab501). The focused test passed in both apps on macOS WebKit and verifies that a subtask from another swimlane follows its copied parent.

- [Verify card scope on REST swimlane copies](https://github.com/wekan/weddy/commit/f3f28b24723da4f34b73d4ce9b2c192dad979a28). The copy includes legacy cards without a swimlane when copying the first swimlane and skips cards assigned to other swimlanes. All six shared tests passed in both apps on macOS WebKit.

- [Verify REST swimlane copy isolation and positioning](https://github.com/wekan/weddy/commit/c13dde27e704264c8e2d4aded8a195c13a287b66). All six shared List Sync copy tests passed in both apps on macOS WebKit. Copied lists get fresh credential identities and cards retain local content with source bindings detached.

- [Verify REST list copies skip archived cards](https://github.com/wekan/weddy/commit/13dc17b4f7399fa3b2d21b6313482d2380709a0d). All five shared List Sync copy tests passed in both apps on macOS WebKit.

- [Verify reuse of matching lists on REST copies](https://github.com/wekan/weddy/commit/d4162d625c6dc81fa6f2886abc8698ec3a42fbef). The five shared List Sync copy tests passed in both apps on macOS WebKit. The matching list keeps its credential identity and copied cards retain local content with detached source bindings.

- [Verify positioning on REST list copies](https://github.com/wekan/weddy/commit/ed74682a78059df6fec09e0e40af6c06b4ed40df). The shared macOS WebKit spec passed in both apps and verifies that position zero places the copy before the original.

- [Verify REST list copies preserve card swimlanes](https://github.com/wekan/weddy/commit/6d3e877858c1380174dbea5d76d0cae86fd53161). All four shared List Sync copy tests passed in both apps on macOS WebKit.

- [Verify List Sync isolation on REST list copies](https://github.com/wekan/weddy/commit/d95e90cfd292c9ae0b7848d549eed99c295eb6d0). The macOS WebKit spec verifies that REST copies create fresh list credential identities and keep local card content while credentials and source bindings stay on the original. All four List Sync copy tests passed.

- [Restore vote count selectors](https://github.com/wekan/caddy-wekan-plugin/commit/a0a0cb689d8d4c904f1264f844985fac0809d522). All eight tests in WeKan’s voting and watchers spec passed on macOS WebKit in both apps. The full spec is listed in both manifests.

- [Apply date display preferences in History](https://github.com/wekan/caddy-wekan-plugin/commit/5cfb6b362608ace3662c1e09c4ef6176d682a719). The focused macOS WebKit test passed in both apps and verifies that the board’s date-only format applies to saved and cleared voting deadlines.

- [Verify card ballot changes stay out of History](https://github.com/wekan/weddy/commit/233172a2abd9e38a226d5d981a40fa8971aed538). The focused macOS WebKit test passed in both apps and covers casting, switching and retracting a ballot through the card UI.

- [Verify deadline labels in voting History](https://github.com/wekan/weddy/commit/c3362945b9a2d0e1ea0d2e7964feeffe0f325c76). The focused macOS WebKit test passed in both apps and verifies that setting or clearing each deadline produces a distinct card vote or Planning Poker label without exposing voter IDs.

- [Run the complete voting and Planning Poker History spec in WebKit](https://github.com/wekan/weddy/commit/dc985ae9f6d742f7a8bce63b54a33aa59aeb46b2). All 15 tests passed in each app on macOS after restricting the guest checkbox locators to the Planning Poker section.

- [Verify public card vote privacy for non-members](https://github.com/wekan/weddy/commit/40135e176bf5cbe49c1883bf63db61d3c3d83ffb). The focused macOS WebKit test passed in both apps and verifies that the tally shows the count before the reader joins the board and shows the voter name after they join.

- [Show voters on public card votes](https://github.com/wekan/caddy-wekan-plugin/commit/57b4c136429e5cb2aaa1de913c450538c28bd726). Active board members can see who voted for or against. The focused macOS WebKit test passed in both apps and verifies that private votes hide names.

- [Set an optional deadline during card vote setup](https://github.com/wekan/caddy-wekan-plugin/commit/fe36ee0547c19aae9aa47f9f0f0afbcfdf835d4a). The focused macOS WebKit test passed in both apps and verifies the deadline is recorded in History.

- [Edit card vote deadlines from the card](https://github.com/wekan/caddy-wekan-plugin/commit/5ba8f25988e13ce40f659a9cdb2ec5cc80ab8054). Admins can save or clear the deadline while preserving ballots. The focused macOS WebKit test passed in both apps.

- [Delete card votes from the card](https://github.com/wekan/caddy-wekan-plugin/commit/0a776ab9dcbc941286778d615133159217c6c0e3). The focused macOS WebKit test passed in both apps and covers the warning, cancellation, and History undo after deletion.

- [Edit existing card votes](https://github.com/wekan/caddy-wekan-plugin/commit/812eeebff11b8850e768e2d5f327b69318b775fb). Board admins can update the question, voter visibility and guest access while preserving current ballots. Both focused macOS WebKit tests passed in both apps.

- [Set up card voting from the card](https://github.com/wekan/caddy-wekan-plugin/commit/717c4d11624bab3cf3e02f58020d68c612365687). Board admins can enter a question and choose voter visibility and guest access. The focused macOS WebKit test passed in both apps.

- [Verify ballot privacy during active Planning Poker](https://github.com/wekan/weddy/commit/4f629f480437f39f006c7abb3f0bf64f534507b8). The focused macOS WebKit test passed in both apps and verifies that a board member can see voter names after the round ends.

- [Explain permanent Planning Poker removal](https://github.com/wekan/caddy-wekan-plugin/commit/26374f6a5900ad629179740ee1ab51152ca266c1). The confirmation uses WeKan's translated deletion warning. The focused macOS WebKit test passed in both apps.

- [Remove Planning Poker from the card](https://github.com/wekan/caddy-wekan-plugin/commit/e4bff79eb1a3bf6087021175e0c297ba71b5f2b4). The focused macOS WebKit test passed in both apps and covers canceling, confirming, and replaying the recorded removal.

- [Verify guest access preserves the Planning Poker deadline](https://github.com/wekan/weddy/commit/d771ef7a7ab9a92689a9e9a900b8c9d814d03625). The focused macOS WebKit test passed in both apps.

- [Edit Planning Poker guest access from the card](https://github.com/wekan/caddy-wekan-plugin/commit/550423de78974c85d50995cd75ff57e2e4d72bf0). The focused macOS WebKit test passed in both apps and verifies that changing guest access preserves the estimate and ballots.

- [Verify saving updated Planning Poker deadlines](https://github.com/wekan/weddy/commit/0e48f10d62c2c9064eb04e33d7e44202bb4d4beb). The focused macOS WebKit test passed in both apps and checks that the revised deadline persists and is recorded when cleared.

- [Edit Planning Poker deadlines from the card](https://github.com/wekan/caddy-wekan-plugin/commit/1f831199512344729246568f2f497aae01cd85f4). Admins can view, update or clear an existing deadline. The focused macOS WebKit test passed in both apps and covers clearing a saved deadline.

- [Set a deadline during Planning Poker setup](https://github.com/wekan/caddy-wekan-plugin/commit/2d9017e1553c1ed3732a7b9e22ba14bd0b692a16). The focused macOS WebKit test passed in both apps and verifies the deadline is recorded in History.

- [Choose guest access when enabling Planning Poker](https://github.com/wekan/caddy-wekan-plugin/commit/ac5200685adddb24c713c194721a673f60d3cfec). Board admins can allow signed-in non-members on boards those users can read. The focused macOS WebKit test passed in both apps.

- [Enable Planning Poker from the card](https://github.com/wekan/caddy-wekan-plugin/commit/aa7e96eb6cbd899bfb69453760fb6f4bef4fd29b). Board admins can open a round on a card where Planning Poker is inactive. The focused macOS WebKit test passed in both apps.

- [Clear Planning Poker estimates from the card](https://github.com/wekan/caddy-wekan-plugin/commit/41a6a2b80fb81c8a27aaf6a16043ee49a339d9bb). The focused macOS WebKit test passed in both apps and verifies the History entry and preserved round deadline.

- [Show the estimate on finished Planning Poker rounds](https://github.com/wekan/caddy-wekan-plugin/commit/4f8671e175123bdbc3dfe8f8b7fb7ee81d5910c6). Both focused macOS WebKit tests passed in both apps, including fractional estimates and a zero estimate visible to a public board reader.

- [Verify Planning Poker voter privacy for non-members](https://github.com/wekan/weddy/commit/4591a77ddadab4345e6f163438c498394162a1fd). The focused macOS WebKit test passed in both apps and verifies that non-members can see counts without seeing voter names.

- [Show voters on finished Planning Poker rounds](https://github.com/wekan/caddy-wekan-plugin/commit/f99d6580d5dc4103f1105b3901fdca2c68fbc42c). Active board members can see voter names after the round ends. The focused macOS WebKit test passed in both apps.

- [Verify empty Planning Poker results](https://github.com/wekan/weddy/commit/780e632e3319ee20303d0ce2dcdca80fa6211092). The focused macOS WebKit test passed in both apps and verifies that finishing a round without ballots shows zero counts and no winner.

- [Highlight the winning Planning Poker choice](https://github.com/wekan/caddy-wekan-plugin/commit/dbf3223ee4203637e48c3219af9757240f52802f). The focused macOS WebKit test passed in both apps and verifies the higher numeric choice wins a tie.

- [Show counts for finished Planning Poker rounds](https://github.com/wekan/caddy-wekan-plugin/commit/0d4f354730578afa2cd71f2fa18d3e147919e69d). The focused macOS WebKit test passed in both apps and verifies that Replay hides the tally until the round ends.

- [Expose the Planning Poker estimate editor](https://github.com/wekan/caddy-wekan-plugin/commit/5360b9feee8194d56b7c47c332b03521a3823cc6). Board admins can save an estimate from a finished round. The focused macOS WebKit test passed in both apps.

- [Expose Planning Poker Finish on cards](https://github.com/wekan/caddy-wekan-plugin/commit/d4d0778228f0fc2b0931127e413b1862bf59510f). Board admins can end an active round from the card. The focused macOS WebKit test passed in both apps.

- [Expose Planning Poker Replay on cards](https://github.com/wekan/caddy-wekan-plugin/commit/90361fa2c77034729291fb8bf3142a4bf5b7cada). Board admins can restart a finished round from the card. The focused macOS WebKit test passed in both apps.

- [Verify Planning Poker replay without a deadline](https://github.com/wekan/weddy/commit/d653734ef2309c0dfd1d485a0f817a7f4459b8b3). Replay clears ballots and preserves the estimate without adding a deadline History row. The focused macOS WebKit test passed in both apps.

- [Support starting a fresh Planning Poker round](https://github.com/wekan/caddy-wekan-plugin/commit/7dcdb5a5145d6f9c2da98f266ac61ecfbd201007). `cards.replayPoker` clears ballots and the deadline, preserves the estimate and voting settings, and records the deadline change. The focused macOS WebKit test passed in both apps.

- [Verify repeated voting deadline saves avoid duplicate History](https://github.com/wekan/weddy/commit/aba92c2a99e4fd0b2172d9060da35384e257591a). The focused macOS WebKit test passed in both apps.

- [Verify voting deadline clears record stored dates](https://github.com/wekan/weddy/commit/94cda33b22001a1ac807dc5da5979f45008838ae). The focused macOS WebKit test passed in both apps.

- [Verify voting deadline redo with stored dates](https://github.com/wekan/weddy/commit/01777485b3dfa768b82c00c130999518182280a7). The focused macOS WebKit test passed in both apps.

- [Verify voting deadline Restore with stored dates](https://github.com/wekan/weddy/commit/847860f2d34bab1ed5fd5fad8558b97a846279b2). The focused macOS WebKit test passed in both apps.

- [Verify voting deadline History conflicts and explicit Restore](https://github.com/wekan/weddy/commit/7853efe41bf228178342364243836f47c209ab55). The focused macOS WebKit test passed in both apps.

- [Undo, redo and restore card voting deadlines](https://github.com/wekan/caddy-wekan-plugin/commit/e2eb938335a6cb4005013fc7ad22443f93746f18). Replay updates the deadline and preserves ballots. All nine shared macOS WebKit voting tests passed in both apps.

- [Record card voting deadlines in History](https://github.com/wekan/caddy-wekan-plugin/commit/7e7280d9afe71ee655b64db4631ce9f733807c21). Saving or clearing a vote or Planning Poker deadline records the previous and new values. All nine shared macOS WebKit voting tests passed in both apps.

- [Support setting card voting deadlines](https://github.com/wekan/caddy-wekan-plugin/commit/973b03ab6876debee593905b94d1df339407fa0b). The `cards.setVoteEnd` and `cards.setPokerEnd` methods accept ISO and EJSON dates and preserve ballots. All nine shared macOS WebKit voting tests passed in both apps.

- [Support clearing card voting deadlines](https://github.com/wekan/caddy-wekan-plugin/commit/92d911179bdaed1d7da9705405f9d3cda2d917cc). The `cards.unsetVoteEnd` and `cards.unsetPokerEnd` methods preserve questions and ballots. All nine shared macOS WebKit voting tests passed in both apps.

- [Verify Restore for cleared Planning Poker estimates](https://github.com/wekan/weddy/commit/e259a6f4b045cda8382f5f3c34d8e8f1999deb6a). Restore clears a newer estimate, records the displaced value, and preserves current ballots. All eight shared macOS WebKit voting History tests passed in both apps.

- [Verify zero estimate removal in Planning Poker History](https://github.com/wekan/weddy/commit/7189ea10d8bdef48e0fe0692ca0efc7050e118b6). Undo restores zero, and History displays the removal as `0 → —`. All eight shared macOS WebKit voting History tests passed in both apps.

- [Verify removal of estimate-only Planning Poker](https://github.com/wekan/weddy/commit/3ad517c8a62200ca9585756a89b2db7fbdc3c580). Undo recovers the estimate without recovering deleted ballots. All eight shared macOS WebKit voting History tests passed in both apps.

- [Support full Planning Poker removal](https://github.com/wekan/caddy-wekan-plugin/commit/de276e0a07b4050149f5a141179e730d85127278). The `cards.unsetPoker` method removes the settings and ballots. History can replay the previous enabled state. All seven shared macOS WebKit voting History tests passed in both apps.

- [Support full vote removal](https://github.com/wekan/caddy-wekan-plugin/commit/a71e3ecd8816c57e3ceffc1d8c1d06cb6096a12d). The `cards.unsetVote` method removes the vote and its ballots. History can recover the question text. All six shared macOS WebKit voting History tests passed in both apps.

- [Keep guest-voting updates out of Planning Poker question History](https://github.com/wekan/caddy-wekan-plugin/commit/3a03c36bd8e8cae0e318ee68accf542d1f10e7d2). All five shared macOS WebKit voting History tests passed in both apps.

- [Verify History replay when clearing vote questions](https://github.com/wekan/weddy/commit/8be1b261e868e6702b27cdc85040614853e4d53e). Saving an empty question hides voting, and undo restores the question with its ballots. All five shared macOS WebKit voting History tests passed in both apps.

- [Verify History replay of the first saved vote question](https://github.com/wekan/weddy/commit/9bef9f1136280c8a2255b7b9ea7d33701109574b). Undo hides voting and redo brings it back while retaining ballots. All five shared macOS WebKit voting History tests passed in both apps.

- [Save vote questions with History](https://github.com/wekan/caddy-wekan-plugin/commit/83a9bf646a60a64090f01b243d3ca814e84d2d67). The `cards.setVoteQuestion` method preserves ballots and records question edits. All four shared macOS WebKit voting History tests passed in both apps.

- [Verify Planning Poker views after Restore](https://github.com/wekan/weddy/commit/e3d563fa04510ae3b735170ab63960cc1132d097). The shared macOS WebKit tests verify that restoring a saved enabled setting brings back the minicard badge and card section.

- [Verify Planning Poker views after History replay](https://github.com/wekan/weddy/commit/db038df4636cedd5caa0d6b34ec75cd90c50a40b). The shared macOS WebKit tests verify that undo hides the minicard badge and card section and redo brings both back.

- [Show enabled Planning Poker on minicards](https://github.com/wekan/caddy-wekan-plugin/commit/060a072258b943e7f8513ea788e324338019d296). The shared macOS WebKit tests verify that enabling Planning Poker shows the localized badge and card section in both apps.

- [Undo and redo first-time Planning Poker enablement](https://github.com/wekan/caddy-wekan-plugin/commit/1dc8d1ef150a31d1da5cf9936bf0fe65e4cee52d). Undo removes the enabled setting when it was previously absent and preserves estimates and ballots. All four shared macOS WebKit voting History tests passed in both apps.

- [Save Planning Poker settings with History](https://github.com/wekan/caddy-wekan-plugin/commit/701cf54ac8b6891cba7bbbd04df085fbd9d9a13b). The `cards.setPokerQuestion` method preserves estimates and ballots. All four shared macOS WebKit voting History tests passed in both apps.

- [Clear Planning Poker estimates with History replay](https://github.com/wekan/caddy-wekan-plugin/commit/3b9061739cec8f476836115a4451ce135c4482d6). The `cards.unsetPokerEstimation` method preserves ballots and supports undo and redo. All four shared macOS WebKit voting History tests passed in both apps.

- [Record Planning Poker estimate saves in History](https://github.com/wekan/caddy-wekan-plugin/commit/0da37cc1d00d23d6985d62b81f1bbc9d88a4782a). The `cards.setPokerEstimation` method preserves existing ballots. All four shared macOS WebKit voting History tests passed in both apps.

- [Replay Planning Poker questions from legacy snapshots](https://github.com/wekan/caddy-wekan-plugin/commit/87744fb69104b40ae506664f5ab2f04dc0982e25). History uses the question when the saved estimate is unchanged. All four shared macOS WebKit voting History tests passed in both apps.

- [Support WeKan's boolean Planning Poker settings in History](https://github.com/wekan/caddy-wekan-plugin/commit/6bbb8bf790132422ac3bbb4f0f77d8dd04eae726). All four shared macOS WebKit voting History tests passed in both apps.

- [Undo, redo and restore saved Planning Poker questions](https://github.com/wekan/caddy-wekan-plugin/commit/2dcf50652d40d22ba45bff1d8fa6b7e0c5a9bbeb). Replay preserves the current estimate and ballots. All four shared macOS WebKit voting History tests passed in both apps.

- [Show saved Planning Poker questions in History when there is no numeric estimate](https://github.com/wekan/caddy-wekan-plugin/commit/6237ad17d3d28282da2b4e8b00d0076717f350ea). All three shared macOS WebKit voting History tests passed in both apps.

- [Label vote questions and Planning Poker estimates in History](https://github.com/wekan/caddy-wekan-plugin/commit/6c1ef7a0b5c80a2315c83c2ae3cef1095a7e0f33). All three shared macOS WebKit voting History tests passed in both apps.

- [Restore saved vote questions and Planning Poker estimates over newer edits](https://github.com/wekan/caddy-wekan-plugin/commit/ee441d16b3ddaf44640d4749cb02f87e1f34f814). History records the displaced value and preserves current ballots. All three shared macOS WebKit voting History tests passed in both apps.

- [Verify that Planning Poker undo and redo preserve newer estimates](https://github.com/wekan/weddy/commit/50af7fe03551c378c0db7a88516dbc84495c9237). All three shared macOS WebKit voting History tests passed in both apps.

- [Undo, redo and restore Planning Poker estimates](https://github.com/wekan/caddy-wekan-plugin/commit/8b9a9e5b5ee41e7c44d88e2c3796a2c373144931). All three shared macOS WebKit voting History tests passed in both apps.

- [Undo, redo and restore vote question edits](https://github.com/wekan/caddy-wekan-plugin/commit/96856831f98efa8ed19d426037a8398db4a2b3d0). Replay keeps current ballots. Both shared macOS WebKit voting History tests passed in both apps.

- [Verify the board-admin requirement for background Restore](https://github.com/wekan/weddy/commit/6a3db16708bf1f43bf226d3d15efbf552a077007). The shared macOS WebKit test passed in both apps.

- [Verify background Restore preserves the replacement image](https://github.com/wekan/weddy/commit/45a95760525fa252e796d6637f0d170d795ebf2b) when the saved attachment has been deleted. The shared macOS WebKit test passed in both apps.

- [Show board background filenames in History](https://github.com/wekan/caddy-wekan-plugin/commit/11337b330739340f26deabe6de0e7304cb27c667). Both focused macOS WebKit tests passed in both apps.

- [Undo, redo and restore board backgrounds](https://github.com/wekan/caddy-wekan-plugin/commit/8fb5ff69c0c3b5a029788667765bb34ac18e5b85). The shared macOS WebKit background test passed in both apps.

- [Record board background image changes in History](https://github.com/wekan/caddy-wekan-plugin/commit/7c5d5b2a368c26ddc00d87338b11abed88363bd0). Both focused macOS WebKit tests passed in both apps for card covers and board backgrounds.

- [Verify cover Restore preserves a replacement cover](https://github.com/wekan/weddy/commit/625fe3322e4197fcbadcdac2c98c17508859bd97) when the saved image has been deleted. The shared macOS WebKit test passed in both apps.

- [Show cover filenames in card History](https://github.com/wekan/caddy-wekan-plugin/commit/5d48ddd82cbbd284a7b9bff1e5ebed615d970790). The shared macOS WebKit test passed in both apps for setting, clearing, and restoring a cover.

- [Undo, redo and restore card covers](https://github.com/wekan/caddy-wekan-plugin/commit/0f918affaff141389d648605174cb79d3d820a85). The shared macOS WebKit cover regression passed in both apps.

- [Record card cover selection and clearing in History](https://github.com/wekan/caddy-wekan-plugin/commit/4faf4100886d75aead1750facf73ed8ae7d7fde7). The shared macOS WebKit cover regression passed in both apps.

- [Verify selected Restore for attachment renames](https://github.com/wekan/weddy/commit/9bf4ab83dcfcf11ab6555d57ef924f5aff541344). Both shared macOS WebKit attachment History tests passed in both apps.

- [Verify attachment rename undo and redo](https://github.com/wekan/weddy/commit/405a649822afffad1d4205f0889ba0320f9b09be). Both shared macOS WebKit attachment History tests passed in both apps and confirmed that renaming preserves file bytes.

- [Verify deletion redo preserves a newer attachment filename](https://github.com/wekan/weddy/commit/f30f6230b026353cd24da60ba73986f0740ab381). Both shared macOS WebKit attachment History tests passed in both apps.

- [Undo and redo attachment deletion](https://github.com/wekan/caddy-wekan-plugin/commit/5be7dea0d8c8b125df9701dfec2eac4cc0da2977). Both shared macOS WebKit attachment History tests passed in both apps.

- [Restore undone attachment uploads from History](https://github.com/wekan/caddy-wekan-plugin/commit/f07a778ad557f1da343887099de0b211ef33776a). Both shared macOS WebKit tests passed in both apps, including restoring the original bytes and retrying an already applied restore.

- [Verify upload undo preserves renamed attachments](https://github.com/wekan/weddy/commit/182f9f46f6658bbb0738155b65a32d15be9ff981). Both shared macOS WebKit attachment History tests passed in both apps.

- [Undo and redo attachment uploads](https://github.com/wekan/caddy-wekan-plugin/commit/db52645a2d8e3085a77785e031bff89f807e25bc). Both shared macOS WebKit attachment History tests passed in both apps, including redo restoring the original bytes.

- [Match Weddy attachment upload History in WeLite](https://github.com/wekan/welite/commit/f9e5a1f3c470c57b4ac346ec7848e02a8e1e90df). Both shared macOS WebKit attachment History tests passed in both apps, including the uploaded filename.

- [Verify undo and redo for copied checklists](https://github.com/wekan/weddy/commit/6911f66cae6a3049c7a36802a6787906451ea79c). The shared macOS WebKit test passed in both apps and confirmed that the original checklist is preserved and redo restores the copy’s settings.

- [Match Weddy checklist copy History in WeLite](https://github.com/wekan/welite/commit/85a5812f47f35715548b7e8a8d45e80c423dfc76). Both focused macOS WebKit tests passed in both apps, including the copied checklist and items on the destination card.

- [Label cross-board checklist departures and arrivals in History](https://github.com/wekan/caddy-wekan-plugin/commit/28c688b9ec610818ea300382d5771fef3aca584d). Both focused macOS WebKit tests passed in both apps.

- [Record cross-board checklist moves in both boards](https://github.com/wekan/caddy-wekan-plugin/commit/b05e9e5c05919cb8b434d10b6924790c62e77e34). Each entry refers to its own board and card. Both focused macOS WebKit tests passed in both apps.

- [Show card names in whole-checklist move History](https://github.com/wekan/caddy-wekan-plugin/commit/a6c1de6515a123391b6fa363600c00765490fb92). Both shared macOS WebKit move tests passed in both apps.

- [Restore saved whole checklist moves within a board](https://github.com/wekan/caddy-wekan-plugin/commit/1453114831b69f83fbb8c0f015ccb6a61649a321). The shared macOS WebKit test passed in both apps for selected Restore, item transfer, and recording the restore.

- [Undo and redo whole checklist moves within a board](https://github.com/wekan/caddy-wekan-plugin/commit/c6ab58b9014f2230504fbbad7ceb389a6966a7b6). The shared macOS WebKit test passed in both apps for moving the checklist and its items back and forth.

- [Record whole checklist moves between cards on the same board](https://github.com/wekan/caddy-wekan-plugin/commit/b11875f3e24571404c809c5bc6a5507836a7e45b). The shared macOS WebKit test passed in both apps for the checklist, its items, and its History entry.

- [Show previous and new checklist item positions in History](https://github.com/wekan/caddy-wekan-plugin/commit/3a98d4286c7769c664fd8a55b7fa092e02df6ba2). The shared macOS WebKit reorder test passed in both apps.

- [Show source and destination checklist names in History](https://github.com/wekan/caddy-wekan-plugin/commit/a46e1a0b983ccce97c4530343b730dce8cacaf34). The shared macOS WebKit test passed in both apps.

- [Restore saved checklist item moves](https://github.com/wekan/caddy-wekan-plugin/commit/cd2ad22cb92a83d4cb53f382e3a139f551ccd47d). The shared macOS WebKit test passed in both apps for preserving newer positions and recording a successful restore.

- [Undo and redo checklist item moves](https://github.com/wekan/caddy-wekan-plugin/commit/caef7b88faf59efc77d51fcb5dc06867a82c6d4d). Shared macOS WebKit tests passed in both apps and confirmed that undo preserves a newer item position.

- [Record checklist item moves in History](https://github.com/wekan/caddy-wekan-plugin/commit/44b9a707ac0f75a3342c36bcb6dbaddca1b38e9c). Shared macOS WebKit tests passed in both apps for recording both locations of a move and position changes in the destination checklist.

- [Record checklist item positions in History](https://github.com/wekan/caddy-wekan-plugin/commit/c9e2575205beca3fc5d29509bb1090b6311bf3b5). The shared macOS WebKit test passed in both apps for reordering items within a checklist, undoing the positions, and restoring them.

- [Undo and redo checklist creation](https://github.com/wekan/caddy-wekan-plugin/commit/32667d72cbc75a15f8e08da7d69a62eb5b2bc8bb). Shared macOS WebKit tests passed in both apps. Undo preserves renamed checklists and checklists with additional items.

- [Undo and redo checklist item creation](https://github.com/wekan/caddy-wekan-plugin/commit/577d457c3d0b372946c6f3c9cac5f793b7443421). Shared macOS WebKit tests passed in both apps and confirmed that undo preserves an edited item.

- [Match Weddy checklist creation History in WeLite](https://github.com/wekan/welite/commit/b384255b803f500f710dfc3dd996a2a229d890cb). The shared macOS WebKit regression passed in both apps for REST and rule creation, including checklists created with initial items.

- [Undo and redo comment creation](https://github.com/wekan/caddy-wekan-plugin/commit/9c0b46c81f38eedde19f104a7d0bc413471b6306). All six shared macOS WebKit comment History tests passed in both apps, including undo preserving a comment edited after creation.

- [Match Weddy comment creation History in WeLite](https://github.com/wekan/welite/commit/db1de24d6f9ff78b303fe960adae75364eb1a556). All six shared macOS WebKit comment History tests passed in both apps, including creation through REST and rules.

- [Record rule-driven checklist completion and reopening in History](https://github.com/wekan/caddy-wekan-plugin/commit/15d54003d5556a7a4d6274f3a79e71459534d99d). The shared macOS WebKit regression passed in both apps for undo, restore, and a repeated action that creates no extra row.

- [Record whole checklists removed by rules](https://github.com/wekan/caddy-wekan-plugin/commit/400a605eb47a4a2cb76ef9f3113bd2216894c91e). History retains the checklist and its items and can restore them. The shared macOS WebKit rule button regression passed in both apps.

- [Redo whole-checklist removal](https://github.com/wekan/caddy-wekan-plugin/commit/a20a332fbfe9a1456442083f036489b3380ade62). The shared macOS WebKit regression passed in both apps and verifies that redo preserves edited items.

- [Undo whole-checklist removal](https://github.com/wekan/caddy-wekan-plugin/commit/8820ad19) has shared macOS WebKit coverage. Undo preserves an item whose ID is already in use and succeeds after the conflict is cleared.

- [Restore whole checklists and their items from History](https://github.com/wekan/caddy-wekan-plugin/commit/8820ad19ef9e175aca193d81654e0e0531dd81cf). Shared macOS WebKit tests passed in both apps for restoring REST and collection method removals and retrying the restore.

- [Record removed checklists and their items in History](https://github.com/wekan/caddy-wekan-plugin/commit/acd91675125a1e2e23c3a5672d93e12fa21d74ad). Shared macOS WebKit tests passed in both apps for REST and collection method removal.

- [Redo comment removal from History](https://github.com/wekan/caddy-wekan-plugin/commit/f5f951046dbf0ffdf5af4c72917bd6946ac9d2c8). Redo preserves comments edited after undo. All five shared macOS WebKit comment History tests passed in both apps.

- [Undo comment removal from History](https://github.com/wekan/caddy-wekan-plugin/commit/7cbf939fd9e155e3191b1806eeb71384eded9df9). Undo restores the original comment and author. All five shared macOS WebKit comment History tests passed in both apps.

- [Redo checklist item removal from History](https://github.com/wekan/caddy-wekan-plugin/commit/139ddec1e9bb93c222dab27960469740758c4602). Redo preserves items edited after undo. The shared macOS WebKit test passed in both apps.

- [Undo checklist item removal](https://github.com/wekan/caddy-wekan-plugin/commit/c3a8de6cd6271d471f89b187620b8916db03eafd). The shared macOS WebKit test passed in both apps and verifies that undo brings back the original item and its recorded details.

- [Restore removed checklist items from History](https://github.com/wekan/caddy-wekan-plugin/commit/15bfad4f620c532cfd5daf5cca4913400fa9319e). Restore retains the original item and its details when the parent checklist still exists. The shared macOS WebKit test passed in both apps and confirmed that retrying does not duplicate the item.

- The shared macOS WebKit test passed in both apps and verifies that removing a checklist item through REST retains its title, order, completion, deadline and assignee in History.

- [Restore, undo and redo checklist item assignments](https://github.com/wekan/caddy-wekan-plugin/commit/f46d9392d676d83d6fe3738a8528f04c2b5555b7). History can restore an active board member or clear the assignment. The regression also verifies that restoring an assignment to a former board member leaves the item unassigned. Undo also preserves a newer assignment made after the History entry. The shared macOS WebKit test passed in both apps.

- [Show checklist item assignment changes in History](https://github.com/wekan/caddy-wekan-plugin/commit/21d1de3df97a190bda90d5ece229a992580a03b8). History shows the board member’s username and uses Nobody for a cleared assignment. The shared macOS WebKit test passed in both apps.

- [Restore, undo and redo checklist and item deadlines from History](https://github.com/wekan/caddy-wekan-plugin/commit/7769644bebe9395d2c519d304f7b841aebdb26f3). The shared macOS WebKit test passed in both apps. Restoring a saved deadline brings the date back, and restoring a cleared deadline removes it again. The shared tests cover deadline edits through card details and REST in both apps. Setting the same date twice or clearing an already empty deadline creates no extra History rows. Undo and redo preserve a newer deadline if the record has changed since the History entry. A refused redo can be retried after the expected deadline returns.

- [Record checklist and item deadline edits in History](https://github.com/wekan/caddy-wekan-plugin/commit/b937ba8f1f49087689048bff9dd7a1d7b9be5c49). The shared macOS WebKit test passed in both apps for setting and clearing deadlines from card details.

- [Toggle checklist visibility on minicards and restore it from History](https://github.com/wekan/caddy-wekan-plugin/commit/f8cc399f64bf8c84e6d1792f5a7b231fe55fcd22). All eight shared checklist History tests passed in macOS WebKit in both apps, covering checklist and item titles, item completion, visibility and bulk edit summaries. The regression checks that checklist items appear after enabling the option, disappear after disabling it, and return after a History restore. Undo and redo also restore the expected minicard visibility.

- [Label cleared deletion timestamps as Restored in History](https://github.com/wekan/caddy-wekan-plugin/commit/f444e498fd0e63b34dbab70e657aac50f4ecd9c9). The shared macOS WebKit regression passed in both apps. The tests verify both directions for cards, lists and swimlanes.

- [Label deletion timestamp rows as Removed in History](https://github.com/wekan/caddy-wekan-plugin/commit/76ffc320405a3c6e3cd7235970df219a95d0df6f). The shared macOS WebKit tests passed for cards, lists and swimlanes in both apps.

- [Show edits to and from empty comment text in History](https://github.com/wekan/caddy-wekan-plugin/commit/4a008bbe8867a97634d5d53c6a0db01f49e418ca). All five shared macOS WebKit comment History tests passed in both apps.

- [Show before and after states for bulk checklist edits in History](https://github.com/wekan/caddy-wekan-plugin/commit/c6b06afa6a75874f509543903c602edc5d68043b). The focused shared macOS WebKit test passed in both apps. The full checklist editor workflow also passed, covering preview, cancellation, stale confirmation, undo and redo, and rejection of a stale undo.

- [Show deletion timestamp changes in History](https://github.com/wekan/caddy-wekan-plugin/commit/2e7031a77a847a7b1c35d3c6009aebdaf762ddbc). The shared macOS WebKit tests passed in both apps for card deletion summaries and archive restoration. The shared list and swimlane deletion summary tests also passed in both apps.

- [Allow dismissing an individual notification](https://github.com/wekan/caddy-wekan-plugin/commit/ab073585ce074767e3e0efee127b55196c06cb07). The shared macOS WebKit test passed in both apps and verifies that the other notification remains.

- [Allow per-entry notification read updates](https://github.com/wekan/caddy-wekan-plugin/commit/00d6620606c277c5005f4296351e86ad936f8266). The shared macOS WebKit test passed in Weddy and WeLite. It verifies that an existing notification can be marked read and unread, and that adding entries is denied and recorded.

- [Record denied client writes to the notification tray](https://github.com/wekan/caddy-wekan-plugin/commit/02f42642c1c4bc3a367af219e9f82b8485c7fc69). A regression verifies that replacing the tray is refused, the stored notification remains, and the denial is recorded in Problems.

- [Preserve fix-version start dates in single-card Jira exports](https://github.com/wekan/caddy-wekan-plugin/commit/65d3f42aa59eb48a912187e0c016cfd75b77041d). The shared macOS WebKit test verified that reimport restores the date in both apps.

- [Omit reversed iteration dates from Pivotal CSV](https://github.com/wekan/caddy-wekan-plugin/commit/5cde70e03c376e349e179b2b37771b4063dedb1f). Story assignments are preserved. Reimport restores the story in a planned iteration with both dates unset. The shared macOS WebKit test passed in both apps.

- [Omit reversed sprint and version dates from OpenProject export](https://github.com/wekan/caddy-wekan-plugin/commit/a449d75c0bc8039c22117d647df3b68e7ac607a2). The shared macOS WebKit test passed in both apps. The test also verifies that a start-only sprint and an end-only version keep their available dates. The work package still links to the exported sprint and version in both cases. The test also verifies that cancelled sprints and versions are excluded and leave no links to the cancelled records.

- [Omit reversed planning dates from GitLab export](https://github.com/wekan/caddy-wekan-plugin/commit/09a2e1f49dd4fc38a43fb4a0ae34bff78d9be10d). Iteration and milestone assignments are preserved. The test also verifies that one-day iterations and milestones keep both dates and that cancelled planning is omitted. The shared macOS WebKit test passed in both apps.

- [Preserve imported Linear milestone IDs in CSV](https://github.com/wekan/caddy-wekan-plugin/commit/d8ee8e0462e7f59a7f2c706fe4c31915cbac0365). Releases created locally still export their local IDs. The Linear CSV import and export test also verifies that reimport restores the original milestone ID and the card’s release assignment. The shared macOS WebKit test passed in both apps.

- [Omit reversed cycle dates from Linear CSV](https://github.com/wekan/caddy-wekan-plugin/commit/0a274329f0659353d45c92fb458f16641940986d). The cycle remains assigned with both date columns blank. The same test verifies both dates for a one-day cycle and preserves the available date when only one is set. The shared macOS WebKit test passed in both apps.

- A shared macOS WebKit test verified that Linear CSV skips cancelled sprints and releases. Planned cycles retain their dates and are numbered consecutively, and planned milestones retain their card links.

- A shared macOS WebKit test verified that unassigned planned and released Jira versions survive a board export and reimport with their IDs, dates and notes. The catalog is omitted when Scrum is excluded. The same test verifies that a single-card Scrum export includes the card’s assigned fix versions and omits the board-wide catalog.

- [Restore legacy Jira fix versions on export](https://github.com/wekan/caddy-wekan-plugin/commit/3dc09787b6d8f1438bb9c5f31af9d1c173818bfa). Jira label-only imports now export those labels as fix versions, preserving their order. The shared round-trip test passed in macOS WebKit in Weddy and WeLite. The shared export test also verifies that Scrum assignments take precedence, matching legacy labels are omitted, and unrelated legacy labels are retained.

- A shared macOS WebKit test verified that Jira export preserves the order of planned and released fix versions on the same issue, along with their release status and dates. The planned version uses its planned finish date, and the released version falls back to its actual release date when no planned finish is set.

- [Omit reversed sprint date ranges from Taiga export](https://github.com/wekan/caddy-wekan-plugin/commit/dc3d193bb8f9703762f89203b5743a6ceecb057f). The shared macOS WebKit test passed in both apps and verified that a sprint ending before it starts does not become an exported milestone. The same test verified that a sprint starting and finishing on the same calendar day exports with its card milestone link.

- A shared macOS WebKit test verified distinct Taiga milestone names and slugs for same-named sprints and confirmed that each card retains its own milestone link. Reimporting two planned milestones restored both sprints and each card’s corresponding assignment. A second export retained the restored milestones’ names, slugs and date ranges. When milestones claimed the same source slug, the export retained it once and assigned distinct slugs to the others. A closed milestone without snapshots was reported as skipped, and its card returned to the backlog.

- Enabled the shared Taiga sprint export test. It passed in macOS WebKit in both apps and verifies that dated sprints and card milestone links are exported only when Scrum is selected. Cancelled and undated sprints were omitted, and their cards had no milestone links.

- A shared macOS WebKit test verified distinct Excel worksheet names for bulk-exported boards whose titles differ only by letter case or become identical after truncation. The Unicode case verified that truncation and numbering keep emoji intact within the 31-unit worksheet name limit.

- A shared macOS WebKit test verified that repeated board IDs in a bulk request produce one Excel sheet and one Markdown ZIP entry for the selected board.

- A shared macOS WebKit test verified that Excel and Markdown bulk requests targeting only an inaccessible board return HTTP 404 with an empty skipped list and do not disclose the board title.

- A shared macOS WebKit test verified that selecting only an assigned-cards-only board returns HTTP 404 with “No board to export” and no Excel or Markdown download. The test also verifies that the response identifies the skipped board and gives a reason.

- A shared macOS WebKit test verified that disabling exports hides the All Boards export menu and returns HTTP 403 for Excel and Markdown bulk downloads.

- A shared macOS WebKit regression downloaded both formats from All Boards in Weddy and WeLite. It verified a named worksheet per board in the Excel workbook and one Markdown file per board in the ZIP. Both downloads included private boards where the exporter was an active member or co-admin, and omitted an inaccessible private board. Both downloads omitted a board where the exporter could see only assigned cards, and the Markdown ZIP listed it in skipped.txt. Both formats also skipped a board with administrator-only custom fields for an ordinary member. A board with the same restriction was included when the exporter was a co-admin.

- [Verify localized bulk export layout instructions](https://github.com/wekan/caddy-wekan-plugin/commit/784ee18636aa0003e515570a63ac24b7dc96df46). Five shared macOS WebKit tests passed in both apps for Haitian Creole, Malagasy, Irish, Scottish Gaelic and Igbo.

- A shared macOS WebKit regression verified that a malformed board.json in a multi-board Trello ZIP shows an import error and leaves no partial board.

- [List all boards imported from a Trello ZIP](https://github.com/wekan/caddy-wekan-plugin/commit/1ff99c00de6e483cf678365478d863b8166af260). Shared macOS WebKit tests verified a named link for each imported board after standard import, import without mapping, or import with an explicit member mapping. The standard import test also opened both destinations and checked their imported cards. All three cases passed with unrelated JSON metadata in the archive.

- A shared macOS WebKit regression verified that importing a multi-board Trello ZIP without member mapping imports every board and preserves each board’s placeholder card assignments.

- A shared macOS WebKit regression verified that choosing Import without mapping members after filling a Trello preview mapping preserves the source member as a placeholder.

- [Preserve the Trello mapped import submit selector](https://github.com/wekan/caddy-wekan-plugin/commit/1013e20190976aedd60e012a08d924e2dcdbe1c1). The existing JSON and ZIP audit cases passed in both apps in macOS WebKit, covering invalid mapping rejection and assignment to an existing account without granting board access.

- [Ignore superseded Trello member previews](https://github.com/wekan/caddy-wekan-plugin/commit/2fc8a8f3a8102dc981ba6688a8e12a9d2781cd9b). Changing the source re-enables preview immediately and discards late results and errors from the previous source. A separate macOS WebKit test verified that a late successful response leaves the newer member list intact. All seven shared macOS WebKit tests passed in both apps.

- [Clear previous Trello import sources and member mappings](https://github.com/wekan/caddy-wekan-plugin/commit/495f0a06d247fa6f78c07ca135a0e14ef6fa5327). Switching between ZIP, JSON files and pasted JSON clears the previous source and its mapping preview. All six shared macOS WebKit tests passed in both apps.

- [Separate Trello JSON and ZIP upload controls](https://github.com/wekan/caddy-wekan-plugin/commit/f1f7ef3ae9a9a6da67c4eae84775e9daff3512a5). Four shared macOS WebKit tests passed in both apps, including translated file labels and placeholder member assignments from JSON and ZIP uploads or pasted JSON. A separate shared test verified that the JSON upload preview can map an imported card member to an existing account.

- [Offer Trello import without member mapping](https://github.com/wekan/caddy-wekan-plugin/commit/ff78b50a2da708c08d034b749571bce4137ac8f9). The shared macOS WebKit test verified the Corsican button and that pasted JSON and ZIP uploads preserve the member’s name and card assignment as a placeholder.

- [Show localized Trello JSON import instructions](https://github.com/wekan/caddy-wekan-plugin/commit/f6c55dcc67be066b310eb6af4392060bdbadf831). The shared Corsican macOS WebKit regression checked the export steps, error guidance and empty paste field in both apps.

- [Explain Trello ZIP archive layout on the import page](https://github.com/wekan/caddy-wekan-plugin/commit/b727dc6043e30d406a114802e3f1d1873fdca6dc). The page uses WeKan’s existing localized ZIP instructions. The shared Corsican macOS WebKit regression passed in both apps.

- Enabled the upstream String Template wide-repeat spec in both shared browser manifests. Both macOS WebKit cases passed, covering the final capture of a 1,200-iteration fixed repeat and the inner capture of a nullable range with a 10,000-iteration upper bound.

- A shared macOS WebKit regression verified the named capture in an open-ended lazy sequence with optional terms of 600 and 601 characters.

- [Use optional term widths to bound lazy nullable sequences](https://github.com/wekan/caddy-wekan-plugin/commit/9982b4da64b60b4c124f68b7cada6445be11de87). The shared macOS WebKit regression passed in both apps for a range with a 1,000-iteration upper bound and two optional 600-character terms. The open-ended form also passed as part of the 20-case shared macOS WebKit suite.

- A shared macOS WebKit regression verified that an open-ended lazy nullable sequence returns both nested named captures from the final consuming iteration. The same pattern preserves the input when its required suffix is absent.

- [Expand open-ended lazy nullable String Template sequences](https://github.com/wekan/caddy-wekan-plugin/commit/4f4dcc86e89f2d2fa085953a8076f1d98e8e58bd). All 14 shared macOS WebKit cases passed in both apps, including an open-ended range with two required iterations, optional terms and a named capture. A separate macOS WebKit regression verified that an empty required iteration preserves the earlier capture. The browser tests also verified that a third consuming iteration updates the capture when needed to reach the suffix.

- [Bound lazy nullable String Template expansion by subject length](https://github.com/wekan/caddy-wekan-plugin/commit/4a98ca00b37c01f1309d08260067591e2332a883). A shared macOS WebKit case verified a 1,000-iteration upper bound with two required iterations, optional terms and a named capture.

- [Support bounded lazy nullable sequences in the portable matcher](https://github.com/wekan/welite/commit/a90fb940814d20e2fa2bf835774c4cc35969d7c5). All 12 shared macOS WebKit tests passed in both apps, including a named capture inside a lazy nullable range with two required iterations and a suffix.

- [Replay cleared card dates in History](https://github.com/wekan/caddy-wekan-plugin/commit/c00cc9d21f3b0948e7ab9fc4b89cfc7511f89d33). Undo restores the previous timestamp and redo clears it again for Received, Start, Due and End dates. The same four shared macOS WebKit tests also verified that undo removes a first assignment and redo restores its exact timestamp in both apps.

- [Verify card date History undo and redo](https://github.com/wekan/weddy/commit/4f14ed3cbca3c56d0a47cc92c700269055aa1b11). Four shared macOS WebKit tests verified that undo and redo recover the exact Received, Start, Due and End timestamps.

- [Verify overtime and due completion History replay](https://github.com/wekan/weddy/commit/2ee81e07c422668ec63e32899679311aa4d7f764). Shared macOS WebKit tests verified that undo restores both flags to true and redo restores them to false.

- [Verify requester and assigner removal restoration from History](https://github.com/wekan/weddy/commit/6e2d9f058517624f4991958394cb06bd36489c07). Two shared macOS WebKit tests verified that the History rows show the names added or removed and that restoring a removal clears the selection and writes a restoration row.

- [Verify assignee and label restoration from History](https://github.com/wekan/weddy/commit/d05783fe07c7dd1695cb9edd0d82a7dd90c1225c). Two shared macOS WebKit tests verified that selecting an addition or removal row restores the corresponding selection, including an empty selection, and records the restoration.

- [Verify fractional spent time and zero restoration from History](https://github.com/wekan/weddy/commit/5dbe306edf4ddbe074573e9303e222b6b33905fc). Selecting either History row restores the exact value and records the restoration. All 17 shared History field cases passed in macOS WebKit in both apps.

- [Verify card date restoration from History](https://github.com/wekan/weddy/commit/7e95ce83a689f41e9b44ebc8ca987b7be99b5c86). Four shared macOS WebKit cases verified that History restores the exact Received, Start, Due and End timestamps after they have been cleared and records each restoration.

- [Verify List Sync isolation on cross-board swimlane copies](https://github.com/wekan/weddy/commit/a9954eff64294cb0ad7ff86a6c7be74986120e5c). The shared macOS WebKit test confirmed fresh list credential identities and retained local card content, with private credentials and Jira bindings staying on the source.

- [Give REST list copies fresh List Sync credential identities](https://github.com/wekan/caddy-wekan-plugin/commit/b1fbe17c5a1c6015322f2fe7f935c794d09a7037). The shared macOS WebKit test also verified that a standalone list copy gets a fresh credential identity, keeps local card content, and leaves the private credential and Jira bindings on the source.

- The shared macOS WebKit test verified that a copied board’s list gets a fresh List Sync credential incarnation and that the credential record remains attached to the original list.

- [Detach List Sync card state on board copies](https://github.com/wekan/caddy-wekan-plugin/commit/9f2b411b147ad7bc4a9e9402bd340a50ad22ba40). The shared macOS WebKit test passed in both apps and verified that cards in the copied board retain local content without inheriting the original card’s Jira source tracking.

- [Keep List Sync source state on the original card](https://github.com/wekan/caddy-wekan-plugin/commit/59358cd79c61a1a39f1f0fb4230a72c2c29a076a). The shared macOS WebKit regression verified that both same-board and cross-board REST copies retained local card content and left the Jira binding and source tracking fields on the original.

- The shared macOS WebKit test verified a 10,000-iteration nullable range with a 600-character named capture on minicards and in card details. The capture retained the original letter case.

- Ten shared String Template tests passed on macOS WebKit in both apps. The new cases verify the final named capture in greedy and lazy ranges of 1,199–1,200 iterations when the required suffix forces 1,199.

- The shared macOS WebKit String Template tests verified the final named capture across a 10,000-character input on minicards and in card details. All eight cases passed in Weddy and WeLite.

- The shared macOS WebKit suite now covers capture rendering with lazy open-ended nullable repeats containing alternatives of different widths. All seven cases passed in Weddy and WeLite.

- [Clear stale captures when a required nullable iteration is empty](https://github.com/wekan/caddy-wekan-plugin/commit/1d5e242afab21f6ec530c469d1486c42975883e9). All six shared macOS WebKit tests passed in both apps, including the case where the second required iteration produces empty captures.

- [Preserve consuming captures after multiple required repeat iterations](https://github.com/wekan/caddy-wekan-plugin/commit/e1a267d69d8343c07330dd1300bf31e83d01af2b). Five shared macOS WebKit tests passed in both apps, including an unanchored repeat with two consuming required iterations and no delimiter.

- [Preserve captures of open repeats with one required iteration](https://github.com/wekan/caddy-wekan-plugin/commit/8966ea94a8ef3ee4e36f30d75ff27ae7732483d4). Four shared macOS WebKit cases passed, including an unanchored greedy match without a punctuation delimiter.

- [Verify unanchored nullable repeats before a punctuation delimiter](https://github.com/wekan/welite/commit/040e0d9c9840ed7266602024eb2a4fdb17a18ced). Three shared macOS WebKit cases passed in both apps, including an unanchored greedy match that preserves its outer and inner captures and the surrounding text.

- [Verify outer captures in anchored open-ended nullable repeats](https://github.com/wekan/welite/commit/dd4f17944c8d97071c505f8aff97535fdc2eb339). Both apps passed the shared macOS WebKit tests for outer and inner captures with greedy and lazy quantifiers.

- [Verify inner captures in open-ended nullable String Templates](https://github.com/wekan/weddy/commit/01f1c15bbfd9f86eef3f03e7dbb91d79a9858e11). Both shared macOS WebKit cases passed, covering the greedy inner capture and both captures of the lazy repeat in minicards and card details.

- [Verify full-precision spent-time History](https://github.com/wekan/welite/commit/b572f6469eb7ea6b07e57e718f2831349aed6176). The shared tests now send the current card revision on REST updates. All 147 shared macOS WebKit cases passed in both apps, covering fractional hours and zero, move reasons, retained activity, exact timestamps, and time reports and their exports across 143 locale cases.

- [Verify template-list History with multiple cards](https://github.com/wekan/weddy/commit/7712cf79ec17dbde5d9bf918a6a3ee086afd52bd). The shared macOS WebKit test passed in both apps. It verifies that one undo or redo replays the list and both cards, leaves a card in another list untouched, and records the two archive transitions for each affected card.

- [Verify Scrum History reports with authenticated exports](https://github.com/wekan/weddy/commit/85f6344c3ef894f428806497d5fb2437d1ea96f2). All four shared daily and sprint scope tests passed on macOS WebKit in Weddy and WeLite. Another 45 cases passed for checkpoint rollback, conflict handling and member access in 15 locales.

- Verified 69 shared History cases on macOS WebKit in Weddy and WeLite. They cover keyboard undo after list deletion, restoration of date-valued custom fields without changing text values, and retrying or forgetting unanswered History requests in 67 locales.

- [Read attachment images through the shared storage reader in Excel and PDF exports](https://github.com/wekan/caddy-wekan-plugin/commit/fcbd0b28601ef202ec101f478ce1e5fede63c5a8). Image export can open filesystem, GridFS, and configured cloud attachments. [An HTTP regression test](https://github.com/wekan/caddy-wekan-plugin/commit/b425e4d32ee44de9c5cc298e34b30e7dc7fefdc5) verified the original image bytes in the Excel workbook and an embedded image in the PDF, using a local rclone remote.

- [Verify Azure Blob and Google Cloud Storage attachment round trips](https://github.com/wekan/caddy-wekan-plugin/commit/dbb3ba460a0ee7446593d844c51dbdb3affdade7). Tests passed against Azurite and fake-gcs-server on macOS, with a remote prefix, byte-for-byte readback, and filesystem fallback on transfer failure.

- [Verify cloud attachments against WebDAV](https://github.com/wekan/caddy-wekan-plugin/commit/dbb3ba460a0ee7446593d844c51dbdb3affdade7). The round-trip test passed against a local WebDAV server with a configured remote prefix. It confirmed byte-for-byte readback and filesystem fallback on transfer failure.

- [Store uploads in the configured default cloud backend](https://github.com/wekan/caddy-wekan-plugin/commit/08aa31c79484254024f1e8b1e7540cd8d6732d63). Weddy records the object key after a successful transfer and retains the local copy if the transfer fails. Tests verified upload and readback against a local S3 server, filesystem fallback, and existing GridFS uploads.

- [Configure cloud attachment remotes per site](https://github.com/wekan/caddy-wekan-plugin/commit/517131ddebf2d75dbba069c3f99830821db6c078). Each site can select its own rclone remotes and prefixes. Tests verified distinct mappings for two customer sites and confirmed that unconfigured customer sites do not inherit the standalone environment mapping.

- [Read existing cloud attachments through configured rclone remotes](https://github.com/wekan/caddy-wekan-plugin/commit/cf33433b11c1aa70874b0c68335961dabc85a2b6). Weddy reads recorded object keys for S3, Azure Blob, Google Cloud Storage, and WebDAV. Tests exercised the reader with real rclone and a local backing directory, including nested keys, missing objects, and temporary-file cleanup.

- [Verify card dependency restoration through History](https://github.com/wekan/weddy/commit/3ad3119523cac4cafac3831a1c11de053279276f). The shared macOS WebKit test passed in Weddy and WeLite. It checks dependency summaries, restoration of a changed dependency and its removal, and the History rows written by both restores.

- [Verify custom field, voting and archive History](https://github.com/wekan/weddy/commit/b975449b25382b1ecc862d69bea4a39d9043b7d5). Four shared macOS WebKit tests passed in Weddy and WeLite. They cover custom field undo, redo and restore, vote and poker summaries without voter lists, and restoration of archived and unarchived card states. Custom field REST edits use the current card revision.

- Verified all 10 shared checklist and comment History tests in Weddy and WeLite on macOS WebKit. The tests cover checklist visibility, titles and completion, comment restoration with original authorship, and comment undo and redo.

- [Verify list WIP History with REST revisions](https://github.com/wekan/weddy/commit/422dbf4558008915791de9697472d2d689bcaf91). Both shared macOS WebKit tests passed in Weddy and WeLite. They verify the previous and current limit, enabled and soft flags, and restoration after edits through REST and board methods.

- [Verify card people and label History](https://github.com/wekan/weddy/commit/6bec6100c0116aa01732b16903e360fd7fb85f46). All 10 shared macOS WebKit tests passed in Weddy and WeLite. They cover named labels and members, modifications to labels, members, assignees, requesters and assigners, and History undo, redo and restore. REST replacements use current revision preconditions.

- [Verify container and card History with revision preconditions](https://github.com/wekan/weddy/blob/main/tests/wekan/weddy-specs/history-container-fields.e2e.js). The shared tests now send the current resource revision with each REST update. All 16 cases passed in Weddy and WeLite on macOS WebKit.

- [Verify filenames from legacy attachment History snapshots](https://github.com/wekan/welite/commit/5441b747200457fcdbaf00991475de9017f03647). The shared macOS WebKit spec verified that Weddy and WeLite display the filename and removal label from legacy snapshots, alongside the existing restoration and byte checks.

- [Keep referenced Jira screens in mixed catalogs](https://github.com/wekan/caddy-wekan-plugin/commit/f3f4c8be27a70b7f805b5437720256ed4dcd2f6c). Jira imports retain referenced screen schemes and screens when their catalogs also contain unreferenced entries.

- [Preserve Jira issue type screen schemes](https://github.com/wekan/caddy-wekan-plugin/commit/cb3cafd4155a103b81f1aca8aa361adcb2857da0). Jira and native JSON transfers preserve issue type screen schemes, including default and issue type mappings, operation screens, tabs, and fields. The sidebar displays the imported scheme and screen details. The shared macOS WebKit round trip also verified omission of unreferenced screen definitions.

- [Preserve Jira field schemes and issue type overrides](https://github.com/wekan/caddy-wekan-plugin/commit/32684af3b5948f58c510f56acd1a63f6d7d08917). Jira and native JSON transfers preserve field schemes, including allowed operations, issue type restrictions, field parameters, and per-issue-type overrides. The sidebar displays these details. The shared macOS WebKit round trip also verified that incomplete field lists are omitted while their scheme metadata is retained.

- [Preserve Jira issue types and hierarchy](https://github.com/wekan/caddy-wekan-plugin/commit/8cad9d95715d481df6dfd4b2443e44ffeac06f7b). Jira and native JSON transfers preserve the issue type catalog, project scope, and hierarchy. The sidebar displays hierarchy levels and resolves workflow and scheme mappings to issue type names when available. The shared macOS WebKit round trip passed in both apps.

- [Preserve Jira workflow and issue type schemes](https://github.com/wekan/caddy-wekan-plugin/commit/ee7a03a90e99e18e0f6f0719ea2ade174be42307). Jira and native JSON transfers preserve workflow and issue type scheme metadata, including default workflows, issue type mappings, and scheme membership. The sidebar displays the schemes and their mappings. The shared macOS WebKit round trip also verified omission of draft workflows and invalid scheme IDs.

- [Preserve Jira project activity and catalogs](https://github.com/wekan/caddy-wekan-plugin/commit/08cf17fae93f34d20459864549d708ee6268528a). Jira project transfers retain the homepage, issue count, last issue update, priorities, and role metadata. The board sidebar exposes these details on empty projects. The shared macOS WebKit round trip also verified omission of credential-bearing URLs and invalid activity values.

- [Preserve Jira project identity and category in board transfers](https://github.com/wekan/caddy-wekan-plugin/commit/3d0c6874f37822389038d77c29d7e08f2b355f0a). Empty Jira projects retain the project key, previous keys, lead display name, category, and status catalog through Jira and native JSON transfers. The board sidebar shows the project identity and category. The shared macOS WebKit round trip also verified field selection and removal of private source account details.

- [Export issue component assignments as Jira components](https://github.com/wekan/caddy-wekan-plugin/commit/5d88bad8522c78be761bb5202dc583b3b641f3b3). Jira JSON exports write recognized issue component assignments to the Jira components field with their source IDs. Labels-only exports retain the board component catalog and unassigned component labels. The shared macOS WebKit regression passed in both apps.

- [Preserve Jira components in whole-board transfers](https://github.com/wekan/caddy-wekan-plugin/commit/6509d258b9dffee2edfaecf4ad349fef4d3ba708). Whole-board Jira imports retain component labels and their metadata, including components that no issue uses. Card label tooltips show component descriptions. Jira exports omit account references, and native JSON reimport restores component metadata and explicitly mapped accounts.

- [Preserve Jira component metadata in scoped board transfers](https://github.com/wekan/caddy-wekan-plugin/commit/46c78e50f4465cfa9f263d2a1ced19c92df7991a). Scoped imports preserve Jira component metadata on new labels and reuse matching destination labels with their existing metadata. Scoped Jira export and reimport preserve the component details, with a people preview and explicit mapping to active destination board members.

- [Restore Jira sprint snapshots into existing boards](https://github.com/wekan/caddy-wekan-plugin/commit/801721c008424e79b6a0dc9d5b389ed669dc96ad). Scoped Jira imports restore closed sprint snapshots in an existing board and remap estimates and historical lists without changing the imported cards’ destination. Scrum-only export skips snapshots that need an excluded estimate field. The full shared macOS WebKit round trip passed.

- [Reconstruct Jira closed sprint membership from changelogs](https://github.com/wekan/caddy-wekan-plugin/commit/dd79099ca9ca107c2fb08b175e4e77765265efb5). Closed Jira sprint imports use issue changelogs to recover past membership, status, and estimates at the sprint boundaries. A single-card Jira export carries the referenced sprint and only the exported card’s snapshot rows. The macOS WebKit import and reimport checks passed in both apps.

- [Verify direct Jira import people modes in both apps](https://github.com/wekan/welite/commit/a202d36b6b4ac5b0e4dd4311048941df48c0a5ab). The shared macOS WebKit test covers assigning Jira people to the importing user, creating disabled placeholders, and mapping Jira identities to existing accounts.

- [Choose the Jira Scrum estimate field during import](https://github.com/wekan/caddy-wekan-plugin/commit/6c0d53f88a4d11f3cdccd60f505041c36778e916). The Jira import form accepts a Scrum estimate field and unit. The shared macOS WebKit round trip verified that zero and fractional estimates survive Jira and native export and reimport, and board copy. Invalid estimates are rejected before creating a board.

- [Preserve Jira Data Lake historical sprint estimates](https://github.com/wekan/caddy-wekan-plugin/commit/1eeb727c3c99fb91840d862014a337837c2def66). Closed Jira sprint imports preserve Data Lake estimates at sprint start and close, including zero and cleared values. The shared macOS WebKit round trip verified the snapshot rows and totals after export and reimport.

- [Reconstruct Jira active commitments from Data Lake history](https://github.com/wekan/caddy-wekan-plugin/commit/493068b886b3dbbce24f330c027a6009a852250d). Active Jira sprint imports combine Data Lake activation, membership, and status history with issue changelogs. The shared macOS WebKit round trip verified completion from board columns, saved commitment rows, and local sprint provenance.

- [Reconstruct active Jira sprint commitments from changelogs](https://github.com/wekan/caddy-wekan-plugin/commit/5f0a4cefecd695d1b7f6ab7184b7b26276d63d29). Jira imports reconstruct a partial start snapshot from issue changelogs at the recorded activation time. A macOS WebKit round trip verified that issues added after activation are excluded from the saved commitment.

- [Restore saved active Jira sprint commitments](https://github.com/wekan/caddy-wekan-plugin/commit/f8d959a3e1217ec2e9750d166d00239d29f16684). Portable Jira JSON preserves active sprints with saved start snapshots. A macOS WebKit round trip verified the activation time, card membership, and commitment estimates.

- [Preserve WeKan sprint provenance through Jira exports](https://github.com/wekan/caddy-wekan-plugin/commit/fbf4d606b4e42481a1213aad6b24e25b090dda88). Jira board exports assign local sprints a transfer ID without colliding with existing Jira IDs. A macOS WebKit round trip for planned sprints verified that the restored records retain their original Jira or WeKan provenance.

- [Preserve snapshot-only Jira lists and archived cards](https://github.com/wekan/caddy-wekan-plugin/commit/8aed079d9e479bce95cb82fe22ae57b8cbf3bcf9). Jira board transfers retain empty lists and archived cards referenced by sprint snapshots, including historical estimates and archive state. The shared macOS WebKit round trip also verified omission of unused declarations and unrelated archived cards.

- [Round-trip historical Jira sprint snapshot lists](https://github.com/wekan/caddy-wekan-plugin/commit/5872b7b2f295784a8d2fa2efcd7a5ae81a720325). Jira board transfers preserve the historical status catalog and archived lists referenced by sprint snapshots. The shared macOS WebKit round trip verified that restored rows refer to local archived lists and retain completion.

- [Restore archived lists for historical Jira sprint statuses](https://github.com/wekan/caddy-wekan-plugin/commit/bfba7f867b11736b331b54e9054a5558cb035b71). Jira sprint imports reconstruct archived lists from historical status names and issue-type-specific status IDs. A focused macOS WebKit import verified that snapshot rows point to the restored lists and retain completion.

- [Use unchanged Jira issue observations in sprint snapshots](https://github.com/wekan/caddy-wekan-plugin/commit/bc178d8624925387edaa7af261116dc3f6e4dc1f). When Jira changelogs are unavailable, partial sprint snapshots use issues whose update timestamps precede the boundary and whose status is visible. The shared macOS WebKit regression verified snapshot membership and completion.

- [Use Jira category change dates in sprint snapshots](https://github.com/wekan/caddy-wekan-plugin/commit/d62c026bff059a4a6f2893a82e57df64739597ea). Closed Jira sprint snapshots can use a Done category change date when resolution is unavailable. The shared macOS WebKit regression verified completion before and after the sprint boundary.

- [Preserve Jira sprint activation dates](https://github.com/wekan/caddy-wekan-plugin/commit/65a1d7dad4b4c75ad0839029c06b73164fe268c2). Closed Jira sprints with assigned issues retain both planned and actual start dates. The macOS WebKit round trip also verified that the start snapshot uses the actual activation time.

- [Preserve partial boundaries for unassigned Jira sprints](https://github.com/wekan/caddy-wekan-plugin/commit/4da52d8040e6017989d3e868f13da880ce63e88f). Unassigned closed Jira sprints keep partial snapshots at known start and completion boundaries. The shared macOS WebKit round trip also verified start-only, undated, and catalog-only sprints and stable catalog ordering.

- [Retain undated closed Jira sprints](https://github.com/wekan/caddy-wekan-plugin/commit/def59e3e011397202fbfe122d608d1f16a90e7a4). Undated closed Jira sprint catalog entries keep their name, goal, and source identity through export and reimport. A macOS WebKit round trip verified that their lifecycle dates and snapshots remain absent.

- [Preserve Jira closed sprint catalog metadata](https://github.com/wekan/caddy-wekan-plugin/commit/63ce2aa6a8401722378d8029252f242cec8b4db7). Jira board transfers preserve explicitly catalog-only closed sprints, including separate planned and actual start dates and completion dates. A macOS WebKit round trip verified that their snapshots remain absent.

- [Preserve unassigned future Jira sprints](https://github.com/wekan/caddy-wekan-plugin/commit/6f771a2d4082c6e870c58d51c658f4b7467225b0). Jira board transfers retain future sprints with no issue assignments. A macOS WebKit round trip verified duplicate source IDs and omission when Scrum is excluded.

- [Verify the Jira Scrum import toggle](https://github.com/wekan/wekan/commit/b97a26fb88549a272f5d454c17ce4ac885850a3f). The shared macOS WebKit test exercised the visible toggle and verified that clearing it omits Jira issue types and list categories.

- [Preserve unassigned Jira releases](https://github.com/wekan/caddy-wekan-plugin/commit/82880fcbbdcb29dfc86a499f973788f04e0de584). Jira board transfers retain unassigned releases, source provenance, and precise local release timestamps. The shared macOS WebKit test also verified omission when Scrum is excluded.

- [Honor field selections in Jira board imports](https://github.com/wekan/caddy-wekan-plugin/commit/12e6c8e0d1bc8211c3e2ddad7a7204db08ced6a4). Two shared macOS WebKit tests verified independent Jira import selection for Description, Dates, People, Labels, Comments, Custom Fields, Checklists, Subtasks, and Dependencies.

- [Retain Jira source status and priority in scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/ebfcb07858a9b24344b079a872af0fabf8a370c8). The HTTP regression verified both source values after importing cards into an existing board.

- [Preserve Jira worklogs in scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/57e60e2523b4ee49ce43d54fd4336fd0b47c145e). Scoped Jira imports preserve manual worklogs and the remaining spent time when Dates is selected. People and Comments control imported worklog authors and notes.

- [Read native Jira dropdown types from field schema](https://github.com/wekan/caddy-wekan-plugin/commit/dd90c5efe3220026b4c231fc7c8b318efdb101a6). Native Jira JSON uses its field schema to import single- and multi-select choices. The shared macOS WebKit test verified destination option IDs, repeat imports, and protection for fields shared across boards.

- [Merge portable Jira dropdown choices in scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/b79958f96621713d3e07d4e00613d093c3c10059). Scoped imports of portable Jira JSON reuse destination dropdown IDs, add missing choices to board-local fields, and retain shared catalogs. A focused macOS WebKit test verified repeated imports and card assignments.

- [Preserve labels in scoped board imports](https://github.com/wekan/caddy-wekan-plugin/commit/9b41df3475495c2311cc51b6feb344cd3b8c420b). Scoped Jira imports reuse matching destination labels, preserve explicit source colors, and reuse newly created label IDs on repeat imports.

- [Preserve dependencies in scoped issue imports](https://github.com/wekan/caddy-wekan-plugin/commit/e4c5bfbffa4f6efed8d26f6afb1ae6eeafdb3fcf). Verified on macOS WebKit that scoped Jira imports preserve the direction of blocking dependencies between imported cards, skip links to missing issues, and respect the Dependencies field selection.

- [Accept Jira API snapshots in scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/ee60993f586d6b321867b7cc35cb3bc5a07594e2). Import Jira API snapshots into an existing board scope. A macOS WebKit round trip verified card placement, comment replies and reactions, and local split completion.

- [Preserve Jira comment threads in board and scoped transfers](https://github.com/wekan/caddy-wekan-plugin/commit/d0eb61a6aaa1385edcccaed17000cc60a7f24679). Jira JSON preserves comment replies and reactions through board reimport and imports into an existing board. The complete shared Jira and OpenProject field round trips passed on macOS WebKit, including empty-list export scope and local split completion.

- [Preserve Jira board settings](https://github.com/wekan/caddy-wekan-plugin/commit/6d1b185f56d1f21144d36653ae0cbda08b315d04). Jira JSON preserves board themes, custom theme colors, announcements, list policy and split-list settings, and per-person WIP limits. The macOS WebKit round trip also verified that the commitment list points to its restored local list.

- [Preserve Jira list flow and container appearance](https://github.com/wekan/caddy-wekan-plugin/commit/6c0d7cdce50f828af820f5c6b01124ce18f4a493). The shared macOS WebKit round trip verified list categories, policy text, split settings, WIP limits, and list and swimlane colors.

- [Preserve Jira status, priority, and undated completion](https://github.com/wekan/caddy-wekan-plugin/commit/777e65daa587edd1445bb105e86498dd0e55a296). A focused macOS WebKit round trip verified these values through a local list rename, export and reimport in both apps.

- [Preserve Jira dropdown catalogs and assignments](https://github.com/wekan/caddy-wekan-plugin/commit/47087fe255e66c6bcc3ab413906d66a2267297b9). A focused macOS WebKit round trip in both apps verified option order, unused options, and single- and multi-select assignments.

- [Import Jira boards through REST and preserve ordered containers](https://github.com/wekan/caddy-wekan-plugin/commit/423e935bd8720db9a628199ccd932294cb00f468). A focused macOS WebKit round trip verified empty lists and swimlanes and empty-list export scope in both apps.

- [Preserve WeKan board fields through OpenProject JSON transfers](https://github.com/wekan/caddy-wekan-plugin/commit/8760c93c79482e86665dda0f60d05f6127e4e8f9). The shared macOS WebKit round trip verified mixed dropdowns, list color inheritance, scoped labels and comment threads with reactions in both apps.

- [Preserve OpenProject work-package values through board transfers](https://github.com/wekan/caddy-wekan-plugin/commit/e099bb4752396a6e14fd7d023c8b3b5f1ebbc2a2). The shared macOS WebKit test verified exact source timestamps, second-level effort, scheduling values and source links in both apps.

- [Respect field selection during OpenProject board imports](https://github.com/wekan/caddy-wekan-plugin/commit/b849c2403777462acce02f89798485c3fbfd0b12). The shared macOS WebKit test verified Description, Dates, Custom Fields, People, Subtasks and Labels in both apps.

- [Preserve public OpenProject journal changes in board transfers](https://github.com/wekan/caddy-wekan-plugin/commit/afd873b596c6240981c56c7275a4c6880d2dbdd1). The shared macOS WebKit test verified public activity, native backup restoration, and locally edited comments in Weddy and WeLite.

- [Merge unselected OpenProject list and version choices during scoped import](https://github.com/wekan/caddy-wekan-plugin/commit/81c6e08c2308bcb5382359a138394bd551390a4b). The shared macOS WebKit test passed in Weddy and WeLite.

- [Report unavailable OpenProject planning catalogs and show version details](https://github.com/wekan/caddy-wekan-plugin/commit/0ea32944ad07ff6baf80e13898e8a5d745cde2f4). The shared macOS WebKit test verified unassigned planning records through board JSON import and export, plus omission when Scrum is excluded.

- [Preserve separate OpenProject choice catalogs for same-name fields](https://github.com/wekan/caddy-wekan-plugin/commit/4851aad13e4d460b6b773d9bd86f51c25883fddc). The shared macOS WebKit round trip verified CustomOption and Version catalogs and card selections in Weddy and WeLite.

- [Keep same-name OpenProject scalar fields distinct during scoped import](https://github.com/wekan/caddy-wekan-plugin/commit/2bdcaf117cb2c824c97fbfcd4a9c74f450217f9c). The shared scalar case passed in Weddy and WeLite on macOS WebKit, including exact source timestamp text when Dates is selected.

- [Import OpenProject JSON and API snapshots into a selected board scope](https://github.com/wekan/caddy-wekan-plugin/commit/8ccc93115325ebb4deee8f6ec9d851bca2988120). The shared undated completion case passed on macOS WebKit in Weddy and WeLite.

- [Preserve OpenProject scalar schema types and explicitly cleared values](https://github.com/wekan/caddy-wekan-plugin/commit/7bd56f36918bb741a150a6be82cb1757f64cb8b1). The full shared cleared-scalar case passed on macOS WebKit in Weddy and WeLite.

- [Preserve cleared estimates, remaining time and progress in OpenProject JSON](https://github.com/wekan/caddy-wekan-plugin/commit/deb3b84821afb668ab015c2adf8b4f2dbffd41f9). A focused round-trip check also verified nonzero remaining duration on macOS WebKit.

- [Preserve the OpenProject source parent path when the local parent is renumbered](https://github.com/wekan/caddy-wekan-plugin/commit/0da8bfb1d1b561d155fff947cf8ef4419b818855). The shared parent and relation round-trip cases passed on macOS WebKit in Weddy and WeLite.

- [Preserve OpenProject milestone dates and completion through JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/31431efc50509b14f11f2bd21b3ff28d4dce9b49). The shared milestone and target-version case passed on macOS WebKit against Weddy and WeLite.

- [Accept OpenProject JSON through the board import REST API](https://github.com/wekan/caddy-wekan-plugin/commit/e6371ebb4471ed2817f44a4f732a4d8ffa5c8531). The shared relation round-trip case verified relation types and direction on macOS WebKit against Weddy and WeLite.

- [Expose the browser attachment session compatibility property](https://github.com/wekan/caddy-wekan-plugin/commit/ef5f6c4c1d50d05e1f00bdae348baa9a416c024d). Both shared Trello JSON and ZIP round-trip cases passed on macOS WebKit against Weddy and WeLite.

- [Open the custom field editor on board pages and align Jira worklog output and invalid time errors](https://github.com/wekan/caddy-wekan-plugin/commit/dbe896c0405512d5e90c641f64309e4591cf10e0). All three shared Jira time cases passed on macOS WebKit against Weddy and WeLite.

- [Open the card custom field editor through the Popup API](https://github.com/wekan/caddy-wekan-plugin/commit/01a0edd797233dbd804b485722cc41e8f00b5e31). A macOS WebKit check verified that renaming an imported Jira estimate preserves its estimate metadata.

- [Select Dates and Custom Fields independently when importing Jira](https://github.com/wekan/caddy-wekan-plugin/commit/ee48ac74d6025a81d0511310941b44470e121347). The shared spent-time and estimate-selection case passed on macOS WebKit.

- The shared Jira vote total and affected-version import, export and reimport case passed on macOS WebKit against Weddy and WeLite.

- [Preserve public Jira voters represented by imported board accounts](https://github.com/wekan/caddy-wekan-plugin/commit/d898bf40efea549fe636b2d12a433a22a9fbc9bc). HTTP checks on macOS WebKit verified that the imported vote total survives with or without People selected.

- [Export active card watchers and named public Jira voters when People is selected](https://github.com/wekan/caddy-wekan-plugin/commit/d938354f8b00d7c2456bd70fc80fddf257f54c71). The shared Jira and OpenProject regression passed on macOS WebKit against Weddy and WeLite.

- [Open scoped card exports through the Popup API](https://github.com/wekan/caddy-wekan-plugin/commit/98bcea448d35b58da8323de2cc7e5d9baf71b832). The shared JSON export case passed against Weddy and WeLite on macOS WebKit.

- [Preserve explicitly selected empty lists and swimlanes in external exports and include enabled hard WIP limits in Kanboard columns](https://github.com/wekan/caddy-wekan-plugin/commit/ac9eea4159d6fe3d4efd7b05fce4b722459725a3).

- [Use the available card width for checklist text](https://github.com/wekan/caddy-wekan-plugin/commit/c2e884961af233c99916c7b535d5fc32ffb5ac10). The shipped stylesheet passed wide and narrow layout checks on macOS Chromium and WebKit.

- [Apply card, list and swimlane scope to external downloads and add Mailbox and Evernote export](https://github.com/wekan/caddy-wekan-plugin/commit/2a314b902d62dec6dd97478ec25df9fdd5c1eeaf). All nine shared external-export browser cases passed against Weddy on macOS Chromium and WebKit and against WeLite on macOS WebKit.

- Four shared browser cases passed against Weddy and WeLite on macOS WebKit and Chromium. They cover valid and invalid card copy destinations, list role refusals on checklist REST writes, and audit events for refused cross-board checklist item moves.

- All eight shared scoped import and export browser cases passed on macOS WebKit and Chromium against Weddy and WeLite HTML5. The cases cover list and swimlane exports and JSON and ZIP placement beside a selected list, swimlane or card.

- [Validate the list and swimlane of a scoped card import destination](https://github.com/wekan/caddy-wekan-plugin/commit/5d731db65e25f311c5593f972abc71f1c336a670).

- [Preserve fractional WIP limits in OpenProject imports and exports](https://github.com/wekan/caddy-wekan-plugin/commit/e6b2652577cba35aaaf657b4360ae720fe868ae7).

- [Update the WeKan test MongoDB driver to 7.10.0](https://github.com/wekan/weddy/commit/5569e85d3e1251b1facb53f08943a43224d16b34)
  for the OIDC host validation advisory. Thanks to xet7.

- [Refuse explicitly selected archived or deleted destinations on scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/90143ff763913282c758c854f38a4c679d1aa855).

- [Use active lists and swimlanes for fallback card placement on scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/38ba29a70aa3288463ded952bcc06d4fce044820).
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/fd77085e84d2b0a91ec5257a5801275536cbc6ef) reports an error when a card has no active destination list or swimlane.

- [Match existing list titles only on active lists during scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/1fd288a4d7546938070f8902ab9e4364c740ce38).

- [Preserve Scrum categories on lists created by scoped imports when Scrum is selected](https://github.com/wekan/caddy-wekan-plugin/commit/fd555549cbe92b504bea41fffa0e279651a8a869).

- [Preserve WIP limit values and settings on lists created by scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/88b6b1fbe3dbc12ae1e03504bb16aa8e4eb4cac9).

- [Restore parent and dependency links between cards in the same scoped import](https://github.com/wekan/caddy-wekan-plugin/commit/6e08fd6f9076c3b72d2ad6997cab946959af1d39).
  [Legacy dependencies](https://github.com/wekan/caddy-wekan-plugin/commit/4376c52704f6cafaaa534fc90c50b26ebd3dcf1b) stored as card IDs are restored as Related to links.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/e8b83c78091b6d45644ee8b0a1c5907a0d192151) preserves valid dependency colors and icons.

- [Restore checklist item links to cards included in the same scoped import](https://github.com/wekan/caddy-wekan-plugin/commit/8643707ce11124ad3b9af1f203985ba4a3fcd2e7).

- [Record destination board IDs on scoped checklist imports and skip items whose card disagrees with their checklist](https://github.com/wekan/caddy-wekan-plugin/commit/45ac4b35c6f7985d09a07440455e65b85bc990ed).
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/30bc0b47a5febbb553fdc79b3bed25999e085353) restores items that identify their card through the checklist alone.
  [HTTP coverage](https://github.com/wekan/caddy-wekan-plugin/commit/8e6813d3058a24471858df45c4dfec736ea22196) verifies matching and mismatched items in the same import.

- [Preserve card members and assignees who are active destination board members when People is selected](https://github.com/wekan/caddy-wekan-plugin/commit/f41531ee8ddb776c64d00dd5fbde9658e1f0ca57).

- [Accept date-only card dates on existing-board imports](https://github.com/wekan/caddy-wekan-plugin/commit/c8b09e4551667657b454e306ed8131bd519e1ae4).

- [Preserve checklist due and completion dates and minicard visibility on scoped imports](https://github.com/wekan/caddy-wekan-plugin/commit/0592bba9b81ed9f51b51028090be980725c3015e).

- [Preserve both checklist visibility settings in existing-board imports](https://github.com/wekan/caddy-wekan-plugin/commit/2a9ff6f53b9541029fa06951fd56fce2315cc36f).

- [Preserve blocked status and reason in existing-board imports](https://github.com/wekan/caddy-wekan-plugin/commit/949602cf149f5f6ccbc861fb5ced22a6bbd1a3b1).

- [Preserve the completion marker for split cards in existing-board imports](https://github.com/wekan/caddy-wekan-plugin/commit/1cab47b1fb1772b04ef43fdd004dffc101142e70).

- [Preserve card colors and Story or Task kinds when importing into an existing board](https://github.com/wekan/caddy-wekan-plugin/commit/fdbb3ce45dab3c78f265ebe2b72a7c17a729bb40).

- [Preserve card completion on scoped imports when Dates is selected](https://github.com/wekan/caddy-wekan-plugin/commit/46f9113ec2569465de578d02c41c1cfddcb67ca4).

- [Preserve scoped checklist assignees who are active destination board members when People is selected](https://github.com/wekan/caddy-wekan-plugin/commit/510e1f9f19590a4c007b7e43127bb1860469d421).
  [Regression coverage](https://github.com/wekan/caddy-wekan-plugin/commit/7203b2f783fffe363dbcb4e6c26750e0f02b6da2) verifies that assignees outside the destination board are omitted.

- [Preserve checklist item due dates on scoped imports when Dates is selected](https://github.com/wekan/caddy-wekan-plugin/commit/ad3eb475a70014a3aa35e1924a4d4b4d0c4a0a68).
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/b642c6f139c029794263bd9b7c68d8656d87292e) accepts date-only deadlines as well as timestamps.

- [Preserve archived cards in Jira JSON when requested with `archived=true`](https://github.com/wekan/caddy-wekan-plugin/commit/dae9f065f5815943cf7d78a44805b4651d41dbf6).
  The [board export menu](https://github.com/wekan/caddy-wekan-plugin/commit/e0528f37aed7070a1cda00447f4cebc648da7719) offers Jira export with archived items.
  [HTTP coverage](https://github.com/wekan/caddy-wekan-plugin/commit/5e5c6afd9619ddbd8c7d12e00d354e3cb606859a) verifies archive state and list names through export and reimport.

- [Restore Jira parent links from subtask lists even when the child has an empty parent object](https://github.com/wekan/caddy-wekan-plugin/commit/916fe65c782e3f0724c457b06df0591bb0c7e074).

- [Verify OpenProject checklist item due dates follow the Dates selection](https://github.com/wekan/caddy-wekan-plugin/commit/b228e47565f4d6a5fa9f6c86374b63db7bf6bc6c).

- [Keep original card titles when importing WeKan Jira JSON](https://github.com/wekan/caddy-wekan-plugin/commit/daccbc107b87cdbf05f471208356bb3d05665514).
  [Regression coverage](https://github.com/wekan/caddy-wekan-plugin/commit/3d3f18d97c5c7299510506902bab05454354bdbd) verifies that generated Jira issue keys still resolve parent links.

- [Restore original board lists from WeKan Jira JSON exports](https://github.com/wekan/caddy-wekan-plugin/commit/7ce6d9124595bdf220a925a0e78a4e5f6f0354eb).

- [Preserve label colors across Jira JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/55c04c914bbf0af08f358e9906a3b09c37ff51bc).
  [Export](https://github.com/wekan/caddy-wekan-plugin/commit/7ce4049cb8c26325dc28d92c1c71e3dd02fcd14d) includes unused board labels when Labels is selected and omits the color catalog otherwise.

- [Preserve named and empty checklists across Jira JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/bc5e5d5d630084a8357237a635e36e9e73f094be).
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/52a45c278305db34273a2d27c0ee2b44c392f04c) falls back to Jira subtasks when portable checklists are invalid.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/5a0d81819da432223a51cdb8aaf87943628d0f11) restores item due dates and maps assignees to board members.

- [Transfer card watchers through Jira JSON with People selected](https://github.com/wekan/caddy-wekan-plugin/commit/2287ea6a3ed3592fd3ae59c86e7717d7a2030f48).
  [Watcher compatibility](https://github.com/wekan/caddy-wekan-plugin/commit/9cb3859c226d9df9a4fd9f693ebb042ad7c04a8e) accepts Jira user keys and display names and exports a single watcher list.

- [Preserve card dates and recurrence across Jira JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/40679ad9d94165d9424a758db4e4b893dae21796).

- [Preserve explicit due-date completion across Jira JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/de38f48fc6e88c3b98efab2346aab78ad65c45f7).

- [Preserve card swimlane assignments across Jira JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/9f938b128f34dec3eafbddd5f25c4e002715992a).

- [Preserve card colors across Jira JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/48f7c8b5a51a52e9a23da878ecae4f52c8cb2b89).

- [Preserve blocked status and reason across Jira JSON import and export](https://github.com/wekan/caddy-wekan-plugin/commit/e3af9bc16a699ad24ef11195fbf292c28c931d8d).

- [Preserve Story and Task card kinds and split completion in Jira JSON](https://github.com/wekan/caddy-wekan-plugin/commit/3fc24f3adb708dae87a1817a72a22e7dadf2d30c).

- [Preserve original Scrum backlog ranks across OpenProject import and export](https://github.com/wekan/caddy-wekan-plugin/commit/98e73e53a78b2b09e8c5bf474f5a2071d9ee800a).
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/33da05cc6f8c1add8d95ab159661b414d320e235) accepts source ranks without exported positions and keeps explicitly unranked cards unranked.

- [Preserve the completion marker for split cards in OpenProject imports and exports](https://github.com/wekan/caddy-wekan-plugin/commit/cee910004a3006c31283b45c861648934d93540b).

- [Export story and task kinds to OpenProject](https://github.com/wekan/caddy-wekan-plugin/commit/4f85d27f32605a28e1298b622d8190efe1918409).
  Preserve card kind metadata on exported work packages.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/9f2191d4720c50403f9c3f619e374ac0251b2611) restores Story and Task card kinds.

- [Export OpenProject blocked status and reason](https://github.com/wekan/caddy-wekan-plugin/commit/03fba3382457df1ee973235709d255e8501e0055).
  Preserve blocked card metadata and anonymize mentions in the reason when enabled.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/e949a5b8091402136abdb7568e7b904f7a999d04)
  restores the blocked status and reason.

- [Export OpenProject target version labels](https://github.com/wekan/caddy-wekan-plugin/commit/0c4dc961a8da7b55996105ba0e97069e4f0b9dc7).
  Use version labels as target links for cards without release assignments.
  [HTTP import coverage](https://github.com/wekan/caddy-wekan-plugin/commit/ab5998d7b63c796e7b0cd4a3c27c5a5aac990723)
  verifies that a title-only link resolves to the same release as its ID link
  and that only one assignment is stored.

- [Deduplicate OpenProject phase and priority labels on reimport](https://github.com/wekan/caddy-wekan-plugin/commit/e843225f00dd23f2ad292f349e493e600e5221a6).
  Reuse matching portable labels when native phase or priority links are present.

- [Preserve titled OpenProject observed versions](https://github.com/wekan/caddy-wekan-plugin/commit/b7cecd082677089cab940da0dcc298f1af6b8d54).
  Map titled observed-version links to card labels and export distinct titles.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/46cb189b0a6f5d71d2aebebe7fc68bcb8eb6c030)
  also resolves links by ID from embedded version catalogs.

- [Export OpenProject work package label links](https://github.com/wekan/caddy-wekan-plugin/commit/8b9f63e7ef21341b21cc9f43a199f32c4fa90ee7).
  Preserve distinct OpenProject label names in the native link collection.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/cb9dcc64679a36e8ff8c417bd56eb546fd2dd698)
  restores each native work package label once.

- [Export OpenProject category links from card labels](https://github.com/wekan/caddy-wekan-plugin/commit/c81a31598a1945a568881afd52a99a79af8310f4).
  Preserve distinct categories in order and include the legacy singular link
  when exactly one category is present.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/abf11e3c61f0d9b5839ca2813a9f5a9883fc14dd)
  prefers the category collection and restores each distinct category once.

- [Export OpenProject project phase links](https://github.com/wekan/caddy-wekan-plugin/commit/e4599903e99729cf33e95f83a44153bc46409390).
  Use the sole distinct project phase label as the native work package link.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/855a0c0ade606ec07bc5697e563a926d81dd3cc8)
  restores a native phase link as a card label.

- [Preserve OpenProject reminder dates](https://github.com/wekan/caddy-wekan-plugin/commit/f7268fe361f59ece7976fadd91414c669fac8dc3).
  Import reminder timestamps and include them in exports with Dates selected.
  [HTTP coverage](https://github.com/wekan/caddy-wekan-plugin/commit/1f6547d9ff897977e631fd17a6644f8b8b9223e9)
  verifies inclusion with Dates and omission when Dates is excluded.
  [Existing-board imports](https://github.com/wekan/caddy-wekan-plugin/commit/40c20fa1087cfc8b6a08f26f6ec74a7ecd17e746)
  preserve reminder timestamps under the same field selection.

- [Restore OpenProject project descriptions on import](https://github.com/wekan/caddy-wekan-plugin/commit/793f9cb73b85a3322d45cfaf58a78b9517869ce6).
  Keep the raw project description as the new board description.

- [Preserve watchers in existing-board imports](https://github.com/wekan/caddy-wekan-plugin/commit/1c192c7350aa75b7e77fe3d3003ef13c385ed00b).
  Keep each destination-board watcher once when People is selected.

- [Export OpenProject watchers](https://github.com/wekan/caddy-wekan-plugin/commit/8bf305de1cb1432ff7cf979b4cf4c0b3c475661a).
  Include each watcher once when People is selected.
  [Import verification](https://github.com/wekan/caddy-wekan-plugin/commit/a567c22bf3a890a2715d796141042a419bcef3d6)
  checks that name and login entries map to one watcher in current-user mode.

- [Restore recurrence from OpenProject work packages](https://github.com/wekan/caddy-wekan-plugin/commit/7da0a104fe35a856db530625d93beb7813578c61).
  Import daily, weekly, and monthly recurrence and ignore unsupported intervals.
  [Existing-board imports](https://github.com/wekan/caddy-wekan-plugin/commit/87b8f04be61dbb7339a533362caabbb31767a5d7)
  preserve those intervals when Dates is selected.

- [Include card recurrence in OpenProject exports](https://github.com/wekan/caddy-wekan-plugin/commit/a4c51a52bf3094ab7b8829812b2e3db521aae086).
  Preserve recurrence intervals when Dates is selected.

- [Verify OpenProject export metadata against WeKan](https://github.com/wekan/caddy-wekan-plugin/commit/85c55213dc5f45add2618269479622cd8dbade13).
  Regenerate the shared fixture with WeKan's formatter and compare JSON
  values, preserving array order and testing planning and estimate round trips.

- [Preserve OpenProject completion with Dates selected](https://github.com/wekan/caddy-wekan-plugin/commit/38e187703be24aaa4b7d5eb3649a854d360cd98d).
  Preserve both explicit completion values and omit the field when Dates is
  excluded.

- [Include selected board descriptions in OpenProject exports](https://github.com/wekan/caddy-wekan-plugin/commit/614f792357d828578a8ce19ee75219b9ef0f39fd).
  Preserve the board description as raw project text when selected.

- [Include the project title in OpenProject exports](https://github.com/wekan/caddy-wekan-plugin/commit/9069836eda8a74085c4d912621de280face6f017).
  Write the board title in the project self link.

- [Mark renumbered OpenProject parent links](https://github.com/wekan/caddy-wekan-plugin/commit/3534673539b4e0019db942a287119c8858bfb6db).
  Keep temporary work package IDs distinct from source parent references.

- [Preserve OpenProject relation direction and types](https://github.com/wekan/caddy-wekan-plugin/commit/4bcacfc3abb446fe645709ac622a9cad02414d2b).
  Keep blocking, duplicate, and related work package links in their original
  direction and fold reciprocal records.
  [Import verification](https://github.com/wekan/caddy-wekan-plugin/commit/f0ee96c372c84a8d896c21398e03f1c0ec725a30)
  checks that duplicate links point to the correct imported card.

- [Export OpenProject priority links](https://github.com/wekan/caddy-wekan-plugin/commit/a1dc0694c8d29105e46ec9a404de21658c1eda2b).
  Use the sole distinct priority label for the work package link and keep
  all original labels for round trips.

- [Match WeKan OpenProject elapsed-time precision](https://github.com/wekan/caddy-wekan-plugin/commit/958b7efaf01f2226ac0778bbf9be34c4bb461267).
  Export spent time rounded to four decimal places in hours.
  [Import](https://github.com/wekan/caddy-wekan-plugin/commit/dbee296012d78b659431b64ed637197439f46196)
  preserves the same precision.
  [Duration validation](https://github.com/wekan/caddy-wekan-plugin/commit/824aa4b3c86325c3ad89e51f8b74ea8a274bf670)
  skips malformed and overflowing values.

- [Render Portable Float Map attachment previews](https://github.com/wekan/caddy-wekan-plugin/commit/2811a201d7022e32421a2cb62404f5ba64886d05).
  Weddy renders grayscale and RGB PFM thumbnails and embeds previews in
  board and card Excel exports. Tests cover both byte orders, scaling, and
  fallback to the original download for truncated files. The download
  preserves the uploaded bytes.
  [HTTP regression](https://github.com/wekan/caddy-wekan-plugin/commit/019468e).

- [Verify distinct enclosing capture spans in card views](https://github.com/wekan/wekan/commit/cdee27432faa9a1c975cd6f1d0eee7c504bae4bf).
  Chromium checks that only the outer capture includes the prefix and suffix.

- [Verify literal-wrapped branch captures in card views](https://github.com/wekan/wekan/commit/46b37f08a2873b72c47777081157e284b7e7b163).
  Chromium checks the whole match and both enclosing and branch-local captures.

- [Verify anchored branch-local captures in card views](https://github.com/wekan/wekan/commit/8c9a4802bf1cd411df65dce7ea8020a20595e87f).
  Chromium checks that anchors around a noncapturing group apply to every branch.

- [Verify nested variable-width captures in card views](https://github.com/wekan/wekan/commit/5e991e498b).
  Chromium checks named and numbered captures across repeated matches.

- [Verify mixed cross-line and single-line captures](https://github.com/wekan/wekan/commit/76d33e7da2c14bbbcb4b78c00b5ec37d925f80b2).
  Chromium checks both alternatives in the same global String Template replacement.

- [Verify unanchored word boundaries in card views](https://github.com/wekan/wekan/commit/6416655e8c7340445c7fd8aa252d09076ba54cc3).
  Chromium checks that word boundaries still see the original text after a match.

- [Verify original prefixes in unanchored String Template matches](https://github.com/wekan/wekan/commit/cc374cf5ef).
  Chromium checks before-match substitutions across successive captures.

- [Verify unanchored variable-width alternatives in card views](https://github.com/wekan/wekan/commit/3700c88f6231008b921b33fa1da51a82ee941d78).
  Chromium checks capture numbering across successive matches.

- [Match wide fixed repeats inside grouped alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/484d04a5cef7318607b9a7dd8b12fcc83e1d8f72).
  Chromium verifies the named capture in minicards and card details.

- [Verify CRLF line alternatives in card views](https://github.com/wekan/wekan/commit/b13550e0576a4486c71abab643bc0cd1b3a2a82d).
  Chromium checks separate String Template captures from CRLF input.

- [Verify cross-line suffix alternatives in card views](https://github.com/wekan/wekan/commit/fbd853919e8e80def6199a06eb0bccb6c1692bfb).
  Chromium checks a String Template capture spanning a line break.

- [Preserve empty String Template matches after consuming matches](https://github.com/wekan/caddy-wekan-plugin/commit/d6030e12cfa99740fb2c851717d398df9833c8f7).
  Chromium verifies nullable line-end captures in minicards and card details.

- [Verify absolute line-end alternatives in card views](https://github.com/wekan/wekan/commit/bd987859a64d7546cc58752e5847af5731249a6f).
  Chromium checks that the absolute-end branch matches only the final line.

- [Verify Unicode property line alternatives in card views](https://github.com/wekan/wekan/commit/fc3744c59a4b35fa7678dac470b38c9046aab140).
  Chromium checks multiline String Template letter and digit captures.

- [Verify line-prefix alternatives in card views](https://github.com/wekan/wekan/commit/057eb6c1d8e7ed89f73c0e445e478d7bd8d62cc8).
  Chromium checks that String Template replacement preserves unmatched suffixes.

- [Verify lazy line-end alternatives in card views](https://github.com/wekan/wekan/commit/3b9c9d0465729a4f22a7efcda4e26e345a195f04).
  Chromium checks String Template captures from multiline input.

- [Verify line-anchored bracket alternatives in card views](https://github.com/wekan/wekan/commit/fb2198e8f734ca0134cbe49bb2afc10e52bdbda1).
  Chromium checks String Template captures from multiline input.

- [Verify caseless Unicode regex alternatives in card views](https://github.com/wekan/wekan/commit/acff028ba99d94f76fe3b6c330fccfa9b282b590).
  Chromium checks that minicards and card details preserve Kelvin sign and
  long s in String Template captures.

- [Verify wide String Template repeats in card views](https://github.com/wekan/wekan/commit/523d5106aa).
  Shared Chromium tests check named captures from wide fixed-width and
  nullable repeats on minicards and in card details.

- [Verify escaped pipes in global captured alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/eda816455b9aafb1677d1f1d32c470649eeea4ae).

- [Verify global replacements across wide named alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/5c9c88c801c70addee64c2ab34876ba1072a3f77).

- [Verify global replacements across wide literal alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/b86de676ace78a89fe14a4136eb64985fb2f1cfe).

- [Verify full input context in global line replacements](https://github.com/wekan/caddy-wekan-plugin/commit/e08974ac23ce6827522713c9fc0498d24a726b16).

- [Verify CRLF input in global line alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/127547ecf048c252581ed7c01917a6c2efd45bd1).

- [Verify global replacements across wide multiline alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/684b15dcd3acee851d1c324eb0bca679da9f69ee).

- [Verify earliest match across wide multiline alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/afdd73e2dc266f397d9c11d8324122a1f28911a6).

- [Verify named captures in wide repeat alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/c7391eff5a31787dd765a92b631e6bee7e71d062).

- [Preserve named delimiter captures alongside wide repeats](https://github.com/wekan/caddy-wekan-plugin/commit/1c295deca03682bcf2f89b6ca73796911c863f75).

- [Support literal pipes in wide repeat alternatives](https://github.com/wekan/caddy-wekan-plugin/commit/9343d4c346dd41526bda51fbeb7082ecd763349a).

- [Support absolute anchors in wide repeat sequences](https://github.com/wekan/caddy-wekan-plugin/commit/faa68566591a68b454e4649c14375f12ae4d6a8f).

- [Support wide repeats in alternative branches](https://github.com/wekan/caddy-wekan-plugin/commit/976ff64078d1c988bd42fb43e3fc47ae658ed5f1).

- [Preserve numbered captures alongside wide repeats](https://github.com/wekan/caddy-wekan-plugin/commit/eab1d027bedcffb467593e15542aaf22ba4e1df9).

- [Support mixed wide nested and standalone repeat sequences](https://github.com/wekan/caddy-wekan-plugin/commit/9eb844caffa02410e440f35f52cdbc68adfa43e3).

- [Support several wide standalone repeats in a String Template](https://github.com/wekan/caddy-wekan-plugin/commit/75cdb9b6c97eb7b88b246886f301e98a88117828).

- [Verify wide Unicode-delimited repeats in card HTML](https://github.com/wekan/caddy-wekan-plugin/commit/b8dff6b38ecf563e2541a54bf5d2b8fd37e7ae60).

- [Support Unicode delimiters around wide repeats](https://github.com/wekan/caddy-wekan-plugin/commit/6e34e2b6757f916e2dcb32bc57a3015d3c474869).

- [Support wide nested repeats between literal delimiters](https://github.com/wekan/caddy-wekan-plugin/commit/4b50f90ca647311a5d965853ae89ea2958b08984).

- [Support wide standalone repeats between literal delimiters](https://github.com/wekan/caddy-wekan-plugin/commit/3d8cf9922526e31e3a27495436b9d7b1716437fa).

- [Support wide standalone repeats before literal suffixes](https://github.com/wekan/caddy-wekan-plugin/commit/707a9798130666e34bc8df9ff0ab4d5557a7e791).

- [Support wide repeats of regex control escapes](https://github.com/wekan/caddy-wekan-plugin/commit/a94cfe467598f1b7b2e5a573efd58d3909722e4d).

- [Support wide wildcard repeats in String Templates](https://github.com/wekan/caddy-wekan-plugin/commit/11a9a88fc15e41674625285867290d16c45b8f71).

- [Support wide repeats of POSIX character classes](https://github.com/wekan/caddy-wekan-plugin/commit/00e111bfd4de34f2e5e9f40e4347401013271333).

- [Support wide repeats of octal escapes](https://github.com/wekan/caddy-wekan-plugin/commit/7adea469b5c943c5319ae181417acb2753af42db).

- [Allow padded hexadecimal escapes in wide repeats](https://github.com/wekan/caddy-wekan-plugin/commit/1bb72441582e1049e373c7ae21bb120575e9e79a).

- [Support wide repeats of hexadecimal Unicode escapes](https://github.com/wekan/caddy-wekan-plugin/commit/f2fb04edae231db14d05039e8a62f3668bec8ec8).

- [Support wide repeats of Unicode literals and properties](https://github.com/wekan/caddy-wekan-plugin/commit/9964d3ffb618db3e9d2371ef1c4d2edd1ee0bc5c).

- [Support wide repeats of classes with escaped members](https://github.com/wekan/caddy-wekan-plugin/commit/9d985a96149466d44ea8a2c2138fe5daef212180).

- [Support wide repeats of fixed-width character classes](https://github.com/wekan/caddy-wekan-plugin/commit/0ad8b9aaac2cab801750b0cfd39c9a965bdf12b6).

- [Support wide repeats of escaped regex punctuation](https://github.com/wekan/caddy-wekan-plugin/commit/78974c812aab91aa1598168d7fda2532372ea9ac).

- [Support wide standalone literal repeat ranges](https://github.com/wekan/caddy-wekan-plugin/commit/e04331b70bb86b7c67ab893fb0c7945f91ef2ca4).

- [Support wide standalone exact literal repeats](https://github.com/wekan/caddy-wekan-plugin/commit/57418390c2c5dc690c43cbe9c176b8a180b96d68).

- [Bound lazy nullable literal ranges by subject length](https://github.com/wekan/caddy-wekan-plugin/commit/9150bebaf2d395924347a90e9899b88fb395348b).

- [Verify wide String Template captures in board and card HTML](https://github.com/wekan/caddy-wekan-plugin/commit/667537aa90b33b9bc487042b559326d513f0b740).

- [Cap wide nullable String Template repeat ranges to the subject](https://github.com/wekan/caddy-wekan-plugin/commit/2cc24e4f223031880370769a7dda06dc1405bc5a).

- [Match fixed literal repeats at the 10,000-character subject limit](https://github.com/wekan/caddy-wekan-plugin/commit/c66a9625d12cf968c074c9c09563c65030db2884).
  Focused tests in both apps verify named captures at that limit.

- [Support large bounded and open literal repeat ranges](https://github.com/wekan/caddy-wekan-plugin/commit/1fd32addfba0ecaeb7c75959f9fbd98c265a97ab).

- [Support more than 1,000 fixed literal iterations in String Templates](https://github.com/wekan/caddy-wekan-plugin/commit/cbf76408b758ad3377d9886f4b301250f44bbc18).

- [Support wider fixed-width literal repeats in String Templates](https://github.com/wekan/caddy-wekan-plugin/commit/f190ca5061b1c9b3a05a010fad0f988b2ec0c794).

- [Verify the planned-end fallback for malformed Jira sprint completion dates](https://github.com/wekan/caddy-wekan-plugin/commit/f3f0aeec28cd4c2c2812b30eb6c0a50634daf5a4).

- [Verify compact timezone offsets in Jira sprint imports](https://github.com/wekan/caddy-wekan-plugin/commit/0892e916d2f8fd38547ecaf5ee659c0d81bcaaee).

- [Resolve closed Jira sprint dates across issue references](https://github.com/wekan/caddy-wekan-plugin/commit/352649a9c969bc1bcfcc677ae28943cefcf42ead).

- [Verify closed Jira sprint history in Weddy and WeLite](https://github.com/wekan/welite/commit/e03dfb6e9a3dc55c10aff94f1728e4bcafd5d859).
  Both apps reconstruct partial snapshots on import and preserve closed and
  current sprint assignments. WeLite also verifies its native export and
  sprint report for a reconstructed snapshot.

- [Verify Pivotal Tracker export of OpenProject sprint dates](https://github.com/wekan/caddy-wekan-plugin/commit/01deab69f59f69160f097ff20f78f69452b7f35d).

- [Verify GitLab and Linear export of OpenProject planning assignments](https://github.com/wekan/caddy-wekan-plugin/commit/58a19e29ffc9617322344f00dff15e107ab1e93a).

- [Preserve unassigned board labels in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/0e676748e047ff4c42734c786f75f2557876d125).

- [Preserve card labels and their colors in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/70aab871fed969d5a24a566ded87fbb37c69dfcb).

- [Keep empty OpenProject checklists during import](https://github.com/wekan/caddy-wekan-plugin/commit/d9319ce143e0bec7e834419af6fcd9872a36212c).

- [Preserve OpenProject checklist item assignees](https://github.com/wekan/caddy-wekan-plugin/commit/55e64e03babb8b84dba4e9a48380f631c92caccb).

- [Preserve checklist item deadlines in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/34013b17bff73e548d0dd2eca7d5182ed00f9242).

- [Preserve checklist titles, item order and completion in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/a4ca5ab03e89dc75a7ba58fea2f8b7dab256426f).

- [Preserve card received timestamps in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/f84df2d5799dfaf5b9452c6a64d028ea78ab0669).

- [Preserve list WIP limits in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/09ed6f5abded5dc73123c9ced1c2b4e917bb0380).

- [Preserve list colors in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/f474a3965ad61816683048dfdf591d5d37262d55).

- [Preserve ordered board lists in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/725ce40cb89179adf2fde6a945733a4a3343b655).

- [Preserve swimlane colors in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/b7b7b4e081a3b5ec71072edf6a21fa9f35dd6161).

- [Preserve empty swimlanes and their order in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/cbe91dbbdd5231db9118a67ef72684487468f6a7).

- [Preserve card swimlanes in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/5f3037e9cdd1cabf667e55db8b5836e47c8864d3).

- [Preserve card colors in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/0718f4610420346ef4096765317c4951ae7c25b0).

- [Preserve card end dates and due completion in OpenProject transfers](https://github.com/wekan/caddy-wekan-plugin/commit/df97fb65d906427a1c3313908ce3b1fb7df8a0fa).

- [Preserve OpenProject card update timestamps during import](https://github.com/wekan/caddy-wekan-plugin/commit/424a655406ad834439d7864f1ed3af7529500b5e).

- [Include card update timestamps in OpenProject exports](https://github.com/wekan/caddy-wekan-plugin/commit/6c3d10b40618c9b1c7f57887dcf4f1deb604721c).

- [Verify planned dates on standalone OpenProject releases and sprints](https://github.com/wekan/caddy-wekan-plugin/commit/196ab31befb30ef4d28faea6753526c872cd7f77).

- [Import unassigned OpenProject releases and sprints](https://github.com/wekan/caddy-wekan-plugin/commit/4115e03870d93722d3930023e33aa7f18f824047).

- [Preserve OpenProject version lock status and sharing through import and export](https://github.com/wekan/caddy-wekan-plugin/commit/5c404f791f81eba695dcd926b9409bd76ebb0e61).

- [Prefer work-package-local OpenProject versions and sprints for title-only links](https://github.com/wekan/caddy-wekan-plugin/commit/cd43c96a08aa149d3409194e456df61af9259217).

- [Resolve title-only OpenProject planning links against uniquely named resources](https://github.com/wekan/caddy-wekan-plugin/commit/38dff0c8ed794e28e20df5aeafe05e6f720bf012).

- [Import OpenProject versions embedded in work packages](https://github.com/wekan/caddy-wekan-plugin/commit/87d865de83c996b91070b8d43c4a1914fac541c4).

- [Restore OpenProject target version assignments on import](https://github.com/wekan/caddy-wekan-plugin/commit/326d104612ebea1c531cb54bc6dfbe0d3c1823d9).
  Preserve assignment order, remove duplicates, and honor an explicit empty version list.

- [Export all matching OpenProject target versions](https://github.com/wekan/caddy-wekan-plugin/commit/a97ec051cf03adc0a61358587f11a43f0439a646).
  Work packages retain their primary version and include the remaining mapped versions in assignment order.

- [Verify REST card history pagination across unchanged rows](https://github.com/wekan/weddy/commit/3fe7bcfa0adedae44eafa1554cd28aaa1ec06720).

- [Preserve signed six-digit years in REST card date history](https://github.com/wekan/caddy-wekan-plugin/commit/7b160e7094f586559b0c075cf603763ffbef931c).
  Verify the same ISO date strings in Weddy and WeLite.

- [Add per-record REST updates for organization and team feature flags](https://github.com/wekan/caddy-wekan-plugin/commit/7b8d631808996b1d4e6dacd097d633a34cb45373).
  Verify updates, missing records and administrator access with WeKan’s shared specs.

- [Preserve board memberships on REST ownership self-transfer](https://github.com/wekan/caddy-wekan-plugin/commit/8efacfedb89002a7a209a94f5bee665ef68c2dc7).
  Verify that ordinary users cannot transfer board ownership.

- [Preserve literal punctuation after bounded fallback repeats](https://github.com/wekan/caddy-wekan-plugin/commit/5bd6935487e772e0d28b9aa99b6a0b75f51edf07).
  The regression covers maximum repeat counts followed by an anchored punctuation suffix.

- [Verify anchored finite repeats of lazy optional sequences](https://github.com/wekan/caddy-wekan-plugin/commit/67e588348951e00760c89843167df10344eefd21).
  The regression covers captures when the ending anchor forces an optional iteration to consume text.

- [Bound finite nullable repeat expansion by subject length](https://github.com/wekan/caddy-wekan-plugin/commit/cb70d107f3ac466184555595b9bc34ec84879d0b).
  Large finite ranges retain their captures when only a few iterations can consume text.

- [Verify captures in optional alternatives with different widths](https://github.com/wekan/caddy-wekan-plugin/commit/b35559a2908df12102af7ab0aa5c67d32270e9a2).
  The regression covers greedy and lazy open-ended String Template repeats.

- [Preserve greedy nullable capture after one required iteration](https://github.com/wekan/caddy-wekan-plugin/commit/3c012261553c8a5329eda10b883c0f7fc9aa6282).
  The bounded String Template fallback now covers the greedy one-required form.

- [Bound String Template fallback for optional consuming sequences](https://github.com/wekan/caddy-wekan-plugin/commit/33c6efc8dcd3b7ce196315cc7c4a182b3d8116f9).
  The fallback uses the minimum consuming width to preserve greedy and lazy captures.

- [Support open-ended repeats of optional literal ranges](https://github.com/wekan/caddy-wekan-plugin/commit/484a496822cbbca28f790e5dd15be91ffbaf3afa).
  The String Template fallback retains captures from optional atoms with finite consuming widths.

- [Retain optional inner captures in open-ended literal repeats](https://github.com/wekan/caddy-wekan-plugin/commit/71b7181e58da5134b9f53137c62664c9a41bf206).
  The String Template fallback retains the inner capture when the final iteration is empty.

- [Preserve open-ended captures of optional fixed-width literals](https://github.com/wekan/caddy-wekan-plugin/commit/008681d939f70a1ba0056d8d0190c857737b1bfd).
  The String Template fallback retains an empty final capture in greedy mode.

- [Preserve empty captures in bounded nullable repeats](https://github.com/wekan/caddy-wekan-plugin/commit/9387d64e7e312edd03ae6596df828c12acde6326).
  String Template replacements retain an empty final capture and the last participating inner capture.

- [Support open-ended non-capturing nullable repeats](https://github.com/wekan/caddy-wekan-plugin/commit/26d28368b357a0800d37f490b6bba45d15122f4e).
  The String Template fallback covers greedy and lazy repeats of optional fixed-width literals.

- [Verify finite nullable ranges in String Templates](https://github.com/wekan/caddy-wekan-plugin/commit/5a8a27ccab3f3bbca17bbe91b0b2b0e5fd62e787).
  The regression covers greedy, lazy, and anchored non-capturing ranges with nullable bodies.

- [Preserve nested captures in open-ended consuming repeats](https://github.com/wekan/caddy-wekan-plugin/commit/01bca88cf13c77d2b780a9f3703173a0680d5946).
  The fallback retains optional inner captures from earlier participating iterations.

- [Preserve nested captures in bounded variable-count repeats](https://github.com/wekan/caddy-wekan-plugin/commit/71c6a459464975272fd10557231841834a086911).
  Greedy and lazy String Template ranges retain the last participating capture.

- [Preserve nested captures across bounded exact repeats](https://github.com/wekan/caddy-wekan-plugin/commit/d928968778fbff30023b47be562ad3a4c948deea).
  A nested optional group retains its last participating capture in String Template replacements.

- [Preserve captures with large required repeat counts](https://github.com/wekan/caddy-wekan-plugin/commit/957100bf392666acea7260ffd9404899dc17dd60).
  The bounded String Template fallback retains the final capture even after many required iterations.

- [Support open-ended repeats over consuming variable-width groups](https://github.com/wekan/caddy-wekan-plugin/commit/ce72dd8c200d03b56e9d1588cfabc8a893c366fb).
  The String Template fallback retains the capture from the last matched iteration.

- [Preserve unset captures in zero-minimum repeat ranges](https://github.com/wekan/caddy-wekan-plugin/commit/19e4558f4243bd91300961499b3898afb091ff60).
  A skipped variable-width group leaves its capture unset in String Template replacements.

- [Preserve captures in bounded variable-width repeat ranges](https://github.com/wekan/caddy-wekan-plugin/commit/37dec970666d23c2f089e2190c28ce23d31818ab).
  String Template replacements retain the last iteration of a consuming group.

- [Support bounded non-capturing ranges over variable-width groups](https://github.com/wekan/caddy-wekan-plugin/commit/111c4e973b2e45fdbe8ac24d8a355f157c6f44f6).
  The String Template fallback preserves greedy and lazy matching order.

- [Support bounded exact repeats of variable-width String Template groups](https://github.com/wekan/caddy-wekan-plugin/commit/9213fb9a3f92f37fe077ed45789f9ee519ce9720).
  The fallback preserves the last iteration of groups whose bodies have no nested captures.

- [Support open-ended repeats over exact literals](https://github.com/wekan/caddy-wekan-plugin/commit/9bdd51ce9e19443ee8237841d27c07df8778e5c8).
  Greedy and lazy String Template replacements retain the last captured block.

- [Preserve anchors around bounded nested String Template repeats](https://github.com/wekan/caddy-wekan-plugin/commit/c9ff20dc68d942cd2e5d0fae4c21bb5ebab7310c).
  The fallback handles both complete-line and absolute field boundaries.

- [Support nested finite ranges over exact literals](https://github.com/wekan/caddy-wekan-plugin/commit/93ca9dabfedacaa68a3af2222f12180c3ceaf66e).
  String Template replacements preserve greedy and lazy matching and the final capture.

- [Preserve the final capture in nested exact literal repeats](https://github.com/wekan/caddy-wekan-plugin/commit/65a55a3181e90f694f2b72bdcf596a52454771c9).
  String Template replacements retain the final iteration of numbered and named groups.

- [Support bounded nested exact literal repeats in String Templates](https://github.com/wekan/caddy-wekan-plugin/commit/629111d6898f6bd5d5635dcd1ef623f579d65b49).
  A pattern such as `(?:a{1000}){2}` can match within the existing subject limit.

- [Apply cross-board placement and REST field edits in one card write](https://github.com/wekan/caddy-wekan-plugin/commit/d1ddf8da4c577ab5178ba55f6fcd23791055819e).
  The same revision check covers the card’s placement and supplied field edits.

- [Support revision-protected bulk card updates](https://github.com/wekan/caddy-wekan-plugin/commit/0b5064346159d2d0809d52f926bd6ca666106c9f).
  Each card is checked independently. The edit merges supplied custom
  fields and records REST History and edit activity.

- [Guard dedicated REST card custom-field writes with revisions](https://github.com/wekan/caddy-wekan-plugin/commit/ad0ad621baa222c0bac38844f1cc8a8e44fa67e4).
  The endpoint checks the card ETag before replacing a field value.

- [Guard REST card edits with the current revision](https://github.com/wekan/caddy-wekan-plugin/commit/6eafe992eddbfaa1da21595ee653b82622d0ecfe).
  A conditional card edit applies field updates and same-board moves
  together. Stale writes return HTTP 412. The shared regression also
  checks that rejecting a move leaves the accompanying edit unapplied.

- [Expose REST card revisions from both read routes](https://github.com/wekan/caddy-wekan-plugin/commit/1809baaff3d7c9f3aaedf88a7e53248e68f480be).
  Direct and list-scoped card reads return the same ETag and revision.

- [Show REST label deletion author and source in History](https://github.com/wekan/caddy-wekan-plugin/commit/fd544abd9e24a8c7e8cfedd33c029d467a575dcc).
  The History page shows the deleted label, author, and source.

- [Replay REST board label deletions through History](https://github.com/wekan/caddy-wekan-plugin/commit/8f40f54b749ac7c0977ad51073b7568eb21b1885).
  Undo and restore reinsert the label at its original position and restore
  its card assignments. Redo removes it again. The shared HTTP case covers
  the three History methods on Weddy and WeLite.

- [Verify REST board membership role updates](https://github.com/wekan/caddy-wekan-plugin/commit/5a59c8d3d5c8158dea68d80a9c4662a8358fc167).
  The regression covers both a repeat add that preserves an active membership
  and an explicit role update that promotes the member without a duplicate.

- [Support revision-protected REST board label deletion](https://github.com/wekan/caddy-wekan-plugin/commit/2b7c8a06dd44c6d64b0289b73f45b9716a69acdb).
  Board admins can delete a label using the current board ETag. The
  endpoint removes its card assignments and records a REST History entry. The
  shared regression verifies the history snapshot and checksum.

- [Guard REST board view settings updates with revisions](https://github.com/wekan/caddy-wekan-plugin/commit/f49b2966a00acff6f6a20f7e5d082800f48766c5).
  Reads and successful writes return a board ETag. Competing writes with
  the same ETag can no longer overwrite each other.

- [Require current revisions for REST board, list and swimlane edits](https://github.com/wekan/caddy-wekan-plugin/commit/43cb2c698c2c83d9a2f973ba8135a7731d4dbae5).
  Resource reads expose an ETag and revision. Stale writes return HTTP 412.

- [Support REST list swimlane binding and sharing](https://github.com/wekan/caddy-wekan-plugin/commit/ad46651e3ba3b34f1ddf089d1f9297fd932fc8a7).
  Omitted swimlanes use the default on creation. Empty or null values
  share a list across swimlanes. Binding a list moves its cards.

- [Return card not found for out-of-scope REST deletion](https://github.com/wekan/caddy-wekan-plugin/commit/652bdd67f858f647445843e53c8f1cfb52c65020).
  A mismatched list returns JSON 404 and preserves the card and checklist.
  A valid deletion removes both, and repeated deletion returns 404.

- [Return not found for missing REST dependency and token targets](https://github.com/wekan/caddy-wekan-plugin/commit/ad923c1ef9b845e7b6e52021442774a07977fb6a).
  Missing dependencies and token deletion for unknown users return JSON
  404. Token deletion responses omit the token value.

- [Protect the last board admin in REST membership changes](https://github.com/wekan/caddy-wekan-plugin/commit/74818be2867d2b38c314db7221d7ecd3bdaa987a).
  Removing the last administrator returns 409. Unknown users and inactive
  or missing memberships return 404.

- [Include board domains in member REST reads](https://github.com/wekan/caddy-wekan-plugin/commit/3cdf9f7591ea4b4e089f786617ddd83315297d3d).
  Active members can read domains in the board response. The dedicated
  domain listing remains restricted to site administrators.

- [Preserve board domains during REST additions and deletions](https://github.com/wekan/caddy-wekan-plugin/commit/4078a46e6b7b79d7569627f782f8e77fb2f51233).
  Adding a normalized domain preserves existing entries. Deleting a
  missing domain returns JSON 404.

- [Soft-delete lists through REST](https://github.com/wekan/caddy-wekan-plugin/commit/250772f81e36881aaeeda930885a343348cbc366).
  Deleted lists and their cards retain recovery markers. List and swimlane
  deletion return JSON 404 for missing, foreign, or already-deleted IDs.

- [Match WeKan REST archive not-found responses](https://github.com/wekan/caddy-wekan-plugin/commit/d51070752cec7a9f9e01e46ff4b9b7655719a154).
  Archive and restore return the same JSON 404 for missing cards, wrong
  scope, and repeated requests. The shared checks verify no writes occur.

- [Retain attachment bytes when deleting cards through REST](https://github.com/wekan/caddy-wekan-plugin/commit/748822bce6d6cea92fc407d401a0172c895462b6).
  Single and bulk deletion mark the card's live attachments as deleted,
  record attachment history, and preserve the bytes for REST downloads.

- [Align REST custom-field update and deletion errors](https://github.com/wekan/caddy-wekan-plugin/commit/81c6254) and [preserve bad-request validation](https://github.com/wekan/caddy-wekan-plugin/commit/08c5d97f4219a046be6bc17f2dfb3127df236a66).
  Missing or out-of-scope definitions return JSON 404. The shared HTTP
  checks verify that deletion removes only the matching card values.

- [Validate REST dropdown option renames and deletions](https://github.com/wekan/caddy-wekan-plugin/commit/33764dd57b72102529f07c321c2cb98ecf882326).
  Missing options return JSON 404. Renames accept URL-encoded IDs and
  preserve card selections. Protected fields require an administrator.

- [Persist REST card sort and validate title edits](https://github.com/wekan/caddy-wekan-plugin/commit/6ab9e8a329a6f7c906d940751e2cca2cfb8c0893).
  JSON and form clients can clear a title or set sort to zero. Invalid
  titles and edits outside the active card's scope are rejected.

- [Align REST card assignment scope and errors](https://github.com/wekan/caddy-wekan-plugin/commit/f432632ea73db256576192f235cc82be8ae77a33).
  The shared HTTP checks cover stale assignee and member removal, repeated
  deletes without duplicate activity, and invalid card or user scope.

- [Preserve visible list order for cross-board REST moves](https://github.com/wekan/caddy-wekan-plugin/commit/9692ae640f33f7ac84aeee01fb089b7c74209ce3).
  Reuse visible matching lists and handle missing or equal sort values
  when inserting at a requested position.

- [Keep an active source swimlane after REST moves](https://github.com/wekan/caddy-wekan-plugin/commit/f8e48c46d348ade7bee18f1a6ee58ce6a3448763).
  Moving the last active swimlane creates a replacement without altering
  archived lanes. Legacy lanes with no archive flag still count as active.

- [Support REST comment threads and board comment sync](https://github.com/wekan/caddy-wekan-plugin/commit/f50dcc0ca63f6dc3202fa887ffc50a3a37451074).
  Replies attach to the root comment. Board comment sync includes comments
  created or edited since the requested timestamp and follows card ownership.

- [Report invalid swimlanes per card in REST bulk creation](https://github.com/wekan/caddy-wekan-plugin/commit/20244f8b4b44b15f8cab26d3f7275dd27a1dbc5f).
  Cards inherit the request swimlane when needed. A missing or invalid
  swimlane produces an indexed error and the batch continues.

- [Return a conflict for unattached REST custom fields](https://github.com/wekan/caddy-wekan-plugin/commit/f126fcdcdbcc672c5e4a5368741a9dd0a9ced31d).
  The shared WeKan regression verifies that a rejected edit leaves the card
  unchanged and that an attached field can still be updated.

- [Add the REST board member directory](https://github.com/wekan/caddy-wekan-plugin/commit/4a3c0e89436089d833b12bb326c7d8a0e6d7d82f).
  The shared WeKan regression checks member names, roles, and access on
  public boards. The directory omits email addresses.

- [Add board-wide REST card sync and deltas](https://github.com/wekan/caddy-wekan-plugin/commit/441efe8ef76e3e15a44f5e394e8ef206c4c27535).
  The shared WeKan regression covers the initial card list, conditional
  reads, archives, deletions, cross-board moves, and restores.

- [Support conditional REST collection reads](https://github.com/wekan/caddy-wekan-plugin/commit/ef7705494538c417257f2f05bf51526148335b57).
  Board lists and list and swimlane card responses return ETags and honor
  matching validators after checking board access.

- [Include sync fields in REST card lists](https://github.com/wekan/caddy-wekan-plugin/commit/441b9acb50914f41e59deec639ffd632ff4cc1df).
  Shared HTTP coverage verifies timestamps, labels, members and custom
  fields, with admin-only values concealed from regular members.

- [Include related counts in REST card lists](https://github.com/wekan/caddy-wekan-plugin/commit/715b456cdfe25984ecc99e5a5fb612b110490859).
  The shared REST test verifies comments, checklist completion, and live
  attachments for list and swimlane clients on both prototypes.

- [Resolve REST attachment lists from card location](https://github.com/wekan/caddy-wekan-plugin/commit/ef774859883607abc4b79ffbcde14a59625d8e45).
  Card-scoped results preserve assigned-only restrictions. Both shared
  cases passed in macOS WebKit, including imported and legacy attachments.

- [Apply REST board widths to rendered lists](https://github.com/wekan/caddy-wekan-plugin/commit/3bfb751f59630bbf592e3b7adb8cc4e2612d5dae).
  The shared macOS WebKit test verifies the default width, automatic
  sizing, invalid widths and rejection of non-admin updates. It also checks
  that a custom width wins and an invalid combined update leaves
  automatic sizing enabled.

- [Match WeKan invalid overtime response](https://github.com/wekan/caddy-wekan-plugin/commit/b52723bfbfb3f473dc44aae2402675413ee5d2b6).
  Both overtime cases passed in macOS WebKit on Weddy and WeLite.
  They check JSON and form edits, duration badge updates, and rejected writes.

- [Match WeKan REST card parent validation](https://github.com/wekan/caddy-wekan-plugin/commit/cf29660fdd2757a32cdb41f981228f2a2131c898).
  Single and bulk creation report invalid parent types. All six shared
  parent cases passed in macOS WebKit on Weddy and WeLite.

- Shared macOS WebKit tests verify that stored avatar URLs follow the
  active base path and lazy scripts load from the page origin. Two
  browser fixtures also verify the shared password submit handler
  receives one submission after either a click or Enter.

- Six shared tests passed in macOS WebKit on Weddy and WeLite. They
  cover compact minicard layout with the caret and menu shown or hidden,
  drag handle placement, Admin Panel updates on open boards, and a rule
  that colors a card when it moves to a later list.

- Both shared card dependency REST tests passed in macOS WebKit on
  Weddy and WeLite. They verify create, read, update and delete with
  type, color and icon, invalid input handling, and rejection of
  unauthenticated requests.

- [Verify cleared due dates in the matching History row](https://github.com/wekan/caddy-wekan-plugin/commit/8acdab61a97d6ab358fc8ee9cc1ad4521f8675a7).
  The regression checks that the row shows the previous date followed by
  the empty value and that the previous date can still be restored.
  The broader REST, import, custom-field and dropdown test selection
  passed after updating the History and title assertions.

- [Align the REST card title regression with WeKan](https://github.com/wekan/caddy-wekan-plugin/commit/8e42880da2842e004b472acf340ae1df29d82d21).
  A whitespace-only title update succeeds and stores an empty title.

- [Accept JSON-encoded custom-field settings in REST form submissions](https://github.com/wekan/caddy-wekan-plugin/commit/d5d63d751edb1a2680ecc116c3e082ce97c669e0).
  The focused regression verifies creation and updates through forms,
  and object validation for both form and JSON requests.
  [Forms with repeated settings fields are rejected on create and update](https://github.com/wekan/caddy-wekan-plugin/commit/7f6e4f5124fad132de0c3c0510d588bf38cbcd18),
  leaving the stored settings intact.
  [Multipart forms also support settings on custom-field creation and updates](https://github.com/wekan/caddy-wekan-plugin/commit/b2efcd3b4a0dce663a74feaa6cd2f7a66cd42089),
  as verified by the focused REST regression.

- [Validate Jira and OpenProject Boolean settings on REST custom-field creation and updates](https://github.com/wekan/caddy-wekan-plugin/commit/ad28c7b7b5e83ccbc0a5a42cf6074ef926369f56).
  The REST test verifies that malformed flags are rejected and leave
  existing settings intact.
  [REST definitions also validate Jira estimate and OpenProject string settings](https://github.com/wekan/caddy-wekan-plugin/commit/3841d33e444ccade064e06f4d97adae1731d3f0b),
  including field IDs, choice bindings, comment keys and enum values.
  [REST definitions reject malformed OpenProject dropdown metadata](https://github.com/wekan/caddy-wekan-plugin/commit/00b4ad66a053b71385da4fbcfa4b8a05d3ded495),
  including invalid links, weights and weighting flags.
  [Board import validates this metadata before writing records](https://github.com/wekan/caddy-wekan-plugin/commit/f97fcf015a14b830a1ce7d73e5d4fc62f9a09419).
  The import regression verifies that invalid settings leave no imported
  board and that valid metadata still survives export and reimport.
  The broader Go web tests for imports, custom fields and dropdowns pass
  with the validation enabled.
  [Dropdown option arrays require unique text IDs and nonblank names](https://github.com/wekan/caddy-wekan-plugin/commit/d4a7ceafc81f3726471cf782128ce8c99c9f308e).
  REST create and update reject malformed arrays and duplicate IDs.
  [REST tests verify UTF-16 length limits for Jira estimate units and OpenProject option labels](https://github.com/wekan/caddy-wekan-plugin/commit/a6dc88f20aefd9864a984582189810f9ad783e76),
  including strings ending in an emoji.
  [Currency and String Template settings must be text without embedded NUL characters](https://github.com/wekan/caddy-wekan-plugin/commit/0862502cfcd0d3481f65c7f0be4095ddf4b425e4).
  The REST tests cover Unicode formats, an empty separator, and rejection
  of malformed values without changing stored settings.
  [Board import tests verify rejection of malformed currency and String Template settings](https://github.com/wekan/caddy-wekan-plugin/commit/168ce516e4cf4235266bcd2c41fd46d9c132222b)
  without creating a board.
  [REST creation defaults omitted settings to an empty object and rejects explicit null](https://github.com/wekan/caddy-wekan-plugin/commit/aee8c0f8f803ae09077e2d640a92b7f8f4f908e7).

- [Check the stored dropdown options before saving a REST rename](https://github.com/wekan/caddy-wekan-plugin/commit/2c92788038f9e9bee077b618204100b98e92e9fa).
  If another edit changes the option array first, the rename returns HTTP
  409 so it cannot overwrite the newer edit.
  [The storage regression](https://github.com/wekan/caddy-wekan-plugin/commit/1a0db6afac476c8325021f13abdebe4037904877)
  verifies that a stale rename leaves a newer option array intact.
  [REST renames preserve the stored BSON field order and typed metadata](https://github.com/wekan/caddy-wekan-plugin/commit/b8da4671adc6dbfb551699967ea1d63bd7f9ea89),
  including a 64-bit integer that cannot be represented exactly as a
  JavaScript number.

- [Preserve OpenProject dropdown option metadata when an option is renamed](https://github.com/wekan/caddy-wekan-plugin/commit/c5b934dd40d5f987f08ccc5adadeda00abd1597c).
  The REST regression verifies that the label, link, weight and weighting
  flag remain stored after the rename.
  [The board export and import regression](https://github.com/wekan/caddy-wekan-plugin/commit/6565fae8a63e8f623a02dec3e053beabcee531a0)
  verifies that the metadata also survives reimport under a new definition ID.
  [The card editor regression](https://github.com/wekan/caddy-wekan-plugin/commit/ecc56390e9fa48de44cc095512e53b751b772c7f)
  verifies preservation of the imported link and weight when renaming an
  option while adding and removing other choices.
  [The mixed edit case](https://github.com/wekan/caddy-wekan-plugin/commit/8c39741dcb62d8b9d55e3bb150ed92f00fa6bd2d)
  also verifies that a new option can appear first and a renamed option
  keeps its ID in the submitted position.
  [An imported card still selects the same option after its field and card IDs are remapped](https://github.com/wekan/caddy-wekan-plugin/commit/d1f51cce68ee151074d6742ca4d00141ca43f8b2).
  [Reimport retains the edited order and OpenProject metadata under a new definition ID](https://github.com/wekan/caddy-wekan-plugin/commit/f2f824ee4e68e4a02edffdbc840bcb9f277a3eb1).
  [Board JSON export retains the edited order, IDs, and OpenProject metadata](https://github.com/wekan/caddy-wekan-plugin/commit/ba3cce7c69821db7a5bd45063512038c7aaf3408).
  [Card editor saves preserve each retained option's BSON field order and types](https://github.com/wekan/caddy-wekan-plugin/commit/649c09abdad0cd127c9cabf0d685f6d8115327fa),
  including exact 64-bit values.
  [The clear-and-add regression](https://github.com/wekan/caddy-wekan-plugin/commit/802856a1b1dbd29b9db4ac6eb563187d7826ece2)
  verifies that clearing the last choice saves an explicit empty array
  and that the card editor can add a new choice afterward.

- All four shared board Excel export cases passed in macOS WebKit on
  both apps. They verify the board-menu download, both public workbook
  layouts, access checks for private boards, and HTTP 404 for missing
  or deleted boards.

- Nine card drag and layout cases and the archived subtask helper board
  case passed in macOS WebKit on both apps. The drag cases cover list
  scrolling, cross-list drops, reordering and repeated list collapse.
  The fast touch-drag test requires Chromium CDP and was skipped.

- Four shared board filter cases passed in macOS WebKit on both apps.
  They verify keyboard selection for people and labels, date validation
  and clearing for historical card moves, and local midnight boundaries
  across daylight saving changes.

- All ten shared board and global search cases passed in macOS WebKit
  on both apps. They cover query matching, board access, Enter navigation
  through board results, and localized search in Latin, Veps and Corsican.

- All 12 shared activity and notification cases passed in macOS WebKit
  on both apps. They cover card and board activity, working-time fields,
  mention selection and delivery, muted boards and explicit list watching,
  and preserving Markdown and emoji when editing comments.

- Seven shared attachment and link cases passed in macOS WebKit on
  both apps. They cover attachment controls and existing files, native
  PDF and isolated Office previews, clickable description links, image
  paste handler setup, and copying a card link.

- All ten shared label and due-date cases passed in macOS WebKit on
  Weddy and WeLite. They verify label creation and assignment, opening
  and editing dated cards, saving today by default, replacing and
  clearing due dates, and reopening the start-date editor.

- All 19 card operations cases selected by the shared manifests passed
  in macOS WebKit on Weddy and WeLite. They cover archive and restore,
  moves and copies, card placement and sorting, custom field controls,
  bulk edits, linked-card snapshots, and the attachment viewer.

- Both shared advanced date filter cases passed in macOS WebKit on Weddy
  and WeLite. They verify native date conditions combined with custom
  fields and rule matching, and a bounded card modification date query.

- Five shared Scrum board-copy and move cases passed in macOS WebKit on
  both apps. They verify remapping or omitting Scrum planning during
  board duplication and preserving the correct list category when a
  cross-board list or swimlane move creates or reuses a list.

- Both Scrum copy cases passed in macOS WebKit on Weddy and WeLite.
  They verify board boundaries for card and subtask copies and preserve
  Scrum categories and planning scope when copying lists and swimlanes.

- All 82 shared String Template regex and linked-card cases selected by
  `tests/wekan/wekan-specs.txt` passed in macOS WebKit on Weddy built from the
  current Caddy plugin source. WeLite passed the same selection. The cases
  cover replacement tokens, Unicode, repetition and anchors, and refresh of
  linked-card context and access in minicards and card details.

- Mirror board search step arrows on right-to-left pages. Chromium and
  macOS WebKit verified arrow direction and next and previous result
  navigation in Arabic and English.

- Mirror the History back arrow on right-to-left pages. Chromium and
  macOS WebKit verified the arrow direction and return to the board in
  Arabic and English.

- Position import and export checkmarks according to the page direction.
  Chromium and macOS WebKit verified the checked Trello people option in
  Arabic and English.

- Follow the page direction for minicard completion spacing, comment and
  activity author spacing, and cover menu labels. Chromium and macOS WebKit
  verified minicard completion and comment author spacing in Arabic and English.

- Align custom field settings, copy controls and picker text with the
  page direction. Chromium and macOS WebKit verified Arabic and English.

- Align checklist assignee controls with the page direction. Chromium and
  macOS WebKit verified the control at the end of the item row and menu
  text aligned to the start in Arabic and English.

- Verify overtime and due-completion changes in Card History. Chromium and
  macOS WebKit passed REST changes in both directions, the displayed Yes/No transitions,
  and restoration of both saved values.

- Trello imports retain card membership for mapped people. Chromium and
  macOS WebKit verified the ZIP importer-account option and ZIP and JSON
  mappings that preserve card membership without granting board access. When
  two source people map to the importer, the card lists that account once.

- All 177 registered cases selected by the History spec filename pattern
  passed in macOS WebKit on Weddy and WeLite. The run covered History
  read scope, recovery notices, Scrum checkpoints and card and list replay.

- Verify requester and assigner changes in Card History. Chromium and
  macOS WebKit passed recording, named summaries, undo, redo and restore.

- Verified the upstream linked String Template spec against Meteor in
  Chromium. The linked card refreshed its source title, left inaccessible
  placement tokens unresolved, and kept the private list and swimlane out
  of the client collections.

- Cover date-recency restoration from a WeKan filter preset. Chromium and
  macOS WebKit verified both recency controls and that an unavailable
  provider leaves the active filters intact.

- [Save and replace board presets in WeKan’s shared collection](https://github.com/wekan/caddy-wekan-plugin/commit/2d09cf35fc57ff9da05413aec17d22853d7b1254).
  Chromium and macOS WebKit verified the shared record ID, replacement by
  name, reapplying after reload and owner isolation.

- [Delete owned WeKan saved filter presets](https://github.com/wekan/caddy-wekan-plugin/commit/922089995b23531e4bdfac6566409231ce09cc15).
  Chromium and macOS WebKit verified removal from savedCardFilters and
  rejection of attempts to delete another owner’s preset.

- [Restore supported saved filter presets from WeKan](https://github.com/wekan/caddy-wekan-plugin/commit/fe2eeece9b3a2ef348b89f638e57ba9d3e7f9d46).
  Chromium and macOS WebKit verified applying a savedCardFilters record,
  owner isolation, and rejecting an unsupported version.

- [Save private board filter presets](https://github.com/wekan/caddy-wekan-plugin/commit/2402442539ccce55e9466eb5de63929f2cd6de44).
  Chromium and macOS WebKit verified saving, reapplying after reload,
  replacing by name, deleting, and keeping presets private to their owner.

- [Refresh active movement filters when history changes](https://github.com/wekan/caddy-wekan-plugin/commit/57e9ca27d4c7f2c12f0473e09f81dc9628f0e3ea).
  Chromium and macOS WebKit verified that adding, deleting or redating a
  movement event updates the filtered board without a manual reload.

- [Use local midnight for recorded movement filters](https://github.com/wekan/caddy-wekan-plugin/commit/91d11d1e04086892e8cf4a5c50c6b4bdc78481c9).
  Chromium and macOS WebKit verified both midnight boundaries across a
  daylight-saving transition and preserved the range on reload.

- [Filter cards by recorded movement dates](https://github.com/wekan/caddy-wekan-plugin/commit/13105fed7e02f6824f3ac9eac96fd3ff15f2896b).
  Chromium and macOS WebKit verified earlier moves, board scope, inclusive
  UTC dates, reversed-bound validation and clearing the filter.

- [Keep keyboard focus when cycling a label filter](https://github.com/wekan/caddy-wekan-plugin/commit/90db68ae4cca2b71a5e95e6629143c5fd5018a4c).
  Chromium and macOS WebKit verified that repeated Space presses cycle
  through include, exclude and clear without refocusing the control.

- [Filter board cards by member, assignee and creator](https://github.com/wekan/caddy-wekan-plugin/commit/25db270378c9376160c3b266d5fa12d613feaf0f).
  Chromium and macOS WebKit verified keyboard selection, combining roles,
  matching unassigned cards and keeping selections across a reload.

- [Add Today, Tomorrow, This week and Next week due-date presets](https://github.com/wekan/caddy-wekan-plugin/commit/8d2a0571cd33ae7491e00f5ae44a69e79d08a70d).
  Chromium and macOS WebKit verified local day and week boundaries across
  a daylight-saving transition and a Saturday week start.

- [Add No due date and Overdue board filters](https://github.com/wekan/caddy-wekan-plugin/commit/b816de9fda08a188ca24e2605059a3b41cad963d).
  Chromium and macOS WebKit verified keyboard selection, clearing the
  filter and excluding cards without due dates from Overdue.

- [Give card titles a full-width editing area](https://github.com/wekan/caddy-wekan-plugin/commit/f443f491953fa79e5940f866a5dc2bab07eb429f).
  Chromium and macOS WebKit verified editing across the title, cancelling,
  and dragging from the header row or dedicated handle according to preference.

- [Honor the desktop drag handle preference in popups](https://github.com/wekan/caddy-wekan-plugin/commit/502653b890931e54cfb3fde984557abc1f4aa0f2).
  Chromium and macOS WebKit verified dragging Card Actions, the due-date
  editor and the member menu with handles enabled and disabled.

- [Make the Board View Settings popup movable and resizable](https://github.com/wekan/caddy-wekan-plugin/commit/efa9ed36442a0c9fe578da32e7acc3b9bd24abb8).
  Chromium and macOS WebKit verified dragging the title, resizing by
  pointer and keyboard, and keeping the popup within the viewport.

- [Rename lists with multiline titles](https://github.com/wekan/caddy-wekan-plugin/commit/af04d78e2dc7b3928bf79eb4db7c96a40a5ac1ea).
  Chromium and macOS WebKit verified that list headings preserve line
  breaks and the editor saves the updated multiline title.

- [Offer multiline list creation from the list menu](https://github.com/wekan/caddy-wekan-plugin/commit/6a610c47ce2f5ba587a861186db7668fc9c2599c).
  The shared Chromium and macOS WebKit test verified paste order and
  omission of blank lines.

- [Create one multiline swimlane or one per nonblank line](https://github.com/wekan/caddy-wekan-plugin/commit/4bcca3ac948ab3672854471a5b6350eee6562bb3).
  Chromium and macOS WebKit verified preserving line breaks and inserting
  swimlanes in paste order above or below the selected swimlane.

- [Preserve line breaks when renaming swimlanes](https://github.com/wekan/caddy-wekan-plugin/commit/51bc3e6dfdfe604e2d3973f363f674caed3d8911).
  Chromium and macOS WebKit verified the display, saved value, and
  reopening the multiline editor.

- [Verify multiline board, card and inline list creation](https://github.com/wekan/welite/commit/5ada7dbfa73240f0f3bddd30ace4c6855d83d8be).
  Seven shared cases passed in Chromium and macOS WebKit in both apps,
  including localized card controls in Finnish, French, Japanese and Hebrew.

- [Show spent time as a duration on open cards](https://github.com/wekan/caddy-wekan-plugin/commit/fe436f89cb7cea19c4e6bd9a3af18940d4f4874d).
  The shared spent-time test passed in Chromium and macOS WebKit,
  displaying a fractional-hour value as `2m5s`.

- [List the due-date key in keyboard shortcut help](https://github.com/wekan/caddy-wekan-plugin/commit/bb454c3e4eb2927c3af34d435172bdd21dca4cc4).
  Chromium and macOS WebKit verified opening the help from the header
  or pressing `?` with keyboard shortcuts enabled.

- [Honor the due-date shortcut while a card is opening](https://github.com/wekan/caddy-wekan-plugin/commit/6c0a0c03eb5ea1288209a8ecae279a46ca649849).
  Chromium and macOS WebKit verified that the editor opens for the requested
  card after a delayed response and closes with the card details.

- [Edit due dates from hovered minicards with `d`](https://github.com/wekan/caddy-wekan-plugin/commit/1565f8bc2de10150ea3cc8db9a965443ef47c46a).
  Chromium and macOS WebKit verified opening the picker, saving and
  reopening a date while keeping card details closed, and honoring the
  keyboard preference.

- [Open the due-date editor on an open card with `d`](https://github.com/wekan/caddy-wekan-plugin/commit/01156e1380ff34e9237270f263f65ec995921e5c).
  Chromium and macOS WebKit verified adding and reopening a due date,
  respecting the keyboard preference, and typing in an editor.

- [Filter cards due in the previous week or next month](https://github.com/wekan/caddy-wekan-plugin/commit/a9102f390e4282b3a1a81c21b9b6b9926c02291d).
  Chromium and macOS WebKit verified local calendar boundaries, two
  start-of-week settings, switching presets and clearing the due filter.

- [Add a full-screen control beside the header logo](https://github.com/wekan/caddy-wekan-plugin/commit/7f10fda28714656e440fbfb601c55d58fa67a2ff).
  Chromium and macOS WebKit verified entering and leaving full screen,
  reflecting browser exits, and hiding the control when the API is disabled.

- [Show comment text in minicard badge tooltips](https://github.com/wekan/caddy-wekan-plugin/commit/bb94eb9f4c8085a469bb095ca5b68e608d2188df).
  Both apps passed the shared Chromium and macOS WebKit cases for administrators
  and read-only members. Multiple comments show a localized count.

- [Verify custom date ranges and recency presets in macOS WebKit](https://github.com/wekan/welite/commit/1cecc49611253ff1f26c2e0777596831a2e240c4). Both
  shared filter cases passed in both apps.

- [Add custom card date ranges to the board filter](https://github.com/wekan/caddy-wekan-plugin/commit/7acc8261683f35950f4cc472d1f496a46a50467b).
  Chromium verified all seven date fields, optional missing dates, and
  reversed-bound validation in both apps.

- [Filter cards by creation and modification recency](https://github.com/wekan/caddy-wekan-plugin/commit/aacabb4a66417b5327ab1684d9a06464d0ae3b0e).
  Chromium verified combining presets, retaining them when the sidebar
  closes, and clearing them in both apps.

- [Support card modification dates in advanced filters](https://github.com/wekan/caddy-wekan-plugin/commit/b7a1d1bcd5760ed91a77bde04593c8505493d1b0).
  Chromium verified a bounded `@modifiedAt` query in both apps.

- [Anchor desktop card panels on first paint](https://github.com/wekan/caddy-wekan-plugin/commit/bf505a319e85ddb9800a4f8691b356849c152006).
  All four Chromium and macOS WebKit cases passed in both apps for preferred and fallback
  sides in left-to-right and right-to-left layouts.

- [Keep the open card mounted when editing dates](https://github.com/wekan/caddy-wekan-plugin/commit/dc6f22c26ca47f067e141d36f9fae479d9091069).
  All four shared save and delete cases passed in both apps on Chromium and
  macOS WebKit.

- [Show errors from Bots actions](https://github.com/wekan/caddy-wekan-plugin/commit/00c1516e50aab91963814a7400b3315919c0d03e).
  Chromium verified successful card moves and visible feedback when the
  server rejects a move in both apps. Retrying from the same view saved the
  move and cleared the alert.

- [Verify recent bot events in the Activity sidebar](https://github.com/wekan/welite/commit/9b54fdd59593529e91b68fb7913f0a4b99bc52d4).
  The shared Chromium case checks the reported tool and progress text.

- [Keep hidden cards out of Bots run summaries and drawers](https://github.com/wekan/caddy-wekan-plugin/commit/6cb0990cf72a1e205d814be6fe47737b7218af8e).
  Chromium verified that an archived swimlane’s runs stay out of the
  sidebar and that its cards cannot open a Bots drawer in either app.

- [Keep cards in archived swimlanes out of Bots columns](https://github.com/wekan/caddy-wekan-plugin/commit/15eb6d0151bedc1c314f61a7a06263be6733ddc2).
  The shared Chromium case verifies older cards whose own archive flag
  is unset in both apps.

- [Verify moving cards between lists in the Bots view](https://github.com/wekan/welite/commit/a640887f51342eb23a3c9877da9d0b5118daccd7).
  Chromium verified the saved destination, preserved swimlane, and position
  after existing destination cards in both apps.

- [Verify Bots navigation with webhooks disabled](https://github.com/wekan/welite/commit/3e8550c62004e9fe0b34b68b2c8fd670e2f95f98).
  Chromium confirmed the Rules list fallback in both apps.

- [Verify late Stop preserves finished bot runs](https://github.com/wekan/welite/commit/4fff31348fdd40969c3c07fa1ab621892ed61260).
  Chromium verified completed and failed runs in both apps.

- [Verify simultaneous bot stop requests in both apps](https://github.com/wekan/welite/commit/121841f58f627c334905a9483cd2da4d3e5dbb39).
  All eight requests returned stopped and left one event in Chromium.

- [Record only one stop for concurrent bot requests](https://github.com/wekan/caddy-wekan-plugin/commit/6491b3fc1793d55ec0e0125ac0919d8db074d0d3).
  The concurrency regression verifies that eight simultaneous requests
  leave a single stop event.

- [Verify retrying Stop on a bot run](https://github.com/wekan/welite/commit/44378ffc26dbe2a411333d34e6520e1f5ca5490e).
  Chromium verified that both apps preserve the original stop event.

- [Verify card labels in Bots columns](https://github.com/wekan/welite/commit/e0a4724fe69fd70bb06f9b053cc9b77c07e6bdbf).
  The shared Chromium case checks the label text and color.

- [Verify card numbers and ages in Bots columns](https://github.com/wekan/welite/commit/661838939731e14a44f69b41a6f370835e23b951).
  The shared Chromium case passed in both apps.

- [Verify admin authorization for stopping bot runs](https://github.com/wekan/welite/commit/44993edea5f69166e34e43e595ab4679879d69b4).
  The shared Chromium case confirms that an ordinary board member cannot
  change the running status.

- [Display integer token counts in the Bots drawer](https://github.com/wekan/caddy-wekan-plugin/commit/572e3025660dacc60f37b93e3b7d828b6a531fce).
  Chromium verified recorded token totals and dollar costs in both apps.

- [Verify pending bot questions and run status](https://github.com/wekan/welite/commit/bc5781012cf594c7acc8d8edbee3031a2548fd24).
  Chromium verified the question, status label, and waiting count in both apps.

- [Verify bot progress on cards and in the sidebar](https://github.com/wekan/welite/commit/6508548416385affd1fa5667f5789411be97815d).
  The shared Chromium case checks the latest tool and progress text.

- [Verify Bots in macOS WebKit](https://github.com/wekan/welite/commit/0689f9e34e93d722ca39d1f772619dc10950eb2c). All 12 shared cases passed in both apps,
  and the additional Weddy dispatch and report case passed.

- [Verify recorded bot stop events](https://github.com/wekan/welite/commit/63fae6f30eabc6bc63fe8ca51e9d4aff63370d1b).
  The shared Chromium case confirms the timestamped event appears in the
  drawer timeline in both apps.

- [Verify marking a bot run stopped from the card drawer](https://github.com/wekan/welite/commit/00e827cf75b9c2e5388266c47a7927026e52eabc).
  The shared Chromium case confirms the stored status changes in both apps.

- [Verify card comments alongside bot run events](https://github.com/wekan/welite/commit/166cdd2de5b514859d23a1ce2b5d85a3ca79b233).
  Chromium verified the drawer timeline in both apps.

- [Verify recorded bot run events in the card drawer](https://github.com/wekan/welite/commit/d8f51f312a7cb79645774df16652ee99ce25e247).
  The shared Chromium case opens the drawer from the Bots sidebar.

- [Verify existing bot runs on cards and in the Bots sidebar](https://github.com/wekan/welite/commit/7d8cf53fdc9ab2627a24881ae52e413002105307).
  The shared Chromium case passed in both apps.

- [Verify Bots navigation from Board Settings](https://github.com/wekan/welite/commit/90d1de2acffe73457021a70756d9a6c487a2ecb4).
  The Chromium case opens the view from the board menu in both apps.

- [Verify adding and removing bot integrations](https://github.com/wekan/welite/commit/719709271df9bc5d7c33dc915e933474111ab8fe).
  The shared board-admin workflow passed in Chromium in both apps.

- [Verify bot integration display in both apps](https://github.com/wekan/welite/commit/e31c5727b7713476c7218cdd468ba0b96e75d5f1).
  Chromium verified that the Bots view displays the host and keeps
  endpoint paths and credentials out of the rendered page.

- [Verify board list columns in the Bots view](https://github.com/wekan/welite/commit/7006f96e1e24f5d3081fbeaf21aa957409267dd4).
  The shared Chromium case passed in both apps.

- [Recognize the legacy Valencian locale tag](https://github.com/wekan/caddy-wekan-plugin/commit/16acf5374556747cf572cef05800a8adb4bd1cc6).
  Chromium verified all 102 localized Blocks cases in both apps, including
  existing profiles that use `ca@valencia`. macOS WebKit also passed the
  Valencian, Finnish, Arabic and Central Kurdish cases in both apps.

- [Close the board sidebar when opening Rules Blocks](https://github.com/wekan/caddy-wekan-plugin/commit/88a9d69515aaedefae5d0f86ef84597fe750e237).
  Chromium verified dragging, editing, and context menus in Arabic and
  Central Kurdish in both apps.

- [Verify the Rules Blocks editor in both apps](https://github.com/wekan/welite/commit/a8fb2e3c9764089643d50482fd34d484e4b082b8).
  Chromium verified real rule editing, execution, admin restrictions, and
  drag, field editing and context menus in nine locales, including Finnish.

- [Expose Bots and Blocks in the board Rules menu](https://github.com/wekan/caddy-wekan-plugin/commit/911de03ea00989454347207a59c90eb57027fa70).
  Both Rules menus list Bots before Blocks and hide Bots when webhooks are
  disabled. Go tests verify both menus and their destination views.

- [Hide empty card detail sections and their separators](https://github.com/wekan/caddy-wekan-plugin/commit/867e82e78fd02595baece7a3ca00229c622d1bc7).
  The shared case for #6696 passed in both apps on Chromium and macOS WebKit.

- [Verify legacy archived swimlanes (#6927)](https://github.com/wekan/welite/commit/dd2198bf4870871f60ffc883278797629995acf7).
  Chromium and macOS WebKit confirmed in both apps that the card stays out
  of the first active swimlane before, during and after opening the archive
  sidebar.

- [Keep the inline Add List form open after saving](https://github.com/wekan/caddy-wekan-plugin/commit/ed71694cd81a7f60e3e2a5764a8c6eb301aea5ed).
  Escape closes it before or after creating a list. The shared
  case for #6865 passed in Weddy and WeLite on Chromium and macOS WebKit.

- [Show pending keyboard History requests on the board](https://github.com/wekan/caddy-wekan-plugin/commit/33bc75039e3d2203aeb7ce9ab94f97bdb1611e92).
  Retry an unanswered undo or redo with its original request ID, or forget
  it in the current tab. Chromium and macOS WebKit verified recovery in
  67 locales in both apps.

- [Allow clearing card titles through client collection writes](https://github.com/wekan/caddy-wekan-plugin/commit/d66bf0e0cd66f8e1031daf86fc68d73aeb033d5e).
  The shared Chromium case verifies undo and redo of the edit in both apps.

- [Verify card clearing and list deletion History in WebKit](https://github.com/wekan/welite/commit/08f074aaa3a5e94526ea3004d433196bfa7a35b0).
  All six shared cases passed in both apps. The Go board regression also
  confirms that creating a card still requires a title.

- [Allow clearing an existing card title](https://github.com/wekan/caddy-wekan-plugin/commit/b7e4064333ddb57c09605d5baf7c70db6407d1e0).
  Card details and REST support clearing, and History can undo and redo
  the edit. All four shared Chromium cases passed in both apps.

- [Verify spreadsheet-safe Linear CSV text round trips](https://github.com/wekan/welite/commit/5f1cb31cc50ec14443a16e4e005c41a604eed5ce).
  Chromium verified that the apostrophe added on export is removed on
  reimport in both apps.

- [Verify recovery for unsupported Linear CSV columns](https://github.com/wekan/welite/commit/8f6989ed0ce8c09015bf8dea6f738f19a906411b).
  Chromium verified that both apps identify the unsupported column and
  import recognized fields.

- [Verify recovery for untitled Linear CSV rows](https://github.com/wekan/welite/commit/0e46d606c812e72a25eaf02eee3f472491aa80d5).
  Both apps report the skipped row and still import the titled issues.

- [Verify Linear imports with blank issue IDs](https://github.com/wekan/welite/commit/2b4f0a602c91d6f8315979727f0a975d36047174).
  Chromium verified that both apps retain the row and its parent link
  alongside a nearby source ID.

- [Verify blank Linear status imports](https://github.com/wekan/welite/commit/78838a706802a8faaa1a9a110ecc85293caabe13).
  Chromium verified the No status list and exported status in both apps.

- [Verify recovery for malformed Linear estimates](https://github.com/wekan/welite/commit/3879a60f92b6bb86a3d9cb04be0b5d28f9a358be).
  Both apps report the malformed value and export the imported issue with
  a blank estimate.

- [Verify recovery for unsupported Linear priorities](https://github.com/wekan/welite/commit/1ebd105822cbcd064eca6a390adabdedf8d29868).
  Both apps report the unsupported value and import the card without it.

- [Verify invalid Linear due-date recovery](https://github.com/wekan/welite/commit/89e4a2cc2f5b484c7f49c6a12b5d2275d2ced7c3).
  Chromium verified that both apps report the malformed date and export
  a blank due-date cell.

- [Verify Sprint Report History replay in WebKit](https://github.com/wekan/welite/commit/e88d9bdd72a9f5cc1e5637d277b8ef71ff766f42).
  Both apps passed the shared replay and incomplete-history notice case.

- [Verify interrupted Scrum import recovery in WebKit](https://github.com/wekan/welite/commit/c19e4d61200c298ced5a76d9efd8a18b7d8ebb8b).
  The shared case checks that a newer card edit blocks recovery and that
  recovery succeeds once the conflict is cleared.

- [Verify Pivotal Tracker CSV in macOS WebKit](https://github.com/wekan/welite/commit/9e78e1f0607463340df53b17b63dc4492469e6f8).
  The shared stories import case passed in Weddy and WeLite.

- [Verify recovery reporting for invalid Linear CSV timestamps](https://github.com/wekan/welite/commit/922ea1ef16e91b37a955e24845a12f60c818a6fa).
  The shared Chromium case confirms both apps report the invalid Updated
  value and keep the issue.

- [Verify daily Scrum History in macOS WebKit](https://github.com/wekan/welite/commit/23e9d3343f67e6e8557ea014a515c5fb3027f197).
  All three shared cases passed in both apps, including scoped reports
  and exports and truncation of the recent history window.

- [Verify archived Linear CSV reimport](https://github.com/wekan/welite/commit/feb8981b1ad7d0c52e0c916ef3662c2ee0b577d1).
  The shared macOS WebKit case reimports the menu download and checks the
  archived state and original timestamp in both apps.

- [Offer Linear CSV with archived issues in the export menu](https://github.com/wekan/caddy-wekan-plugin/commit/0aae7edff48b87b52000f95a1cd8f0c2601ab06b).
  The shared Chromium case verified the menu download in both apps.

- [Allow archived issues in Linear CSV exports](https://github.com/wekan/caddy-wekan-plugin/commit/a9961eeceb9da10f20f3e8e7f85dcd0fb8abe4ae).
  Shared Chromium coverage verified `archived=true`, the active-only default
  and archive timestamp selection.

- [Preserve Linear issue archive timestamps on import](https://github.com/wekan/caddy-wekan-plugin/commit/611569faed03114dc90c6f3554d2b776c68b61e9).
  Shared Chromium coverage verified the archive timestamp and omission
  from active CSV exports.

- [Verify Wrike finish-to-start dependencies](https://github.com/wekan/caddy-wekan-plugin/commit/06a35f337dff6f467a78e98fc6adc5f39faca076).
  The export fixture now expects the dependency cells. Both apps passed
  the workbook round trip with and without dependencies in macOS WebKit.

- [Preserve Linear modification timestamps in CSV](https://github.com/wekan/caddy-wekan-plugin/commit/afdf231fa2b296eec75d98df7fbf7965d435bacb).
  Shared Chromium coverage verified UTC conversion and omission when dates
  are excluded.

- [Preserve Linear SLA status in CSV round trips](https://github.com/wekan/caddy-wekan-plugin/commit/1c37aa170867d5637ff65d1948971da15dc02ca0).
  Shared Chromium coverage verified the value and custom-field selection.

- [Preserve Linear initiatives in CSV round trips](https://github.com/wekan/caddy-wekan-plugin/commit/a96464aafebda6b56d2a7c9a23438ce752e4c4c5).
  Shared Chromium coverage verified comma-containing values and omission
  when custom fields are excluded.

- [Run the full shared card drag-sort spec](https://github.com/wekan/welite/commit/cff0fcbb60a8216d470f1c94c3a1bf3744884c79).
  All ten cases passed in Chromium and all nine applicable cases passed in
  macOS WebKit. The raw-touch case requires Chromium CDP.

- [Verify long-list scrolling during a card drag](https://github.com/wekan/welite/commit/e05dd016b9aee973b2a0e885c8ff80efcef55bd2).
  Chromium verified edge scrolling and a persisted drop in both apps.

- [Verify that dragging a card leaves the board in place](https://github.com/wekan/welite/commit/a543f20d905c7d7af318f84a32499ab10d244e95).
  The shared Chromium test checks horizontal and vertical scroll positions
  during an active drag away from the edges.

- [Verify card placement while a drag move is pending](https://github.com/wekan/welite/commit/ba8f53dd5aa7097c567ec465768963ca6ecf3e46).
  Both apps passed the Chromium cases for cross-list drops and reordering
  within a list.

- [Verify card dragging through re-expanded lists](https://github.com/wekan/welite/commit/4db12eab892d27e936db66be34782af9c6575386).
  Shared Chromium coverage moves cards into and out of the expanded list
  before and after a reload.

- [Verify Mobile Mode drag handle alignment](https://github.com/wekan/welite/commit/f4ab89daef645d498a5c9c1b48f9a03ce0555c33).
  The alignment case and both desktop card-drag cases passed in macOS WebKit
  on Weddy and WeLite.

- [Honor the swimlane dragging setting in the board header](https://github.com/wekan/caddy-wekan-plugin/commit/6772c1dc17ce9da2be5fce1695c2668769c42762).
  Chromium verified that desktop handles disappear when disabled and return
  when dragging is re-enabled in both apps.

- [Verify checklist and custom date History in WebKit](https://github.com/wekan/welite/commit/bc5654c52dec912c70b45c0758bfbf97b1040d72).
  Three shared cases passed in both apps, covering checklist edit preview
  and undo/redo, and BSON date restoration.

- [Enable localized board drag settings coverage](https://github.com/wekan/welite/commit/8c267ad2845698d36c4dab925698fc965bcebf4b).
  The shared suite checks translated labels and persisted drag settings
  across 67 locales in Chromium.

- [Honor the board card dragging setting](https://github.com/wekan/caddy-wekan-plugin/commit/5ee0c16881605e3cda7b7cdcaee6fa66882746ff).
  Weddy applies it to pointer dragging and the board move endpoint. Chromium
  verified that both apps still accept explicit moves.

- [Verify checklist item drag settings](https://github.com/wekan/welite/commit/49ed47b92476a68d19af56c57bd27170dadc8470).
  Shared Chromium coverage checks both desktop handle modes and verifies
  that re-enabling dragging restores reordering.

- [Verify disabled drag and explicit menu moves](https://github.com/wekan/welite/commit/79bece90d1c6a1ed206de47d3eff42a0d412548c).
  The shared Chromium case passed in both apps and is listed in both manifests.

- [Preserve Linear triage timestamps in CSV round trips](https://github.com/wekan/caddy-wekan-plugin/commit/f84ed90d414030615d91a18a0e697c76261bd70b).
  Shared Chromium coverage verified UTC normalization and custom-field selection.

- [Preserve Linear project IDs in CSV round trips](https://github.com/wekan/caddy-wekan-plugin/commit/bc26bb0aa688ff3bd05ff90119262a742b71757f).
  Shared Chromium coverage verified leading zeros and omission when custom fields are excluded.

- [Verify card custom fields in macOS WebKit](https://github.com/wekan/welite/commit/8a33e8d18d3a0b8fd0d1d728057ba83bcc46ce93).
  Checkbox, currency, date tooltip and layout persistence cases passed in both apps.

- [Verify account and mounted-path workflows in WebKit](https://github.com/wekan/welite/commit/c32d3f89cac8e37b772c659e5fbf6991ec93e9e1).
  Five cases passed in both apps, covering avatar and script URLs, password
  form submission and session revocation after a password change.

- [Verify card checkbox custom fields in Chromium](https://github.com/wekan/welite/commit/b3fc0df3120ec044c1c3f57d8e498eb13910a491).
  Toggling, editing and removing the field passed in Weddy and WeLite.

- [Run the shared card dependency REST suite in Weddy](https://github.com/wekan/welite/commit/add145614182558bc08b611b910a784ecf948b6f).
  Chromium verified dependency CRUD, validation and authentication in both apps.

- [Verify Linear and ClickUp CSV in macOS WebKit](https://github.com/wekan/welite/commit/b798d05f79c878a323610e05d6bf2f92ff52ffa8).
  Both shared browser cases passed against Weddy and WeLite.

- [Preserve Linear creator names in CSV exports](https://github.com/wekan/caddy-wekan-plugin/commit/5ca509f236bcbb61f281fffbc1ecf3dceeac2248).
  Shared Chromium coverage verified that the original creator survives the CSV
  round trip in Weddy and [WeLite](https://github.com/wekan/welite/commit/257acc6b553bd98677eae77719979eac31785290),
  and that the Creator column is blank when people are excluded.

- [Verify Linear project, cycle and estimate round trips](https://github.com/wekan/welite/commit/eb1aecb9eeab994faaf67786ed8bb07eb53256b8).
  Shared Chromium coverage checks numeric estimates and cycle names on unassigned issues.

- [Verify Linear creation and start timestamp round trips](https://github.com/wekan/welite/commit/c670fcce610221ae90385062922efd2b85a717db).
  Shared Chromium coverage checks both timestamps and date selection.

- [Verify Linear completion and cancellation date round trips](https://github.com/wekan/welite/commit/0ee0f406c3136fb44955f6af6837619f72a4e6dd).
  Shared Chromium coverage checks both CSV columns.

- [Verify Linear cycle date recovery in both apps](https://github.com/wekan/welite/commit/8be14975194c67dae6b8bc1eebd4fe09f4ed0e9f).
  Shared Chromium coverage checks separate diagnostics and blank exported dates.

- [Verify OpenProject recovery reporting for untitled version links](https://github.com/wekan/welite/commit/412b6c6976f1f8b02c4b558c4983ef4b1d5df3b4).
  Shared Chromium coverage checks the diagnostic and work-package import.

- [Verify OpenProject import links with trailing slashes](https://github.com/wekan/welite/commit/fd700513414c4d721180d1c6253a73b039f47ea9).
  Shared Chromium coverage checks parent, sprint and version assignments.

- [Verify OpenProject embedded sprint links across work packages](https://github.com/wekan/welite/commit/717117fa2eac50465b46628e945ba9b0a646b7ae).
  Shared Chromium coverage checks the assignment and dates.

- [Verify OpenProject collection and completed sprint import parity](https://github.com/wekan/welite/commit/d83814d84c934e746df9612387c6929181af806b).
  Shared Chromium coverage checks top-level work packages and skipped sprint snapshots.

- [Verify OpenProject story-point round trips](https://github.com/wekan/welite/commit/6c7570dd06d920e2077efce417fb54e6edd4665c).
  Shared Chromium coverage checks positive, zero and missing values.

- [Verify OpenProject relation round trips](https://github.com/wekan/welite/commit/d6fef32bbfe758edf8e716e1fe8c6c00484f572c).
  Shared Chromium coverage checks both relation shapes and blocking direction.

- [Verify OpenProject collection custom-field imports](https://github.com/wekan/welite/commit/1839879b966f12e37a04365090f5bcea2f79fc44).
  Shared Chromium coverage checks numeric and checkbox fields in the collection schema.

- [Verify the OpenProject backlog order round trip](https://github.com/wekan/welite/commit/9443ecd2933c466b176aeaaf6e4e055d70d95de7).
  Shared Chromium coverage checks import and export of work-package positions.

- [Verify OpenProject sprint and version round trips](https://github.com/wekan/welite/commit/4618ba0326cf8c996b933041894ca9553d6ca258).
  Shared Chromium coverage checks planning records and work-package links.

- [Export Jira creator display names in the native issue field](https://github.com/wekan/caddy-wekan-plugin/commit/26505556aae713f8c0da17a3be874acb2fc2c192).
  Shared Chromium coverage verified import, export and field selection.

- [Preserve Jira creator display names on JSON import](https://github.com/wekan/caddy-wekan-plugin/commit/5bce2a4253420cf16581c02be4573b2e468bc511).
  The shared Chromium case verified the Jira creator custom field.

- [Verify Linear import parity for completed and canceled cycles](https://github.com/wekan/welite/commit/fa668eca8daa01402c7b1f5cb44cd66f0bb5380a).
  Shared Chromium coverage checks that issues still import without a sprint assignment.

- [Verify Linear planning round trips in Weddy and WeLite](https://github.com/wekan/welite/commit/ab8edbf2e0b67cfb4a8afc725329a9815733eb51).
  Shared Chromium coverage checks cycle dates, milestone assignments and field selection.

- [Verify Pivotal Tracker iteration round trips in Weddy and WeLite](https://github.com/wekan/welite/commit/9087adc0c2f07ee9df5f585917e70941e61812c9).
  Shared Chromium coverage checks sprint creation, story assignments and dates.

- [Verify OpenProject blocking relations in Weddy and WeLite](https://github.com/wekan/welite/commit/66802fbf58164fde5c81af1646d05e4fbf4b7400).
  Shared Chromium coverage checks direction, deduplication and field selection.

- [Verify OpenProject work-package effort fields](https://github.com/wekan/welite/commit/7c308d41a82126dd2973e9af4d0451d4e96db5d8).
  Shared Chromium coverage checks estimate, progress, story points and spent time.

- [Verify OpenProject custom-field export in Weddy and WeLite](https://github.com/wekan/welite/commit/5fa9f130d9fb5323d37af9884d39e239c9818c69).
  Shared Chromium coverage checks field schema, value types and selection.

- [Verify OpenProject backlog order in Weddy and WeLite](https://github.com/wekan/welite/commit/1f6ba70fbe51a3e9e81e6c27c9015928d906dfa1).
  Shared Chromium coverage checks positions and Scrum field selection.

- [Verify Scrum release array export parity](https://github.com/wekan/welite/commit/e13beb18135ea74d5795f8f0e27e8b9f3a992616).
  Shared Chromium coverage checks Linear, OpenProject and GitLab exports.

- [Verify OpenProject sprint and version export in Weddy and WeLite](https://github.com/wekan/welite/commit/79c44eec430b35e822c1757628bf89608097e673).
  Shared Chromium coverage checks dates, work-package links and field selection.

- [Verify Linear cycle and milestone export in Weddy and WeLite](https://github.com/wekan/welite/commit/a889e547d698bbff76fb0f0f77a698918993a165).
  Shared Chromium coverage checks cycle dates, milestone references and field selection.

- [Verify Pivotal Tracker iteration export in Weddy and WeLite](https://github.com/wekan/welite/commit/ec7727e0abcd2f1dd4d70efc40a8ddf6290ce463).
  Shared Chromium coverage checks iteration numbers, dates and field selection.

- [Preserve additional selected fields in Kanboard exports](https://github.com/wekan/caddy-wekan-plugin/commit/df9bf7aeddc0977fcccb56aecc4d565d0465d0dd).
  Keep extra fields in task descriptions and retain native reference, score
  and time estimate. The shared Chromium test verified field selection.

- [Preserve Zenkit multi-select values as arrays](https://github.com/wekan/caddy-wekan-plugin/commit/2a8ade8cdaf29775576b7a8be4c1d619b0486db3).
  The shared Chromium test verified that commas in option names survive export.

- [Preserve additional selected fields in TickTick CSV exports](https://github.com/wekan/caddy-wekan-plugin/commit/1df560efeef59f52ffbb893989fd8808d55b6875).
  Keep extra fields in task content and retain native folder and priority.
  The shared Chromium test verified custom-field selection.

- [Preserve selected custom fields in MeisterTask CSV exports](https://github.com/wekan/caddy-wekan-plugin/commit/faa3b6e4308a3ba6ed4f69c3fc1a007ef8fa8ac8).
  The shared Chromium test verified independent selection of custom fields
  and descriptions in the notes column.

- [Preserve selected custom fields in Todoist CSV exports](https://github.com/wekan/caddy-wekan-plugin/commit/a2806aa12ce73179f158de608877cf1a73eb313a).
  The shared Chromium test verified independent selection of custom fields
  and descriptions and quoting of multiline CSV cells.

- [Preserve selected custom fields in Nextcloud Deck exports](https://github.com/wekan/caddy-wekan-plugin/commit/5c9e56aeb3b654cd8d8e9768c1b72b0b1aaf2118).
  The shared Chromium test verified independent selection of custom fields
  and card descriptions.

- [Map selected Priority fields to todo.txt priority](https://github.com/wekan/caddy-wekan-plugin/commit/39395f8609595cfbea10586862a22a17ee74e202).
  The shared Chromium test verified active and completed priority syntax
  and fallback to priority labels.

- [Preserve selected custom fields in Kanri exports](https://github.com/wekan/caddy-wekan-plugin/commit/92580f98564c7b298e46b140d9c9fdfbe8955591).
  The shared Chromium test verified independent selection of custom fields
  and card descriptions.

- [Preserve selected custom fields in Nullboard exports](https://github.com/wekan/caddy-wekan-plugin/commit/a12d41383bb0877b47e3610134621c422fcec01d).
  The shared Chromium test verified independent selection of custom fields
  and descriptions in note text.

- [Preserve selected custom fields in Markdown exports](https://github.com/wekan/caddy-wekan-plugin/commit/b46fae5701ccef14cb644b4ae5f4b278dffc080f).
  Shared Chromium coverage verified independent field selection and escaping
  of checklist syntax in multiline values.

- [Preserve selected custom fields in Leo card bodies](https://github.com/wekan/caddy-wekan-plugin/commit/7c58cb257bf620444f6b8f943942e61922fd37e0).
  Shared Chromium coverage verified field selection and XML escaping for Leo and OPML.

- [Preserve selected custom fields in OPML notes](https://github.com/wekan/caddy-wekan-plugin/commit/5e350e692b0e9ed43a269fc950d9c964ec072b7f).
  The shared Chromium test verified inclusion, omission and XML escaping.

- [Export selected custom fields to Taskwarrior](https://github.com/wekan/caddy-wekan-plugin/commit/79662144a093b834220d6cb22ac9fc4d4842d523).
  Map Priority and Project to Taskwarrior attributes and preserve extra values
  in the WeKan description. The shared Chromium case verified field selection.

- [Preserve selected custom fields in Vikunja exports](https://github.com/wekan/caddy-wekan-plugin/commit/2e5cae96330e5c5fa360ce910e0809a8a82e475e).
  Keep extra fields in task descriptions and retain native completion, priority
  and progress. The shared Chromium case verified field selection.

- [Preserve selected fields in Super Productivity exports](https://github.com/wekan/caddy-wekan-plugin/commit/888dcfe5327f8c3d3a58a083d13660e240235c07).
  Keep additional custom values in notes and preserve native priority and
  estimate fields. The shared Chromium case verified field selection.

- [Preserve selected custom fields in Tasks.org exports](https://github.com/wekan/caddy-wekan-plugin/commit/b69f58f08d9a06394bd9ab8e4eeb5f92d41f432b).
  Keep other selected values in task notes while retaining native priority
  and estimate fields. The shared Chromium test verified field selection.

- All six selected-column CSV and TSV export cases passed in macOS WebKit
  on Weddy and WeLite. They cover default columns, board access and the
  export menu's column checkboxes.

- macOS WebKit verified board exports without archived items and the
  export popup's JSON option on Weddy and WeLite.

- [Record six started card section ports](https://github.com/wekan/caddy-wekan-plugin/commit/7bd4e0d88b34b59ce876337d5b2891aec03ed918)
  in the template inventory, covering custom fields, dates, description,
  checklists, labels and subtasks.

- Add the upstream default-avatar route case to Weddy's browser manifest.
  The HTTP check passed with a configured HTTPS default avatar.

- All 13 external-export cases passed in macOS WebKit on Weddy and WeLite,
  covering Kanboard and Asana comments and checklists, CSV field selection,
  and Azure DevOps Boards and Microsoft Lists downloads from the board menu.

- [Show class of service, MoSCoW priority and WSJF on minicards](https://github.com/wekan/caddy-wekan-plugin/commit/74666a8ec4d2a54d7ce1fc356f05e641083c522b).
  Chromium and macOS WebKit verified the badges on regular and readable linked cards.

- [Render the Blocked minicard badge](https://github.com/wekan/caddy-wekan-plugin/commit/8c7d1194d4d6616bbdb95bce65eef447ba781fc4)
  when enabled in Card Settings. Shared Chromium coverage verifies regular
  cards, readable linked cards, hidden sources, and clearing the status.

- Five shared linked String Template cases passed in macOS WebKit on Weddy
  and WeLite. They verify source context in both card views, cross-board
  refresh of titles, formats and values, unresolved placement tokens, and
  clearing source context after access is revoked.

- [Bundle the pinned WeKan Office viewer](https://github.com/wekan/weddy/commit/c537397fac1717adc7afde0ac61d40cf381c8b13)
  and license notices in both release source archives so every build group
  embeds the same DOCX, XLSX and PPTX parsers. The browser runner detects
  the bundled viewer and runs the three preview cases automatically.

- [Open staged Office previews in the attachment overlay](https://github.com/wekan/caddy-wekan-plugin/commit/58b575586312c50f203cdac6d73d2e7b9b8026e1).
  [Chromium verification](https://github.com/wekan/weddy/commit/b0ad14891c9fa59cc13421a2726e516b62c5ac9f) and macOS WebKit confirmed that uploaded DOCX, XLSX and PPTX files render
  fixture text and that closing the overlay removes the preview.

- Stage the local Office viewer distribution and license notices into either
  prototype’s static tree for integration tests. The staged browser adapter
  keeps WeKan’s resource limits and resolves modules by relative paths.

- Verified that the Go static serving path returns JavaScript module and
  WebAssembly MIME types and preserves asset bytes.

- [Revalidate authorized thumbnails](https://github.com/wekan/caddy-wekan-plugin/commit/582017d16655fd2cb8631c98d19f3100a475d14d)
  with weak, list and wildcard ETags. HTTP tests verify private cache headers
  and bodyless 304 responses.

- [Keep Problems pagination offsets 64-bit](https://github.com/wekan/caddy-wekan-plugin/commit/0221b09390c3459d3c3756474708f83117eaeded).
  This fixes an integer overflow during 32-bit compilation. The full local
  ARMv7 release build passed, including validation of its compressed archive.
  [REST coverage](https://github.com/wekan/caddy-wekan-plugin/commit/d5f685d7ee7fdbb0470fed4923b72ecea8517e94)
  verifies 64-bit offsets, the upper limit, and fallback for invalid input.

- [Encode browser thumbnails as WebP](https://github.com/wekan/caddy-wekan-plugin/commit/e7dce73a30b788652deea86ab9b7fd4d5f0905a2).
  Build with the pure-Go encoder and retain PNG or JPEG output for inline
  Excel previews. Local HTTP tests verify thumbnail size and alpha. The full
  upstream thumbnail spec passed in macOS WebKit on the ARM64 release build.
  The local release matrix packaged 18 targets, and ARMv7 packaged after
  the pagination fix. NetBSD ARM64 remains blocked by SQLite dependencies.

- [Preview generic PNG, JPEG, BMP and ICO uploads](https://github.com/wekan/caddy-wekan-plugin/commit/aca0381b392e99613ebd98bbfba2c25aa6e7c68d).
  HTTP tests verify thumbnails for each format with `application/octet-stream` uploads.
  [Board and card Excel tests](https://github.com/wekan/caddy-wekan-plugin/commit/0dcbdce037636cb5338be9f8600720c826e18d43)
  verify embedded previews for all four formats and skip a truncated PNG.

- [Preview generic WebP uploads](https://github.com/wekan/caddy-wekan-plugin/commit/9f9f28ee8b10de2818a34338a1a33c7f89a72f14).
  HTTP tests verify that a valid .webp upload sent as `application/octet-stream`
  gets a thumbnail and that a truncated file remains downloadable byte for byte.
  [Board and card Excel tests](https://github.com/wekan/caddy-wekan-plugin/commit/d8de016de0fa2d38504945c1b802860d26525716)
  verify that valid uploads get embedded previews and truncated uploads are skipped.

- [Preview generic GIF and TIFF uploads](https://github.com/wekan/caddy-wekan-plugin/commit/a4d46db341a29f253e8f546eb357b0869d215b24).
  HTTP tests verify opaque GIF and transparent TIFF thumbnails when the
  upload uses `application/octet-stream`.
  [Board and card Excel exports](https://github.com/wekan/caddy-wekan-plugin/commit/bb1dc947a2f95cb7de5a950196fcf754bcb6c2c5)
  decode previews inferred from filenames and skip malformed GIF and TIFF files.

- [Preview Windows cursor attachments](https://github.com/wekan/caddy-wekan-plugin/commit/f0343347c236cfcbe95f0758413d662e32a2ebd8).
  Match WeLite by rendering generic .cur uploads. Tests cover PNG-backed
  thumbnails and bitmap-backed previews in board and card Excel exports.
  [Validate cursor directories](https://github.com/wekan/caddy-wekan-plugin/commit/7f1bb4039df21c4918df556bf156e87414a7680c).
  HTTP tests confirm that truncated and mislabeled cursor previews fall
  back to byte-for-byte original downloads.
  [Excel tests](https://github.com/wekan/caddy-wekan-plugin/commit/d94d1467c7fdd03f50065f953ca79c70c340de6b)
  verify exact cursor colors and transparency and skip both malformed cases.

- [Preview generic uploads of legacy raster images](https://github.com/wekan/caddy-wekan-plugin/commit/3d410eb480af06f8f2ce6c344983c8d1c518fef3).
  Match WeLite by generating thumbnails for valid TGA, PCX, WBMP, QOI, PAM
  and Netpbm attachments uploaded as `application/octet-stream`.
  [Board and card Excel export tests](https://github.com/wekan/caddy-wekan-plugin/commit/8b2c0a43e6a98c186e43d7e45a00a3cfa572d25a)
  verify embedded previews and skip malformed images.

- [Hide unsupported calendar choices in Member Settings](https://github.com/wekan/caddy-wekan-plugin/commit/4d70a17bdf67f0d07ccc6f1ea257759a0a6c3439)
  while preserving the saved selection. All 33 shared calendar cases passed
  in macOS WebKit on a fresh Weddy build, including the six localized Hijri
  settings cases that also passed in Chromium.

- The [shared RTL calendar test](https://github.com/wekan/wekan/commit/e56248136b)
  passed in macOS WebKit. It checks the bottom-left resize grip and drags
  the popup inward to verify physical pointer movement.

- Six shared macOS WebKit cases passed for global search. They cover localized
  description and exact card-number matching, combined board, list and
  swimlane filters, keeping the query after a card move, and help examples
  in Latin, Corsican and Southern Sotho.

- macOS WebKit passed seven upstream profile and language cases. The tests
  cover saving a first email address, permitted username changes, language
  preference, flags in both reading directions, and Venda and Central Atlas
  Tamazight board labels.

- [Generate XBM attachment thumbnails](https://github.com/wekan/caddy-wekan-plugin/commit/955533658e3083de158bb6391d528dceeaa57939).
  Handle both byte and short bitmap arrays, including generic .xbm uploads.
  Decoder tests verify pixel order and reject malformed bitmap arrays.
  Complete trailing comments are accepted. Unfinished comments and extra
  tokens after the bitmap array are rejected.
  HTTP tests verify thumbnails and embedded previews in board and card Excel exports.

- [Generate Sun raster attachment thumbnails](https://github.com/wekan/caddy-wekan-plugin/commit/539426840544ff714412904c2349774c83270013).
  Support true-color, indexed and byte-encoded images with the same filename
  and MIME aliases as WeLite.
  HTTP tests verify previews, fallback for a malformed image, and unchanged
  original downloads. Board and card Excel exports include valid previews.
  Decoder tests verify monochrome bit order and literal grayscale bytes
  encoded with the Sun raster escape marker.

- [Verify minicard description badge visibility](https://github.com/wekan/welite/commit/8227526fbc5199521f69c8b19a8e44dec46f4e05).
  Shared Chromium coverage checks the badge and text settings, an empty
  description, and a whitespace-only description.

- [Verify larger unbounded String Template groups](https://github.com/wekan/welite/commit/435c781ea3a549d0b1b165e75fcafb9af081e243).
  Chromium checks greedy and lazy captures past the previous WeLite expansion
  limit on minicards and in card details in both prototypes.

- Three shared String Template regex cases passed in macOS WebKit on Weddy
  and WeLite. They cover captures in long finite lazy ranges, long exact
  counts, and nested exact groups on minicards and in card details.

- [Verify numbered captures in nested exact String Template groups](https://github.com/wekan/welite/commit/7621d06d1e036826fa666d6d2c265f139e425356).
  Chromium checks both captures in minicards and card details on both prototypes.

- [Verify long exact counts inside repeated String Template groups](https://github.com/wekan/welite/commit/584aa992f3a138611df67f555a43324f9e57fd67).
  Chromium checks the last iteration capture on the minicard and in card
  details in both prototypes.

- [Verify long finite lazy String Template repeats](https://github.com/wekan/welite/commit/3eae2036bc16e6612624eb0803e80302e35b6726).
  Chromium checks the iteration and suffix captures on the minicard and
  in card details on both prototypes.

- All 15 shared History cases for card and container fields, dependencies,
  voting, and planning poker passed in macOS WebKit on Weddy and WeLite.

- [Verify password changes revoke every session](https://github.com/wekan/caddy-wekan-plugin/commit/79f8a7dcf49fb1aeeab0640b4431b54deacac644).
  The upstream two-browser test passed on macOS Chromium and WebKit. It
  verifies both sessions end and only the new password can sign in.

- [Show voting and planning poker transitions in History](https://github.com/wekan/caddy-wekan-plugin/commit/5b43a99c37f55fed1a0438b6902bd7c63ce46c36).
  Chromium verifies previous and new questions and estimates in both apps.

- [Show cleared card descriptions in History](https://github.com/wekan/caddy-wekan-plugin/commit/6342716a3333aea10ffcf261c90879f597a72889).
  Chromium checks both the transition to an empty description and restoring
  a cleared value in Weddy and WeLite.

- [Show dependency transitions in card History](https://github.com/wekan/caddy-wekan-plugin/commit/d16f9ca27942ca5f922eb7dc9ee4ddebc81bf869).
  Chromium checks both relationship states after REST additions, edits and
  removals in Weddy and WeLite.

- [Manage Scrum meeting features in Admin Panel](https://github.com/wekan/caddy-wekan-plugin/commit/f2ce2fcfe9e700d59d38154891917ededd124a28).
  Site admins can turn the standup timer and retrospective action on or off
  under Settings / Features.
  All five shared Scrum meeting cases passed in macOS WebKit on Weddy and
  WeLite, including the board and instance settings.

- [Configure Scrum meeting helpers per board](https://github.com/wekan/caddy-wekan-plugin/commit/40d1d3d47906bf26d7dc647286eb193bf0d3daac).
  Board admins can switch the standup timer and retrospective action on or off
  and set the timer to 1–15 minutes per person.

- [Create private Scrum retrospective boards](https://github.com/wekan/caddy-wekan-plugin/commit/c1028b155c718bc08052719bddebcd03c625d28d).
  The action creates four localized lists. Both meeting actions use current
  board and instance settings. All three upstream Chromium meeting cases pass.

- [Add a daily standup timer to the board menu](https://github.com/wekan/caddy-wekan-plugin/commit/410409476cfacbe99bdc4b2c3b727b905c23fea9).
  Active members take turns with a timebox. Chromium runs the upstream timer
  test against Weddy and WeLite.

- [Show label transitions in card History](https://github.com/wekan/welite/commit/1843b210baccd9b16806d7e605fbb41cd464878d).
  WebKit checks the label name when adding and clearing it.

- [Show assignment transitions in card History](https://github.com/wekan/welite/commit/d4752114668de16e6daf9297209dd969327c6014).
  WebKit checks the displayed name when adding and clearing an assignee.

- [Show comment edit transitions in History](https://github.com/wekan/welite/commit/4b78df760b23fa49b33bf8fa035cbd3406aabc15).
  WebKit checks both values after card and REST edits and verifies replay.

- [Show both lists in card move History](https://github.com/wekan/welite/commit/9006323414ce97c884eaba517fc1166db9f57f1c).
  WebKit checks the source, destination and reason for a same-board move.

- [Show card date transitions in History](https://github.com/wekan/welite/commit/877fdee30b5cdf3c69d6ba16c6a3f892eaa84100).
  WebKit checks the summary when each of the four dates is set, changed or cleared.

- [Show spent-time transitions in History](https://github.com/wekan/welite/commit/15f62676cebb557d352f0af505c9193860d92b53).
  WebKit checks a fractional value corrected to zero, plus undo and redo.

- [Show Yes and No transitions in History](https://github.com/wekan/welite/commit/08471966676245f02d1497b81bb8a4d2ac21cd09).
  WebKit checks checklist completion and visibility summaries and restoration.

- [Show WIP limit transitions in History](https://github.com/wekan/welite/commit/b54100969e01fe5220b7ef85f3f25c1cfd3db47b).
  WebKit checks the previous and new count, enabled setting, and soft limit.

- [Show color transitions in History](https://github.com/wekan/welite/commit/e372dd6b6e2428a2355bf6fc4e86799ac8b0e01e).
  WebKit checks setting, clearing and restoring colors in both apps.

- [Show card description transitions in History](https://github.com/wekan/welite/commit/6e9c293c100528e1f1bf18915195d338423cdd69).
  WebKit checks both descriptions after REST edits and verifies restoration.

- [Show card rename transitions in History](https://github.com/wekan/welite/commit/24149349a0b17f22c7a9d6bb88a7640483fedba9).
  WebKit checks both titles after REST edits and verifies restoration.

- [Show list and swimlane rename transitions in History](https://github.com/wekan/welite/commit/74b91ae05fff2f16de8f0c90be975dfd4dd48b77).
  WebKit checks both titles after REST edits and verifies restoration.

- [Show both checklist titles in rename History](https://github.com/wekan/welite/commit/9513b77a015c34e3932bad44e17ab66dafc1c2c4).
  WebKit checks checklist and item title transitions after card and REST edits.

- [Show both filenames in attachment rename History](https://github.com/wekan/welite/commit/05eb720b58fdd5b48c8dde92a83f026495be34ac).
  WebKit checks the previous and new filenames in both apps.

- [Show attachment lifecycle state in History](https://github.com/wekan/welite/commit/cddf1b7248236e8b19c8f108500a66e4638fadc2).
  WebKit checks that both removal and restore rows display the filename
  and the correct status.

- [Support undo for older attachment restore records](https://github.com/wekan/caddy-wekan-plugin/commit/b4b419a12cea3a8cb01e1364326976f56bf1d949).
  Go integration coverage verifies undo and redo against a signed record
  that omits its prior deletion state.

- [Verify undo and redo of attachment restorations](https://github.com/wekan/welite/commit/212884ed461d7d33c8ddf3956061504bad5ab255).
  WebKit checks that undo hides the attachment and redo restores the exact
  original bytes in Weddy and WeLite.

- [Verify keyboard focus in the Board View popup](https://github.com/wekan/welite/commit/67fa00356e087369ff14ae144e241bd54d9e16b1).
  WebKit checks that the first option receives unobscured focus and Escape
  restores focus to the opener.

- [Verify default board keyboard focus](https://github.com/wekan/welite/commit/86ea3c764ca1659589850e2180e29702efb70a36).
  WebKit checks that the centers of the focused board controls are unobscured
  while tabbing through the page.

- [Verify accessibility of the default board and opened card](https://github.com/wekan/welite/commit/5d03a61aa7ea46cf4a361123b1ebf227e0324ebf).
  The shared WebKit test runs axe and checks that Enter and Space toggle
  the Activities section.

- [Verify accessible board header controls](https://github.com/wekan/welite/commit/fa36ca8e514f03dc5d4d69800702d95cad5cb64b).
  The shared WebKit axe scan checks the signed-in banner, default header
  contrast, and header control targets.

- [Verify accessibility of the shared sign-in and registration forms](https://github.com/wekan/welite/commit/dabf258f911f491d9bae64b9e16065d893d1683e).
  WebKit checks that each form loads before running the axe scan.

- [Verify Haitian checklist rule labels in both apps](https://github.com/wekan/welite/commit/ef0d2098331bdee0ed0e24c66be6d715431fa3cd).
  WebKit checks the labels for unchecking one or all items and selecting
  the bulk uncheck action.

- [Verify attachment byte ranges in both apps](https://github.com/wekan/welite/commit/ff29b331b551218c0cb3569c59da7ef828b8d250).
  WebKit uploads a card attachment through the UI and verifies bounded and
  suffix ranges, unsatisfiable ranges, and stale If-Range fallback.

- [Save Calendar view choices per board](https://github.com/wekan/welite/commit/0d7b934e48708d2dceebfb6931c218093a9d5af8).
  WebKit checks Calendar and Swimlanes menu selections, reopening the board,
  isolation from a second board, and refusal of an unknown view.

- [Verify Time report width in both apps](https://github.com/wekan/welite/commit/ac222e6982a8710ed9a5a8ba74b8c4e50fd93663).
  WebKit checks that the Time report fills the board content area at 1440 px
  and 375 px.

- [Verify sign-in and All Boards in both apps](https://github.com/wekan/welite/commit/2e07b94eaad23695d24f31a97dc60f064573fb4e).
  WebKit checks username and email sign-in, logout, wrong passwords,
  board creation and private board visibility.

- [Verify integration webhook settings in both apps](https://github.com/wekan/welite/commit/2f928cf5c499196b28a79845213101e867c36765).
  WebKit checks partial updates, channel reset, and rejection of an email
  channel on a webhook integration.

- [Verify site notification defaults in both apps](https://github.com/wekan/welite/commit/4e0daec74c550b4f5365a66d9239e28b933ef7c6).
  WebKit checks that site admins can patch and reset a delivery channel
  and that ordinary members cannot change site defaults.

- [Verify board notification method updates](https://github.com/wekan/welite/commit/496e85348e771b03462b879687c32baa70c75894).
  WebKit checks partial webhook preference updates and channel resets in both apps.

- [Verify board notification settings in both apps](https://github.com/wekan/welite/commit/920a3697d45c2699a1950a69d865f48ee9d27402).
  WebKit checks saved webhook text, payload fields, grouping, and email grouping.

- [Verify member notification method updates](https://github.com/wekan/welite/commit/687ba738b2b21c29f15137ae76d68d44cd07feee).
  WebKit checks partial updates, clearing individual fields, and resetting
  a channel in both apps.

- [Verify member notification settings in both apps](https://github.com/wekan/welite/commit/788a2afd1fc2a219511723046fb624fb4fe9d583).
  WebKit checks email schedules, inherited defaults, and the member's
  webhook identity preference.

- [Verify the REST card lifecycle in both apps](https://github.com/wekan/welite/commit/5fee41c372fa80df8523751e8abd1d9a6b3805ea).
  The shared fixture checks login, board and card reads, card creation,
  editing and deletion, and access checks.

- [Verify Rules editing and workflows in both apps](https://github.com/wekan/welite/commit/bc7ee8663a79c986fb4bd72e66210e8718fecd44).
  WebKit checks editing triggers and actions in place and creating or
  editing rules by dragging workflow palette chips.

- [Verify Rules imports in both apps](https://github.com/wekan/welite/commit/3d08d1ce788eceed5fe948eb6c6b333c84ec0857).
  WebKit checks CSV round trips, Trello Butler, n8n, and Node-RED, including
  unmapped steps and invalid input.

- [Verify card drags and live updates in both apps](https://github.com/wekan/welite/commit/83a48c67dc054734df1db69b64d86917c25ef695).
  WebKit checks single and multi-card moves, drops outside lists, and
  cards appearing in another tab without a manual refresh.

- [Verify list deletion batches during undo and redo](https://github.com/wekan/weddy/commit/66d38bd8dc95274402020469d53f5d5a972a742b).
  WebKit checks that both apps restore the list's own deleted cards and
  preserve deletion markers on cards from an earlier batch.

- [Verify list deletion redo and repeated undo](https://github.com/wekan/weddy/commit/d85a601b55531a66b39ca7033f5d4183abe41e0e).
  WebKit checks both apps record each replay in History and still target
  the original deletion on the next undo.

- [Verify list deletion undo in both apps](https://github.com/wekan/welite/commit/a721126a69a4e78cfe7ea1b2feab8dd06e8d5e88).
  WebKit verifies the restored list and its History entry, and checks
  that Ctrl+Z in a text field does not undo the board change.

- [Verify scoped import popup dismissal](https://github.com/wekan/welite/commit/3f2717174c8f7b7175b86f3fb9ea358c7fb5cc8f).
  The shared WebKit fixture closes the card import popup without adding
  a card, then reopens it and completes the import.

- [Verify scoped import field selection in both apps](https://github.com/wekan/welite/commit/77d53dcf0cc0dba0b81f1a5d47765a3becae6608).
  WebKit checks that deselecting Comments keeps source comments out of
  JSON and ZIP card imports.

- [Verify scoped card imports in both apps](https://github.com/wekan/welite/commit/68bd89204e386b12c8b1f44161844041c8a61fba).
  WebKit checks that JSON and ZIP imports place the new card directly
  below the selected card in its list and swimlane.

- [Verify scoped swimlane imports in both apps](https://github.com/wekan/welite/commit/4b49c1edd673267a5422307cc9059409b40aee39).
  WebKit checks JSON and ZIP import placement and the imported cards.

- [Verify scoped ZIP import from the list menu](https://github.com/wekan/welite/commit/4bfc261da4abc4614429f3b392527ec92b210424).
  WebKit checks that both apps import the list and its cards immediately
  after the selected list.

- [Verify scoped JSON list import in both apps](https://github.com/wekan/welite/commit/5f2563f4f85c4a717502ecc7c3b8ee26362ce29e).
  The full shared WebKit spec verifies the imported list's position, card
  contents, and rejection of malformed JSON.

- [Verify scoped list and swimlane exports in both apps](https://github.com/wekan/welite/commit/c1e6c1d17a30ccbab70a98defdb8f53920dd3163).
  WebKit checks the selected scope, list field selection, and list export
  links for JSON, Excel, and PDF. Weddy's list import test also passes.

- [Verify String Template edits on legacy cards](https://github.com/wekan/welite/commit/823b0b55e21078912f2a8b29569ee6c558da5db9).
  The shared WebKit fixture saves a BSON array when the editor replaces a
  value previously stored as a JSON string.

- [Verify shared card custom-field editors](https://github.com/wekan/welite/commit/d2e10b492b7c8c7003653a22370540cc597833ab).
  WebKit checks field creation, adding a field to the card, and saving text,
  dropdown, multi-select, and String Template values.

- [Verify shared checklist menu workflows](https://github.com/wekan/welite/commit/b37bc52a41e53441c9d58979806e71140cccc5f7).
  The full WebKit fixture covers scoped JSON, Excel and PDF exports, checklist
  and item editing, checklist moves and copies, item assignment, and deadlines.

- [Verify live Scrum metadata refreshes](https://github.com/wekan/welite/commit/b04f62b744eed57b2cfa871f8973aed4d825478d).
  WebKit checks that the editor stays open or closed while cards created
  through the REST API appear on the board.

- [Verify manual list width](https://github.com/wekan/weddy/commit/afbab26eb1e47aafa2e662defa9af93ac67cd465).
  WebKit checks that Set width saves the selected list's width after reload
  without changing another list's width.

- [Verify personal automatic list width](https://github.com/wekan/weddy/commit/c2152f078fb4ce96bd8b0b620173b19b2d177837).
  The shared WebKit fixture verifies that the preference survives reload,
  leaves the board setting unchanged, and stays isolated from another member.

- [Verify automatic list width in Weddy and WeLite](https://github.com/wekan/welite/commit/a65673b433ebd2de27b12eab486d4327111b9936).
  The shared WebKit fixture turns automatic width on and off from Set width,
  checks resize handles, and verifies that read-only members cannot toggle it.

- [Render Time view card titles with the Markdown viewer](https://github.com/wekan/caddy-wekan-plugin/commit/558b6adbcce6de78ac25533ca75f95052d6d2fa2).
  All four upstream tests pass in WebKit on Weddy and WeLite, covering
  headings, emoji, plain-text display, and link settings.

- The [shared attachment gallery fixture](https://github.com/wekan/welite/commit/0b1e9f1dd4cb4a90e20dd37228018ccb2f392d53)
  verifies PNG upload, opening the image from its tile, and closing the viewer
  in WebKit on both Weddy and WeLite.

- The [Multi Board Calendar browser fixture](https://github.com/wekan/welite/commit/cc37ff7c30a77049424b94e906e3ffc39ce8b31a) now runs in both spec manifests.
  WebKit verifies that both apps show dated cards from member boards,
  exclude an unrelated board's cards, and prevent dragging events.

- [Record the Calendar Mode Pug template](https://github.com/wekan/caddy-wekan-plugin/commit/9429b689caacf80aacca99cfc2e7075cc34e87c5).
  The board template renders the Calendar Mode grid and navigation.
  Both Weddy and WeLite register the upstream Calendar Mode browser spec.

- The WeLite WebKit fixture verifies that a Table move retains search and
  sorting and displays the card under the destination swimlane heading.

- The WeLite WebKit fixture verifies Table page counts and that an
  out-of-range page link still displays the last page.

- The WeLite WebKit fixture verifies that Table move options follow the
  selected swimlane.

- The WeLite WebKit fixture verifies that moving a card from Table view
  saves the destination list and swimlane and returns to the table.

- The WeLite WebKit fixture verifies that adding a card from Table view
  saves the chosen list and swimlane and returns to the table.

- The WeLite WebKit fixture verifies that closing a card returns to the
  same filtered and grouped Table view.

- The WeLite WebKit fixture checks that opening a card preserves Table
  search, sort direction, page, and swimlane grouping.

- The WeLite WebKit fixture verifies that Table swimlane grouping remembers
  both enabled and disabled states when the board is reopened.

- The WeLite WebKit fixture verifies Table member, assignee, and label
  cells, and finds the tagged card by searching for its label.

- The WeLite WebKit fixture checks persistent Table title wrapping and
  swimlane grouping with search results.

- The WeLite WebKit fixture verifies Table view search, title sorting,
  and paging through a board with more than 25 cards.

- The WeLite WebKit fixture verifies that Table navigation displays the
  board’s cards and supplies card links that preserve the Table view.

- The WeLite WebKit fixture verifies Board View ordering using Calendar
  and Swimlanes, including persisted order in the navigation menu.

- The synced subtask landing-list fixture checks the returned card ID against
  the saved subtask. It passed against WeLite in macOS WebKit.

- The WeLite WebKit fixture verifies that an invalid Excel mapping on the
  second sheet leaves both boards uncreated and allows a corrected retry.

- The WeLite CSV import test checks that changing the assignee column
  clears the previous people mapping and allows a fresh preview.

- The WeLite WebKit fixture verifies that “Make them all me” assigns
  Excel card owners and assignees to the signed-in user across two sheets.

- The WeLite WebKit fixture verifies that repeated Excel participants
  retain their display name on disabled accounts with distinct usernames.

- The WeLite WebKit fixture verifies that Excel people mapping applies
  to both sheets when the same names occur in different column roles.

- The WeLite WebKit fixture verifies CSV people mapping through the column
  import form and checks the saved owner and assignee.

- The WeLite WebKit fixture verifies Focalboard people previews and saved
  card creators, assignees, and comment authors.

- The WeLite WebKit fixture verifies anonymized Rules JSON and CSV
  downloads and checks consistent aliases across rule fields.

- The WeLite WebKit fixture verifies that the swimlane menu downloads
  anonymized JSON scoped to one swimlane.

- The browser fixture used by WeLite verifies the signed-in Rules-page
  Wrike workflow download in WebKit.

- Native board exports preserve Scrum metadata and anonymize its prose
  when requested. The shared case passed in macOS WebKit on Weddy and
  WeLite. [Go plugin commit](https://github.com/wekan/caddy-wekan-plugin/commit/db8f821fb8e6999a7f8f14e04b813256e2482cae).

- The native export HTTP test verifies anonymized Scrum planning prose and
  retention of the product owner ID. [Go plugin test](https://github.com/wekan/caddy-wekan-plugin/commit/6a6092a8661cdde623cf73d565e9876157c66a38).

- Native Scrum transfer JSON rewrites mentions in planning prose when
  user anonymization is enabled. Focused Go tests verify that Scrum IDs
  and references are preserved. [Go plugin commit](https://github.com/wekan/caddy-wekan-plugin/commit/ddb0d4f8e993232586c9d434adf1a64ef8a61e75).

- The Scrum team and working-day settings case passed three times on both
  apps in macOS WebKit, covering validation, undo and redo, and member access.

- Board administrators can save a Definition of Ready and team members can
  read it in Scrum views. The shared case passed in macOS WebKit on both
  apps. [Go plugin commit](https://github.com/wekan/caddy-wekan-plugin/commit/cbd7a8733ce2099592f0c8691283c8500b2a4ae9).

- Shared String Template browser coverage includes greedy and lazy unbounded
  repeats of consuming variable-width groups, and finite ranges over the
  supported nullable groups. WeLite’s checked normal and portable fixtures
  passed again with the current source.

- The shared checkbox activity case passed on Weddy and WeLite in macOS
  WebKit. It checks that an explicit false is recorded once and removing a
  valued field records an unset. [WeLite fix and shared registration](https://github.com/wekan/welite/commit/bc91c4c2).

- The remaining 140 localized History cases passed on Weddy and WeLite
  in macOS WebKit. Both manifests now include every locale in the spec.

- Swedish and German History cases passed in macOS WebKit on both apps,
  covering time corrections, move reasons, retained activity, and report authors.

- Card and board sidebar activity show added and removed labels using
  the card badge palette. All four shared activity viewer cases passed in
  macOS WebKit. [Go plugin commit](https://github.com/wekan/caddy-wekan-plugin/commit/4112b28ec18f3d443125a2dead5df7c092a79319).

- The shared Card Settings test verifies the exact section order with
  every field enabled and active vote and poker sections. All 11 section
  order cases passed in macOS WebKit on both apps, including the inline
  menu with the other sections folded.

- The import-switch browser test verifies the Admin Panel / Settings /
  Security header and import enforcement in macOS WebKit on both apps.

- Password length, Security Report, and Recovery show their Admin Panel /
  Problems paths in the header. All three browser cases passed in macOS
  WebKit on both apps, including HTTP 404 responses without those headers
  for signed-in non-administrators.

- The shared date settings browser test verifies global, board, and
  member overrides in macOS WebKit on both apps. It also verifies the
  Admin Panel / Settings / Appearance header. The card closes before
  opening the board sidebar and reopens for the final date heading check.

- Render configured sign-in and board-header logos. The shared macOS
  WebKit test verifies that custom raster logos appear without requesting
  the stock assets. The configured sign-in logo remains visible after a
  failed login. The same test verifies that saving Hide Logo hides and
  restores the header image without changing its configured URL.

- Linked String Template tests verify that board and card-detail HTML
  omit private placement names and IDs while leaving the source tokens
  unresolved after refresh. The case passed in macOS WebKit on both apps.

- Wrike workbooks export blocking relationships as finish-to-start
  dependencies using the workbook task keys. The shared macOS WebKit test
  verifies deduplication and field selection in single-board and ZIP exports.
  A shared browser round trip verifies that the selected link reconnects the
  imported cards in the correct direction.

- Shared macOS WebKit coverage verifies dates and people field selection
  in Planner, Wrike, Teamwork.com, Businessmap, and monday.com workbooks.
  It also checks descriptions in all five formats and labels in Planner,
  Teamwork.com, Businessmap, and monday.com. Planner checklist items and
  completion counts, and Businessmap comments, are included only when
  selected. All checks cover individual exports and All Boards ZIPs.

- The Trello import page offers current-user, placeholder, and existing
  account mapping choices. JSON and ZIP browser cases passed in macOS
  WebKit on both apps, including the existing explicit-mapping cases.

- The Trello JSON import API honors current-user and placeholder people
  modes, including when a source username matches an existing account.
  The shared API case passed on Weddy and WeLite.

- Kanboard imports map named owners and numeric-only owner IDs to existing
  accounts and preserve unmapped comment authors as disabled placeholders. The shared macOS
  WebKit case passed on Weddy and WeLite.

- Zenkit flat and API JSON imports map assignees to existing accounts or
  preserve them as disabled placeholders. Both cases passed in macOS
  WebKit on Weddy and WeLite.

- Pivotal Tracker, Redmine, and Quire CSV imports map owners and assignees
  to existing accounts or preserve them as disabled placeholders. All
  three cases passed in macOS WebKit on Weddy and WeLite.

- Notion CSV and ZIP uploads map assignees to existing accounts or
  preserve them as disabled placeholders. Both cases passed in macOS
  WebKit on Weddy and WeLite.

- Vikunja JSON and ZIP uploads map assignees to existing accounts or
  preserve them as disabled placeholders. Both cases passed in macOS
  WebKit on Weddy and WeLite.

- Businessmap workbook uploads preserve owners and co-owners on the
  same card, mapping selected names to accounts and retaining unmapped
  names as disabled placeholders. The macOS WebKit case passed on both apps.

- Wrike workbook uploads preserve multiple assignees on one task,
  mapping selected names to accounts and retaining unmapped people as
  disabled placeholders. The shared case passed in macOS WebKit on both apps.

- monday.com and Teamwork workbook uploads map assignees to existing
  accounts or preserve them as disabled placeholders. Both cases passed
  in macOS WebKit on Weddy and WeLite.

- Microsoft Planner workbook uploads map assignees to existing accounts
  or preserve them as disabled placeholders. The shared macOS WebKit
  case passed on Weddy and WeLite.

- Microsoft Lists and Azure DevOps Boards CSV uploads map assignees to
  existing accounts or preserve them as disabled placeholders. Both cases
  passed in macOS WebKit on Weddy and WeLite.

- Todoist and MeisterTask CSV imports map responsible people and
  assignees to existing accounts or preserve them as disabled
  placeholders. Both cases passed in macOS WebKit on Weddy and WeLite.

- Linear CSV imports map the Assignee column to existing accounts or
  preserve unmapped names as disabled placeholders. The shared macOS
  WebKit case passed on Weddy and WeLite.

- Taiga project imports map primary and additional assignees to existing
  accounts or preserve them as disabled placeholders. The shared macOS
  WebKit case passed on Weddy and WeLite.

- OpenProject imports map assignees and responsible people to existing
  accounts or preserve them as disabled placeholders. The shared macOS
  WebKit case passed on Weddy and WeLite.

- Plane CSV, ZIP, and Excel upload cases passed in macOS WebKit on both
  apps. Excel reads the export’s comma-separated assignee names, and all
  three cases verify existing accounts and disabled placeholders.

- The Plane CSV upload case verifies people mapping from JSON-list cells:
  one assignee maps to an existing account and the other becomes a disabled
  placeholder. It passed on both apps in macOS WebKit.

- Plane JSON imports map assignees to existing accounts or preserve them
  as disabled placeholders. The shared case passed in macOS WebKit on
  Weddy and WeLite.

- Jira issue import maps assignees to existing accounts or disabled
  placeholders while respecting the Scrum settings selection. The shared
  macOS WebKit case passed on both apps.

- Nextcloud Deck imports can map assignees to existing users or preserve
  them as disabled placeholders. The shared case passed in macOS WebKit
  on both apps.

- Asana imports retain task assignees. The shared macOS WebKit case passed
  on both apps, mapping one assignee to an existing account and keeping
  another as a disabled placeholder.

- Gitea and Forgejo issue imports support existing-user mapping and disabled
  placeholders. The GitHub, Gitea, and Forgejo cases passed in macOS WebKit
  on both apps.

- GitHub issue import preserves assignees and offers people mapping. The
  shared existing-account and placeholder case passed in macOS WebKit on
  Weddy and WeLite.

- The GitLab people mapping case passed in macOS WebKit on both apps. It
  keeps the selected existing assignee and creates a disabled placeholder
  for the unmapped assignee in the same issue.

- GitLab assignees can be imported as the current user without creating
  placeholders. The shared regression passed on both apps in macOS WebKit.

- The shared ClickUp mapping case verifies an existing account and an
  unmapped placeholder in the same import. It passed on Weddy and WeLite
  in macOS WebKit.

- The board menu downloads complete JSON in both attachment modes. The
  shared regression passed on fresh Weddy and WeLite builds in macOS WebKit.

- Enabled WIP group badges show the total active cards across member lists
  and highlight counts above the limit. The shared archive and disabled-group
  case passed in macOS WebKit on both apps.

- Board Settings now includes the WIP limit group editor. All five shared
  macOS WebKit cases passed, covering mouse and keyboard selection, saved
  edits, validation, and Southern Sotho, Haitian Creole, and Malagasy labels.

- The shared macOS WebKit case verifies creating, editing, and removing
  WIP groups, alongside validation and administrator access checks.

- The shared macOS WebKit test confirms that a minicard comment wraps at
  full width below seven assignee avatars on Weddy and WeLite.

- Four shared macOS WebKit tests passed for the minicard completion toggle
  and the Admin Panel setting that blocks avatar uploads.

- All three shared Card Settings cases for left and right display passed
  in macOS WebKit on fresh Weddy and WeLite builds.

- All 14 cases in the shared Scrum History browser spec passed in macOS
  WebKit on fresh Weddy and WeLite builds.

- The macOS WebKit regression for undoing a deleted list and restoring
  its cards passed on a fresh Weddy build.

- Three shared macOS WebKit cases verify that all-board exports report skipped
  multiline board titles on one line, give colliding ZIP filenames distinct
  names, and use valid Excel sheet names for reserved or truncated titles.

- Clicking the board canvas preserves selected checklist text and closes
  the open card when there is no selection. The macOS WebKit regression
  passed and is now registered in both Weddy and WeLite.

- Dragging an item into an empty checklist saves its new checklist and
  displays it there. The macOS WebKit regression passed and is now
  registered in both Weddy and WeLite.

- Template-list archive and unarchive replay the list and its cards in
  one History action. The macOS WebKit regression passed and is now
  registered in both Weddy and WeLite.

- Ordinary card creation records one complete activity in card History.
  The English, Corsican, and Latin cases passed in macOS WebKit and are now
  registered in both Weddy and WeLite.

- [Open filtered History from the Rules menu](https://github.com/wekan/caddy-wekan-plugin/commit/b0f5496).
  The shared rule lifecycle and snapshot restore case passed in macOS WebKit.

- The shared-store WebKit test verifies Scrum receipt handoff in both
  directions for a release and a review event with a millisecond timestamp.

- Weddy acknowledged a completed WeLite Scrum release redo from the same
  SQLite store in the shared macOS WebKit regression.

- Shared macOS WebKit coverage verifies that retrying a completed Scrum
  release or dated event redo clears the pending operation without changing
  the restored record or adding another history row.

- The shared Scrum planning History case checks undo receipt hashes against
  JavaScript BSON for a review event with a millisecond timestamp. Both apps
  passed in macOS WebKit.

- The shared Scrum planning import suite verifies undo and redo receipts
  for transfers into an existing board. All seven language variants passed
  in macOS WebKit on both apps.

- The shared macOS WebKit sprint-close case verifies completion receipts
  for both undo and redo of the sprint and its card moves.

- Shared macOS WebKit coverage verifies undo and redo completion receipts
  for Scrum release and event creation.

- Shared macOS WebKit coverage verifies undo and redo completion receipts
  for Scrum board settings, list metadata, and swimlane metadata.

- The shared macOS WebKit Scrum History case checks that both the initial
  undo and redo of a card metadata edit create completion receipts.

- The Scrum recovery regression checks persisted receipt plan hashes and
  checksums against the JavaScript BSON encoder on Weddy and WeLite. Both
  passed in macOS WebKit.

- The shared macOS WebKit Scrum recovery case verifies that a damaged
  completion receipt blocks retry and a repaired receipt clears the pending
  operation without duplicating history.

- All eight [registered GitLab Scrum transfer cases](https://github.com/wekan/weddy/commit/eb3ba7581e9cd3a3e3fece820b55e55000d2d7e5)
  passed in macOS WebKit on fresh Weddy and WeLite builds. The suite covers
  round-trip planning data, import warnings, and opting out of Scrum settings.

- Shared macOS WebKit coverage verifies that GitLab imports name untitled
  iterations from their date range and report skipped untitled milestones.

- Shared macOS WebKit coverage verifies GitLab milestone warnings. Closed
  milestones become released without an invented release date, and milestones
  with missing state become planned.

- Shared macOS WebKit coverage verifies that GitLab imports report invalid
  and reversed planning dates while preserving the affected records.

- GitLab imports report missing and unknown iteration states. An iteration
  with no state becomes planned, and an unrecognized state is skipped.
  The shared case passed in macOS WebKit on both apps.

- A shared macOS WebKit test verifies that current GitLab iterations
  without a commitment snapshot import as planned, retain their card
  assignments, and show a warning.

- GitLab issue labels that match generated milestone or iteration labels
  appear once on the imported card. The shared macOS WebKit import suite
  passed on both apps.

- Jira imports retain the reporter in Requested By, including reporters
  identified only by account ID. The importer remains the card author,
  matching WeKan. The three shared Jira cases passed in macOS WebKit.

- The shared Jira download case passed in macOS WebKit. It verifies
  that selecting Scrum includes mapped issue metadata and releases.

- The shared Taiga export case passed in macOS WebKit on fresh builds.
  It verifies that typed custom attributes appear only when selected.

- Jira imports can omit Scrum planning using the Scrum settings checkbox.
  With planning included, issue types and list categories survive native
  and Jira round trips. All six shared Jira and GitLab Scrum import cases
  passed in Chromium and macOS WebKit on fresh builds.

- The shared Jira status-name case passed in macOS WebKit. It verifies
  that names such as `constructor` and `__proto__` retain their lists,
  Scrum categories, and valid card dependencies.

- Jira imports return `invalid-jira-scrum` for invalid issue types or
  conflicting categories before board creation. The shared macOS WebKit
  regression passed on both apps.

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2ec27b94fd10cd8973bfc5ee0f24640aeef3c542">Choose whether to import GitLab Scrum planning</a></summary>

The Scrum settings checkbox controls whether GitLab iterations and milestones
become sprints and releases. Their labels remain available either way.
All three shared GitLab import cases passed in macOS WebKit.

Thanks to xet7 !

</details>

- Shared WebKit tests verify that GitLab import reports closed iterations
  without snapshots and imports the supported milestones.

- The upstream GitLab planned iteration and milestone round trip passed
  in macOS WebKit on a fresh Weddy build and is now registered.

- Shared WebKit tests verify Jira issue field selection and GitLab export
  of board planning as iterations and milestones.

- Four shared Trello and Taiga transfer cases passed in macOS WebKit on
  fresh Weddy and WeLite builds. They cover typed custom fields, attachment
  separation, valid Taiga project imports, and invalid input rejection.

- Six shared Scrum snapshot limit and sprint-close recovery cases passed
  in Chromium on Weddy and WeLite. WeLite’s 10,001-card case passed in
  isolation after the parallel run timed out during initial navigation.

- Four shared Scrum board cases passed in macOS WebKit on fresh Weddy
  and WeLite builds. They cover planning menus, closed sprint snapshots,
  Excel and PDF exports, minicard settings, and release and event editing.

- Four shared Scrum import recovery and daily replay cases also passed
  in Chromium on Weddy and WeLite.

- The Scrum transfer History case passed in macOS WebKit on a fresh
  Weddy build. It verifies undo and redo of active, closed, and cancelled
  sprints with daily observations, including rejection of an incompatible redo.

- Two shared cases passed in macOS WebKit on fresh Weddy and WeLite
  builds. Board JSON and ZIP exports preserve scoped Scrum snapshots, and
  velocity and sprint reports export stored snapshot rows.

- Shared WebKit runs passed the REST check for deadline and list History
  and the check that position restoration stays within the card’s board.

- All 33 Scrum configuration and release assignment cases passed in
  macOS WebKit on a fresh Weddy build. They cover setup, sprint lifecycle,
  backlog ordering, release edits, and planning transfer.

- Six shared History access tests passed in macOS WebKit on Weddy and
  WeLite. They verify assigned-card filtering before search and paging,
  restoration permissions, and current access after revocation or a card move.

- Eleven shared rules and checklist-text History cases passed in macOS
  WebKit on fresh Weddy and WeLite builds. They cover permissions,
  stale edits, grouped changes, and undo and redo across the browser
  and REST workflows.

- Six shared date and time History cases passed in macOS WebKit on fresh
  Weddy and WeLite builds. They cover BSON date restoration, fractional
  spent time, move reasons, exact activity timestamps, and checklist
  completion activity retained after deletion.

- Three shared archive History cases passed in macOS WebKit on fresh Weddy
  and WeLite builds. They verify restoration in both directions for card
  archive state and replay of a template-list archive with its cards.

- Eight shared History cases passed in macOS WebKit on fresh Weddy and
  WeLite builds. They cover list and swimlane titles and colors, card
  color and custom fields, and list WIP limits.

- All 19 card History cases in the attachment, card labels and members,
  checklist, and comment suites passed in macOS WebKit on a fresh build.

- The Scrum undo-finalization retry passed in macOS WebKit, including
  checkpoint validation and prevention of duplicate timeline rows.

- Five shared Scrum reporting cases passed in macOS WebKit on fresh Weddy
  and WeLite builds. They cover assigned-card chart and export scope,
  measured gaps, stale daily responses, truncated history windows, and
  Sprint Report replay when History is incomplete.

- Three shared Scrum import recovery cases passed in macOS WebKit on fresh
  Weddy and WeLite builds. Board admins can resume a pending import.
  Pending checkpoints show a warning and block Scrum writes, History, and
  exports, including before the first sprint exists.

- Seven shared Scrum copy and move cases passed in macOS WebKit on fresh
  Weddy and WeLite builds. Board copies remap or omit planning metadata.
  Card and subtask copies respect board boundaries, and list and swimlane
  copies and moves preserve Scrum categories in the tested scopes.

- Ten shared Scrum transfer cases passed in macOS WebKit on fresh Weddy
  and WeLite builds. Native exports enforce board access and field
  selection. Reimport assigns new IDs while preserving snapshot outcomes,
  and planning imports match existing cards once in seven locales.

- Six registered Scrum cases passed in macOS WebKit on fresh Weddy and
  WeLite builds. They cover Product Backlog paging in Southern Sotho,
  English, and Hawaiian, edit and undo for multiple releases, and read-only
  Scrum access.

<details>
<summary><a href="https://github.com/wekan/weddy/commit/816e937785bb19d9d3e9cbfd6df72817f295572f">Verify captures across skipped greedy String Template repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies that skipped iterations retain the
last participating capture and that each global match starts with fresh captures.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/8f7921dbf803af8f3fa8fc892094de859e46e2b0">Verify long nested String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies that finite greedy and unbounded lazy
repeats keep the outer capture when a suffix forces backtracking on long input.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ce8ae0b6a2abe6afd6dbabc4ea7f7af914780030">Verify large finite String Template repeat ranges</a></summary>

Shared Chromium and macOS WebKit coverage verifies greedy and lazy capture substitution
with a maximum of 1,000 repeats in minicards and open card details.

Thanks to xet7 !

</details>

- All 145 registered String Template browser cases passed in macOS WebKit
  against fresh Weddy and WeLite builds. The 79 identical manifest selections
  include localized help, regex substitutions, and linked-card refreshes.

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4fec167d5520d1f84af5e8ef6c49d5bee728b617">Verify unbounded repeats of consuming variable-width groups</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution from
greedy and lazy unbounded repeats in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/9eb5c9cc877058a5cd1b837f9a99caa1a8ad6462">Verify captures from optional fixed-width groups</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution in both card views
when an optional fixed-width group is repeated within a finite range.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/183af9152202fa82c77bdef9c750b1762c5ee5c4">Verify nested named captures in nullable repeat ranges</a></summary>

Shared Chromium and macOS WebKit coverage verifies numbered and named substitutions from
greedy and lazy finite repeats in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ad1de7a71ac30e7b76201f08689d96669f2b3da2">Verify finite nullable String Template repeat ranges</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution in both card views
for greedy and lazy finite repeats of a group containing one nullable atom.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1be0edfb89a54983f3b1003be0de5224e1bbba9a">Refresh linked String Template field labels after rename</a></summary>

Chromium and macOS WebKit verify that source field renames refresh linked
minicards and open details across boards.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d1ffa6bb67ebada50ebc390f207dc3e8da8d0548">Refresh linked cards after source template format edits</a></summary>

The shared Chromium case verifies that readable format and value edits refresh linked
minicards and open details across boards.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7b5e7f6ae3e80dae4470d7861db105a6f9b93f84">Verify linked String Template access revocation</a></summary>

Shared Chromium and macOS WebKit coverage verifies that both card views clear
previously readable String Template context when source access is revoked.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/013fc16f58ccce2840ee9089d023fcace2a9e943">Preserve unresolved String Template placement tokens</a></summary>

The shared Chromium and macOS WebKit case verifies that templates keep list and
swimlane placeholders after a live refresh when source placement is missing. Chromium and macOS WebKit also
verify the placeholders when placement IDs belong to another board. The
refreshed HTML also omits titles from a private placement board.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cda9cd3e7168f72ccf5224dc19cc7b154803af03">Refresh linked String Templates on readable source title changes</a></summary>

Chromium and macOS WebKit verify cross-board refresh in minicards and open
card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/61f28bc40952ecd9078b1b8027471ad01c49a4d2">Show readable linked String Templates in card details</a></summary>

Shared Chromium coverage verifies source context in minicards and open card
details. Linked details display source templates without editing controls.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/db2675e81778218220f2b42a4c720b9e24c8571f">Refresh String Templates after direct board context edits</a></summary>

The upstream case passes in Chromium and macOS WebKit on both apps. It verifies live
title, placement and template format changes in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b15136d8f0c8b7b732a6ab88039b2bd44bb6d952">Verify nested exact-count captures in String Templates</a></summary>

Shared Chromium and macOS WebKit coverage verifies captures at each nesting level when an
unbounded repeat contains an exact-count group.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/01ee3bde16a277be7f5ef9c8dbbef032b4030b13">Verify exact-count captures inside unbounded String Template repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies captures from the last iteration of
fixed-width groups containing exact-count atoms in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f9ef9bf60812a8d82ab62cb200a5c4e71dfab7d0">Verify zero-count captures inside unbounded String Template repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies that skipped captures expand to empty text
and consuming captures remain available in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f23c8fc2605c04bc793242351335d9b3bf9a9802">Verify exact-one captures inside unbounded String Template repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution with exact-one
atoms and nested groups in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/68fca5967a3cdb39ff405cc5f122a000793c5db9">Verify repeated word boundary groups in String Templates</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution after repeated
zero-width word boundaries in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/54dbc8784a60fb55619b43aba5158049785b02d7">Substitute named captures in String Template replacements</a></summary>

The Go plugin expands named capture tokens. Focused tests cover skipped
and unknown names, malformed tokens and duplicate capture names.
Shared Chromium and macOS WebKit coverage on a fresh build verifies named replacement in
minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ea3bb3129e541a75ee646284effdeb166b7ca3f7">Verify unassigned Unicode code point captures in String Templates</a></summary>

Shared Chromium coverage verifies capture substitution with an unassigned
Unicode code point beside assigned letters in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/dd04d1ec4b7bb7f8855b1833b00dd45c4099fa56">Verify ASCII property captures in String Templates</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution with the ASCII
property alongside Unicode letters in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b7264b6e4a10f1ab829ccb097bb5f5938f9ca179">Verify Unicode category captures in String Template bracket classes</a></summary>

Shared Chromium and macOS WebKit coverage verifies captures combining Unicode letters,
decimal digits and a literal underscore in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/5eadfc3a57627f2453c949087c2ccc850d9c9ddb">Verify zero-padded hexadecimal String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution from a repeated
zero-padded Unicode escape in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/dfb7423e93e607be21333f5a54f074bbe4803f07">Verify Unicode folds in case-insensitive String Template ranges</a></summary>

Shared Chromium and macOS WebKit coverage verifies that ASCII bracket ranges match Kelvin sign
and long s and preserve them in captures in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/8daa5fa872fe633d61a81caefc972c8eca4ebfda">Verify Kelvin sign and long s in String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies that case-insensitive captures preserve
the original Kelvin sign and long s in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ad108428c1cd139240ff3195504c8340c59654be">Verify escaped punctuation in String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution with repeated literal
punctuation in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/df046a39fe47e66ebfcfe6b53e5951261b78dae4">Verify literal opening brackets beside POSIX classes</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution with literal opening
brackets beside a POSIX uppercase class in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e3e878c75e420286123dfc4aceed49aaffa28b4e">Verify leading literal brackets in String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies that a closing bracket in the first
class position remains literal in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4c1032d3e36433098f9b6e95c04285d78ce821c4">Verify POSIX String Template capture classes</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution with POSIX uppercase
and digit classes in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f4b6b8779898dd340fa9ce3ad1c4c4f92c4be138">Verify String Template group repeats with zero-count atoms</a></summary>

Shared Chromium and macOS WebKit coverage verifies that zero-count atoms consume no text
and repeated groups still enforce required word boundaries in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/eef18aafcd754320323efabeb7e0fb335e765cfb">Verify nonzero octal String Template capture ranges</a></summary>

Shared Chromium and macOS WebKit coverage verifies captures from bracket ranges with nonzero
octal endpoints in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f13ca238363b5e7e676bb3df90bcdcccc8196453">Verify octal String Template capture ranges</a></summary>

Shared Chromium and macOS WebKit coverage verifies captures from zero-prefixed octal
character ranges in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/748cdbf7868d2a8381f200694c8890f3d570d8fa">Verify String Template quantifiers across empty quotes</a></summary>

Shared Chromium and macOS WebKit coverage verifies that a quantifier binds to the preceding
capture group across empty quoted text in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1fecd632aa1c231a504a82ffdff254f331e65573">Verify quoted String Template captures beside repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies that quoted parentheses and pipes remain
literal during capture substitution in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f3335aacbcfba8aaa828c2cd0e68160366671288">Verify repeated assertion-only String Template groups</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution with repeated required
and optional word boundaries in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4cc816999c73fa545a13bbb1bada8755c555a93d">Verify greedy and lazy variable-width String Template ranges</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution for both repeat orders
in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/0087b1922b5180d7bc2499cda771b93eddb8ce4e">Verify optional captures across nested exact String Template repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies that both card views retain the last
participating capture and reset capture state between global matches.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/cc537425557e5fbafb8ae7c73bc461b4342f761b">Verify line anchors inside mixed String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution with line anchors
inside mixed groups in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/fb56ec4514240b4c6fa92fed40c1a3b9cc85e4e6">Verify String Template captures after repeating an empty group</a></summary>

Shared Chromium and macOS WebKit coverage verifies that captures after a repeated empty group
retain their original numbers in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ea3ea5c996b553ef064ba909b3948e32283e0b8a">Record String Template WebKit verification</a></summary>

On macOS, the cached Weddy executable passed 40 of 41 shared String Template
regex cases in WebKit. It rendered replacement-prefix and suffix tokens
literally. Fresh native builds of Weddy and WeLite passed all 41, including
replacement-prefix and suffix substitution in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/98e45e3e5de1463799fcb1a132b0fb4a79745326">Verify optional variable-width String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution when an optional
group matches or is skipped in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/296ac5cd9a6ea0a8e73474a46325ee971177400a">Verify zero-count String Template group captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies that skipped capture groups substitute
empty strings and subsequent captures keep their numbers in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/3008a105a8dd01ab0195c44f093ffc0b3c7da286">Verify exact variable-width String Template group repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution after two iterations
of different lengths in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4eacf6cc3e00883476495dce1c8a69373af95031">Verify word boundaries in mixed String Template sequences</a></summary>

Shared Chromium and macOS WebKit coverage verifies that a mixed repeat sequence matches at
word boundaries in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ca8f79151c05402ab0ca7c530d7e958d397adbba">Verify fixed-width String Template group repeats</a></summary>

Shared Chromium and macOS WebKit coverage verifies that a repeated letter and digit pair
substitutes both nested captures from its last iteration in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ba68179f5db333e2d23bc1c1bc9c0899c26a6707">Verify last-iteration String Template capture substitution</a></summary>

Shared Chromium and macOS WebKit coverage verifies that a repeated character-class capture
substitutes its last matched character in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f7ac25fd541c31a9e8709e5c1c1cad35eaa8e1ed">Verify quantified hexadecimal String Template escapes</a></summary>

Shared Chromium and macOS WebKit coverage verifies capture substitution from a repeated
supplementary Unicode escape in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/760aa826017f9efdca31d1b2ad3ba5f45dccdfe7">Verify mixed String Template captures</a></summary>

Shared Chromium and macOS WebKit coverage verifies numbered capture replacement from a literal
repeat and a digit class in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/404d64c618d226c6dde4b69c788fd6858169d3d5">Verify mixed String Template repeat sequences</a></summary>

Shared Chromium coverage verifies a String Template that combines a literal
repeat and a digit class in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/6377ffde1ef36e8bdd5465831a8f52e98e1dfb02">Verify multiple String Template repeats in both card views</a></summary>

Shared Chromium coverage verifies combined lazy and greedy repeats in
minicards and open card details on Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/0434ec5bfafcd7f356cdcf99a2ff50511aea02b1">Verify escaped punctuation surrounding String Template repeats</a></summary>

Shared Chromium coverage verifies that a repeat matches inside literal
parentheses in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4dbc4483a3806afe3c01a6b6dfdc9b9f39f1e898">Verify anchored String Template repeats within literal sequences</a></summary>

Shared Chromium coverage verifies that a literal sequence with a repeat
matches complete lines in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/72058e71c9fe9cc7a88f57e8b396be4ecea86839">Verify open-ended String Template repeats followed by a literal</a></summary>

Shared Chromium coverage verifies greedy and lazy open-ended repetition
in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/8ddd388c002981fb7eb213dfe4fad7f7d2dfa1e0">Verify optional String Template literals inside fixed text</a></summary>

Shared Chromium coverage verifies that the optional literal matches both
spellings and preserves unmatched text in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c39bc769f73710b242e7e1971e68f305960066f7">Verify String Template bounded repeats followed by literal text</a></summary>

Shared Chromium coverage verifies that greedy and lazy repetitions leave
room for the following literal in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/28883a6f3529235fc4f1ebbf5735364907d36293">Verify greedy and lazy String Template literal repetition</a></summary>

Shared Chromium coverage verifies that greedy and lazy literal ranges
produce different replacements in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7fd188b98df38634007d5c96d1608389294433d8">Verify exact String Template literal counts in alternatives</a></summary>

Shared Chromium coverage verifies capture substitution with different
literal repetition counts in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/608080bcef0ddd18ee5f453a91a6bfc18af6a65d">Verify empty String Template capture groups at character boundaries</a></summary>

Shared Chromium coverage verifies global replacement with two empty captures
around multibyte characters in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e7e7e3583fb57b5f82a830ddd85549bb313265f2">Verify hexadecimal escapes in consecutive String Template captures</a></summary>

Shared Chromium coverage verifies that capture replacement preserves
multibyte characters in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/6d8153115e04a223861a24a10d5860a5e8bd703f">Verify escaped punctuation in consecutive String Template captures</a></summary>

Shared Chromium coverage verifies capture substitution with a literal dot
and dollar sign in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/43fbb0c252884c6e6eebccab508ce9d864325c37">Verify consecutive fixed-text String Template captures</a></summary>

Shared Chromium coverage verifies that separate captures can be reordered
without changing their casing in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/9703061dc81153125089e3b4c3f0d28839874326">Verify nested String Template captures of different lengths</a></summary>

Shared Chromium coverage verifies distinct inner and outer capture
substitutions in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/514eaf3c4bfdb2463f365727a02344adccfe418e">Verify nested String Template captures of the same text</a></summary>

Shared Chromium coverage verifies that both numbered captures substitute
the matched branch in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/94cebf2f8aafe60425d5b4e35b6f97fa7096917c">Verify case-insensitive String Template captures in mixed Unicode text</a></summary>

Shared Chromium coverage verifies that capture replacement preserves the
original spelling and surrounding Unicode in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/2a30b8fe8875643f74a36c53a682592e1d8e9c0f">Verify String Template word boundaries on alternatives</a></summary>

Shared Chromium coverage verifies capture substitution at word boundaries
in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/025f6358ee55ff2c8025211b4d7ef7df596f68bc">Verify empty String Template alternatives in both card views</a></summary>

Shared Chromium coverage verifies that global replacement inserts text at
character boundaries and preserves multibyte text.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/564f2fee7edca2d47633f6265642f0df6fafa354">Verify String Template replacement of repeated digit captures</a></summary>

Shared Chromium coverage verifies capture substitution with bounded digit
repetition in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a3369ce5ba04a92f045ece1c6a030a656dc6d4c9">Verify String Template anchors surrounding a capture group</a></summary>

Shared Chromium coverage verifies capture substitution on complete matching
lines in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/43e93d4136523f768ce07633fb7d7ae1cc8df389">Verify String Template captures with surrounding text</a></summary>

Shared Chromium coverage checks both the captured branch and the whole
match in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/bcc0a2df10c570f9485272e32cb5ac6a44b5a5e6">Verify String Template captures from grouped alternatives</a></summary>

Shared Chromium coverage verifies capture substitution with literal
alternatives in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/27add36112cd1e562b8fb7f72275e14859734c2d">Verify String Template anchors on individual alternatives</a></summary>

Shared Chromium coverage verifies that separate branches match the start
or end of a line in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/88ed1e70747062a56616bf2043c8b6353a2514e6">Verify String Template literal alternative order</a></summary>

Shared Chromium coverage verifies earliest match and branch order during
global replacement in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4868ee84f48b5c26043ebd54b87cdf63d6a0974c">Verify supplementary Unicode ranges in String Templates</a></summary>

Shared Chromium coverage verifies that a bracket range replaces matching
emoji and preserves adjacent characters in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1c7145a1f433a2045d1aa5ec2a9feb255ee2a624">Verify hexadecimal String Template bracket ranges</a></summary>

Shared Chromium coverage verifies case-insensitive replacement using
hexadecimal range endpoints in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/616ab51aa5f99b1e56fc45bd1a413320defdfc9e">Hide competing actions for claimed Scrum recovery checkpoints</a></summary>

Keep the notice visible and hide rollback and discard during an active
recovery claim. Shared Chromium coverage verifies the offline claim case. On macOS, WebKit
passes all 62 shared Scrum History checkpoint recovery cases on Weddy
and WeLite, including all 15 language variants.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8e76761f9df9921408a321bc4cc0eee15a1b7368">Keep active sprint estimate settings during checkpoint rollback</a></summary>

Shared Chromium coverage verifies that rollback refuses estimate-setting
changes during an active sprint and preserves the checkpoint.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/93a38305456037168d60e9a899cc22d2dd43d32e">Test WeLite checkpoint rollback during an active sprint</a></summary>

The Chromium case verifies that rollback cannot change estimate settings
while a sprint is active.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/932790f3bf5a0b0962f256d7c03860d30c0c1bad">Verify Scrum board settings checkpoint rollback</a></summary>

Shared Chromium coverage verifies that rollback restores the Scrum product
goal and revision while preserving a later board title edit.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/12608af0674babefb465e62d00829b949d3a4d15">Test WeLite recovery controls for a claimed Scrum checkpoint</a></summary>

The Chromium case verifies that an offline recovery claim leaves the
checkpoint visible and prevents another recovery.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/052bfefba849e756b78b3c059777e9bf7d3623c9">Verify recovery of legacy Scrum History checkpoints</a></summary>

Shared Chromium coverage verifies that administrators can inspect and
roll back a stopped checkpoint using its History row ID.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c02eb2df7acd73870d7647e73db8da67609a7b2d">Verify the localized Scrum History recovery hint</a></summary>

Shared Chromium coverage checks the administrator hint in English and
Malagasy.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ed27245bf484fc70b9f02edf44044791c23571f4">Verify administrator Scrum History checkpoint inspection</a></summary>

Shared Chromium coverage checks the recovery actions and record counts
reported for a stopped Scrum undo.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7163e33587d28f74ade34d083b22f44f469884c8">Verify Scrum rollback preserves a sprint referenced by an event</a></summary>

Shared Chromium coverage verifies that the refused rollback preserves
the sprint, the event's reference, and the checkpoint.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d93b14c7eb3a88f287527461b5e3c5cb18c79e05">Preserve referenced Scrum planning records during rollback</a></summary>

Checkpoint rollback refuses to remove a sprint or release that another
record references. Shared Chromium coverage verifies the release case.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/3656382110c93f1be330cea4a289e9ad4ee9625b">Test WeLite rollback of referenced Scrum releases</a></summary>

The Chromium case checks that WeLite refuses rollback while a card references
the release, preserving the release, the card's reference, and the checkpoint.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/3177c96382718e8240c2760eb5ae08b030f8bd9b">Verify removal of Scrum sprints and events created by stopped redo</a></summary>

Shared Chromium coverage verifies that rollback removes the planning
record and clears the checkpoint.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1d897ab27df7da5e96b730b0659dec9a8195be14">Verify removal of a release created by stopped Scrum redo</a></summary>

Shared Chromium coverage verifies that rollback deletes the release
and clears the checkpoint.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/672e53d8aca18645d15eaf280913d48e2941b649">Verify recovery of Scrum sprints and events deleted by stopped undo</a></summary>

Shared Chromium coverage verifies that rollback recreates both planning
records with their original revisions and BSON dates.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4a61c15762f24432da105fc525306c57ffacaf0f">Verify recovery of Scrum releases deleted by stopped undo</a></summary>

Shared Chromium coverage verifies that rollback recreates the release
with its original ID, revision and BSON creation date.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/8b9c27f762097c1e4b79f26da7d283f5e36acb6e">Verify date preservation in Scrum event checkpoint rollback</a></summary>

Shared Chromium coverage verifies that rollback restores an event's start
time as a BSON date with millisecond precision.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c4ba64ef190828645ae14d92ff73d560ef808862">Verify stopped Scrum sprint and event edit rollback</a></summary>

Shared Chromium coverage verifies restoration of a sprint name, an event
kind, and their recorded revisions.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a3bf6de41109eacdbaab4139d9f1c8f7e6ddea79">Verify stopped Scrum release edit rollback</a></summary>

Shared Chromium coverage verifies that rolling back a stopped undo restores
the release name and its recorded revision.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/90ae28884724310bf509cffee55429c2ffbc7c11">Verify Scrum swimlane checkpoint rollback</a></summary>

Shared Chromium coverage verifies that restoring a swimlane's Scrum
purpose preserves its later title edit.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ef70df828c8d067d113042d751ef374374076982">Verify Scrum list checkpoint rollback</a></summary>

Shared Chromium coverage verifies that restoring a list's Scrum metadata
preserves a title edit made after the checkpoint.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1c71b2f48e9826c28efcf2fcb7dc70c9599a7cd5">Verify absolute String Template anchors</a></summary>

Shared Chromium coverage checks value boundaries in multiline
String Template replacements in minicards and open card details. On macOS,
WebKit passes all eight shared String Template regex cases on Weddy and
WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ced6ab7e3154a302ffb3b47872609bbb40460089">Verify anchored String Template repetition</a></summary>

Shared Chromium coverage checks that a repeated digit class replaces
only complete matching lines in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/270726a2c175f0bca679d041130d6bd707957666">Verify mixed String Template bracket classes</a></summary>

Shared Chromium coverage checks global replacement with a digit shorthand
and escaped punctuation in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1893daa7da06d2520960af9bc6a2dcb1383ac809">Expand String Template replacement prefixes and suffixes</a></summary>

Regex replacements can insert the text before or after a match. Expanded
regex output is limited to 1 MiB per value.
Shared Chromium coverage verifies the replacement in minicards and
open card details on both backends. [Browser test](https://github.com/wekan/weddy/commit/9898cf19482302a252d746dd329b6bd3dda23040).

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f8ae4058d3fc14f53e018b9523cf25e007673529">Verify bounded String Template repetition in both card views</a></summary>

Shared Chromium coverage checks that greedy and lazy digit ranges produce
different global replacements in minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/5ba3fdcee9521077bde91823a9fb906a2ae61184">Verify supplementary Unicode escapes in String Templates</a></summary>

Shared Chromium coverage verifies global replacement of a braced Unicode
escape in both minicards and open card details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/04fe7d64151b9c1a653d93e44deb319ef3baa9c1">Verify multiline String Template anchors</a></summary>

Shared Chromium coverage checks that replacement affects only complete
matching lines in minicards and open card details on both backends.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/d7a6e631eb29678dad7b4005cac7d768104c8f2b">Verify global and optional regex captures in String Templates</a></summary>

Shared Chromium coverage checks global case-insensitive matches, optional
captures, whole-match substitution and literal dollars in both card views.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a0d1d046c9e06f583e55ae0b79905ec60e299f35">Render String Template links in card details</a></summary>

The shared Chromium check covers encoded links, regex replacement, and
literal fallback for invalid patterns on Weddy and WeLite with PCRE2.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7c9735e7a5a93929f451cef901cfda5783792436">Offer String Template in the custom field creation forms</a></summary>

The field picker shows the translated placeholder help only for String
Template fields. All 67 language cases in the shared Chromium spec pass
on Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/48477cb4d39ee0a2f4479d694d75c9b7eeff1cae">Verify a finalized History row conflict in WeLite</a></summary>

The shared fixture checks that WeLite reports a conflict when an already
restored card changes, preserving that edit and the pending checkpoint.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/16cd7fe2f0353764b524747f46af95baeb412c35">Verify undo recovery after a History row already finished</a></summary>

The shared Chromium check resumes the 800-card undo while preserving the
finished row’s undo timestamp and its cards’ completed writes.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/186f52a6471ad2f0d82d869535f22db23da231bc">Verify interrupted multi-row sprint redo recovery</a></summary>

The shared Chromium check resumes the 800-card redo, clears the checkpoint
and preserves the revision of the card already moved.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c0ef9f05df09af69bf88bbed0a7ba36c055b2827">Verify interrupted multi-row sprint undo recovery</a></summary>

The shared Chromium check resumes the 800-card undo after one card was
already restored, and verifies its revision and the full batch result.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f27266d5d141a73c8cc76d9ee766ca35263318d5">Verify Scrum recovery preserves an already-applied sprint revision</a></summary>

The shared Chromium check resumes a redo after the sprint and one card were
already updated, preserving both revisions.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e9b522de62bda994eb1fc993facecb8c7b3b4fd1">Verify concurrent retries of WeLite Scrum redo recovery</a></summary>

The shared fixture checks that WeLite returns the same saved result to
concurrent requests with the same ID. Weddy’s legacy recovery check also passes.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/9a408de04ccc461c94efd7533b0a02f0a310ea6d">Verify a keyed retry after WeLite redo recovery</a></summary>

The shared fixture checks legacy redo recovery on both backends and also
checks that WeLite returns the saved result when the request ID repeats.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/33d7e93e873ccdfea320530c5e7ef0804a78b0b6">Verify interrupted Scrum redo recovery</a></summary>

The shared Chromium test checks that recovery closes the sprint and applies
the remaining card moves without incrementing an already-applied revision.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e486a3b0ff7e26b6d0be2779c322b1569471ad3c">Verify compound Scrum undo rejects a changed sprint revision</a></summary>

The shared Chromium check preserves the sprint revision, card revisions and
checkpoint when the sprint changes after the checkpoint was saved.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/0abf6deae0e477bb44168f31df1fb3a584f6d9f3">Verify compound Scrum undo preserves conflicting card edits</a></summary>

Shared Chromium coverage checks that a retry leaves a newer card edit, the
closed sprint and its saved checkpoint intact when their revisions conflict.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/4ffd8ba5339fd22cbcfa5d7fcd62951e24342e0e">Verify compound Scrum undo recovery on both backends</a></summary>

The shared Chromium case confirms the retry restores the sprint and its
cards while preserving the revision of an already-restored card.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/bbf7994f9bff5f37accd6dce06eb943e22efdefd">Verify Scrum settings report a pending History operation</a></summary>

The shared browser test checks the error before resuming the interrupted
sprint close.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/578276730c24b8ad968a27630bfb741216de5600">Verify ten Scrum History cases in WebKit</a></summary>

Both backends pass the shared cases for undo, redo, conflict handling and
retrying a lost reply. The keyboard test reloads the board once.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/408add71ea26fe57510532399bc70ff0ec24a96e">Verify the Scrum rollover suite in WebKit on macOS</a></summary>

All three shared Scrum rollover cases passed in WebKit on Weddy and WeLite.
All three snapshot-limits cases also passed, including a 10,001-card
close, an 800-card undo and live History job status.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a645a2766bb79802c1c798bf81c7177717bbf394">Record the November 11 browser coverage baseline</a></summary>

The 2026-11-11 run of all candidate Chromium specs passed 134 and failed
659. The largest areas were card details (90), translated pages (84),
board views (59), Admin Panel (55) and Scrum (49). A test could count in
more than one area. The run log was saved as `log/2026-11-11_03-18-42/`.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7efaffa913f3eee05d49a0889ea9e427d7175d75">Verify sprint rollover lease handoff</a></summary>

The shared browser test checks that recovery leaves cards and chunks intact
while another worker holds the lease and continues after it expires.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/ac9aa30e1e2c685565f85d25d8e6e3ce3dbfec4c">Verify large History job status on both backends</a></summary>

The shared Chromium snapshot-limits suite now also runs in WeLite. Its
status case checks progress updates and the warning for a stopped job.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a14c1d82664cec3a65d7cc9755dbcae51a934ce0">Verify a metadata-heavy sprint close and undo on both backends</a></summary>

The shared Chromium test checks that a close spans several History rows
and one undo restores the active sprint and all 800 card assignments.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/277c7869a06a23122309ccbe43277d542d0c2253">Verify a 10,001-card sprint on both backends</a></summary>

Shared Chromium coverage verifies the stored start snapshot, background
rollover and final Scrum report in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f8ec614f7140a32382f66a2cd0b29b69c24c4606">Stop active builds before dispatching a release</a>. Thanks to xet7.</summary>

Release All and Release All Missing wait for active builds to stop before
dispatching the new run.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c89b6474637c7e0c00a126f5459446c151ec6c30">Verify a 2,001-card sprint close</a></summary>

The shared browser test checks that close returns a pending plan, the worker
finishes the rollover, and every card move joins the close’s History batch.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7336cf91a78e4a50eb6930b283667b31df5a76b4">Verify sprint rollover warning visibility</a></summary>

The shared browser test checks that read-only members cannot see the
saved error or retry the rollover. It also checks WeLite’s saved card count.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ee55eff1983506137ce502d4f956d299a7ffe744">Verify sprint rollover retry after a conflict</a></summary>

The shared browser test checks that recovery keeps completed chunks, preserves
the conflicting card and resumes the remaining work once the conflict is cleared.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/be94102f6c920513d8ea6a76fa145b7d16ee5b08">Verify recovery of a multi-chunk sprint rollover</a></summary>

Shared Chromium coverage resumes two pending chunks and verifies their
card moves appear in the same sprint-close History batch.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c44710391df2c9c3c0073887d24cee079d7ac104">Verify one recovery request per sprint resume click</a></summary>

The shared browser test checks that clicking Resume sends a single close request.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/2f1ae592a9e9e30d9c18b0283b8a2d66dfd37b06">Verify completed cards during sprint rollover recovery</a></summary>

The shared browser test checks that recovery moves unfinished work to the
next sprint, clears the completed card’s assignment and preserves its sprint history.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/03ffc1c6a73e42b858d125c8c9973f49946f1448">Verify sprint rollover recovery from the board</a></summary>

The shared Chromium check resumes pending card moves from the Sprints view
after reloading the board.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a645a2766bb79802c1c798bf81c7177717bbf394">Run the full Scrum release assignment browser spec</a></summary>

The shared suite covers stable ordering for equal ranks, release assignment
undo and redo, and clearing an explicit zero backlog rank.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a645a2766bb79802c1c798bf81c7177717bbf394">Verify Scrum release and event editing</a></summary>

The shared browser test edits existing releases and events, preserves the
event timestamp and linked follow-up cards, and undoes the event edit.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/664d019cb95f95c69239894f3fb0a0d868042da7">Keep checklist completion activity readable after deletion</a></summary>

The card feed retains the saved checklist and item names. The shared browser
suite verifies retained activity and exact inline timestamps.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ccd46937557ce32ee45ba2c11bf9207a4271b013">Verify bulk checklist text editing and History replay</a></summary>

The shared browser suite verifies preview and cancel, stale confirmation,
one-step undo and redo, restore, and refusal to overwrite intervening edits.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/da83a82109c61884aca2a9927a45c6954d930005">Read card date and list history through REST</a></summary>

The card History endpoint returns paginated due-date, start-date, end-date
and list changes. It skips unchanged rows and cross-board list moves.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9203e65c6e0f3d99b93a2f7405f00247b6d794fd">Set site-wide visibility for list titles and forecasts</a></summary>

Admin Appearance can show or hide per-card list titles on minicards and
forecasts on cards. Open boards apply changes when the switches save.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e85f70755bd339e6abad23480533ae5ad11a4382">Replace duplicate release builds and stop active builds</a>. Thanks to xet7.</summary>

Release runs replace older runs for the same release. The build menu
can cancel active build workflows in this repository.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2a36efa105330f2d6b2eaeb553655fa78dc10f9f">Set site-wide minicard controls from Admin Appearance</a></summary>

Site administrators can show or hide the minicard menu and collapse caret.
The switches save independently and open boards apply the changes live.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ea160d1c76cd5e7d5e2caf81ec6725967758816d">Respect minicard control settings on open boards</a></summary>

Use the keyboard to toggle minicard controls in Board Settings. Hiding
the menu frees room for labels and fields. Open boards also apply changes
to site-wide settings for the minicard menu and collapse caret.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/020aa9f7169450f0fe5cfafe616e84a96ff25cd0">Keep desktop minicards compact</a></summary>

The menu and drag handle sit alongside the title. Description badges stay
below the title, and hiding the controls frees space for the title.
The shared suite also runs all requester and assigner badge checks.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cb910a43f975d6f1ef8ece29af6df189487accd1">Toggle checklist items directly on minicards</a></summary>

Check or uncheck items on editable minicards with a mouse or keyboard.
The board updates its checklist progress without opening the card.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d73933920fc63ac90a378454a2c8e927815a86e8">Move checklist items between minicards</a></summary>

Drop checklist items onto another minicard in a different list or swimlane
on the same board. The new checklist and item position are saved.
The full upstream browser spec also covers creating and checking items
in the card editor before reordering them on the minicard.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ae8c5256533354dbbcb7f1e35c308ea2fe8bd851">Reorder checklist items from minicards</a></summary>

Drag a checklist item on the minicard by its row or by its handle, depending
on the desktop drag-handle preference. The order survives page reloads.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/75dde20f525dea54f9b80a37db8525e79d84f7e9">Show checklist progress on minicards</a></summary>

The progress bar counts hidden items and stays visible when the checklist
is folded.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7e515021c2b4c9742d2eb512a43a3643a3ac4a5a">Show foldable source checklists on linked minicards</a></summary>

Linked minicards show checklist previews and counts for readable source
cards. A link remembers its own checklist fold state across reloads.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d8107338da4c39c58b8fd12e54540211766ceaa0">Apply shared minicard date styling and verify badge rendering</a></summary>

The shared Chromium suite checks due-date badge width with English and
Persian profile settings. It also checks that filled fields, including zero
and unchecked checkboxes, appear on minicards and that empty fields stay hidden.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cc31788f61df01ecaa787f2861d79fb4b5dfb349">Keep opened desktop cards above the board header</a></summary>

Opened cards dock above the header, including from global search.
The collapsed title bar stays reachable when scrolling containers form
stacking contexts, as on iOS WebKit.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2e72a08e020f51e19e61e3b3a5c79442ecbb720c">Show the card number in opened card headers</a></summary>

When card numbers are enabled on the board, the opened card shows its number.
Touch and drag the number to move the window when desktop drag handles are off.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fe07ffb02c324b0316290341b35f9076007d7866">Drag popups by their title bar with mouse or touch</a></summary>

Drag popup title bars with a mouse or a finger. Member Settings now has a
title bar with a Close button.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8f0aa78f46e04c67cdd33282f4246a9643ad7bac">Use a dedicated drag handle in opened cards</a></summary>

When desktop drag handles are enabled, drag the opened card by its handle.
The collapse caret and the rest of the header stay in place during a drag.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5a9a65b72e58c2ba3cab3decd5381104eb378b37">Move opened desktop cards with a mouse or touch</a></summary>

Drag the opened card by its header. A tap on the caret still collapses the
card and a tap on the title opens its editor. The shared Chromium test
covers mouse and touch movement in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/93b1e95e4c7d726c88b4cf7ba9d0d716e6cf7bb8">Verify drops into and out of reopened lists</a></summary>

The shared Chromium check drags cards into and out of a repeatedly
collapsed list, including after reloading the board while it is collapsed.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/1156946231e7ba9603041a4dd697ff8caa948dea">Verify that card drags preserve board scroll position</a></summary>

The shared Chromium check starts a drag on a horizontally scrolled board
and checks that the board, lane and page scroll positions stay fixed
while the pointer is away from viewport edges.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/e97b4c008f1c295f041b705ceb545a93631db3c7">Verify card drag autoscroll and saved order</a></summary>

The shared Chromium check drags a card to the viewport edge, observes
scrolling, and verifies that the drop saves a new position.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/42adfd82f85a2f1cdcc8b2fc8d70f98c4bb54ea2">Verify that dropped cards remain visible while saving</a></summary>

The shared Chromium tests hold the move request open and check that the
card appears once, at the drop position, for cross-list and same-list moves.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1b185f1f55d5c25cadd54ad0540ca0625294c558">Keep minicard titles within one pointer target</a></summary>

The card title has a consistent drag target when handles are off.
Chromium covers reordering cards from the title and from an active handle.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/43cec59dc9af30808c3da076fe5e8bd9c5ad1562">Align card drag handles with the mobile card menu</a></summary>

The minicard drag handle and actions menu align in Mobile Mode. The
desktop drag-handle preference also exposes a swimlane handle. Live board
refreshes preserve the focused keyboard move button.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/304453df98bb5de8f0a653e84da25477724eaa4f">Reorder minicards with keyboard controls</a></summary>

The Move card up and Move card down buttons appear when focused. Focus
returns to the same control after the move, so a card can be moved again
without opening its details.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/952267b0e3f31e8cece37bca7a498bfd4e80b979">Render translated global search operators and notes</a></summary>

Search help groups operator syntax and notes under localized headings. It
keeps the catalog's examples as written and explains negation, combined
operators, sorting and the default search scope.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/06be5140a3cf01837570b6dda8a0a2b9016b5df3">Show parsed global search filters and page settings</a></summary>

The localized debug operator displays how search interpreted the query.
Selector mode shows the text, filters, archive setting and sort.
Projection mode shows the returned fields, page and limit. All mode shows both.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/391f2a40a0e4e08b8e53228dfe1879dd56f1d66a">Filter global card search by organization and team</a></summary>

The localized organization and team operators match active links by group
ID, short name, or display name. Search help explains how to quote values
and combine operators.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/058e2d9a52d958a65e3d05a1f0891465833d3e6d">Filter global card search by archival status and visibility</a></summary>

The localized status operator searches archived cards, open cards, ended cards,
or cards on public or private boards. Cards in archived lists, swimlanes and
boards count as archived. Search still requires an active board membership.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/463312bbe3d529b162bf3005ca819d5c026057db">Filter global card search by present and missing fields</a></summary>

The localized has operator searches for a description, start date, due date,
end date, attachment, checklist, member or assignee. Prefix the field with
a minus sign to search for its absence.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4c8301fe2895461c3e221f7811ceb16c26c3e5fe">Filter global card search by visible custom fields</a></summary>

The localized customfield operator searches text and string-template values
and matches number and currency values exactly. It respects field visibility
and the searcher's access to each card.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e57793b23042e1252b9c0947ca7fdeb17384e6ba">Filter global card search by attachment name</a></summary>

The localized attachment operator matches literal text in the filenames of
live card attachments.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8753865ece9c0aaad1abdffe1e4e550d1514b417">Filter global card search by checklist and item titles</a></summary>

The localized checklist operator matches literal text in checklist and item
titles. An item must belong to a checklist on the result card.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/892ac4a45e7d0cef64df8b7bf832d71f3649156b">Filter global card search by comment text</a></summary>

The localized comment operator matches literal text in a card's comments.
It also covers older comments without a board ID.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9903e3b19e1ea5148e9e9af9280af90327c42d70">Filter global card search by member, assignee and creator</a></summary>

The localized people operators match usernames case-insensitively. The
user operator and its @ shorthand match either a member or an assignee.
Use me to search for your own cards in the selected role.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/585a782dba31dc864629f4fa8c30a3e277b76d18">Filter global card search by label name and color</a></summary>

The localized label operator and its # shorthand match the name or color
of labels on each board. Repeated label filters match any listed value.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/273554c6f7c65e4879eb0bda9cff8dbcbfe64296">Sort global search results by card dates across boards</a></summary>

The localized sort operator orders matches by due date, creation date or
modification date. A minus sign reverses the order. Results are ordered
across boards before applying the page limit.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1a3ea85d460cd3b9f1f245912078e8705f9aec50">Set global search page size with the limit operator</a></summary>

The localized limit operator controls how many cards appear per search
page, up to 500. The selected size carries forward as users page through
matches from multiple boards.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/39f5ef5492660278e7581d81aa134be015da8d0f">Filter global card search by description and card number</a></summary>

The description operator searches only card descriptions and treats punctuation
literally. The number operator matches the exact card number. Both accept
English and localized operator names.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9697e25273c1aa2b1a92bf329377fd538fa7fb0b">Filter global card search by board, list and swimlane</a></summary>

The board, list and swimlane operators accept quoted names and localized
syntax. Repeated filters of one kind match either value. Filters of
different kinds must all match the same card.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/dd0bcc92a787334462363d46be8d43b41b0281c0">Support localized title and date operators in global search</a></summary>

Search by title, due date, creation date or modification date using the English
or translated operators. Due dates recognize the overdue predicate, and the
search page shows localized syntax for these operators.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9694eaae6246f9980e0ae2b73a19dc3dfa12daa7">Move cards between lists from global search results</a></summary>

The list selector moves a card and returns to the same search query and page.
Read-only members can still see matching cards.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c7f0dbe3f61d7a8e746c4df20adb068e6977824a">Search cards across the boards a member has joined</a></summary>

Search All Boards finds cards by plain text across active memberships.
Results link to their cards and paginate across boards. Public boards the
searcher has not joined are excluded, and assignment and custom-field
visibility still apply.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c9de2c29953fe15daa0345dd22591dba006b84aa">Run card rules from minicards</a></summary>

The Card Settings option Show on Minicard displays enabled card rule
buttons. Clicking a button runs the rule on that card and keeps the board open.
The option defaults to off.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9f9e3ddc87d88007d745719340699f0998f43108">Rename card attachments and replay names from History</a></summary>

The attachment rename form preserves the file extension and file contents.
Its History entry supports restoring, undoing, and redoing the filename.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7ddb808603dddb1e88d71ee8a2257160b887a744">Show At Risk reasons on opened cards</a></summary>

The At Risk row follows the Card pane's date order and visibility settings.
It explains the reasons that contributed to the score, including repeated
moves to an earlier list.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5d594fc55e06d1457a4c56e6ccda1d2cb9d2025f">Show Forecast dates on opened cards</a></summary>

The Forecast row shows the 50th- and 85th-percentile dates beside the card's
dates. It explains when there are too few eligible completed cards to forecast
and follows the card's date order and visibility settings.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/754ed3b85c9b262877c3b44c3c462ba5778d579d">Edit checklist items as text</a></summary>

Open **Edit as text** from [Checklist Actions](https://github.com/wekan/caddy-wekan-plugin/commit/cf685d865a5ee95eb8d438bbd275faab2e1381d3)
to paste or reorder checklist lines with Markdown checkbox markers.
Preview additions and removals before saving. Items matched by their
titles keep their IDs and metadata, and the saved edit can be undone
and redone from History.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ccd46937557ce32ee45ba2c11bf9207a4271b013">Replay bulk checklist edits from History</a></summary>

Restore, Undo and Redo replay saved bulk checklist edits, including
item order, completion and additions or removals. Replay checks for
intervening changes before applying the saved edit.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a3ad61837087448c35939bf40f4b188b4daf5ba2">Show Forecast dates on minicards</a></summary>

When Forecast is enabled on minicards, the date row shows the
85th-percentile date. The tooltip also gives the 50th-percentile date.
The forecast uses recent completed cards the viewer can access.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/73f3f3f577b7bc3eab782ac1eb9de28330481e93">Show At Risk badges on minicards</a></summary>

The badge follows the Minicard pane's date order and visibility settings.
Its tooltip explains the overdue dates, unfinished checklists, visible
blockers, and inactivity that contribute to WeKan's risk score.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ba563bad9ecc9ffe8d0e437c3ea795f7ae76f46e">Add Pomodoro controls to card details</a></summary>

The card's Time section runs work and break countdowns, with a longer
break after every fourth completed work interval. Completed work and
partial work on Stop add to the card's spent time and History.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7d53eccee6503e0bed8d85b5a792ad7554ed720b">Add Flowtime controls to card details</a></summary>

Start a Flowtime session, record interruptions, and stop it from the
card's Time section. Stopping adds elapsed hours to the card's spent
time once and records the change in History.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c71a06949ad21dd4e0148ac8d6f154d5aeb74f8f">Show Flowtime and Pomodoro badges on minicards</a></summary>

When enabled in Card Settings, the minicard's time section shows
interruptions for active Flowtime sessions and completed intervals for
active Pomodoro sessions.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3262a76279d2c3b756ef87d3beeadcc6b1982cac">Show Story and Task badges on minicards</a></summary>

The minicard's Scrum section shows a book for Story cards or a
check-square for Task cards.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c59f87275b1181a086fa6c122881d883297010d4">Edit dropdown options from the card picker</a></summary>

Add, rename, and remove options in single-select and multi-select
dropdowns. Renaming keeps existing option IDs so card selections follow
the new names.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/93ecd25f7001dce85ae1df7f708a14e2cedbeede">Edit string template settings from the card picker</a></summary>

Change a string-template field's format and separator. Existing items
are shown with the updated template and remain saved as entered.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/80a3cda219fb8a73a1ab15d0678dbef6a39c4f2d">Edit custom field currency from the card picker</a></summary>

Choose the currency for an existing currency field. The picker updates
the currency code and keeps saved amounts and other field settings.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5318f5d2add5a4714a48b1726de560fe2354433a">Show custom field date ranges in list headers</a></summary>

The card picker can include date fields in a list header range. The
badge shows the earliest and latest eligible dates and the tooltip
counts the open cards that have a date.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ebb84983f5589a830a280327c58f151f3c1e473c">Show numeric field ranges and counts in list totals</a></summary>

The list total tooltip shows the smallest and largest eligible values
and how many open cards have at least one such value.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0f3d296c231637105b1278be37677feaba0b30b6">Show numeric custom field totals in list headers</a></summary>

The card picker can include a number field in the list header total.
Each swimlane row sums its own open cards, respecting the viewer's card
and field access and each field's card kinds.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8f52fd2ec06fca54ace7c441b7228245d6bdc4df">Close the card kind picker after saving</a></summary>

Keep the picker open until the selected kind is saved and the card view
has refreshed.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3fc8b212260be50aefed593dd64467a0342f08e6">Assign Story and Task kinds from card actions</a></summary>

Choose Story, Task, or the ordinary card kind from Card Actions. The
card gains missing fields for the selected kind and keeps saved values
when switching kinds.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8b5740a62c7c9e5b1d13bf9a1a56b8ec2db03f4f">Edit custom field card kinds from the picker</a></summary>

Limit a field to Story cards, Task cards, or both. Card details and
minicards hide the field on other cards and keep existing values.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f51e6e552345a7a7064905deec52a026cc703ee9">Edit custom field access from the card picker</a></summary>

Board admins can set admin-only visibility and read-only values.
Ordinary members can see read-only values, and the card picker and
value editors enforce those settings.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2a7bdaac48ec1b5d551f7f6f7fe67371ab7dd237">Delete custom fields from the card picker</a></summary>

The picker asks for confirmation before removing a field and its values.
Shared fields and their values stay on the other boards that use them.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d13b5568112f42effa2d8cd4a80a06a528a8d537">Edit custom field settings from the card picker</a></summary>

The card's Custom Fields picker can edit a field's name and four card
display settings. The editor follows the field's existing permissions
and preserves saved card values.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/35d93ee3f8ba491542a72cc5a1f6d6980cb8d054">Preview farbfeld image attachments</a></summary>

The gallery and Excel exports preview farbfeld images with transparency.
The decoder rejects oversized or incomplete rasters.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d36d90b627f648e2911b79c2c169205074900e9a">Guard card dependency History replay</a></summary>

Dependency undo and redo preserve later changes to the edge list.
History replay checks source and target access and refuses missing or
archived targets before writing.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a696929fd481714e09425557eca115dc41ec3187">Verify dependency History restore</a></summary>

The REST dependency regression now restores a saved History row through
the board's History form and checks all dependency metadata.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f5f0400c9dd3f7c21cc286c046eee1dd1ada5048">Verify REST dependency History snapshots</a></summary>

The REST regression checks saved dependency additions, edits and removals,
including preserved edge metadata and omission of repeated no-op edits.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8b41346fa69cdb81c5ebd7c80e5d571490050833">Guard requester and assigner History replay</a></summary>

Undo and redo require the current list to match the saved snapshot, so a
later edit stays intact. Replay checks the board's field settings and
permissions and restores an absent list when undoing its first addition.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b78aa9f7bfbe762366d8950457fd261177cebda7">Edit card assigners with History</a></summary>

The Assigned By picker adds and removes board members and records those
changes in card History. Linked-card edits honor the source board's
settings and permissions.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b35470266a20677daed6ba2c8433c0f8c803a83a">Edit card requesters with History</a></summary>

The card's Requested By section can add and remove board members.
Changes appear in History, repeated clicks add no duplicate rows, and edits
from linked cards update the source when its permissions allow it.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0ac95b83af6ac49e04ddc8c71af60e39c4f820c8">Verify requester and assigner History restore</a></summary>

The card History HTTP test selects saved requester and assigner rows and
checks that the corresponding card fields are restored.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2147f28056b03471d21476cd542a84292665e598">Label requester and assigner changes in History</a></summary>

Card History uses the localized Requested By and Assigned By labels for
changes to these roles. The details show usernames for board members and
the saved ID when a name cannot be resolved.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/25699d97009f8288f441601708c07667554b47fd">Summarize voting and Planning Poker in History</a></summary>

Card History shows the saved voting question or Planning Poker estimate,
with localized labels. The summary leaves individual ballots out of the table.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/aa57deb47a8f691f95da2afd178320367a7b0690">Embed more attachment formats in Excel exports</a></summary>

Board and card workbooks embed bounded previews for additional formats
supported by the thumbnail route, including PAM and WBMP. Malformed files
are skipped, and formats Excel can embed directly keep their original bytes.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f052c2c60b892b0b3b087eab4cbb95379bec104f">Preview Wireless Bitmap attachments</a></summary>

The thumbnail route reads type 0 monochrome WBMP images, with support for
packed rows and multibyte dimensions. The authenticated HTTP test verifies
previews for both the WBMP media type and the filename extension.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d5e07b83816b7da64ac5d7c5d4907d809e4d6059">Preview Netpbm PAM attachments</a></summary>

The thumbnail route reads visual PAM images with grayscale or RGB samples,
including 16-bit samples and transparency. The original remains downloadable.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/306cee0be421425dd30524b86dc6f45df9d22af5">Preview PCX image attachments</a></summary>

The thumbnail route reads packed and planar PCX images with up to 16
header palette colors, 8-bit indexed images and 24-bit planar RGB.
Tests cover raw and RLE scanlines, invalid palettes and oversized runs.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f405279d1cde87d1af7e1a4b41b58123003c1e4e">Preview TGA image attachments</a></summary>

The thumbnail route reads raw and RLE indexed, grayscale and truecolor
TGA images. Tests cover palette offsets, pixel origins, transparency and
invalid raster data.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/088779a1ed4e15ab83d5c43c95e8eb8a6a5ae029">Preview Netpbm image attachments</a></summary>

The thumbnail route reads plain and binary PBM, PGM and PPM images.
Tests cover packed bitmap rows, grayscale and RGB samples, 16-bit binary
samples and invalid input.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e1c546cafd5463dff8b6345f6cc531e29b5ca038">Preview QOI image attachments</a></summary>

The attachment thumbnail route reads QOI images and preserves transparency
in PNG previews. Tests cover each QOI encoding operation, invalid image
streams and the attachment route.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/533e924c019ab7e4e0d8afe22c0814652d485188">Preview more bitmap-backed ICO files</a></summary>

ICO thumbnails now read CORE palettes, INFO color masks and V4/V5 alpha
masks. Tests verify RGB565 pixels, legacy transparency and the rejection
of overlapping channel masks.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a9ab93e278f9dda8c807e1be6c00e7bb5fc182b9">Preview bitmap-backed ICO attachments</a></summary>

ICO thumbnails can use uncompressed Windows BITMAPINFOHEADER frames as
well as PNG frames. They preserve 32-bit alpha and use the trailing
transparency mask for legacy icons. Tests cover both through the
thumbnail encoder and the attachment route.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/996201a6b8775f3ba41dd0ca00039d75fa6218dc">Preview PNG-backed ICO attachments</a></summary>

The thumbnail route selects the largest PNG frame with matching dimensions
inside an ICO and preserves transparency. Tests cover the download route,
frame selection and out-of-file offsets.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8c6f4e76497fa8b36551e10fa0b1b37a48d85fc7">Show readable card dependencies in History</a></summary>

Dependency rows show the localized relationship and the title of each
readable target on the same board. Missing and inaccessible targets keep
their saved IDs. WeLite displays the same information.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f5781093bedabe48344b8d79a8b22db488d7f0aa">Summarize bulk checklist edits in History</a></summary>

Saved bulk checklist rows show item titles, checked and unchecked states,
and translated labels for added and removed items.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d3e8982ff95151f18ce68f2f6bc5cb6576d7909f">Expand History summaries for rules and Scrum</a></summary>

Rule History lists every saved trigger and action, including those of
deleted rules. Scrum History names removed records from their previous
snapshots. Both summaries match WeLite's existing behavior.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a3fdd629a97d497194892429726e07e0fd06bd36">Honor JPEG EXIF orientation in attachment thumbnails</a></summary>

JPEG thumbnails now follow the photo's stored EXIF orientation, including
rotations and reflections. Tests cover both metadata byte orders and verify
the dimensions and pixel placement of rotated previews.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/6b9552737ff7be3e7ade7747d1c8f1e298a82433">Match Scrum board planner container metadata in WeLite</a></summary>

WeLite now returns Scrum metadata and revisions for swimlanes alongside
lists, matching the Weddy board planner. Native HTTP verification covers
both linked and CLI SQLite in WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/cf8c2e0b41dc7f11175f8d0613df668e00841433">Match Azure DevOps Boards CSV import in WeLite</a></summary>

WeLite now accepts the flat and tree-query CSV layouts that Weddy imports.
Native HTTP tests verify parent links, lists, lanes, completed work and
numeric custom fields. Chromium verifies pasted and uploaded CSV in WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/1b2a86df3eed3b171783ca6d29285190d0e66e3e">Match Microsoft Lists CSV import in WeLite</a></summary>

Both HTML5 import pages accept uploaded or pasted Microsoft Lists CSV.
They create lists from statuses and carry over dates, labels, people and
custom columns. The import report identifies skipped metadata and invalid
dates.

Thanks to xet7 !

</details>

- [Update minimatch in the browser test harness](https://github.com/wekan/weddy/commit/3538361a92afe8265a69eba0e95e1a75dcd8d7e1). Thanks to dependabot and xet7.

<details>
<summary><a href="https://github.com/wekan/welite/commit/0e410fcdc4bf330aee95affbc1674c66a3dcbe03">Verify Microsoft CSV downloads from the board menu</a></summary>

Chromium downloads Azure DevOps Boards and Microsoft Lists CSV files with and
without selected custom fields in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/9d66bc50e29456f8952b7e013f432d879c37270b">Verify Microsoft Lists CSV exports</a></summary>

Shared Chromium coverage verifies selected dates, zero and false values, and
clean custom headings that avoid built-in name collisions.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/6661fc9fab407cc278b67e9b58a66b8ad2595b1c">Verify Azure DevOps Boards CSV exports</a></summary>

Shared Chromium coverage verifies work item type, state, escaped description
HTML, checklist completion and selected custom fields in both apps.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/077002035034322974e79a4cca545fc93dc592c6">Preserve Notion CSV custom field values</a></summary>

Shared Chromium coverage verifies multi-select dropdown labels, checkbox
captions, integer values, and exclusion of unselected custom fields.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/2b5f32688a8b862338b994be8795db0d1e947fd0">Verify Pivotal Tracker CSV priority and estimates</a></summary>

The shared suite covers dropdown labels, nonnegative estimates and field
selection in both apps.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/b77a05e38b2b9352df25af5a1a89a9cf3b30f5b9">Verify Quire CSV priority dropdowns</a></summary>

The shared export suite verifies the selected priority label and the Medium
fallback when custom fields are excluded in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3da84cd15de7fa6a1a7f12df3048bdfded1808c8">Preserve Linear CSV estimates and verify priorities</a></summary>

Shared tests verify dropdown priorities, integer estimates and field selection
in the Linear CSV export in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/0939ff3647bdd34930ba8cee6bce2a33e0e0ebc6">Verify Redmine CSV dropdown labels</a></summary>

The shared export suite verifies readable Priority and Category values and
omission of those fields when the custom fields group is unselected.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/f2798eed8d272dee8efa6e52972bd558643efe2f">Verify TickTick dropdown labels in exports</a></summary>

The shared export suite verifies that the folder and priority CSV fields use
the selected dropdown labels in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/43cb0c7b304681e1ec1e155467c60c272d59ebc0">Verify ClickUp CSV dropdown labels</a></summary>

The shared export suite verifies both single-select priorities and quoted
multi-select values in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4a6ef1ffd56a4137708794e045827af977eed463">Preserve numeric ClickUp priorities in CSV exports</a></summary>

The shared export suite checks priority codes 1 through 4, the blank fallback
and omission of unselected custom fields in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/befcac4e92b64061288a02085aae60fe14e2c34e">Verify TickTick CSV field selection</a></summary>

The shared export test verifies folder, priority and recurrence in both
apps, including their defaults when excluded.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/63c327c8cfbaf1b5632d301c5f44f341ffde7188">Verify shared Todoist CSV field selection</a></summary>

The shared export suite verifies start date and deadline columns, checklist
steps and comments, and exclusion of unselected groups in both apps.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/5f216488e7e819b2643551faab8ade91b11596de">Verify the full cross-board card move suite</a></summary>

Weddy and WeLite share the full Chromium spec, including the REST round trip
that carries a card's comment and checklist across boards and back.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/2e7de3841948c464ba24d480a71c12d64d070b60">Verify checklist move and copy menus</a></summary>

Shared Chromium tests verify that copying and moving checklists within and
between boards preserves completion, updates destination references, and
uses distinct Latin labels for the two actions. A round trip verifies that
activity card references follow the checklist while retaining their original board.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/088d9d4be74d3181966247a3d07a22b4ad3c9d26">Verify whole-column card visibility updates</a></summary>

Shared Chromium coverage verifies both visibility sides, their Scrum flags,
and preservation of personal label preferences in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/6d4ab817bb88526105bc2e9315f2fa4a3296f4d3">Verify swimlane height and resize locking</a></summary>

The shared Chromium suite verifies that dragging saves a viewer's swimlane
height, reload restores it, and the board lock hides the resize handle.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/8421673bb640dcc106527f1c9963de8cff632a11">Verify shared list width and resize locking</a></summary>

Chromium verifies shared list widths after a drag and reload, hidden handles
when locked, and both directions of manual resize in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1a0c418dae659c9711d66bbdb2a777b9d8d7b0cf">Verify notifications for all four card dates</a></summary>

Chromium covers received, start, due and end date changes through HTML5 and
REST in both apps. Clearing an empty date produces no activity or notice.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/eb13a19a5191db8ccfeffda289be87dacc6dc4d4">Notify watchers of REST card date changes</a></summary>

Setting and clearing a card date through REST records the same activity and
notifies watchers as the HTML5 route. Shared Chromium tests cover both routes
in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/eb1bd959de4a5f3ae694d3f9b2ad8f9483475fcd">Verify card due-date notifications</a></summary>

Shared Chromium coverage verifies that setting and clearing a card's due date
each sends one notification to a board watcher in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/78fda0a75d0be23e396d46e1a0cb8ca2dd258775">Verify fractional spent-time undo and redo</a></summary>

The shared Chromium test verifies that undo restores fractional hours at full
precision and redo restores zero in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/634ba70559892324d1124c086e23b7ade847430f">Verify undo and redo of card labels and assignments</a></summary>

Shared Chromium tests verify undo and redo of card label, member and
assignee changes in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/43894fc0c8f56effd91008f80c036fb4bd04f637">Verify undo and redo of checklist edits</a></summary>

Shared Chromium tests verify replay of checklist and item titles, checklist
visibility and item completion in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/c1ee4c9766c5c4c9b7cace4125b14f9e746e7a8d">Verify undo and redo of comment text edits</a></summary>

The shared Chromium suite verifies that History can undo and redo a comment
text edit in Weddy and WeLite.

Thanks to xet7 !

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/4ab585299f578b66173e70bae762217dbc8c4101">Verify undo and redo of list archive restoration</a></summary>

Shared Chromium coverage verifies that undo archives the list again and redo
returns it to the board in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6447b8664430976d16d8ba06e76467ab2a00d783">Record history when restoring an archived list</a></summary>

The shared Chromium test verifies the lifecycle History entry and the
watcher notification in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/c4790487df48ac5fde98525105fd4f8319959a96">Verify archive restoration respects list capacity</a></summary>

Shared Chromium coverage verifies that a full destination list refuses a
card restoration without changing its archive state or writing History.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/8f82751b49378e180342cccc1819bb6c5857d112">Verify undo and redo after card restoration to another list</a></summary>

Shared Chromium coverage checks that undo and redo replay the placement
and archive state in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/680fae5dd9e770790076ae62a25b46193ed3182c">Record history when restoring an archived card</a></summary>

Shared Chromium coverage verifies both the archive-state entry and the
old and new placement when a card is restored into another list.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/650a92f8e9f62196d8e17e52d8ac05f109fc7459">Verify card restoration to a different swimlane</a></summary>

The shared Chromium test verifies placement and the destination list watcher
notification when a card is restored to a swimlane-specific list.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/5877068a410ed8894a7df736573f35e0d7230f88">Verify the full shared notification suite</a></summary>

All 37 shared Chromium cases passed in Weddy and WeLite against FerretDB.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2c01746ce337903d75430a76fd707075525ab278">Notify only after a card membership change</a></summary>

Shared Chromium coverage verifies that adding or removing a member through
HTML5 notifies watchers and names the affected member in both apps.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0622286b9ed43ef7f5d5246da83f02f20a02e185">Keep original card label names in notifications</a></summary>

Shared Chromium coverage verifies that label addition and removal notices
still show the original name after the label is renamed.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fd650aa97cd0bad9a0c570c0771a18015fab4fa0">Preserve the original field name in creation notifications</a></summary>

Shared Chromium coverage verifies that an HTML5 or REST creation notice
continues to show the original name after the custom field is renamed.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/fb335c3c901ec495ccf87a5a219dc0fbbbeba7ea">Verify HTML5 archive and restore-all notifications</a></summary>

Shared Chromium coverage verifies that HTML5 Archive, single-card restore
and Restore all notify the destination list watcher in both apps.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9c6b037605e7b54761a6f609d660245ac0fd0407">Render card description changes in the notification drawer</a></summary>

Shared Chromium coverage verifies linkable watcher notices from HTML5 and
REST description changes, with no duplicate on an identical save.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/3d28fa69a6b6da084e0d0aea926b4ce09111df53">Share REST card title notification coverage</a></summary>

The shared Chromium test verifies both titles and one notification for
an actual REST title change, with no extra notice on an identical save.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/145c833cdb6497a43f73b4233bb5202e48217f92">Render card title changes in the notification drawer</a></summary>

The shared Chromium test verifies that changing a card title in HTML5
shows both titles and links to the card in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/801caf1ae1658bd3203c094ab1b276b1a514a423">Enforce custom field write permissions before notifying</a></summary>

Shared Chromium coverage verifies that a regular member cannot change an
admin-only field through REST and the refused change emits no activity.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4f01e39cde134c232ce51059058047072096ae73">Notify watchers of ZIP imports into existing boards</a></summary>

The shared Chromium test verifies one import notice for the existing board's
watcher in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/40398de703c99290f92dc70a680b5cc03ba5d7fc">Share board import activity coverage</a></summary>

The shared Chromium test verifies that REST board imports record one activity
attributed to the importer in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/a1ccf8a4321a69aa28245b9ba8f6fa64f00e02b1">Verify HTML5 custom field creation notifications</a></summary>

Shared Chromium coverage verifies that HTML5 and REST field creation both
notify the board watcher once and include the field name.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/4ef07577e431cd85c7642cb3a6891d7b87480c8b">Verify HTML5 custom field notifications in both apps</a></summary>

The shared Chromium test verifies watcher notifications when the HTML5 form
sets and clears a custom field. It also verifies identical saves add no notice.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/bd59b749baac047050cd3266f99d2d8877a2ff3d">Show custom field clearing in notifications</a></summary>

The tray uses the translated clearing message and links the card. Shared
Chromium coverage checks that repeating a REST clear creates no duplicate.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/87f7dd21d47a47221a37a7e19a80753d7f95815f">Record REST custom field value changes</a></summary>

The shared Chromium test verifies that a card watcher receives one notice
with the new value and that an identical retry adds no notice.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/301581e6881639c7ec19bf9c25f867786e1a5348">Notify watchers of custom field deletion</a></summary>

The shared Chromium test verifies that a board watcher receives one deletion
notice and the notification retains the deleted field's name.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e75154855eba39c626701ceec148a3d767492496">Notify watchers of REST custom field creation</a></summary>

The shared Chromium test verifies that a board watcher receives one notice
and the notification names the newly created field.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/03743bfbf4c7a24f6a0e844611f34863e6de018c">Preserve card watcher delivery after card deletion</a></summary>

A member who watches only the card receives its deletion notice.
Shared Chromium coverage verifies delivery in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5f9617d3520dfe043159da062cb8c7fb3ea44b86">Show deleted card titles as text in notifications</a></summary>

Shared Chromium coverage verifies that a list watcher receives one REST card
deletion notification with the deleted card's title.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/f87ecf1cfc880a2c71248b2261ea1eae590b11db">Share REST cross-board card move coverage</a></summary>

The shared Chromium test verifies REST card placement, source information,
move reason and destination watcher notifications in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/9deb5317fc8eb14750f9b58a336869a28dd36df6">Share cross-board card move notification coverage</a></summary>

The shared Chromium test verifies that the destination list watcher receives
the notice and the activity records the source board and list.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6350697c221af85b6bb9de4570921338cd93b7c9">Notify watchers when selected cards move within a board</a></summary>

Shared Chromium coverage verifies one notice per moved card for each
destination list watcher, including repeated submissions.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/a2edc2e8e2c9d7b92d72b11429de4faceafdf52a">Share REST card move notification coverage</a></summary>

Chromium checks the destination list watcher, recorded move reason, and
duplicate suppression in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/ebfa25e581c3e94e4472fbfe311e0b22e21dacd9">Share card creation notification coverage</a></summary>

The shared Chromium test verifies that creating a card through HTML5 or REST
notifies the list watcher once in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7e5b605110e16af2a081c5e06b7c6ba71f48e066">Include destination placement in card restore notifications</a></summary>

Shared Chromium coverage verifies that REST archiving and restoration and
HTML5 restoration notify list watchers in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/17cb004fdadd3ff161b46d77c94d04b4db57e2ef">Allow authors to delete comments on HTML5 cards</a></summary>

Card editors can delete their own comments. Shared Chromium coverage clicks
the confirmation and checks that the notification keeps the comment text.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c42811e1ab8948949c06214393b0e667f428dac6">Save the original text in HTML5 comment notifications</a></summary>

Shared Chromium coverage verifies that notifications for creating and editing
a comment through HTML5 retain their text after REST deletion.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/516a1c4c03bb70b57fab4f103909b71dfdfab0f0">Save the original text in REST comment notifications</a></summary>

Shared Chromium coverage verifies that the original comment notification
survives edits and deletion in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/1e99447221b933cfb2242aceb6a4eb779ecf5684">Share attachment deletion notification coverage</a></summary>

The shared Chromium test verifies that a REST deletion keeps the filename
in the board watcher's tray in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/0989202fe0a6ebb4bc8f38fdf54471c01c02dd54">Share attachment upload notification coverage</a></summary>

The shared Chromium test verifies that a card attachment upload notifies
the board watcher once and shows the filename in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b65e788fec547da3398b0511488f5392433b0386">Keep comment edits and deletions in watcher notifications</a></summary>

The drawer shows the saved text of each edit or deletion. Shared Chromium
coverage checks REST edits, identical retries and deletion on both apps.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0d591f0b532b669d6ab3d9fe74866141b5ed0a08">Notify watchers of REST checklist changes</a></summary>

Shared Chromium coverage verifies notifications for creating a checklist,
adding its initial and later items, and deleting it through REST.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f99f0f960ff6cfe3b9685a76dcde1d27e0ace7fc">Notify watchers of REST checklist completion changes</a></summary>

Shared Chromium coverage verifies item and checklist completion and reopening
through REST and HTML5. Repeating the REST request creates no duplicate.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f8524032491d22458117ff0b8702ff59a015f827">Notify watchers of REST checklist item deletion</a></summary>

The shared Chromium test verifies that the tray retains the deleted item title
and that retrying the delete creates no duplicate notification.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/279c583ffd229f4f9aedda7c96425c3f90c2d158">Notify watchers of deleted checklist items</a></summary>

The notification tray retains the deleted item's title. The same Chromium
test verifies the notice in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/59327998f14e7834cb39e892773fb14f8eff56aa">Retain the deleted checklist title in notifications</a></summary>

Shared Chromium coverage verifies watcher notifications for adding a
checklist, adding an item and deleting the checklist in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/55116b37a5797168c974e5b5c8bf8cc533c6c520">Share checklist completion notification coverage</a></summary>

The shared Chromium test verifies watcher notifications for checking and
unchecking an item, completing the checklist and reopening it.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1a645a0e1b92af48e01b814c4d94789247ca5eb0">Notify watchers of REST card assignment changes</a></summary>

Adding or removing a card member or assignee through REST notifies board
watchers and names the assigned user. Repeating a request creates no duplicate.
The shared Chromium test covers Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/19d7df4d527eb4d1ec107c17f8e9498168a21515">Share card label notification coverage</a></summary>

The shared Chromium test checks that adding or removing a card label in HTML5
notifies the board watcher once and names the label in the notification tray.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/fda17f94c237070ed4e622cda62c713d04ebeaf5">Share board creation activity coverage</a></summary>

The shared Chromium test checks that HTML5 and REST board creation each
record one activity for the creator, without a notification to the creator.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a511858d6fc814bb22edab41b61d83da9edeef54">Notify watchers of board membership changes</a></summary>

REST membership changes notify board watchers. The notification tray names
the affected member. Chromium verifies these notifications on Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/64b20500febb37f3d729de6995d7cd3e639adb22">Replay swimlane archive batches in History</a></summary>

Undo and redo use the saved card and template-list selection. A replay
refuses to apply if a selected item has moved or no longer has the saved
archive state. Chromium verifies undo and redo on Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c1269645ba571a7bbabc6d9fce25582fabeee8ac">Archive swimlanes and restore their archived batches</a></summary>

The swimlane menu archives the lane and its active cards. Restoring the
lane restores the cards in that archive batch. A retry resumes an
interrupted batch, and a completed operation notifies watchers.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8cb9e4dad7f662616dc75a6c7999b7c80efbe949">Notify watchers when lists or swimlanes are deleted</a></summary>

Deleting a list or swimlane records an activity and notifies board
watchers. The notification retains the deleted item's title. The shared macOS WebKit test passed on Weddy and WeLite. [Shared test](https://github.com/wekan/weddy/blob/a645a2766bb79802c1c798bf81c7177717bbf394/tests/wekan/weddy-specs/container-creation-notifications.e2e.js).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0f24220e159783e43fc2f33de71c57ddb7f4f158">Notify watchers when a list or swimlane is restored</a></summary>

Restoring a list or swimlane from the Archive records an activity and
notifies watchers. The shared Chromium test also covers archiving a list
through REST.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/790f9060d5fb1416f8d2059834e7e45a49f16168">Notify watchers when board and container titles change</a></summary>

Changing a board, list or swimlane title records an activity and notifies
watchers. The shared test covers repeated saves and excludes the author.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/8464f0ce6cd44f6c1496ce2a0f4d32cb9697e173">Share board watcher notification coverage for new lists and swimlanes</a></summary>

The shared Chromium case checks that creating a list or swimlane notifies
a board watcher once and skips the author. It runs against Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a41e73478b92f17ac14defddb0a258efafba311e">Show mixed label and member choices for selected cards</a></summary>

When only some selected cards have a label or member, the sidebar shows
a mixed state and offers both actions in a pop-up. WeKan's #6694 Chromium
case runs against Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8f6364ec5bd4d28c2281d1551846c6b9fefab293">Add and remove members on selected cards</a></summary>

The multi-selection sidebar can add or remove a board member on selected
cards while preserving their other memberships. The shared Chromium test
checks both operations and rejects adding a user outside the board.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/217614ec77da7f9b19a2cbf1f5cb17dae32830cc">Add and remove labels on selected cards</a></summary>

The multi-selection sidebar can add or remove a label on selected cards.
Weddy and WeLite run the same Chromium test for mixed selections and
invalid batches.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/ebf25a192e0228549e7135a08301edd40e777d50">Share the cross-board Move Card browser test</a></summary>

The test verifies that a comment follows its card to another board when
moved through the card menu. It runs against Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d2ef56af4d59001615b85c11a2661ac660582c7a">Rename swimlanes from their board headers</a></summary>

Board editors can rename a swimlane from its header. History records the
title change.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e00f79ee233269cc39a8fe2339ef32d655027829">Deliver webhooks to configured internal destinations</a></summary>

Outgoing webhooks use the internal destinations configured by a site
administrator. An entry matches one host and can restrict delivery to
one port. Delivery uses a direct connection with certificate verification
and rejects redirects. Other destinations follow the existing outbound
network rules.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/688f236e6e421c317a4510843db66b62ff6b627f">Omit the description section when disabled</a></summary>

The opened card hides the description section when its title and text
are both disabled in Card Settings.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b5bac80f6d9cdfee1017605c73753e3af9626d52">Honor opened card label and member settings</a></summary>

The board can hide labels and card members. Requested By and Assigned By
still follow their own settings.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/50d220d8b33bf2a40a52abd82345fdaee705a703">Honor opened card attachment settings</a></summary>

Card Settings controls the attachment gallery and can show the count
of live files in the gallery heading.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/759c77db17ae1e48e63ff29ffe14f89b31fe91a5">Honor board visibility for opened card sections</a></summary>

Checklists, subtasks and comments each follow their own board setting
on opened cards.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5542c6a78e732cf13c2af74090be5e0f6495c352">Show the cover image on opened cards</a></summary>

The opened card shows its cover when the board enables it. Minicards
continue to follow their own cover setting.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7f55b03b022f6267f93d24d1f12a696e0f61f08c">Honor checklist heading and count settings on opened cards</a></summary>

The Checklists section heading and total progress have separate visibility
settings. Individual checklists and their titles remain available.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/301596efde7276c18ce7d7c58036ef9c75e01d11">Honor minicard checklist header settings</a></summary>

Checklist titles and due dates follow separate visibility settings on
minicards.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8001523968718a0e5472bfd9d1e10017a8f55f54">Toggle the minicard list title from card actions</a></summary>

The card actions menu can toggle Show List on Minicard. For a linked card,
the menu offers the setting when the viewer can edit its source.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1f3a14266676a8958337c3716ab9a846b19294d2">Show list titles on minicards</a></summary>

Show the current list title in the configured Minicard order when requested
by the board or the card. The shared Chromium test covers the site setting
that suppresses the individual card choice without clearing it. The choice can also be saved through the
[cards update method](https://github.com/wekan/caddy-wekan-plugin/commit/ee16953f00d8eba7b2d769453dcd56976a994d58).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a2280f5b36ba932fcca93c904f5181d53387b019">Show parent card titles on minicards</a></summary>

Show the readable parent title or ancestor path above or below the
minicard title, according to the board's parent-card settings.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/35ef524eb374f00c93c1b8b9f95180088b2a8bff">Show subtask progress on minicards</a></summary>

The badge counts readable subtasks and marks completed and archived subtasks
as done. Linked minicards use the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/69077ab04b28300cd28ee4003c019295f34ae12a">Count text notes on minicards</a></summary>

The optional minicard badge shows the number of live text notes on the card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/24cc8e7975a42b1c380807c46177ac93a44539d9">List newest minicard attachments first</a></summary>

The minicard attachment list shows the five most recent live attachments
in newest-first order.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d87081c69a754a9cdd2bca33363065a95641c148">Show card stickers on minicards</a></summary>

Render sticker icons, names and highlights according to Card Settings.
Linked minicards show stickers from the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b1f782c8208e60fdcf30c43fa1818785b3159e09">Show Planning Poker on minicards</a></summary>

The badge highlights whether the viewer has voted and shows the estimate
after the round ends. Linked minicards use the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/bfcc48369582d29244ac8536b2ace0847c0b8fd9">Show vote results on minicards</a></summary>

Signed-in viewers can see positive and negative vote counts, with their
own choice highlighted. Linked minicards use the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/404f628c83c62f2e3a8ecfe261d285829f991acb">Show filled custom fields on minicards</a></summary>

When enabled, minicards show filled custom fields the viewer may read,
including field names where requested. Linked minicards use the readable
source card. The shared #6811 browser case covers
[whitespace-only values](https://github.com/wekan/caddy-wekan-plugin/commit/8698fdd49db8fdebc2d66e7580d81dbd13002a1f),
zero and unticked checkboxes.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/24443b736f7f8ee0d7c4fea8fa97f65fc9f25ddb">Honor minicard date visibility overrides</a></summary>

Received, Start, Due and End use the minicard's own visibility choice.
Boards without that choice use the corresponding card setting.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0379efcbf8385dcab2b4261afb55435e1db8d512">Respect the legacy minicard member setting</a></summary>

Use the board's member visibility setting when it has no separate minicard
choice. An explicit minicard choice takes precedence.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/29c617324c451625b9e746a5570cc2efead365a6">Honor site visibility for minicard controls</a></summary>

Site settings can hide minicard collapse and card actions across boards
while preserving each board's own choices.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/999d27734d1fb2323ffadf31f43d46056d99d77b">Open card actions from minicards</a></summary>

The minicard menu button opens the existing card actions for card writers.
Card Settings controls its visibility. Chromium checks that the menu opens actions
for the selected card in both Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/910ce71fb7ee6c8ee73dfa0764868931966c7088">Link to readable sources from minicards</a></summary>

Linked minicards can show a direct link to the readable source card or board.
Card Settings controls the link's visibility.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e71428649b1807deb7570aeccde4bfee1582c572">Honor minicard collapse visibility</a></summary>

Disabling minicard collapse hides its control and keeps cards expanded.
Re-enabling it restores each user's saved folds.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/72659dd8bef10eb851a2c52f018d0dd5dd8da4ac">Honor minicard cover visibility</a></summary>

Card Settings can hide minicard covers. When enabled, the cover appears
immediately below the title.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6795ad392c17bae7c62ffbcc15025f5fba213c82">Show board labels on minicards</a></summary>

Minicards show board labels in the configured position and honor the user's
label text preference. Linked minicards use labels from the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/609600dd4702d71a1e36f62a636f7bafe0710c49">Show swimlane names on minicards</a></summary>

Show the swimlane name in the configured Minicard order when enabled.
Linked minicards use the swimlane of the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d7eb1bc465a23ea22bfa0757bf430e5347e19824">Show card sorting numbers on minicards</a></summary>

Show the card's stored sorting number when the board and Minicard settings
both enable it.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f225c38665082fc6ae8d531292370c7cef2b3abb">Show comment counts on minicards</a></summary>

Card Settings controls the comment count independently of comment previews.
Linked minicards count comments on the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/70a94ca8e47edfc9829f4637c772772b586f4e19">Show attachment counts on minicards</a></summary>

Card Settings can show the number of live attachments on a minicard.
Linked minicards count attachments on the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4b601091c85faa955cbc2929db4a2efe7ebb0f6b">Show checklist progress on minicards</a></summary>

When enabled in Card Settings, show finished and total checklist items.
The count includes items hidden from the expanded minicard preview.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f89c53a72aa83bb1becbb2abc000d54c4f61e04a">Show description text on minicards</a></summary>

Show the card description with the board's text policy when enabled in
Card Settings. The heading has its own visibility setting.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3140dfcdf4103ef4de39bf0be58f05dfeac9bb0e">Show selected requesters on minicards</a></summary>

The Requested By badge shows free text and selected active board members.
Linked minicards use the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9cda250ed91157cb5be50f889e5cb7aeb8a3d3e8">Show assigned by on minicards</a></summary>

Show the Assigned By text and selected active board members in the configured
Minicard order. Linked minicards use the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1951ec9ff81d747940f33eaca9490a46dc24423c">Show spent time on minicards</a></summary>

Show the tracked duration and overtime color in the configured Minicard
order. Linked minicards show spent time from the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a90a2b242dd149ebc65233dd43317579969fa748">Show attachment names on minicards</a></summary>

When enabled in Card Settings, show up to five attachment names in the
configured order. Linked minicards show names from the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c53d87553eaf887589daafc50f909aba313a6b3e">Show the creator on minicards</a></summary>

When enabled in Card Settings, show the creator's avatar or initials in the
configured order. Linked minicards use the creator of the readable source card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9d6c402017ea4116f094ef8d946b58dc77aad753">Show card numbers in minicard titles</a></summary>

The Minicard setting controls the number in the title. It uses the board key
when valid and the source board and number for linked cards the viewer can read.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/56503c99dc5508124ce9b19b016bc5e322de6f9d">Show visible dependencies on minicards</a></summary>

The badge follows the Minicard pane's visibility and order, uses a readable
linked card's source, and counts live targets the viewer can read.

</details>

**In short:** Weddy is **Caddy with the WeKan, FerretDB, Gitea and rclone
plugins** - WeKan **written in Go**, no Node.js - built with **xcaddy** from
upstream Caddy and the plugins, and released with its source **with and without
history** and binaries for **every platform**. It serves **many WeKan domains**,
each with its own data, kept by the SuperAdmin in Weddy's own **Cloud Panel**,
and is built and tested **locally** with **EVERYTHING** tests: WeKan's and
Gitea's own. WeKan's fixes of **CrossBoardExportBleed**, **ListLockBleed**,
**ListLockAttachBleed**, **GroupLinkBleed**, **UploadBleed**, **StampBleed**, **AdminFieldBleed**, **FrameBleed**, **RaceBleed** and **AssignedBleed** hold in Weddy too, and refused attacks show in **Problems**.
WeKan's **change history** and **Scrum** sprints and reports are in Weddy too.

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/95982b3bfa6ab96f0aaeb0313f46f8b5072081b8">Export standard Jira priority labels as native priorities</a></summary>

A single recognized priority label also supplies the Jira priority field.
The export retains all original labels, including conflicting priorities.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8343d97e066f67b7ff8de7d51db79fa461a4acd0">Export Jira vote counts and affected versions</a></summary>

Jira export maps selected positive integral vote counts and affected-version
labels back to their native issue fields.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f84961262f25ba2cb0f0ca432e6a66feaabf9ec5">Preserve watchers in Jira exports with people selected</a></summary>

Jira exports include resolved card watchers when People is selected.
The exported watcher list uses the board's existing export anonymization.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0a2efc4681ca536312015b867e0a4c286ba8ac1c">Include Jira worklog authors in import member mapping</a></summary>

Jira worklog authors participate in member mapping even when they appear
only in the worklog. Their display names are available during mapping.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/de5b727f765699dfdc5edc5dccdbc128c4ede5a3">Include card worklogs in Jira exports</a></summary>

Jira exports with dates selected carry manual time entries alongside the
card's total tracked time. The people and comments selections control
worklog authors and notes.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0268e5e70da883dd4f25098b43e504d3302ade0f">Include closed sprint memberships in Jira exports</a></summary>

Jira exports with Scrum selected carry closed sprint memberships alongside
the current sprint. They use a closed sprint's actual start date when
available, so reimport can reconstruct partial snapshots.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4a28ebbebcb97c4de4d6ddd5495d018a96c2ce95">Reconstruct closed Jira sprint snapshots on import</a></summary>

Closed Jira sprints with usable dates keep their card history. Start and
close snapshots use the exported Sprint and status changes and are marked
partial. The import reports sprints without usable dates.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8a8c84e53c05d8f13e142bc12fed34edda167350">Link Jira subtasks listed only by their parent</a></summary>

Jira import can link a subtask card from its parent's subtask list by
issue ID or key. Explicit parent references take precedence and conflicting
inferred parents are reported.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6cbc98b4a42e09d65110c7f50cb07acfbe5e5eae">Report missing Jira attachment URLs and deduplicate subtasks</a></summary>

Jira imports report attachments without web download addresses. Subtasks
already imported as cards are omitted from the parent issue's checklist.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/428ae19092ca9bc3d4f9e02c58889610bf61e012">Copy Jira issue web links into imported descriptions</a></summary>

Jira issue exports that include remote links preserve HTTP and HTTPS
references in the imported card description.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/57e4310e147459680a074c9d104f79ed7d2a4600">Import Jira worklogs as card time entries</a></summary>

Jira worklogs retain their date, hours, author and note. A legacy entry
accounts for remaining reported time when the export includes only part
of the worklog. The import reports missing entries.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9894578bb7f9f2121822cb56d8bc17901553f093">Import Jira watchers, affected versions and vote counts</a></summary>

Jira imports pass watcher identities to the member mapping, label affected
versions and retain positive vote counts as a numeric custom field.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b817ad450c6bd0dd42ad58c019a8c6bbb407959f">Preserve Jira wiki image references and inline effects</a></summary>

Jira wiki imports convert image references, citations, superscripts and
subscripts. Image references with thumbnail options stay in their table
cells.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/66c4d1656576dd8bba06144bc9e351ee46a565f8">Preserve Jira wiki quote blocks and autolinks</a></summary>

Jira wiki imports preserve block quotes, panel contents, separator lines
and standalone links. Insertion markup retains its text.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/99fa1c7dff80deb34cc8aea1e57dd00e628fa0b3">Convert Jira wiki tables on import</a></summary>

Jira wiki tables become Markdown tables, including headerless tables and
rows with missing cells. Links and literal pipes in inline code stay
inside their cells.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/701c53cf4d57999e6027e5e4c22a43cba494a0ef">Convert common Jira wiki markup on import</a></summary>

Jira descriptions and comments convert headings, lists, quotes, links,
mentions, emphasis and code to Markdown. Text marked as Markdown by WeKan
is kept as exported.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/46742c1ab9ec4275b20c59410a76b261d2f28854">Export native OpenProject estimates and progress</a></summary>

Selected numeric custom fields populate OpenProject's native estimated time,
progress percentage and story points, including zero. The existing custom
field values also remain available in the export schema.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/86c03456bb995380e6c5602e4bd6282c96bd0f89">Export issue time estimates in GitHub, Gitea and Forgejo JSON</a></summary>

Selecting custom fields includes readable Time estimate (hours) values
as seconds in issue JSON.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/79b12808538178f2c6cef389cc86b27e155d6564">Export tracked time and estimates in GitLab issues</a></summary>

GitLab export writes selected spent time and the readable Time estimate
(hours) custom field as seconds in the issue's time statistics.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6de3f7f78074ea2e40737dff7a6b67903bfbe81b">Map the configured Scrum estimate to Taiga story points</a></summary>

With Scrum and custom fields selected, Taiga export uses the readable
numeric estimate field configured in points, even under a different name.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8053d9dcbfe0f345d3fe8f2cca32a92dbc15516c">Use imported Taiga story points for Scrum estimates</a></summary>

Taiga imports select the numeric Story points field as the Scrum estimate.
Only roles that count toward points contribute, and zero remains an estimate.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/13c6fdc51c046c9c649bbfc69eb07750606d6977">Export Scrum iterations to Pivotal Tracker CSV</a></summary>

Pivotal Tracker CSV includes selected Scrum iteration assignments and
planned dates. Cancelled sprints are skipped. The estimate column also
preserves integer story points, including zero.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c011c3db694da36e55682b015376ac4c215469ac">Export Scrum cycles and milestones to Linear CSV</a></summary>

With Scrum selected, Linear CSV includes the card's cycle number, cycle
name and planned dates, plus its first release as a project milestone.
Cancelled sprints and releases are skipped.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cbafaf664b0f220684769dcd785aa7d01c4ab847">Import Linear cycles and project milestones into Scrum</a></summary>

Linear CSV imports keep cycles separated by team, carry planned dates, and
link project milestones as releases. The report explains why completed
cycles are skipped and why other cycles and milestones become planned.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4b81806840fa185665128fae42d66694439e4b2d">Report Trello Power-Up records omitted during import</a></summary>

Trello JSON and ZIP imports report the number of omitted board Power-Up
records and affected cards in Recovery. The report contains counts only.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/256ae4fe415af1ea83c90fcaed422d049f6e3b59">Import Pivotal Tracker iterations and Scrum estimates</a></summary>

Pivotal Tracker CSV imports map unfinished iterations to planned Scrum
sprints and story points to the numeric estimate field. The import reports
finished iterations skipped due to missing snapshots.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f6c7674283fac11d2bb77487afdc86e788e6588c">Import Asana milestones as Scrum releases</a></summary>

Asana milestones become planned or released Scrum releases. The import
preserves planned dates and the completion date, links milestone blockers,
and reports absent or conflicting assignments.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/51233287089a79bfe75dca1ce24c7ea1e6b236fd">Import GitLab iterations and milestones into Scrum</a></summary>

GitLab issue imports map iterations to sprints and milestones to releases,
preserving shared assignments and planned dates. The import reports current
iterations imported as planned and closed iterations skipped when snapshots
are unavailable.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2fc54de782a0cc7f1c0cabf0b399a3526eef6759">Use imported OpenProject story points for Scrum estimates</a></summary>

Native OpenProject story points select the imported numeric estimate field
and the points unit in Scrum settings. Zero estimates are preserved.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5325ef62f7f080a89b70bb07b6d6acf807db6530">Import OpenProject sprint and release assignments</a></summary>

OpenProject imports preserve backlog order and linked versions and sprints.
Active sprints become planned when the source has no commitment snapshot.
Completed sprints are skipped and the import reports these limitations.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/20787b19671969de41d3f4c93772ff60b3971208">Export OpenProject planning and work package fields</a></summary>

OpenProject exports carry sprints, versions, backlog positions, readable
custom fields, spent time and blocker relations. Cancelled planning records
are skipped.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/21a97b8086d0347206f135d1f85f035261f6bdf3">Preserve native Kanboard task fields on export</a></summary>

Kanboard exports include card colors, spent time and recurrence, and map
selected custom fields to Kanboard's estimate, score and reference.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8dbfeca76e71de02e2af74bff6d612ee2d5c27c4">Identify Markdown in Jira exports</a></summary>

- Jira exports declare their Markdown text format, so WeKan imports preserve descriptions and comments. The export comparison fixture also covers Jira issue links.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5ee3535c8a6712e5607eb1f42ac7ee11e7fe6a3b">Check Microsoft CSV export parity and preserve empty Wrike cells</a></summary>

- Azure DevOps Boards and Microsoft Lists CSV fixtures now come from WeKan's own exporters.
- Wrike workbook cells without a value stay empty, matching WeKan.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4decf7010ba390a938c34bf6a2277ffc9e88667a">Verify the Excel and CSV import pages</a>. Thanks to xet7.</summary>

The HTTP test recognizes the file input's class within the rendered class
list and verifies workbook upload, mapping and board creation.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7a6fc1094f4f49ace31bb452fd4d49c39905dfdf">Link Microsoft CSV imports from All Boards</a>. Thanks to xet7.</summary>

All Boards links to the Azure DevOps Boards and Microsoft Lists CSV import
pages when imports are enabled.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/16c3ecb2303f9d158c08cd000dd20dde69c37ea0">Import Azure DevOps CSV work items</a>. Thanks to xet7.</summary>

The Azure DevOps import page accepts flat and tree-query CSV. Work items
become cards with their board columns, lanes, parent links, people, labels,
dates, completed work and custom fields.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/be4b524f6a325c398176c23e6ee551f3b0143ec6">Import Microsoft Lists CSV boards</a>. Thanks to xet7.</summary>

The Microsoft Lists import page accepts CSV uploads and pasted CSV.
Status becomes the list, each item becomes a card, and people, regional
dates, labels and custom fields follow. SharePoint metadata and invalid
dates appear in the import report.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6f8f74638a4e6289324478ef58d3519b66695abf">Export Azure DevOps Boards and Microsoft Lists CSV</a>. Thanks to xet7.</summary>

The export menu offers CSV for Azure DevOps Boards and Microsoft Lists.
Azure DevOps includes selected work item fields, such as Story Points.
Microsoft Lists adds columns for selected custom fields.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/aa3d9ccc30a7c1770850d43a4c83f7eb2bbe5850">Preserve selected custom fields in Wrike workbooks</a>. Thanks to xet7.</summary>

Priority and Duration use Wrike's native columns. Other readable custom
fields use their own columns and retain numeric and Boolean values.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/19b92a34bd21ff3c0e3ba56e9482523e763e91ba">Preserve selected Businessmap workbook fields</a>. Thanks to xet7.</summary>

Businessmap workbooks restore selected native field values, including
priority and size, and add columns for readable custom fields. Parent
references use the parent's exported Businessmap Card ID.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/000864c9d1737d1ae267976b5603f61e0bc6857e">Preserve selected fields in monday.com workbooks</a>. Thanks to xet7.</summary>

Selected Priority values populate the workbook's Priority column. Other
readable custom fields that do not overlap native columns get their own
columns, preserving numeric and Boolean cells.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1f23d4180ff27f97f8a85cf0fc5304f538698200">Export task priority, estimates and completion to Teamwork.com</a>. Thanks to xet7.</summary>

Selected custom fields supply Priority, Estimated time and Status in
Teamwork.com workbooks. Estimates in hours become hours and minutes.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/97efab46a47b3f4d627ccfe7033f1254d6db796c">Export progress and priority to Microsoft Planner</a>. Thanks to xet7.</summary>

Selected custom fields supply Progress, Priority and Completed By in
Planner workbooks. The selected completion state also controls whether
a past-due task is marked late.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/be2904efa14223055f286e5ca6f31bb7f11679ff">Export task estimates and priority to Super Productivity</a>. Thanks to xet7.</summary>

When Custom Fields is selected, Super Productivity backups map
Time estimate (hours) to milliseconds and Priority to the native task
priority.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/039f4b6d85b5b43ca1c2952bc9f6959039348635">Map selected custom fields to Tasks.org backups</a>. Thanks to xet7.</summary>

Tasks.org exports include the selected Priority and Estimate (hours)
fields as the native task priority and estimated seconds.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ac50c32597f21dc0aff8928cb08a955819ddf0ae">Preserve custom fields in Obsidian Kanban exports</a>. Thanks to xet7.</summary>

Selected custom field values export as indented inline fields in Markdown.
Recognized Priority values use Obsidian Tasks emojis. Line breaks in field
names and values become spaces to keep each field on one card line.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b37e76359d3adbccc0dd3a46ebdd4d570d46d9ca">Map selected custom fields to Vikunja task status</a>. Thanks to xet7.</summary>

Vikunja ZIP exports map readable Done, Percent Done and Priority field
values to native task completion, progress and priority when Custom Fields
is selected. Progress is capped at 100 percent.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a58891a81a1fd666a437325d2e9f64dd626fb675">Preserve selected custom fields in Focalboard exports</a>. Thanks to xet7.</summary>

Selected custom field values export as Focalboard text properties and
can be imported back, including zero and false. Omitting Custom Fields
removes the corresponding property definitions and card values.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/2c5ae91acef556f1d3220d4d71063807df0c2add">Verify ambiguous source lists in Scrum snapshot imports</a></summary>

Shared Chromium coverage checks that duplicate source list titles prevent
a name match, even with one destination list of that name.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/0bbfbd2c879cb3a5ddcdd13ef1e79ef6e4a4cbe1">Verify missing Scrum snapshot card reports</a></summary>

Shared Chromium coverage distinguishes a missing card from a matched card
whose snapshot list cannot be matched.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7fb13314846a1ecc8937a8b4234df4ae684372b0">Restore stored Scrum numbers during History replay</a></summary>

Shared Chromium coverage checks that an import changing one card can be
undone and redone, restoring its integer backlog rank.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/fcd0e1ef4fa8614c7f7b0c7962549e785ea5a9fb">Verify Scrum event follow-up transfer losses</a></summary>

Shared Chromium coverage checks that an unmatched follow-up card is reported
while the event and its matched follow-up card are imported.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/8dd6d4a3868b270df91776a2db244c7e59d2a5c2">Verify active Scrum import replay checks board settings</a></summary>

Shared Chromium coverage checks that redo restores an active sprint and
that mismatched board settings reject the whole replay.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b8a25472a4f80e8f1b9347512edd43eccff05dda">Verify cancelled Scrum sprint import replay</a></summary>

Shared Chromium coverage checks that redo restores a cancelled sprint’s
reason, cancellation time and start snapshot within a mixed import.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/d26df0dcd51eea054455332726d45792b51e8503">Verify daily observation replay in mixed Scrum imports</a></summary>

Shared Chromium coverage checks that one undo and redo handles a closed
sprint, release, lifecycle snapshots and daily observation together.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/15fc693cca9d8a1f701dab8776eb26bd8906053f">Verify mixed Scrum import replay restores card assignments</a></summary>

Shared Chromium coverage checks that undo clears imported card assignments,
redo restores them, and both operations advance the card revision.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ea1b95c8dfcdf9bc117265b3b95c64a286c686b9">Verify Scrum event batch replay and external references</a></summary>

Shared Chromium coverage checks event replay with imported planning records
and verifies that an event outside the import prevents undo without partial writes.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/3f8238c8e810fa124f2c5e532e5a9ddc39929045">Verify Scrum planning import batch replay</a></summary>

Shared Chromium coverage checks that one undo removes an imported sprint
and release and one redo restores both with their original IDs.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/af1d5b0510b211de32e1f15f8abd50dee1926111">Replay imported Scrum daily observations with History</a></summary>

Undo removes imported daily observations with their sprint, and redo restores
them with their recorded card estimates. Shared Chromium coverage runs in
Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/00880f5ed541a89b9e6b5bb6bde2162ea415ad2a">Verify History replay of imported closed Scrum sprints</a></summary>

Shared Chromium coverage checks that undo removes an imported closed sprint
and redo restores its ID and both lifecycle snapshots.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/cc99480d93fe011ab093c276fb2623dc44122ed6">Verify undo and redo for a standalone Scrum sprint import</a></summary>

Shared Chromium coverage checks that History removes and recreates a
planned sprint imported through the Sprints view, retaining its ID.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/530db837975c5a12717cde3dca1c312753b3a9f0">Verify daily Scrum snapshot settings during import</a></summary>

Shared Chromium coverage checks that preview and apply reject an observation
whose estimate unit differs from the matching sprint start snapshot.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/aff6f5814a66c8bed0e6c3ac207f721731f90ede">Verify inconsistent Scrum snapshot dates are rejected</a></summary>

Shared Chromium coverage verifies preview and apply reject a snapshot date
that disagrees with sprint completion without writing planning or History.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a306ccb5d4b17aecf988218c2a4bc1b6eeb196f6">Verify standalone swimlane copies with Scrum planning</a></summary>

Shared Chromium coverage checks copied lists and cards, the destination
sprint reference and fresh Scrum revisions.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7bd3639a97a9fba6713622a72f62b7ca58a17deb">Verify standalone list copy Scrum metadata</a></summary>

Shared Chromium coverage checks that a standalone list copy retains the
Scrum category at revision 1 and copies its cards to the destination swimlane.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/acfacf599d0401dbccc64a3eedda7bec3524dd41">Verify Scrum planning remapping during swimlane moves</a></summary>

Shared Chromium coverage checks that moving a swimlane remaps its sprint
and release, preserves its purpose and advances the revision.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/11fb1a52aef3816a059123ab5d42d733ae4e0059">Verify standalone swimlane moves preserve Scrum purpose</a></summary>

Shared Chromium coverage verifies that a standalone swimlane move applies
its new title and retains its Scrum purpose and revision.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/94e79e0cafd20942835d023879eac1c207c6e60e">Verify Scrum transfers reject cyclic rollover chains</a></summary>

Shared Chromium coverage checks that preview and apply reject cyclic sprint
rollovers without adding planning or History records.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/d018d6b4552fca8e54892083f90ac509e47e5200">Verify omitted rollover targets in Scrum imports</a></summary>

Shared Chromium coverage checks that the import reports a rollover target
whose sprint could not be imported.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/9ad09c8a00822f0a49abdfa48ba666e64eba489e">Verify Scrum imports skip unavailable estimate fields</a></summary>

Shared Chromium coverage checks that a missing estimate field skips the
affected sprint, reports the loss and preserves the rest of the import.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/de258537b974e3c94fa8db3c8ae1dfd36de5a5fb">Verify remapped Scrum snapshot estimate fields</a></summary>

Shared Chromium coverage checks that imported snapshots and daily
observations point to the destination’s matching numeric estimate field.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1bec09d1bd1cb0298027f2019a960979c7e02ead">Verify saved Scrum import loss reports</a></summary>

Shared Chromium coverage verifies that board administrators can retrieve
the report for a snapshot row whose list could not be matched.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/8df8953cb7f21c55ccc0867c70cdcae1ab44c390">Verify partial Scrum snapshots on unmatched lists</a></summary>

Shared Chromium coverage checks that imported snapshots become partial
when a list cannot be matched and excludes its card estimate from totals.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/3dffdccfef7b37ecc1aa3c95a4acf6ffe97f87cb">Verify a single History entry for Scrum transfers</a></summary>

Shared Chromium coverage checks the board History entry for an applied
Scrum transfer and verifies that a repeat import adds no new entry.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1284d68e71edb7b3851008c33d45485e42e4ed96">Verify restored daily observations after Scrum transfer</a></summary>

Shared Chromium coverage verifies that a daily observation survives
import and export with the destination sprint, card and list IDs.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/33c44108be0c9e976eb9eac562ec152b089a3178">Verify restored Scrum snapshots after transfer</a></summary>

Shared Chromium coverage verifies that an imported closed sprint exports
both snapshots with the destination card and list IDs.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/27ac3c0eee18ee41bff23ced33ce7e9700a4abe6">Verify Scrum transfers applied from the Sprints view</a></summary>

Shared Chromium coverage checks that the Sprints view leaves the board
unchanged on preview and creates the sprint after the import action.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b2431a889c4cd1007e372219dde5542d56d0777c">Verify repeatable Scrum event imports</a></summary>

Shared Chromium coverage checks imported events’ sprint and follow-up card
references and verifies that a repeat import matches the existing event.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ffc26769b94d3a4e8806eb7bcd11d79b36e87697">Verify Scrum transfer card updates on repeat imports</a></summary>

Shared Chromium coverage checks that Scrum transfers save a card’s remapped
assignments and keep its revision on repeat imports.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/fcc50bfeccfd00339904c97ab6bd3d7070592fc9">Verify repeatable Scrum planning imports</a></summary>

Shared Chromium coverage checks that the transfer API creates planned sprints
and releases at revision 1 and matches them when the same file is imported again.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/466cd992638d82b28f68e8aa6016f75ca80cc558">Verify ambiguous Scrum release previews</a></summary>

Shared Chromium coverage checks that an ambiguous source release is
reported and that the existing card assignment stays intact.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/dd76fb1ff5e115ac49478a3bcffaeb7339daad0e">Verify Scrum file previews through the Sprints view</a></summary>

Shared Chromium coverage opens Sprints from the board menu, selects a JSON
transfer file and checks the preview while leaving the board unchanged.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/628c2f5824d6e460ff2d94aab3c71daddb7f55c2">Verify daily observations in Scrum transfer previews</a></summary>

Shared Chromium coverage checks that a preview counts observations for
new sprints, skips matched sprints and leaves observations unwritten.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1eb0c9cb6f4dc87a19ed9b0a2d6af9b8c0ab30f7">Verify card matching in Scrum transfer previews</a></summary>

Shared Chromium coverage checks that a board export matches a card by
number and title, reports unmatched cards and leaves the destination intact.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/be24e4f76c7c0a612750755506d52d371d712a29">Verify Scrum transfer planning previews</a></summary>

Shared Chromium coverage checks that preview identifies new and matched
sprints and releases without changing the destination board.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ce72f24b9e959cc563bef2420d6c8e53a9e1f10c">Verify sprint rollover targets in REST board copies</a></summary>

Shared Chromium coverage checks that a copied closed sprint refers to the
destination copy of its rollover sprint.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/17332d8824dad31f4c30bf5b814dedf50e9e7d8f">Verify Scrum settings in REST board copies</a></summary>

Shared Chromium coverage checks that a REST board copy preserves the
Scrum enablement and product goal and starts at settings revision 1.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a80b2a32342b9898bb3d3ed56a4b0b0e65b7ba03">Verify Scrum event references in REST board copies</a></summary>

Shared Chromium coverage checks that a copied event retains its review
details and refers to the copied sprint and follow-up card.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b40bcc7e74672d55566483681a88f7dab1812af8">Verify daily Scrum observations in REST board copies</a></summary>

Shared Chromium coverage checks that daily observations retain their estimates
and refer to the copied sprint, card and list.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c087600809e11705d336864b339f25015179b882">Verify sprint snapshots in REST board copies</a></summary>

Shared Chromium coverage checks that a copied sprint’s start and close
snapshots refer to the copied card and list and retain the estimates.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f599178af1322afedca9ddc93056c36fa6a85aa9">Verify swimlane assignments in Scrum board copies</a></summary>

Shared Chromium coverage checks that copied swimlanes refer to the copied
planned sprint and release, retain their purpose and start at revision 1.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b6f651ad4db03c5b87da01d4d473c47f55aec0be">Verify card assignments in Scrum board copies</a></summary>

Shared Chromium coverage checks that a copied card refers to the copied
planned sprint and release, retains its backlog rank and starts at revision 1.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e4c294340dfe47541f852dfc0cf593c6d73498e9">Verify planned Scrum records in REST board copies</a></summary>

Shared Chromium coverage verifies that planned sprints and releases receive
fresh IDs and revision 1 and preserve the source records.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1dea01106af22ae94b99b7068d2730c8241301b7">Verify Scrum list categories in REST board copies</a></summary>

Shared Chromium coverage checks that a REST board copy retains the list’s
Scrum category, sets the copy’s revision to 1 and preserves the source.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/570dcb7d6c55a86a5c72a03450f52bb5d2226c30">Verify shared list Scrum metadata during swimlane moves</a></summary>

Shared Chromium coverage verifies that a cross-board swimlane move retains
the category and revision of the board-wide list copied to the destination.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/81f02ff1cc9f16b5620b28decce909d12e1deca5">Verify Scrum planning references on cross-board card copies</a></summary>

Shared Chromium coverage verifies sprint and release mapping and the new
copy’s initial revision while preserving the original card.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/83eab35d5a757b069ed46291c9479d74b0a728f0">Verify Scrum container History replay in both backends</a></summary>

Shared Chromium coverage checks swimlane undo and redo, list restore, and
the resulting metadata and revision in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/344b00c52efa65942c470e3c30060f1db291e587">Verify Scrum container metadata in both backends</a></summary>

Shared Chromium coverage checks list and swimlane writes, revisions,
planning references, read-only access and board data.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e70cb4ae9e2695ee5411e77184eb28e1f19443be">Verify the Scrum settings panel in both backends</a></summary>

Shared Chromium coverage saves and reloads Scrum settings, including
working days, accountabilities, estimate units and the completion policy.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/d743953f8f638206c003e579aaba85777a657472">Verify release and event editors in both backends</a></summary>

The same Chromium tests now pass in Weddy and WeLite for release editing,
event times and follow-up links, and cards counted in multiple releases.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/cf4d65784df74d90a647b91260e50abd38d06892">Verify cancellation from Sprints in both backends</a></summary>

Shared Chromium coverage cancels a planned sprint from the board and
verifies its stored reason and revision.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/674a4fc6f0646f76c4be87f6c080fd87caf51314">Verify Product Backlog paging and editing in both backends</a></summary>

Shared Chromium coverage checks rank ordering, pagination, and saving a
card’s sprint, release and other Scrum fields from Product Backlog.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/6a8561ebddf789d118396f1b8e47a2b428dfe158">Verify Scrum board data hides unassigned cards and estimates</a></summary>

Shared Chromium coverage verifies assignment-scoped board data, report
totals, and snapshot headers in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/27317ae9c9d4a5714b00f142da133ad9b38fbbd4">Verify Velocity snapshot comparisons in both backends</a></summary>

Shared Chromium coverage verifies grouped estimate scales and ensures
assigned-only readers see totals for their assigned cards.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/17871393a58af5f0baa4c4323c48b3796027240f">Verify Sprint Report snapshot totals and assigned-card scope</a></summary>

Shared Chromium coverage verifies card and estimate totals, planned
working days, and the partial snapshot visible to assigned-only readers.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/da77bc8c388d5453f56552088ab9533aab2766f9">Verify Sprint Report scope charts in both backends</a></summary>

Shared Chromium coverage opens Sprint Report from the board and verifies
the scope chart and the warning for incomplete history.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b1e6f63d814abec2d4628d99f815b5976c7caf3d">Verify Scrum scope replay and assigned-card totals</a></summary>

Shared Chromium coverage checks sprint membership replay, flags a missing
estimate change and verifies scoped totals for an assigned-only member.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c57d680a2bfc8cb9b609a95f58b7855bb469eaea">Verify selected-row restore of multipart Scrum history</a></summary>

Shared Chromium coverage verifies that the card row and the sprint row
of a multipart close can be restored separately.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a693e2c19445d605c8ac08f08e65d654155ca1a4">Verify multipart Scrum sprint close undo and redo</a></summary>

Shared Chromium coverage verifies undo and redo across both History rows
of a 1,000-card sprint close in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/9dd987c60cec1f08a98cb5880e5344d4847c3ef5">Verify Scrum sprint close replay and card conflicts</a></summary>

Shared Chromium coverage verifies undo, redo and restore of sprint close
and its card changes. A conflicting card edit leaves the close intact.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e1f1112124f17cec93a3d6962c6a554bbe501d82">Verify Scrum sprint close records its card changes</a></summary>

Shared Chromium coverage checks that closing a sprint records the sprint
and affected cards together and that retrying the close adds no duplicate.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a8e3288047872c99d7b92ad6acaa57c46533cdda">Verify Scrum sprint start and cancellation replay</a></summary>

Shared Chromium coverage checks undo and redo of sprint start and
cancellation, preservation of the commitment snapshot, and restoration of
the cancellation from History.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7e8b944537eec14078660dd0d4ec70c2b6162c4e">Verify Scrum sprint lifecycle history in both backends</a></summary>

Shared Chromium coverage checks the history of sprint start and cancellation,
including the preserved commitment snapshot and cancellation reason.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/abff7ac0de9e822b563f3fd1cdce7fa0bf16f121">Verify Scrum planning record creation replay in both backends</a></summary>

Shared Chromium coverage checks undo, redo and restore of a Scrum event's
creation and verifies that undo preserves a sprint still referenced by a card.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/d3441673c2425e45e93f6e2c502135beeede9092">Verify Scrum event edit replay in both backends</a></summary>

Shared Chromium coverage checks undo, redo and restore of an event edit,
including increasing revisions and the linked restoration row.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e85833add883a96ecd449186f736b3119908551b">Verify Scrum planning save history in both backends</a></summary>

Shared Chromium coverage checks creation and edit snapshots for sprints,
releases and events and checks that rejected saves add no entries.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e2048072d0d21984b67eeed36226ec2a61b9dd6d">Verify Scrum History restore waits for sprint rollover</a></summary>

Shared Chromium coverage checks that a pending rollover leaves board Scrum
settings and their revision untouched and that restore works after it clears.

</details>

This release fixes the following CRITICAL SECURITY ISSUES:

<details>
<summary><a href="https://github.com/wekan/weddy/commit/0cd17f5d4a2a289faf6a4c8bfb1ad02fbf2eb0d3">Verify Scrum History restore permissions and references</a></summary>

Shared Chromium coverage restores board settings as an administrator and
checks that read-only access and deleted sprint references prevent changes.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c2d041a9f70fa68f623ad9265979e0cc37058e95">Verify Scrum metadata restored from History</a></summary>

The shared Chromium test restores a card's earlier Scrum metadata after a
later backlog rank edit and checks the linked restoration row.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e20b00755cc1712a13dd67f308bed64426f31127">Fix Scrum settings History replay</a></summary>

Accept stored integer working days when undoing and redoing board settings.
The shared Chromium test verifies settings replay and card sprint moves
in both backends.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/627503d51b1698afb82610000482682a3f4ab6ba">Verify stored Scrum daily observations in both backends</a></summary>

The shared Chromium test reads observations as an assigned-only member
and verifies scoped totals in daily history and the Excel download.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/13d534161a9137895f5b54aa40dbba8a0dfc9451">Verify single-sprint reports in both backends</a></summary>

The shared Chromium test checks the selected sprint, assigned-card totals,
working days, estimate settings, and PDF download.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/27e69c32f8250a3e14039ce2c4b7fabb043b5208">Verify Scrum sprint close in both backends</a></summary>

Shared Chromium coverage checks final snapshot rows, rollover eligibility,
historical sprint membership and retrying a close.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ad5624131efd46d4ac2ee925f1d8895eb2ee3820">Verify Scrum sprint cancellation in both backends</a></summary>

Shared Chromium coverage checks cancellation reasons, stale revisions,
and preservation of the initial snapshot in the exported sprint.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b52e011d30db51dd29086d368e1d84cc67d23822">Verify Scrum sprint start in both HTML5 backends</a></summary>

The shared Chromium test starts a sprint and checks that its exported
snapshot retains the estimates and completion states at the time of start.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/c5d47a1847b0321dc5bf5c0554345069b0f4fd45">Verify Scrum planning records in both HTML5 backends</a></summary>

Shared Chromium coverage creates and edits sprints, releases, and events,
then checks dates, revisions, and board-scoped follow-up cards.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/bf2bc734c13e5e692941d802f986a1cc3a47d872">Verify Scrum card editing in both HTML5 views</a></summary>

Shared Chromium coverage saves a sprint move, release and backlog rank,
then checks past sprint membership and stale revision refusal.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/75015f389e4bd558348bcedc9225769ae8268e2b">Verify Scrum values on cards and minicards</a></summary>

The shared Chromium test covers independent visibility, sprint and release
names, zero backlog rank, and escaped acceptance criteria.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/edea6922235eaf63671b4eea36bee0264ba8f845">Verify Scrum settings in both HTML5 views</a></summary>

Shared Chromium coverage checks independent Card Settings visibility and
refuses stale, invalid, active-sprint, and read-only settings changes.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/e79e998b49f40a62277d89aff889788f2282fb05">Verify Scrum transfer in ZIP exports</a></summary>

The shared Chromium test compares Scrum transfer data and loss reports in
full and card-scoped board ZIPs, the multi-board ZIP, and board JSON.
It also checks that field selection can omit Scrum from the ZIP.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/f5732b556edc9b05b590d856328baf32b06c41c4">Verify Scrum transfer in both JSON exports</a></summary>

The shared Chromium fixture checks full and card-scoped JSON exports of
sprints, releases, events, and daily observations with stored snapshot rows.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/62bd892e899af4032aa13ccc8ec52132dc80536a">Verify scoped Scrum velocity from stored snapshots</a></summary>

The shared Chromium test checks that the exported Excel totals use only
assigned cards when the sprint snapshot rows are stored separately.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/72c43b713a87eb5989611bff76a9a881beecac65">Verify custom-field History in both HTML5 views</a></summary>

The shared Chromium test undoes and redoes a REST custom-field edit,
then restores its Unicode text from the card History page.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0f86c26d69db3904211f711c151b5cf5d356337f">Verify REST custom-field History replay</a></summary>

The HTTP integration test edits an existing card field twice and verifies
undo, redo and restoration, including empty and multiline Unicode values.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/43b53f30cd10ef01a16c4f25e788f586bed679dc">Verify attachment restoration and original bytes</a></summary>

The shared Chromium test restores a removed attachment from card History
and compares the downloaded bytes in Weddy and WeLite's shared store.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/97f86a7ef5f0ec0c7fb27d617fe545cc943929fd">Verify removed attachments in card History</a></summary>

The shared Chromium test uploads a file, removes it with REST, and checks
that card History displays its filename in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5549d9c0064326c6f99f9f671d1cad4cfd6e10e8">Restore removed comments from card History</a></summary>

The shared Chromium test verifies that a deleted comment returns with its
original ID, author and text in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/ecba11b7a26a04e20db0a16d361fc69e83a83ea8">Verify removed comment snapshots in History</a></summary>

The shared Chromium test deletes a comment through REST and verifies the
original author and text in the recorded removal.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9b176d9357bc02004cf956a1063a6318a60d2a28">Edit comments from the opened card</a></summary>

The shared Chromium tests verify editing comments from the card and via
REST and restoring the earlier text in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/cbbf8fe0fb51925f53fd2671f3fa4c0b19d3b9ea">Verify comment History after REST edits</a></summary>

The shared Chromium test edits a comment through REST, then restores the
earlier text in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/53f3883120192ea78d523109bf8ebb06692f05e5">Verify restoring recorded comment text</a></summary>

The shared Chromium test restores an existing comment and checks the
restoration row in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/33a041f">Verify the shared Chromium History suite</a></summary>

The shared Chromium History suite passed all 23 cases in both applications.
It covers card labels, members, assignees and archive state, checklist
visibility, completion and titles, list WIP limits, and card, list and swimlane
colors and container titles. Other existing History coverage includes REST
date changes and clearing, card completion and time tracking.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/33a041f5b991232db9feee83f060fcefff0295f2">Verify clearing a card color through REST and History</a></summary>

The shared Chromium test clears a card color, restores an earlier color,
and restores the cleared state in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/28ef6b4dc972171bb50b8960a18b3b55e6a14f52">Record REST card color changes in History</a></summary>

The card update accepts a palette color or a hex color. The shared
Chromium test verifies the recorded changes and restores the earlier color.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e852c3f05ed27e54fb9dc137f2ce60803b78963e">Edit swimlane colors from the board</a></summary>

The swimlane menu sets or clears the color, the header shows it, and
History records and restores it. Shared Chromium coverage passes in both apps.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a1131a6e063331a7e9661189c7e4ead0bd926c26">Verify recorded swimlane color restoration</a></summary>

The shared Chromium test displays a recorded swimlane color and restores
it from scoped History in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/00411fa044c137171e0a81dadfe979af69faf304">Verify restoring list colors from REST History</a></summary>

The shared Chromium test checks named and hexadecimal colors and restores
the earlier list color in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/1490eacfe47d3f1fbd63d10db9a0574b8103a2c3">Verify list and swimlane title restoration</a></summary>

The shared Chromium tests cover REST title edits, scoped History display,
and restoration in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/364b85447eb18c055d22545043a26959981758fd">Verify REST assignment replacements in card History</a></summary>

The shared Chromium tests verify replacing and clearing member and assignee
sets through the REST card update, then restoring both recorded states.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/6deed87704b656908d16042942358ab2d1f1959a">Verify restoring empty member and assignee sets</a></summary>

The shared Chromium tests verify clearing card members and assignees by
restoring an empty set from History. All three pass in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/075c1723325fd5dad4f8047c67d3d758dc4df779">Verify restoring card members and assignees</a></summary>

The shared Chromium tests restore member and assignee sets and check the
restoration rows in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/50fc4ad272b440bd843fbd4d0d721836560ff214">Verify card member and assignee History</a></summary>

Chromium checks card and REST membership changes and REST assignee
changes against Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9ce7b265df011f9738a613938c7b73dea35a7686">Replace card labels through REST and record the change</a></summary>

Card updates accept label IDs from the board. The shared Chromium tests
verify replacing and clearing the label set and restoring both states.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/825dcb9dde16aef52a00bd39a327ddbcc6244289">Verify multiple and empty card label sets in History</a></summary>

The shared Chromium test restores two labels together and then restores
a cleared set. Weddy and WeLite both pass.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b19869721763d9a223c3286efb324e40818b4c08">Verify restoring card labels from History</a></summary>

The shared Chromium test restores the earlier label set and checks the
restoration row in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/42fe5d12b10600c67d9c600f05a60515208b9e52">Verify card label edits in History</a></summary>

The shared Chromium test adds and removes a label through the card route,
then checks the stored values and the label shown in card History.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/38fa7ed19d5d2fde1e00fc0fa9d500a788e94288">Verify list WIP History after board method edits</a></summary>

The shared Chromium suite covers WIP history entries created by REST
and by the board methods. Both tests pass in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a467f04c6f9fe58ec44239ff4bc8f9cbe274de40">Verify REST list WIP limits through History</a></summary>

The shared Chromium test verifies the displayed limit and its enabled and
soft settings, then restores the earlier limit in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9eba8fde">Honor checklist visibility on board minicards</a></summary>

Minicards hide completed items or all checklist items according to the
stored settings. The shared Chromium test checks both states in Weddy
and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7fd1adc3">Record default visibility for older checklists</a></summary>

Missing checklist visibility flags now appear as false in History. The
shared Chromium test verifies turning both settings on and off on an older
checklist in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fe415522">Edit checklist visibility from card details</a></summary>

The card has controls to hide checked items or hide all items. Each change
is recorded in card History. Shared Chromium coverage passed in both apps.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d8554312">Apply stored checklist visibility settings in card details</a></summary>

Card details hide completed items or all items according to the stored
settings. Hidden items still count toward progress. The shared Chromium
test checks the display before and after a History restore.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b6cc7f0">Verify checklist and item title history after REST edits</a></summary>

The shared Chromium test makes REST title edits and restores the earlier
titles from both applications' card History pages.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/834d1d7">Verify checklist and item title restoration</a></summary>

The shared Chromium test renames a checklist and an item from the card,
then restores their earlier titles through History in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/b2eb1ed">Verify restoring checklist visibility flags from History</a></summary>

Shared Chromium coverage verifies both stored flags and their new
restoration rows in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/91e2387">Verify checklist History restoration after REST edits</a></summary>

The shared Chromium tests pass for changes made from the card and via REST
in both Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/14c3759">Test checklist History with edits made from the card</a></summary>

The shared Chromium test completes a checklist item, clears it and restores
the earlier completion through History. It passes in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/99770ea">Verify checklist completion restoration from card History</a></summary>

The shared Chromium test restores a checklist item and checks the new
history row in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/5363888">Verify checklist summaries in card History</a></summary>

The shared Chromium test checks the displayed completion and visibility
values for checklist rows in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/3a44994">Verify restoring both card archive states from History</a></summary>

Weddy and WeLite pass the shared Chromium checks for restoring archived and
unarchived states, their archive timestamps and the new History rows.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/2e8015e">Verify restoring an unarchived card state from History</a></summary>

The shared Chromium test checks that restoration unarchives the card,
clears its archive timestamp and records a new History row.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/13bcb3a">Verify the shared import and export format audit</a></summary>

The default lists select the same 194 Chromium cases, including the shared
Jira fidelity test. Weddy passed all 194. WeLite passed all 195 in a run that
also included the older Jira check removed from its default list.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/aaa058d7">Preserve name-only Jira fix versions as card labels</a></summary>

Jira fix versions without an ID now produce a `version:<name>` label.
The shared Chromium import test checks the label in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7dc1476">Verify Jira import fidelity in Weddy and WeLite</a></summary>

The shared Chromium test covers comment attribution, completed checklist
items, card custom fields and labels. Weddy keeps the comment body and the
disabled placeholder author in separate records.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7a08134">Enable twelve shared browser tests for board imports</a></summary>

The tests cover a Jira fixture, ten cases of malformed JSON or invalid
document shapes, and multiline Unicode in Markdown. All twelve pass in Chromium.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/6768a9b">Test card History fallbacks for unnamed labels and missing members</a></summary>

The shared Chromium test verifies the label color and the original user ID
when a display name is unavailable. It passes against Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cb2f0dd6258e5904f669702b8805ecf1f17e86ed">Record refused global webhook settings writes</a>. Thanks to xet7.</summary>

The site-wide webhook switch refuses and records changes to account webhook
settings and internal destinations, retaining their saved values.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fba75254aa2d43dcfb8651dc41107eea19c8d896">Edit internal destinations in Global Webhooks</a>. Thanks to xet7.</summary>

Site administrators can save a list of internal hosts and optional ports.
The editor normalizes duplicate entries and rejects malformed destinations.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5ab7b3573a93713ce530e2df0cafe664f8a01281">Deliver account login and registration webhooks</a>. Thanks to xet7.</summary>

The account webhook sends successful login and registration events through
the outgoing webhook transport. Only selected optional fields are included,
and the site-wide webhook switch applies.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0317abc390fa79333672488aa293666e126ec09f">Configure account events in Global Webhooks</a>. Thanks to xet7.</summary>

Site administrators can save the account webhook destination, token,
login and registration switches, and optional payload fields. The stored
token stays out of the settings page.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/7b7a03b3c886494b34d027ee085c648af9c68c6c">Share browser coverage for card History names</a>. Thanks to xet7.</summary>

The same Chromium test checks board label names and active-member usernames
in card History on Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f5a998df50827d868a8c0a7260433cd4facc005b">Show names for card labels and people in History</a>. Thanks to xet7.</summary>

History resolves labels and active board members within the board of each
row. Unresolved identifiers stay visible without looking up outside names.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8d420273d3008c32ddaa1ad99440d135dd6c41bf">Verify History restore links retain supported filters</a>. Thanks to xet7.</summary>

The redirect regression test now checks the supported query parameters,
including search and pagination, and verifies that unknown parameters are discarded.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0eafde1ada0b8edeafe326a380fa2a90162f5992">Restore automatic translation synchronization</a>. Thanks to xet7.</summary>

Refresh all 245 catalogs from WeKan. The sync and catalog test share key
discovery, which reads Go calls and Pug translation lookups. Import controls,
webhook reports, board exports and other recent pages gain missing labels.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0ef66818b925c026f1a04f8f720cf5105c524778">Store structured Shop order amounts and product lines</a>. Thanks to xet7.</summary>

New private order cards preserve the ordered products, SKUs available at
checkout, quantities and exact amounts in minor units. The payment reference
is also visible in the card description.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/83e63decb1ad2ec4d29c6d8d0611320fc0573e76">Carry Shop tax breakdowns into order records and receipts</a>. Thanks to xet7.</summary>

The private order card, order receipt and confirmation email show the same
net amount, VAT and total as checkout. Retried orders retain the saved figures.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7cececb6b7b70753fe81b0f7876ae747a235b44c">Show a custom label for Shop payment links</a>. Thanks to xet7.</summary>

Shop administrators can name a payment link. The name appears in the order
receipt, including on retry, and in the confirmation email.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5a1a33efd982bed5b5bd6294e5cfc6f67ede3071">Add custom manual payment instructions to Shop</a>. Thanks to xet7.</summary>

Shop administrators can define a display name and instructions for the
Other payment method. Buyers see both on the receipt and in the confirmation email.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/65a1d74809189e82788ff1b77c50ae4ff830ac05">Restore Shop receipts when checkout is retried</a>. Thanks to xet7.</summary>

A retry of the original submission shows the saved receipt after the cart
has cleared, without another card or confirmation email. Modified
submissions cannot retrieve the receipt.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d4586b1a09e375d97f5c3e1deec7d22788004cd8">Allow Shop checkout for products without tracked stock</a>. Thanks to xet7.</summary>

Buyers can submit a cart of products without stock counts, even when automatic
stock decrement is turned on in the shop's settings.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f0a613401da642534e9aad58126aa4b910725260">Add PayPal.Me payments to Shop confirmations</a>. Thanks to xet7.</summary>

Shop administrators can enter a PayPal.Me name. The buyer receives a
PayPal.Me link with the order total and currency on the confirmation page
and in the confirmation email.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5ffee01242dac762784121cc829fc55b74d9c44c">Add Shop cash and cheque instructions</a>. Thanks to xet7.</summary>

Shop administrators can enter cash and cheque instructions alongside bank
transfer and payment links. Order confirmations show the available instructions.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e1be9e53ec653400bb7720a0334f6e4a0c26c6b1">Add Shop bank transfer instructions</a>. Thanks to xet7.</summary>

Shop administrators can enter a bank transfer recipient and instructions.
Buyers see them with their order total and reference on the confirmation
page and in the confirmation email.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/063f137acfe98485eede476114c16e4079ab5c0d">Add Shop payment references</a>. Thanks to xet7.</summary>

Shop settings offer RF, Finnish, Belgian, Norwegian and Swedish payment
references. The order stores its reference and includes it in the receipt,
confirmation email and configured payment link.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b2e45067bea105de7acda46a0b8c28e15721a710">Add HTTPS payment links to Shop orders</a>. Thanks to xet7.</summary>

A shop administrator can configure a payment link. The order confirmation
page and email show it with the actual order number, amount and currency.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/69e28de659b2fd7eb7583acbaeb1fb0c1dda48c3">Send Shop order confirmation emails</a>. Thanks to xet7.</summary>

When enabled and SMTP is configured, a newly saved order sends a localized
confirmation with its items and total. Replayed orders do not trigger another
email. A mail error leaves the saved order intact.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/06bc5f11fe9e861f6671cb8836be94551f680c0b">Capture delivery details in Shop orders</a>. Thanks to xet7.</summary>

Checkout accepts an optional phone number, delivery address and message.
Buyer details appear as literal text on the private order card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1d92ff58d0884fe5abb22e4cc9b413de005bd319">Submit Shop orders to a private order list</a>. Thanks to xet7.</summary>

Shops with automatic stock decrement turned off accept orders from checkout.
Submission rejects changed quotes and saves each checkout ID once as a card
on the private order board. Boards that have accepted orders remain private.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/bde51517510f5eb2c69fae6e915335fcc740613f">Calculate Shop VAT in cart and checkout</a>. Thanks to xet7.</summary>

Shop administrators can choose a VAT rate and whether catalog prices include
it. The cart and checkout review show the tax and total in the shop currency.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/76af58fed6fc09617ad7d622a7cf427382180aa3">Keep configured Shop order destinations private</a>. Thanks to xet7.</summary>

The board visibility control refuses public and instance visibility for a
board configured as the order destination of an enabled shop.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2ef2078d014b67d52bb0095d8b92fbe113fb4529">Add Shop checkout review</a>. Thanks to xet7.</summary>

The review displays current prices, quantities and shop terms. It is
available when the cart can be fulfilled, the private order list still
exists, and the buyer meets the shop's sign-in requirement.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/df26a3eceee9a485fa8667d403d278a740e91347">Add Shop cart with current catalog prices</a>. Thanks to xet7.</summary>

Shoppers can add products, change quantities and remove items. The cart
reads prices and availability from the current catalog.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d1734eda3971af0af8407b4e8d90a7b68b51a56e">Configure private Shop order destinations</a>. Thanks to xet7.</summary>

Shop settings can select an Orders list on a private board the administrator
manages and save guest checkout, stock decrement and terms preferences.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3673fd91a4e10cae5e0e7e1beeb888ebc43d189e">Add Shop catalog settings editor</a>. Thanks to xet7.</summary>

Board administrators can open the catalog, set its title, introduction and
currency, choose price, SKU and stock fields, select sale lists and categories,
and make Shop the public default view.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f31e869ea7fb5824233299628048e3c349db2859">Add board-backed Shop catalog and product pages</a>. Thanks to xet7.</summary>

The Shop view reads configured sale lists and product fields, and displays
category links, product images, prices and sold-out status. The shop can be
a public board's default view. Admin-only custom fields stay out of the
storefront.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/60693ec5a8677c78c18851f9f4e30300c7767ae7">Add Website board view</a>. Thanks to xet7.</summary>

The board menu opens a website with navigation from the Pages swimlane,
recent posts, rendered card descriptions and attachments. If the board has
a Published list, the website shows only cards from its Published lists.
A public board can use Website as its default view.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c1e5a6150859414f447ea0a7e7343ac07c561313">Add Dependency Map board report</a>. Thanks to xet7.</summary>

The board menu shows open cards and their dependencies, sorted by the
length of the blocked chain. The table can be exported to Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fd6bd00920e89bf697b876d102079c472ee00bbc">Add Workload board report</a>. Thanks to xet7.</summary>

The board menu shows open cards per person and list. Excel and PDF exports
honor the site setting for anonymizing users.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0424ad26771aa4843c45d28bf0fe67a762a2ae54">Add Time in List board report</a>. Thanks to xet7.</summary>

The board menu uses card movement history to show the number of stays, median
duration and 85th percentile for each list. The report can be exported to
Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/914cf52c7cf3706a68d88d37ecda999c753c87ab">Add Activity Heatmap board report</a>. Thanks to xet7.</summary>

The board menu shows activity over the last 365 days, grouped by UTC
weekday and hour, with weekday totals. The table can be exported to
Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/35a3033f17c8b5caae3897b89dac84f8e2f6da6d">Add Distribution board report</a>. Thanks to xet7.</summary>

The board menu shows open and completed cards by label, including unlabelled
cards, with each label's share of open work. The report can be exported to
Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1ea5bd83348d2f733e06ffafff3ea3a3c4fd8966">Add Release Burndown board report</a>. Thanks to xet7.</summary>

The board menu shows completed and remaining cards per release, with a
projected finish based on the last four weeks of completions. The report
is available in Excel and PDF, and board report headings use WeKan's
translations.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/30db52980967b64f4adcac0a16d9c386dd26a1c3">Add Epic Progress board report</a>. Thanks to xet7.</summary>

The board menu opens a chart of parent cards and their subtask completion
percentages, sorted by progress. The underlying counts and percentages can
be exported to Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8f43a67090b456805ce6805d9efb0ba54093c869">Add Due Date Performance board report</a>. Thanks to xet7.</summary>

The board menu opens a weekly on-time completion chart, with counts for
on-time, late and undated completions and the average days late. The table
is available in Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6f2f49334c994b73ac7196d811c7df7c19af908a">Add Average Age and Throughput Run board reports</a>. Thanks to xet7.</summary>

Average Age charts the mean age of open cards at weekly checkpoints.
Throughput Run charts weekly completions and shows the median in its table.
Both reports are available in the board menu, Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6060a52901cf4619b0991a0b1a3dc1800d454b59">Add Created vs Resolved and Net Flow board views</a>. Thanks to xet7.</summary>

The board view menu opens weekly charts and tables for card arrivals,
departures and open work. The same data is available in Excel and PDF.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b1105e73d4780be1bfaa1982246ae822aef29e5a">Report additional Jira dependencies during import</a>. Thanks to xet7.</summary>

When a Jira issue pair has several distinct links, import keeps its first
dependency and lists the skipped links in recovery. Mirrored copies of the
same link are deduplicated.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/674ebd2eeab34c4708798b5aa3786b0f734ab4f8">Preserve backlog order in Jira exports</a>. Thanks to xet7.</summary>

The Scrum selection exports a Jira Rank field so ranked cards retain their
relative backlog order on re-import.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ab55656ba924a1bc107578c2bbfcfc3716370dd4">Preserve Jira issue links in board transfers</a>. Thanks to xet7.</summary>

The Dependencies selection exports links between included issues. Jira import
restores blocking, duplicate, fixing and related links, and reports links whose
targets are missing from the import.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fb8d466ea841a12fef0536a4e1733a5eea54f599">Include Scrum sprint assignments in Jira exports</a>. Thanks to xet7.</summary>

Selecting Scrum adds each assigned card's Jira Sprint field with its sprint
name, state, available dates and goal. Existing Jira sprint IDs are reused
where possible. A planned sprint assignment can be imported back from the
export.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e1b529eeadd8e246f4ce6bb08a5bd7b031501ecc">Report multiple Jira sprint assignments</a>. Thanks to xet7.</summary>

Import recovery identifies each affected issue field and the last importable
sprint retained on the card.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2a9ae9640162ca0a2aff664c4accef87232d7799">Avoid duplicate mapped estimates in Jira exports</a>. Thanks to xet7.</summary>

Jira time and Scrum estimate mappings use their native export fields once.
The Scrum estimate keeps its display name under its original Jira field ID.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3dea6c4d625ad63a82ecce982ea77985f921bc41">Preserve Jira comment display names in People exports</a>. Thanks to xet7.</summary>

Jira comments include their author's username and display name when People
is selected. Without that selection, the comments omit both author fields.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/83cb0f2720d363c663fb0666661defd7607d951e">Report Jira comment pages that start after the first comment</a>. Thanks to xet7.</summary>

A Jira comment page with a nonzero offset is reported as incomplete even
when the export omits the total comment count.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/20a77f43ee4bdab92bf3c6d55aaee3ad633b49b4">Import Jira priorities and components as labels</a>. Thanks to xet7.</summary>

Jira priorities and component names become card labels alongside the issue's
existing labels. Repeated labels are stored once.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b1d69ed45e8745a622d6389e9fa4886efa74cc6e">Preserve Jira issue modification dates</a>. Thanks to xet7.</summary>

Jira imports retain the issue's last modification time. Selecting Dates
includes it on re-export.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/15ce816f57d927dfd6d995a55b5f42c6ff0bc90d">Export Jira resolution dates</a>. Thanks to xet7.</summary>

Selecting Dates includes a card's end date as the Jira issue resolution date.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9d95cec5d37d7acec547841845820ccd8c94dc49">Preserve Jira card dates and completion on import</a>. Thanks to xet7.</summary>

Jira creation, resolution and due dates survive import. A dated card in
Jira's Done status category has its due date marked complete.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b74137d8ae46105b13321fbc4e7a34a4bf608403">Import scalar Jira custom fields</a>. Thanks to xet7.</summary>

Import text, numeric and boolean custom fields and option labels. Jira fields
with the same display name remain distinct. Planning fields already mapped
to Scrum or card relationships are omitted from the generic custom fields.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/14f0171952f943b449ed0b8c83000bc7766c1e74">Import Jira subtasks as checklist items</a>. Thanks to xet7.</summary>

Jira subtask summaries and issue keys become ordered items in the card's
Subtasks checklist. The Jira Done category marks a checklist item complete.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5ade68581012fccad3a29de646028c4030123117">Pass Jira attachment metadata to the import downloader</a>. Thanks to xet7.</summary>

Jira attachment names and content URLs reach the existing attachment importer.
Chromium verifies the attachment form, the report for a refused address and
the removal of the token from the resulting page.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/57c95feb741fab1541bf17285a9740fbd81643b3">Preserve Jira Scrum estimates on import</a>. Thanks to xet7.</summary>

Recognize an explicit Jira estimate mapping or discover a single Jira
story-points field from the schema. Point the board's Scrum settings to the
imported numeric field and preserve zero, null and absent values.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cd7cfa8d43d0517fb4263f31c748446441c5e31d">Import Jira original and remaining time estimates</a>. Thanks to xet7.</summary>

Jira time estimates become numeric hours in mapped custom fields, so a
subsequent Jira export can restore the original seconds, including zero.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/17308f7b22495e9ce67e18bc85c7189fee48a40e">Import planned Scrum sprints from Jira</a>. Thanks to xet7.</summary>

Jira future and active sprint records become planned Scrum sprints with
their source IDs, dates, goals and card links. The import report records
active sprints converted to planned and closed sprints skipped without
their historical snapshots.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8aa6afae0f3085fe0fd9d035c49cd75afed243c3">Import Jira LexoRank as Scrum backlog positions</a>. Thanks to xet7.</summary>

Use Jira's rank schema or Rank field name to recover backlog order. Equal
ranks retain file order and unranked cards stay unranked.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4c533b108f504fbdcd1898d29eadd3400b754e3b">Import Jira fix versions as Scrum releases</a>. Thanks to xet7.</summary>

Keep Jira version IDs, dates, notes and release state. Cards retain their
release links in source order, with duplicate links removed.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f04ab43799287fc7603a0c6ce5bfbbcb4ecf3e8d">Restore Jira issue hierarchy on import</a>. Thanks to xet7.</summary>

Restore direct Jira parent links by issue ID or key and recognize the legacy
Epic Link field. Missing parents and circular links are reported.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ddcb07b2c8628ef5fde1cd7cf800733ab860e8d6">Import Jira comments with authors and timestamps</a>. Thanks to xet7.</summary>

Jira comments retain their text, authors and creation times. The import
report notes when the export contains only part of an issue's comments.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/471eb85dc96ece91b1b002e3668c0d98d92418b5">Preserve Jira issue types and status categories on import</a>. Thanks to xet7.</summary>

Jira issue types and status categories become Scrum metadata on cards and
lists. Conflicting categories for the same status name are rejected.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7b28eee98964a6cfcb92009b962fcae059e4809b">Support Jira issue JSON through the import planner</a>. Thanks to xet7.</summary>

The Jira import page accepts issue JSON and creates cards grouped by status.
It preserves plain text from rich descriptions, labels, due dates, people
mapping and numeric time spent, including zero.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0c9a0a703eb36d0f371c339c5bf8d91aeed1a532">Export Jira original and remaining time estimates</a>. Thanks to xet7.</summary>

Selected custom fields with Jira time mappings supply the original and
remaining estimates in seconds, including zero. Dates independently control
the export of time spent.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/61bb7e5e336e41977199a7d1a51f477c9b0d455d">Retain Taiga milestone slugs in exports</a>. Thanks to xet7.</summary>

Taiga exports reuse a valid source milestone slug when it is available and
unique within the dump. Chromium verifies that a planned sprint retains its
slug from import through re-export.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ae4f132202688b2fd38e49bb04a84a6d9c1b6c51">Preserve Taiga sprint provenance</a>. Thanks to xet7.</summary>

Imported Scrum sprints record the source milestone slug, or the milestone
name if the dump omits its slug.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/67c2cecb275a780156b2406d294676c98bb89925">Report unknown Taiga sprint assignments</a>. Thanks to xet7.</summary>

The import report identifies cards that refer to an unknown Taiga milestone.
Those cards stay in the Scrum backlog. Chromium verifies the report and card assignment.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6c080c78104b20fd32aed6b793b04c6e867034f2">Keep the first occurrence of Taiga milestones</a>. Thanks to xet7.</summary>

Resolve Taiga story assignments against the first milestone of each name.
Report duplicate and unnamed milestones skipped during import.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b5da6eded7644e1c937ccba4020f0bc3d9654813">Restore Scrum backlog order from Taiga stories</a>. Thanks to xet7.</summary>

Taiga imports assign consecutive Scrum backlog ranks in story order. Equal
order values keep their order in the source dump.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c6af16e1761b46b7c710591bf5ada584958c44d6">Export Scrum backlog ranks as Taiga story order</a>. Thanks to xet7.</summary>

Selecting Scrum writes backlog ranks to Taiga stories, including zero.
Stories without an exported rank use their reference order.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7d8979f9d56efbfcda8c851a0ad49610b4589ad4">Restore native Taiga fields in exports</a>. Thanks to xet7.</summary>

Selected custom fields map back to Taiga client and team requirements, due
date reasons, task statuses and Iocaine flags. Chromium verifies client
requirements and due date reasons through export and re-import.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8f37560e71427254bb66d352aeb0af4b32d1793c">Preserve blocked cards in Taiga exports</a>. Thanks to xet7.</summary>

Taiga project dumps preserve a card's blocked state and reason. Older boards
can supply the same information through the selected Blocked custom field.
Chromium verifies both mappings and re-import of the native blocked state.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/34ab843c0006c8577b359694789edce07ae79906">Export native Taiga story points</a>. Thanks to xet7.</summary>

Taiga exports map Story points to the Team role and point scale when custom
fields are selected. Chromium verifies that an explicit zero survives export
and re-import and that omitting custom fields leaves the estimate unknown.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/12b45c027d7bb9ce5cb87116252da3f851207398">Include selected custom attributes in Taiga exports</a>. Thanks to xet7.</summary>

Taiga project dumps include readable custom field values and attribute
definitions for epics, user stories, tasks and issues when custom fields
are selected. Chromium verifies that numeric zero and unchecked checkboxes
retain their types and that omitting custom fields removes values and definitions.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1c3e22f98865e42db05b7944129ee5f8c757be82">Preserve mapped Scrum estimates in Jira exports</a>. Thanks to xet7.</summary>

Selecting Scrum and custom fields preserves the original Jira estimate
field ID, unit, numeric schema and values, including zero. Chromium verifies
field ID collision handling and selection of the two export groups.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4e52edc99682fa9b6af843086ce36b08ff67c6c3">Export Scrum releases and issue metadata to Jira</a>. Thanks to xet7.</summary>

Selecting Scrum includes fix versions with their dates and release state,
issue types and Jira status categories. Releases imported from Jira retain
their original version IDs. Chromium checks these fields in the
actual Jira download and confirms their omission when Scrum is deselected.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ae6c8239a7a8fec4311c6e1f7e1cf4e1da94d626">Include selected custom fields in Jira exports</a>. Thanks to xet7.</summary>

Jira issue JSON maps exported field names to customfield IDs and preserves
typed values. Tests check selection and administrator-only access.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6e36943c906d7c984833dd56ac9f9d193ce170bf">Verify all-board download anonymization</a>. Thanks to xet7.</summary>

The export audit checks that Markdown ZIP and Excel downloads replace
user mentions with aliases. The all-board suite also checks export
availability, restricted fields, membership, selection limits, and
ZIP and worksheet names.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/787c9bcd716fa2ce03a443a4476433cee6a330f2">Keep all-board Excel worksheet names valid after truncation</a>. Thanks to xet7.</summary>

Normalize control characters and trailing apostrophes and reserve Excel’s
History worksheet name.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/ae2261647c6a2b6e759b47ab97838ad41b7d6ffb">Verify the all-board selection limit in Chromium</a>. Thanks to xet7.</summary>

The shared browser audit checks that duplicate and invalid IDs do not
count toward the 1,000-board limit.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/03582debca45fa25da62c436ffcfae174e2eae10">Bound all-board selections and normalize skip reports</a>. Thanks to xet7.</summary>

The API takes the first 1,000 distinct valid requested board IDs.
Board titles containing line breaks stay on one line in skipped.txt. The browser
audit checks the downloaded report. It also checks case-insensitive ZIP filename
collisions and each entry’s content.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/31310ace164062ada84ec6f2e883776ece337610">Verify Planner workbook field selection in Chromium</a>. Thanks to xet7.</summary>

The shared audit checks that excluded fields stay empty in the task rows.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/e08344ce7324684305caabeadaee3f12224eca78">Verify single-board external workbooks in Chromium</a>. Thanks to xet7.</summary>

The shared audit downloads and opens Wrike, Teamwork.com, Businessmap and
monday.com workbooks from the board export menu.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/22b4ea09dc54ea33078293fb10d8db5c86e06fa2">Verify monday.com workbooks in all-board downloads</a>. Thanks to xet7.</summary>

Chromium checks the task header and card data in the workbook from the ZIP.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/fc08df3613490bededbe185706932524de67b7b5">Verify Businessmap workbooks in all-board downloads</a>. Thanks to xet7.</summary>

Chromium checks the header and card data in the workbook from the ZIP.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/b2df043d25de157dc4fdc1dd928527998ac5d627">Verify Teamwork.com workbooks in all-board downloads</a>. Thanks to xet7.</summary>

Chromium opens the workbook from the ZIP and checks its task headers and card data.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/464823f0b8490533619983007e4826d969e278f9">Verify Wrike workbook contents in all-board downloads</a>. Thanks to xet7.</summary>

Chromium opens the workbook from the ZIP and checks its task headers and card data.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/d49874cdb7b53656158e1745524d023e23391099">Verify Planner workbooks in all-board downloads</a>. Thanks to xet7.</summary>

The shared Chromium audit opens the Planner workbook and checks the tasks.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/f517dc4f39691558c90ba9b32b72db3404ede1a2">Verify Vikunja backups in all-board downloads</a>. Thanks to xet7.</summary>

The shared Chromium audit opens the nested backup and checks the project name.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/bb1a3e1147afb97c1c07cdf1b0d1e6fe4e50954d">Verify the native formats in all-board ZIP exports</a>. Thanks to xet7.</summary>

The shared Chromium audit opens WeKan JSON, both CSV variants and TSV
from the downloaded archive.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/92ed79dd19d035e881bac47be4abd4fd6398c2c9">Verify external format links in the all-board export menu</a>. Thanks to xet7.</summary>

The shared Chromium audit also checks Jira, Obsidian, Taiga and Wrike workflow links.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/3a9c7ea45681e14432b9f903b3a696246991bb2b">Check worksheet contents in the all-board export audit</a>. Thanks to xet7.</summary>

The shared Chromium test checks sheet names, card data and board selection.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/fb4187850d23130237f2e76d9d58fdbef0fe2fca">Run the shared all-board ZIP membership test</a>. Thanks to xet7.</summary>

Chromium checks the All Boards link, the selected ZIP entries and the
response when the requested board belongs to another user.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/32d3ca1c67e7884b5a62e4eebb7e16de1f92630e">Apply field selection to all-board WeKan JSON exports</a>. Thanks to xet7.</summary>

The ZIP uses the same field selection and date serialization as a
single-board JSON download. Unselected collections are empty arrays.
A board that fails to export is listed in skipped.txt.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/dfe06d370cf620ff3c7887fcbe9b4156026e376e">Run the shared import report localization audit</a>. Thanks to xet7.</summary>

Chromium checks the warning report and its board link in 66 locales.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/b5f45db5136e2269f1ab49df2d927dcfcfec57e5">Verify Taiga project exports in the shared browser audit</a>. Thanks to xet7.</summary>

Chromium checks story, task and epic links, issue facets, comments and
sprint selection in the board menu download.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/29b3c0268b5668215fc24bb1482382c2d38431b7">Export dated Scrum sprints as Taiga milestones</a>. Thanks to xet7.</summary>

Selecting Scrum includes dated, non-cancelled sprints and their links to
exported user stories, tasks and issues. Chromium verifies export with
and without Scrum selected.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/4c610cde59312243d917a888b017a8f5372fd8f8">Verify Jira issue exports in the shared browser audit</a>. Thanks to xet7.</summary>

Chromium checks issue keys, statuses, notes, due dates, time tracking,
checklist completion and field selection in the board menu download.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/0870e20191a91a13133473736a2cf49b2fc67beb">Verify OpenProject work package exports in the shared browser audit</a>. Thanks to xet7.</summary>

Chromium checks status, notes, dates, comment authors, parent links and
field selection in the board menu download.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/e919c2e827fba9d8bc62499d44233d2b37a0d4cc">Verify Focalboard archive exports in the shared browser audit</a>. Thanks to xet7.</summary>

Chromium checks the list status, tags, due date, ordered content blocks,
comments and field selection in the downloaded JSONL file.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/870ba1d3625d50d018748e3732ca61a9dac5e1cc">Verify Super Productivity backup exports in the shared browser audit</a>. Thanks to xet7.</summary>

Chromium checks project tasks, Kanban panels, notes, tags, due dates,
spent time and subtask links in the menu download.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/c48d7b5837bc6ba208b20a41366ea8505e7ca143">Verify Tasks.org backup exports in the shared browser audit</a>. Thanks to xet7.</summary>

Chromium checks lists, notes, tags, dates, subtask links and field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/05b2d288907fc8384515af8bd48af990ede4d371">Verify Wrike workflow exports in the shared browser audit</a>. Thanks to xet7.</summary>

Chromium checks the status list in the board menu download and verifies
that an unrelated user cannot export a private board.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/33d3b49c6cc51dfad37dad7e34fe769dea51be3a">Verify Obsidian Kanban Markdown exports</a>. Thanks to xet7.</summary>

The shared Chromium audit checks the menu download, lane limits, tags,
due dates, descriptions, completion marks and field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/70147e0e30c793c4a5bc59a8f3b447b4e5c2c7d8">Include selected custom fields in Notion CSV exports</a>. Thanks to xet7.</summary>

The shared Chromium audit checks status, dates, checkbox values and field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/263bb6b6a1ab93121a1c7b276d9f79684e976133">Include TickTick folder, priority and recurrence in exports</a>. Thanks to xet7.</summary>

Chromium checks selected fields, checklist entries, date and time
formatting, and the exported recurrence rule.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/667507040394e9c0ce20f92e11550821e9eaddaf">Preserve ClickUp custom fields and time spent in CSV</a>. Thanks to xet7.</summary>

Chromium checks priority, time spent, dates, parent and subtask IDs, and
field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3732f772e1bef3ff4f775f5b2eae8e782b61eee7">Include selected custom fields in Redmine CSV exports</a>. Thanks to xet7.</summary>

Chromium verifies priorities, estimates, parent links, dependencies,
the UTF-8 byte order mark and field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/df9d0bc715e40c921f92b737196731d8300de044">Preserve estimates and priorities in Pivotal Tracker exports</a>. Thanks to xet7.</summary>

Chromium checks story estimates, priorities, states, dates, comments,
tasks and field selection in the CSV export.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8a365c8ad7886384ef6f8e0c74078d3db0339e58">Preserve selected Quire CSV priorities</a>. Thanks to xet7.</summary>

Chromium checks Quire task priorities, parent links, dates, repeated tag
columns and field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e752b90a8d1d0b3e408e82a2607cf41161e631a1">Preserve selected Linear issue custom fields</a>. Thanks to xet7.</summary>

Linear CSV carries selected estimates, priorities, projects, cycles and
cancellation dates. Chromium checks priority, parent IDs, field selection
and formula escaping.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/f6bdb3c926aadb49a2573a66c72bd16264aa480c">Verify MeisterTask CSV export and selected fields</a>. Thanks to xet7.</summary>

Chromium verifies sections, notes, dates, completed status and field
selection in MeisterTask CSV.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/e6d4229f14153b6b61ab6ab79fa698a901c62c39">Verify Todoist CSV export dates and selected fields</a>. Thanks to xet7.</summary>

Chromium verifies Todoist sections, dates, priority, tags, checklist
entries, notes and field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/da62b56929af023f6ab0e7dcd8e25ead69431728">Preserve selected custom fields in Zenkit exports</a>. Thanks to xet7.</summary>

The shared Chromium audit verifies stages, hierarchy, checklist items,
and typed custom fields in Zenkit JSON, including their field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/525451ee5696f4c7fbc8b8fde0548f975704d85c">Include Taskwarrior blockers and recurrence in exports</a>. Thanks to xet7.</summary>

Chromium checks that dependency UUIDs refer to the exported blockers and
the export includes recurrence when dates are selected.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c5dfad2968c703b32b46705b31b379e7f526a6c2">Preserve issue dates and Asana time in imports</a>. Thanks to xet7.</summary>

GitHub, Gitea and Forgejo import restore issue creation and close dates
and estimates. Asana import restores time spent. The parser, people and
loss report comparisons use the current WeKan export fixtures.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/957c94c026e59d19cce6c30fbaa44aeb1bad3927">Preserve Leo node creation timestamps</a>. Thanks to xet7.</summary>

Leo export timestamps the card node IDs, and import reads those timestamps
back. Chromium checks the export menu, nested marks, card bodies and
field selection. The import page test verifies the restored card date.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/32904935e5b8f41e66994a097b23285262b39d76">Export Asana blockers, custom fields and time spent</a>. Thanks to xet7.</summary>

The shared Chromium audit verifies that Asana export includes the selected
comments, checklist items, typed custom fields and time spent in minutes.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/10b29d6c3f2cf8217fd78ce176d6b7fe8aa4a3e3">Export Scrum planning as GitLab iterations and milestones</a>. Thanks to xet7.</summary>

Chromium verifies sprint and release dates and status, cancellation,
field selection and private-board access.

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/26de82761f917a3465465989a8cf61aec30f7ecd">Verify GitLab issue note export and field selection</a>. Thanks to xet7.</summary>

The shared Chromium audit checks GitLab notes, their authors and dates,
and the description-only field selection.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/bc6c0df13157ecfb347337aa12502888c759d668">Include comments and issue metadata in Git service exports</a>. Thanks to xet7.</summary>

GitHub, Gitea and Forgejo issue export carries selected comments, people,
dates and the estimate. The shared Chromium audit checks comments and
field selection in each format.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/67c8fedeb5478c7eff33b405ed6d33e47dd81cc0">Read stored dependencies when exporting external formats</a>. Thanks to xet7.</summary>

The Kanboard Chromium audit verifies reciprocal parent and dependency
links exported from an imported board.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b820e9f8964a579889baf4450276799805f4805e">Add the Trello HTTP import and its Admin Panel switch</a>. Thanks to xet7.</summary>

The import endpoint accepts Trello JSON and ZIP. Chromium verifies
that the site-wide import switch blocks both formats and that invalid
uploads leave board counts unchanged. A successful request in each format
creates a board with its card and returns the board ID.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/79852991eafb1d38bee386f9f406408d8c38f272">Offer all-board downloads and one Excel sheet per board</a>. Thanks to xet7.</summary>

All Boards offers Excel and per-format ZIP downloads. Chromium verifies
sheet and archive names and that requesting another user's board returns
404.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/7b62fc280dc1954b1ba3349219bda351bd358647">Import multiple Markdown boards from files and ZIP archives</a>. Thanks to xet7.</summary>

Each Markdown file creates a board. The import page lists successful and
failed files and links to the resulting boards. Chromium covers a mixed
batch with a ZIP archive and an empty file.

</details>

<details>
<summary><a href="https://github.com/wekan/weddy/commit/6f8778a9568f1d944ca03706189eccd17208aef7">Run three more shared import audits on Weddy</a>. Thanks to xet7.</summary>

Chromium verifies Zenkit API stages, checklists, fields and hierarchy,
OpenProject card relationships, and individual card creation dates in
WeKan JSON imports.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cc8d7d52c8ed901a16c71341798588d9d119a3fe">Preserve OPML card metadata on import</a>. Thanks to xet7.</summary>

OPML import keeps links, categories, creation dates and custom attributes
on cards. The parser and import loss report match WeKan's fixtures.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f6315bc5d263fecb0f901ae2f1c21f2b8e06ade0">Restore Markdown card labels, due dates and checklists on import</a>. Thanks to xet7.</summary>

Markdown import reads card labels, due dates with times, and indented
checklist items. Escaped checklist-like lines stay in the description.
The parser comparison also verifies Org mode against the current WeKan
export fixture.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8c1e2864f54a774341952f995512920f78fa7165">Preserve Deck stacks and card completion on round trip</a>. Thanks to xet7.</summary>

The shared Chromium audit verifies selected export fields, private board
access, and reimport of distinct same-named lists and completed cards
without a due date in Weddy and
[WeLite](https://github.com/wekan/welite/commit/8dcec4ecb172e413a4ab708e1085fc262bf64b1a).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d7771f272ee732f84db8d471f9d3593309bbe67f">Trello mappings travel with the import form</a>. Thanks to xet7.</summary>

The shared Chromium test sends more than 8 KiB of member overrides while
importing a Trello ZIP in Weddy and
[WeLite](https://github.com/wekan/welite/commit/23c3c23e204651692bf34d6da44064709e57adfb).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f652b31f16cc4af5316b35ef51024f9d97ac2d73">Preview and manually map Trello import members</a>. Thanks to xet7.</summary>

The shared JSON and ZIP browser tests verify username overrides, rejection
of missing accounts and inactive imported membership in Weddy and
[WeLite](https://github.com/wekan/welite/commit/46bef484c9dd00e64f377aea721534d14fb9e501).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d33d70644acdc4c5f6700890c3a67147b44ac569">Trello import preserves participant and comment identities</a>. Thanks to xet7.</summary>

Matching usernames reuse existing accounts. Other people are retained as
inactive, sign-in-disabled placeholders. The shared test confirms that
neither imported membership grants board rights in Weddy or
[WeLite](https://github.com/wekan/welite/commit/e39ce7dfe4c98e08abad9023d3d800cc3e6e99dd).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e70be8affc269d20211ec323071fee01aaa88588">Trello ZIP import supports several boards</a>. Thanks to xet7.</summary>

The shared browser test checks that two boards in the same ZIP retain
their own attachment bytes, including files with matching names and IDs,
in Weddy and [WeLite](https://github.com/wekan/welite/commit/d542e3e6336c8d2460c44368e70074306073f74d).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/87ab9d76badd3251c821ca1b862522ade2a93e1c">Trello import restores typed custom fields</a>. Thanks to xet7.</summary>

The shared export and reimport test checks numbers, checked state, dates,
text and dropdown options in Weddy and
[WeLite](https://github.com/wekan/welite/commit/7adba993e1dfde0b3e88591e71958da99e806ee1).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/48c65bd61261ef9d452b90dc98f754c5a611cad3">Import Trello boards and their ZIP attachments</a>. Thanks to xet7.</summary>

The import page accepts Trello JSON and single-board ZIPs. Shared Chromium
tests verify comments, checklists, and exact bytes after reimport, including
two files of the same name on different cards.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1c43e8e016f06f1b26e89b4dbec332a156ce285a">Trello ZIP export includes selected attachments</a>. Thanks to xet7.</summary>

The shared browser audit checks exact attachment bytes, same-named files,
field selection and private board access in Weddy and
[WeLite](https://github.com/wekan/welite/commit/f9c28aaa59628fee779f4fa45fe8c7698164a3e2).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3a86811bde881a7b9281913e791e9047e36ef709">Trello JSON exports preserve selected custom fields</a>. Thanks to xet7.</summary>

The shared browser audit checks numeric zero, unchecked boxes, dates, text
and administrator-only access in Weddy and
[WeLite](https://github.com/wekan/welite/commit/6dd061ac69b0c9365ac827dd164719cb3c7eef57).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a1cf5722710e1a79cd15bfa4286d6a3ef2080bf2">Trello JSON exports preserve archive state and card details</a>. Thanks to xet7.</summary>

The shared Chromium audit checks archived lists and cards, card activity dates,
members, comments, checklists and field selection in Weddy and
[WeLite](https://github.com/wekan/welite/commit/b08f704797e749c9258e8e0cab00e5938411341c).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/380ddd5c74b674fd5cab86015d287943fd82dce6">Kanri exports group unlisted cards and order global tags by column</a>. Thanks to xet7.</summary>

The shared Chromium audit checks distinct same-named columns, completed
due dates, tag and card colors, checklist tasks and field selection in
Weddy and [WeLite](https://github.com/wekan/welite/commit/ea8571f50d3c240ce053e1d31533b744a2e33ecf).

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/26344931252643b95516b57ac798fe5ba5b701ea">Shared Nullboard NBX export coverage</a>. Thanks to xet7.</summary>

The browser audit verifies the stable board ID, same-named and empty lists,
raw notes, field selection and private board access in Weddy and
[WeLite](https://github.com/wekan/welite/commit/6a50f4d7228cc2d138ba1fd65f959c7fb2bffe99).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c87cc9253daa14329e3189fd6cb7abc54ef493f6">Org mode exports include selected custom fields</a>. Thanks to xet7.</summary>

The shared test checks zero, false, multiselect option names, field
selection and administrator-only access in Weddy and
[WeLite](https://github.com/wekan/welite/commit/73d741b083431c4569ed9145c21972e7dcf7e36a).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a6870ff010e1a10fc6c9ead0a5b5e2cc0dc5eed3">Org mode exports keep recurring deadlines</a>. Thanks to xet7.</summary>

The shared browser test checks the repeater, planning dates, Unicode labels,
checklist headings and private board access in Weddy and
[WeLite](https://github.com/wekan/welite/commit/78bea3e58e0c346d91fc44dd8ab08668167a6cd1).

</details>

<details>
<summary><a href="https://github.com/wekan/wekan/commit/736ca96b032fada949b54e45d24f0b781174397b">Weddy and WeLite share todo.txt export coverage</a>. Thanks to xet7.</summary>

The browser audit verifies task dates, list names, priority syntax and export
selection, as well as refusal of private downloads by unrelated users. See
the [WeLite implementation](https://github.com/wekan/welite/commit/9b5dac7c95195602b5b9c247f19e909aa506ce07).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/67f8fccd3e64ed742f2926d1c53331662a99be85">OPML export preserves card metadata</a>. Thanks to xet7.</summary>

OPML includes the selected card creation dates and categories. Active cards
without an available list are grouped under an unnamed outline. Shared
Chromium coverage checks nested checklists, escaped notes and private board
access in Weddy and [WeLite](https://github.com/wekan/welite/commit/5fa745066da90631e54373ac172c6f23fde32090).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/92b096a510c76a08b30bb37b85baffb9fe611616">Markdown export preserves task details</a>. Thanks to xet7.</summary>

Markdown task lists include labels, UTC due dates and checklist items. The
export selector controls which details appear. The shared browser test
verifies the download, field selection and private board authorization in
Weddy and [WeLite](https://github.com/wekan/welite/commit/a43c92c20585ccf7755a1e2ec7abca9a20631c51).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a7a32e6c25383638a26dba4f577d8f9e2cd7fdb8">Taiga imports preserve blocked cards and planned sprints</a>. Thanks to xet7.</summary>

Open milestones become planned sprints, and cards retain their sprint links
and blocked reasons. The shared Playwright audit verifies the project dump,
invalid input and Hawaiian import instructions in Weddy and
[WeLite](https://github.com/wekan/welite/commit/93254dd4460b13920aa6226121ad7a6926c0446a).

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/637e76a26aa8b5eaf55ec9bd9f1b9445b19ac540">Weddy and WeLite share the Excel workbook import tests</a>. Thanks to xet7.</summary>

The shared audit imports one board per worksheet in a Finnish WeKan export,
skips the Activity sheet, preserves cached formulas and Unicode, and rejects
empty workbooks without creating a board.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/678a1557bae3935c409a781912316af4c49e486f">Weddy and WeLite share the CSV and TSV mapping tests</a>. Thanks to xet7.</summary>

The seven cases cover multiline Unicode, the localized list name prompt and
rejection of invalid mappings before board creation. See the
[WeLite implementation](https://github.com/wekan/welite/commit/a7ad8020eb0e3d7155752b06d4ca0db424587214).

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/e4408c228f3ce7b89287391cf7e1697c5befd070">Weddy and WeLite share the Kanboard task link import test</a>. Thanks to xet7.</summary>

Task links become parent relationships and dependencies. The import keeps
one copy of mirrored links and reports links to absent tasks.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4c84427803c23127677082f13f6f59f3551ac509">WeKan in Weddy: archive cards after a configurable period of inactivity</a>. Thanks to xet7.</summary>

Board admins can set or clear the number of days in Board Settings. The hourly
scan archives qualifying cards and their eligible subtasks. Weddy and WeLite
pass all 31 shared browser cases for the localized setting.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/d423a34d19c9790f3a202a290f7fd5e91487e79e">Weddy and WeLite share all 11 export access cases</a>. Thanks to xet7.</summary>

The shared cases cover access to whole-board exports and the Scrum velocity
export scoped to an assigned-only member's visible cards.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/9e112ca97217130c375976c15a27802c38f4f66e">Weddy and WeLite share all 18 structural selection browser cases</a>. Thanks to xet7.</summary>

The shared suite covers the move dialog, mixed drag, folded sources and
destinations, cross-board moves, and rejected selections. Card moves in both
projects also map eligible Scrum sprints and releases by name. See the
[WeLite implementation](https://github.com/wekan/welite/commit/08e0d28d13d9ee27883ebe270130312864ec7e63).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2d491b21439df5756baa3cf8ff705e9d717d28f7">WeKan in Weddy: keep the card open while its text is selected</a>. Thanks to xet7.</summary>

Clicking the board canvas closes the card opened by the current route
when no text inside it is selected. Weddy and WeLite share a browser test.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5f36e0f1dbad8b68f6364f583a3dbdcd88be29e4">WeKan in Weddy: drag an item between checklists on the same card</a>. Thanks to xet7.</summary>

An item can be dropped between existing rows or into an empty checklist.
The server verifies both checklists belong to the card and saves the order.
The same Chromium drag test runs for Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/05d4906350727503c2f8c8b5d15fcf5e88117ef6">WeKan in Weddy: replay template-list archive batches together</a>. Thanks to xet7.</summary>

Undo and Redo replay new template-list archive batches with the original
card selection. Card entries stay visible in History while the list
entry represents the operation on the undo stack.
The shared Chromium regression test runs against Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5dcaf151c22a7067c5ecdb5a43e2543e38e418dc">WeKan in Weddy: retain template-list archive card IDs in History</a>. Thanks to xet7.</summary>

List history keeps the original card selection after archiving or restoring
a template list, even after the pending operation has been cleared.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/999c2ddec831d5ac09f5254c3bc83e20cc24b998">WeKan in Weddy: resume the original template-list archive batch</a>. Thanks to xet7.</summary>

A template-list archive retry reuses the card IDs saved at the start.
Cards added to the list after that point keep their state.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cf69ee4913f64dcb048538cf8ce46bbcd1bf74aa">WeKan in Weddy: archive template-list cards with their list</a>. Thanks to xet7.</summary>

REST archive and unarchive change the template list’s cards and record
each card transition in History. Repeating an interrupted request resumes
the pending operation.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c41b3339e78801eceac34021650dfab3fbf311c5">WeKan in Weddy: scope REST archive transitions to the current item</a>. Thanks to xet7.</summary>

REST card and list archive writes verify the item’s board and current
state at the write. Restoring a list clears its archive timestamp. Tests
verify one lifecycle entry for each list state transition.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6fc83ea25f26729168ce421b9fc1872726a00198">WeKan in Weddy: show the move destination and reason in History</a>. Thanks to xet7.</summary>

Move summaries show the destination list name on the same board, or the
recorded list ID when the name is unavailable, alongside the move reason.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e6392135844babad5494997177788bab683a9ad4">WeKan in Weddy: retain document text in History summaries</a>. Thanks to xet7.</summary>

History shows the saved comment text, document title or attachment filename
when present in the snapshot. Entries without saved text keep the status label.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cc1a9dceb29f881532833a84c6d0f6a9376f5f52">WeKan in Weddy: replay archive states with their timestamps</a>. Thanks to xet7.</summary>

Undo, Redo and Restore of card, list and swimlane archive entries update
the archive timestamp with the state. Undo and Redo check the expected
state before replaying the change.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/58ee95595a0072c975c36b829b6b8c04b4eda4b0">WeKan in Weddy: retain History filters after Restore</a>. Thanks to xet7.</summary>

Restoring a change returns to the same board or member History view with
its applicable search, group and page. Board History keeps its scope and
contributor filter too.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9a3aa25756a05c15cb0ece07bae6a0444e443b17">WeKan in Weddy: filter History by change group</a>. Thanks to xet7.</summary>

Board, scoped and member History pages offer a group selector, including
archive and removal events, and retain the filter when paging.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/90b4c6ab">WeKan in Weddy: open the Time report from the board menu</a>. Thanks to xet7.</summary>

The Time view shows hours by assignee and card, remaining time until due,
and the correction ledger. The export menu offers PDF and Excel. Members
who see only assigned cards get their own visible cards' total. The English
correction workflow now runs in both Weddy's and WeLite's regular browser lists.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/3bca377da48565ab8fc353c6112245ae3f82ec0b">WeKan in Weddy: return the board Time report</a>. Thanks to xet7.</summary>

The boardChartData method returns time corrections by author, card and
assignee totals, and the signed remaining time until open cards are due.
Assigned-only members cannot fetch the board-wide report.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/2c4d59ed76dcf1de416ccc4c4a2c30d355488aa1">WeKan in Weddy: retain deleted card titles in Time exports</a>. Thanks to xet7.</summary>

Time exports use the board's retained lifecycle snapshots for deleted cards'
titles. Entries keep the author's correction, including negative adjustments.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/103c2d32b7d44e55b0bcee0d1e4217e9b14e07a0">WeKan in Weddy: keep REST card removals in History</a>. Thanks to xet7.</summary>

REST card deletion records the card title, list and swimlane in a lifecycle
row after the scoped deletion succeeds. The REST regression test checks
the snapshot along with the existing activity and child cleanup.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/87d869cf220636c94718686d1f6fdf1fd5a15970">WeKan in Weddy: a card's checklists and comments go only with the card</a>. Thanks to xingmuse and xet7.</summary>

[RaceBleed](https://wekan.fi/hall-of-fame/racebleed/),
[GHSA-3vjg-3p4q-8fwh](https://github.com/wekan/wekan/security/advisories/GHSA-3vjg-3p4q-8fwh).
Deleting a card removed its checklists, checklist items and comments first and
the card last, keyed on its board, so a move to another board landing in
between left the card alive there without any of them. As in WeKan, the card
now goes first, keyed on the board and list it was looked up on, and its
children only when that removal matched; the delete that lost is a 404, and
the bulk delete lists the card under `notFound`. The lost race shows in Admin
Panel -> Problems as RaceBleed and never disables the account. The tests
replay the race, race twelve REST moves against deletes by another member,
and pin the order in `DeleteCard`.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b29d36a22ece67a92d3b97c3ec8887891d6258ec">WeKan in Weddy: every export follows Admin Panel's export switch</a>. Thanks to xet7.</summary>

[CrossBoardExportBleed](https://wekan.fi/hall-of-fame/crossboardexportbleed/).
Node.js WeKan's Admin Panel can turn all export off (`disableAllExport`,
[GHSA-8885-xrq4-j47h](https://github.com/wekan/wekan/security/advisories/GHSA-8885-xrq4-j47h)).
Weddy shares that settings document but never read it, so with export off,
Weddy still exported boards, cards, attachments, calendars and all boards at
once. Every export route now answers 403 first, and the attempt is in Admin
Panel -> Problems as `authz.export-disabled`, never disabling the account. A
test asks all ten routes with the switch on and off, and the negative test
fails on any export route registered without the switch.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/f0c5e19c9f00196420182a83d306a3b065611187">WeKan in Weddy: Anonymize export users holds for every export</a>. Thanks to xet7.</summary>

With Admin Panel -> Anonymize export users on, Weddy's exports still named
every user. The JSON, ZIP, all-boards, CSV/TSV, Excel, PDF and calendar
exports now write user1, user2 ... for usernames, full names and initials, drop
avatars, and rewrite @mentions and requested-by / assigned-by, as WeKan's
`anonymizeExportIdentities`; copying a board keeps its names. A test finds no
real name in nine exports, and the negative test fails on any export function
that reads users without the anonymizer.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/aa415a97cee1b79d715418483659b1b81a378b8d">WeKan in Weddy: a list that refuses a role refuses it every write in that list</a>. Thanks to tsurutanmen and xet7.</summary>

[ListLockBleed](https://wekan.fi/hall-of-fame/listlockbleed/),
[GHSA-4734-8vrg-8j3w](https://github.com/wekan/wekan/security/advisories/GHSA-4734-8vrg-8j3w).
Weddy shares WeKan's database but never read a list's role exceptions
(WeKan's #4527), so a list a board admin locked in WeKan was open to every
write through Weddy. Every card write now asks the card's list - edits,
deletes, members, labels, checklists, attachments, custom fields, comments,
new cards, copies, moves in and out, bulk routes and methods - and answers
403. A refusal shows in Admin Panel -> Problems and never disables the
account. WeKan's checklist rename (#1037) is added too.
`TestEveryCardWriteAsksTheList` fails on any card write route that does not
ask the list, and WeKan's own ListLockBleed spec
([synced](https://github.com/wekan/weddy/commit/60fa295d1caeda818d09a56abf963dfb931ed32f)) passes against Weddy.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/09f82f22d4736d196c3b14c34786f1da04248009">WeKan in Weddy: a list's refusal holds for the attachment API, and its guard says so</a>. Thanks to Furkan Derse and xet7.</summary>

[ListLockAttachBleed](https://wekan.fi/hall-of-fame/listlockattachbleed/).
In WeKan the attachment API's upload, delete, copy and move asked the board
but not the card's list, so a member a list refused still added and removed
its cards' files. Weddy was not affected: its attachment upload and delete
already ask the list, and it has no copy or move. But its guard had the same
blind spot as WeKan's: it read only routes with the card in the path, and
`/api/attachment/upload` and `/api/attachment/delete/{id}` name their card
in the body or by the file. `TestEveryCardWriteAsksTheList` reads them now,
and `TestListLock` refuses an upload to and a delete from a locked list's
card, over REST and `api.attachment.delete`, and still takes an upload in an
open list.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1846e7eb7ff1d33b49d6af1cc7713f7aaf9191c5">WeKan in Weddy: its pages refuse to be framed by another site</a>. Thanks to xet7.</summary>

[FrameBleed](https://wekan.fi/hall-of-fame/framebleed/). Weddy's pages carried
no framing header at all, so any site could load a signed-in user's WeKan in an
invisible frame and have them click through it - what Node.js WeKan fixed again
on 2026-10-02. Every response of every domain now gets `Content-Security-Policy:
frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`, on unless
`BROWSER_POLICY_ENABLED` is `false`, and `TRUSTED_URL` names the origins that
may frame it, as in WeKan. A file keeps its own stricter policy, on its 304s
too. There is nothing for Admin Panel -> Problems: the browser refuses the
frame, so the attempt never reaches the server. The tests check every kind of
answer, and the negative test fails on a route that adds a second policy or
on anything answering past `Server.ServeHTTP`. WeKan's own FrameBleed spec
passes against Weddy.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9f7279918d25b1951a10761921f31d6f6ee615a4">WeKan in Weddy: refused attacks are in Admin Panel - Problems, and cost the account</a>. Thanks to xet7.</summary>

Weddy refused [PrototypeBleed](https://wekan.fi/hall-of-fame/prototypebleed/),
[RepointBleed](https://wekan.fi/hall-of-fame/repointbleed/),
[BackgroundBleed](https://wekan.fi/hall-of-fame/backgroundbleed/) and
[HookBleed](https://wekan.fi/hall-of-fame/hookbleed/) attempts without a word,
so nobody could see somebody had tried, and the account kept working. Each is
now recorded under WeKan's key and disables the sender's account, as WeKan's
guards do: a `__proto__`, `.` or `$` layout key, a client write moving a
trigger, rule, action, webhook or custom field to another board, a background
pointed at another board's file, and anything but the card-opened notice sent
through a board's webhook - by the new `outgoingWebhooks`, which builds that
notice from the stored webhook and the card alone. The ordinary call beside
each is not recorded. The negative test fails on a database path built from a
request's value without the guard. WeKan's own BackgroundBleed, HookBleed,
PrototypeBleed and RepointBleed specs pass against Weddy.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/c19e7e19c80ab1c0fb42d46c9a100980c57fcad6">WeKan in Weddy: the REST API no longer sends a member an admin-only field's value</a>. Thanks to xet7.</summary>

[AdminFieldBleed](https://wekan.fi/hall-of-fame/adminfieldbleed/). Weddy's card
page hid admin-only custom fields, but the REST API sent the card whole, so any
member of the board read a value an admin had hidden, and could search for a
guessed one. As in WeKan, only an admin of the card's board reads the value: a
member gets the field with the value null, the card's integrity digests too, and
searching by such a field is 403. The negative test asks every GET route of the
REST API, read from the source, as an ordinary member.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5e1f311052014f29f7bf68d5504f5ad7d9222697">WeKan in Weddy: copyBoard and copyCard change only the copy, never the source</a>. Thanks to xet7.</summary>

[CopyIdentityBleed](https://wekan.fi/hall-of-fame/copyidentitybleed/). WeKan's
board menu and copy dialog copy with these two methods, which Weddy had not got.
They now copy as WeKan's do: the caller changes a board copy's title, sort, type
and parts, or a card copy's title and description, and nothing else - an `_id`
once made WeKan copy another, private, board or card. Anything else is refused
before anything is read, recorded, and costs the account; a wrong type is
refused unrecorded. A board copy keeps its members exactly, and a card copy
goes only to a swimlane and list of its destination board. WeKan's
board-copy-boundary, card-copy-boundary and card-copy-destination specs pass
against Weddy.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/36355b5d49c21d284daaaf0292b812580949f5cc">WeKan in Weddy: a board's teams and members are written only past their checks</a>. Thanks to bhaswanthc and xet7.</summary>

[GroupLinkBleed](https://wekan.fi/hall-of-fame/grouplinkbleed/)
([GHSA-v544-rmr5-38gx](https://github.com/wekan/wekan/security/advisories/GHSA-v544-rmr5-38gx)).
Weddy had neither WeKan's setBoardTeams nor the board collection write. Both
are in now, as WeKan's: setBoardTeams adds only the admin's own teams and
reconciles the members, and a client board write naming organizations, teams
or domains, or adding a member past inviteUserToBoard, is refused and recorded
in Admin Panel -> Problems as GroupLinkBleed, without disabling the account; a
board admin's change of a member's role still works. A new member that
setBoardTeams lists must also belong to one of the board's teams. WeKan's
group-link-bleed spec passes against Weddy.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5552c9b2fc1d3b9d918ac31484bd452173bec659">WeKan in Weddy: an upload or a checklist goes only where its card is</a>. Thanks to xet7.</summary>

[UploadBleed](https://wekan.fi/hall-of-fame/uploadbleed/) and
[StampBleed](https://wekan.fi/hall-of-fame/stampbleed/). Weddy had neither
Meteor-Files' DDP upload, which WeKan's client uses, nor the checklist
collection insert. Both are in now, as WeKan's: every upload call is
authorized, an upload onto another board's card is UploadBleed, and an
upload or a checklist on one's own card stamped with another board is
StampBleed - refused, recorded in Admin Panel -> Problems, and a signed-in
upload attempt blocks the account. Admin Panel's upload switches now stop the
uploads they name, which Weddy did not read. WeKan's upload-stamp-bleed spec
passes against Weddy.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1159c1bdc5978b88ecfeafb74991339f201ae898">WeKan in Weddy: an admin-only custom field's value is changed and copied only by an admin</a>. Thanks to xet7.</summary>

[AdminFieldBleed](https://wekan.fi/hall-of-fame/adminfieldbleed/). Weddy hid
an admin-only value from a member but did not stop them writing it, and a
member's copy of a card carried the value onto a card they could read it from.
Every card write is now checked as WeKan's: a change to a value the writer may
not read, or a read-only value of an admin's, is refused and recorded in Admin
Panel -> Problems, whether through the card collection, a copy, the REST API
or a field's definition; a copy keeps only the fields its copier may read, and
a member still edits a public value. Nine of WeKan's admin-only-custom-fields
tests pass against Weddy.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a4123a9dff7fdd3a2b623da29283891ec60d51e8">WeKan in Weddy: a checklist moved into another board is in Problems</a>. Thanks to xet7.</summary>

ChecklistBleed (wekan/wekan#6813). A client update moving a checklist or an
item into a card of a board the mover cannot write to was refused but not
recorded; it is now WeKan's canary in Admin Panel -> Problems, never costing
the account, while a drag within one's own board is not. WeKan's
checklist-same-board-canary spec passes against Weddy - its setup needed the
positional `$` update operator, [now in FerretDB](https://github.com/wekan/FerretDB/commit/feb557e54bb0b95b5647875ac940225f77cbfc87).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/bba67315ea684a7a1221906c0489ed3936963ef3">WeKan in Weddy: an assigned-only member reads only their own cards' attachments</a>. Thanks to xet7.</summary>

[AssignedBleed](https://wekan.fi/hall-of-fame/assignedbleed/) read siblings,
[GHSA-3cgr-47wm-9cc9](https://github.com/wekan/wekan/security/advisories/GHSA-3cgr-47wm-9cc9).
The REST attachment info and download answered an assigned-only member with
any attachment of the board - its name, size and card, and its bytes - where
WeKan's mayReadBoardAttachment refuses another card's file. Both now refuse
it with 403 and record it in Admin Panel -> Problems as AssignedBleed. The
attachment list, which refused such a member outright, now lists only the
files of the cards assigned to them, as WeKan's does. The test fails on the
code before the fix, and a tree-wide test pins that every single-attachment
read asks the check.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/bd4a8ffe2d257decd6cb7514d0e7d4ad12d15800">WeKan in Weddy: an assigned-only member gets only their own cards' files, and searches only their text</a>. Thanks to xet7.</summary>

[AssignedBleed](https://wekan.fi/hall-of-fame/assignedbleed/) read siblings,
[GHSA-3cgr-47wm-9cc9](https://github.com/wekan/wekan/security/advisories/GHSA-3cgr-47wm-9cc9).
The file route - and the thumbnail and zip entries, which share its check -
served an assigned-only member any file of the board. It is now a 403 for
another card's file, recorded in Admin Panel -> Problems as AssignedBleed;
the board's other members read as before. WeKan's older address,
`/cfs/files/attachments/:id`, serves the same file, and WeKan's
searchAttachmentDocumentText is added, of an assigned-only member's own
cards only. The test fails on the code before the fix.

</details>

and adds the following new features:

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/1b95763278efcd0a879b6e33ffe4a9700d15afa4">Open list and swimlane History in Weddy</a>. Thanks to xet7.</summary>

List and swimlane menus open History for that item. Search, contributor
filters, pagination and restoration keep the selected scope. The same
scopes are available in [WeLite](https://github.com/wekan/welite/commit/30e63c7).
The [History pop-over](https://github.com/wekan/caddy-wekan-plugin/commit/6e3f3a9d83ccac8748f3abae24cfe422042c6e8a)
supports search and restore from the board, card, list and swimlane menus
without leaving the board. Chromium verified opening the two scoped menus,
searching a list, restoring a title and refreshing the card on close.
The [post-restore refresh fix](https://github.com/wekan/caddy-wekan-plugin/commit/f1373d098ef64658e766c0e5cbad4684f5cefcfd)
keeps the next History pop-over open even when it opens before the board redraw.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/73641eeb4e6364f9e15618f97537f704b44785ca">Share Card Settings, calendar and checklist coverage with WeLite</a>. Thanks to xet7.</summary>

Both manifests run the entire Card Settings spec, including creating and
ordering custom fields and adding fields to existing cards. They also share
the complete calendar display, Today marker, date format and Change Settings
specs after [WeLite applied saved calendar preferences on page load](https://github.com/wekan/welite/commit/7f243d9ee08d63cff4704e5cb4e727664e4b3232).
Both list the checklist deadline test, the two
[checklist ordering tests](https://github.com/wekan/welite/commit/981d5a1bd00cd6db5d687f8118273628d06085f7)
and three [activity display tests](https://github.com/wekan/welite/commit/54b2bcfced73c804ba7d72a2e9be0bad7c587253).

The shared test lists also cover Sort Cards, the collapsible header, the
mobile/desktop toggle and the shared list header row.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/379769a1781a9fc6c50f0ce6b8f3f41be5082eca">Share board and card export coverage with WeLite</a>. Thanks to xet7.</summary>

Weddy and WeLite both run the complete board Excel, card Excel field
selection, and CSV/TSV column selection specs. Both also pass the selected
access checks for private JSON, ZIP, CSV, calendar and Excel downloads,
including the unassigned card Excel check. The 17 shared Chromium cases
passed on both applications.

</details>

<details>
<summary><a href="https://github.com/wekan/welite/commit/f8570c7980de9a6f981e957ec071c41f624959ea">Share board and card PDF coverage with WeLite</a>. Thanks to xet7.</summary>

Both test manifests now cover downloading a board PDF and refusing PDF
exports to assigned-only members in the tested board and unassigned card
cases. All three Chromium cases passed in Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/242f5014e6592526dfe4acdc63c2d7caa6fb2bea">Export without archived items</a>. Thanks to xet7.</summary>

The JSON menu offers an export without archived items. The JSON and ZIP
routes omit archived cards and cards in archived lists or swimlanes when
requested, including their attachment files. Both Chromium archive cases
pass in Weddy, and the JSON API archive case and both attachment modes
also pass in WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b78da169c5e42dc8490ac6f639a1d2f68639cfdf">Play a sound on checklist completion from Change Settings</a>. Thanks to xet7.</summary>

Members can opt in to the checklist chime. The English and Persian
Change Settings layout checks now run in Weddy's regular Chromium list.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8a20be632bb86dabca57e83ca18ffe325fb9372c">WeKan in Weddy: reveal filtered board search results on the canvas</a>. Thanks to xet7.</summary>

Search navigation temporarily shows the selected card through the current
filter and unfolds its swimlane and list when needed. Closing Search
restores the original canvas. The filter URL and saved folds are preserved.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a12590f1697633c63160b3cbc5d3b52c4596ae1e">WeKan in Weddy: find cards by readable custom fields</a>. Thanks to xet7.</summary>

Board Search matches readable text and string-template fields, and exact
number or currency values with a decimal point or comma. Admin-only fields
contribute results only for board admins.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fc6023f1ecd9f5f16e5b36c6411732aeb9aa2d43">WeKan in Weddy: search stored cards on the board</a>. Thanks to xet7.</summary>

Board Search matches card titles, descriptions, comments and checklist text.
Open results directly from the sidebar, including cards omitted by the
board's current display filter. Search follows board and assigned-card
permissions and omits archived and deleted cards.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6d931a68e802accfcf7b44cb60a7aaef9b4db2ee">WeKan in Weddy: step through board search results</a>. Thanks to xet7.</summary>

Press Enter or Shift+Enter, or use the Next and Previous buttons, to step
through matching cards on the board. The board scrolls to and highlights
the selected card. The sidebar shows its position and clears the selection
when closed. Weddy and WeLite both list WeKan's board search tests.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/cf3af2f3722debae78cbc794cb7b517dbcbfaf34">WeKan in Weddy: manage outgoing webhooks from the board menu</a>. Thanks to xet7.</summary>

Board admins can create and delete webhooks and edit their URL, title,
enabled state and token through the existing REST routes. The menu entry and
page are hidden when all webhooks are turned off. Stored tokens stay out of
the form.
The [webhook type and activity picker](https://github.com/wekan/caddy-wekan-plugin/commit/cbde091d68b230ca0add84961cb11f5932d31bee)
supports outgoing and bidirectional webhooks and uses WeKan's notification
activity groups.
Site admins can also [manage global activity webhooks](https://github.com/wekan/caddy-wekan-plugin/commit/0481e49db3344c29ab2d2b1282a7ae4e79f84189)
from Admin Panel Notifications. Turning off webhooks hides that page and
blocks creation and editing. Deletion stays available through the API.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ff66a32849eb5987c4f5f00902d20b122037c021">WeKan in Weddy: report all webhooks in the Admin Panel</a>. Thanks to xet7.</summary>

Site administrators can search and filter board and global webhooks under
Problems. The report pages the results, indicates when the site switch is
off, and masks URL credentials while showing whether a token is set.
The [webhooksReportPage method](https://github.com/wekan/caddy-wekan-plugin/commit/909d99806e4a615ade4687374fe19dad797d1d9a)
uses the same report data for site administrators and supports search, filters
and pagination.

</details>

- [Apply optional bracket labels from new card titles](https://github.com/wekan/caddy-wekan-plugin/commit/17514062c056ca5d385ac17483a953571134a987).
  Member Settings can interpret a leading bracketed name as a board
  label. Existing names match case-insensitively and a board admin can
  create a missing label. The feature is off by default. Thanks to xet7.

- [Close guest views when a board stops being public](https://github.com/wekan/caddy-wekan-plugin/commit/9bcc4a70a445207683c6673bfee42a92e0ac7b2c).
  An open guest view switches to Board not found and stops receiving live
  updates when the board becomes private. Thanks to xet7.

- [Open public boards and cards without signing in](https://github.com/wekan/caddy-wekan-plugin/commit/12189c8c7050e3629d7f009aa096ad63c9670d81).
  Visitors get a read-only view with live updates and the board or site date
  format. Private and instance boards still require access. The shared date
  cascade browser scenario passes. Thanks to xet7.

- [Keep inactive date formats visible and report session loading](https://github.com/wekan/caddy-wekan-plugin/commit/aac4c6cc818c27b80f0492478e81bd16204d2fc6).
  Date settings show saved choices even with their overrides disabled.
  The browser compatibility API reports when it is still loading the
  signed-in session. Thanks to xet7.

- [Show or hide the WeKan header logo in Admin Panel Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/28983100cdcc316e1dc9e47a9ce14476c1f36bb2).
  The logo switch and the date switch keep independent values. The header
  shows the saved choice without a manual reload. Thanks to xet7.

- [Show ISO week numbers on card dates](https://github.com/wekan/caddy-wekan-plugin/commit/0645337b1ec00f0ebdd4b5b83cfc357e924aeb4f).
  The switch below the board's date format saves a personal preference.
  It updates the week badges on cards and minicards. Thanks to xet7.

- [See inherited date formats in Member Settings](https://github.com/wekan/caddy-wekan-plugin/commit/751c3c6f6c1a23c916fd70e409e58081d93f729d).
  The Date popup shows the site and current board settings and labels the
  member override as enabled or disabled. Opening the popup after a live
  board update shows the latest inherited choice. Thanks to xet7.

- [Choose the site date format in Admin Panel Appearance](https://github.com/wekan/caddy-wekan-plugin/commit/b3de7170269199e1c585fe1145a1575fd3d9635a).
  Site admins can enable the instance format or return to the default.
  Open boards pick up the saved change without a manual reload.
  Thanks to xet7.

- [Choose a board date format from Board Settings](https://github.com/wekan/caddy-wekan-plugin/commit/22af72de85d6a172d595c7e259f298f2514bbf8e).
  Board admins can keep the inherited setting or enable a board override.
  The saved format appears on the board without a manual reload.
  Thanks to xet7.

- [Redraw open boards when the site date format changes](https://github.com/wekan/caddy-wekan-plugin/commit/0868d0c1c8e08341df2f1509cf14f2595a503b0c).
  Open board sessions receive an update when the site setting is enabled,
  changed or disabled. Thanks to xet7.

- [Resolve the displayed date format for board cards](https://github.com/wekan/caddy-wekan-plugin/commit/477bfdad0edb12769daab9089fa567d4170f8dc9).
  The card and minicard use the member's enabled format, then the board's,
  then the instance's, with the WeKan default as fallback. The stored
  timestamp stays intact. Thanks to xet7.

- [Keep unsaved card titles after an interrupted batch](https://github.com/wekan/caddy-wekan-plugin/commit/16b93482c36104d085a33a82e04dde40a9882f98).
  The composer keeps only the remaining titles so a retry does not duplicate
  cards from the same batch. A Chromium test verified the interrupted save
  and retry. The earlier full Chromium run, started before the mobile and
  member settings additions, passed 880 tests with 4 skipped. Thanks to xet7.

- [Add one card per nonempty title line](https://github.com/wekan/caddy-wekan-plugin/commit/0f26e36bcd7245ba6a75ef544cd2fd4458abf3de).
  The separate-cards choice preserves title order at the top or bottom of
  the list. The shared #6827 browser scenario passes in Weddy and WeLite.
  Thanks to xet7.

- [Keep the Add card form open when the member chooses it](https://github.com/wekan/caddy-wekan-plugin/commit/6c3bac4e80d7db4018a75119720af521bbf5ebd9).
  The form closes by default. With the preference on, a successful save
  opens an empty, focused form in the same list and position. Thanks to xet7.

- [Apply Show focus outline from Member Settings](https://github.com/wekan/caddy-wekan-plugin/commit/e4969e27dbbd4f1c14e86a954fef898cbea9ae5d).
  The keyboard focus ring is on by default. A member can hide it, and the
  saved choice applies immediately and after reload in Weddy and WeLite.
  Thanks to xet7.

- [Choose desktop drag handles from Member Settings](https://github.com/wekan/caddy-wekan-plugin/commit/65f7d411b81c8fe9055f0f1cf5d4506a9a8073a1).
  Change Settings displays the member's choice and saves it for the checklist
  and settings drag controls. The switch labels come from WeKan's language
  catalogs. Thanks to xet7.

- [Respect the text display policy in the open card's List dropdown](https://github.com/wekan/caddy-wekan-plugin/commit/a4b5c963e944daff993f496bb0fe2a11ddb81a78).
  The title follows the same Markdown, plain-link and plain-source modes
  as WeLite and WeKan. All three shared browser scenarios pass. Thanks to xet7.

- [Show the language and region flags in Change Language](https://github.com/wekan/caddy-wekan-plugin/commit/33a9ead32e3ea866feed476fd209d0cedbcf4567).
  The popup uses WeKan's 245 languages, including Telugu, in both reading
  directions. A saved profile language takes precedence over the browser
  preference. The three scenarios pass in both Weddy and WeLite. Thanks to xet7.

- [Complete @mentions in card comments](https://github.com/wekan/caddy-wekan-plugin/commit/e81c15e082747859ba83f8f88704c4a4d1860d18).
  Match active board members by username or full name regardless of case.
  Clicking a suggestion or pressing Enter or Tab inserts it in the comment.
  Both WeKan mention scenarios pass in Weddy and WeLite. Thanks to xet7.

- [Mobile swimlanes open one list at a time](https://github.com/wekan/caddy-wekan-plugin/commit/5a59a1b385cbffee8b3d26f69e78beef5b5384a0).
  The other swimlanes keep their compact list rows visible, and Back returns
  the open list to its compact row. WeKan's mobile swimlane spec passes in
  Weddy and WeLite. Thanks to xet7.

**Build** - from upstream Caddy and the plugins, like gitea-patches.

<details>
<summary><a href="https://github.com/wekan/weddy/commit/dae82cd19245907eafc5e4574cd441f5cfcc38ac">Build Weddy with xcaddy from upstream Caddy and the WeKan, Gitea and rclone plugins</a>. Thanks to xet7.</summary>

`releases/apply-patches.sh` assembles upstream Caddy master with `dist/all/` as
commits and the three plugins, each with its history; `releases/source-zips.py`
zips it with and without every `.git`; `releases/build-weddy.sh` builds every
platform with xcaddy from that source. Release All builds one job per OS from the
zip without history and attaches each as soon as it is done; Release All Missing
completes a release. Built locally, one Weddy served Gitea inside it in Finnish,
WeKan through its launcher and an rclone remote from one Caddyfile.

</details>

**Local builds and EVERYTHING tests** - from the repositories beside Weddy.

<details>
<summary><a href="https://github.com/wekan/weddy/commit/a7e579f51a2d08d6066fe3222a7aa50024af49a4">FerretDB in the build, a local build, and EVERYTHING tests with WeKan's and Gitea's own</a>. Thanks to xet7.</summary>

The source now has caddy-ferretdb-plugin and wekan/FerretDB `main-v1`: WeKan runs
in Go inside Weddy over its embedded FerretDB. `build.sh local [all]` builds from
WeKan's `.tools/w/` with uncommitted changes, using `.tools`' Go. `build.sh
everything`, locally only, runs the script tests, every plugin's Go tests,
Gitea's own tests for the Gitea Weddy compiles in (1717 passed, 18 skipped by
Gitea itself), a local build, and WeKan's Playwright suite - copied into
`tests/wekan/` with `build.sh sync-wekan-tests` - against it (18 passed).

</details>

- [120 more of WeKan's own tests that WeLite's HTML5 view passes](https://github.com/wekan/weddy/commit/a41c0f4a5574c947652699332d200d75ae4ada5d) -
  now run against Weddy too, in `tests/wekan/wekan-specs.txt`, so the two
  lists differ by 16 lines of WeLite's and 197 of Weddy's. Thanks to xet7.

- [WeKan's tests synced from WeKan v13.35, and assigned-only-reads' list test](https://github.com/wekan/weddy/commit/5b58562c5c9d11b2b1ea1b2e404996b908756c98) -
  875 of the 880 listed tests pass against Weddy. Thanks to xet7.

- [sync-wekan-tests copies the fixtures directory a spec reads by name](https://github.com/wekan/weddy/commit/d4f0186a8f6de9ec3fb8527d25b2a6c5a2ce2bcd) -
  import-export-format-audit's fixtures were missing after a sync. Thanks to
  xet7.

- [TestOutgoingWebhooks waits for the global webhook as it does for the board's](https://github.com/wekan/caddy-wekan-plugin/commit/2de88666bdf06b10eefcfbf9f42f6d76ceacbb50) -
  it failed one run in four under load. Thanks to xet7.

**The Cloud Panel** - in Weddy, written in Go.

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/17f130524a4af8717fe12e687fb8ce19cd655105">Admin Panel / People / Cloud, and the Cloud Panel with Domains and CloudFlare for the SuperAdmin</a>. Thanks to xet7.</summary>

The primary domain's site admins name the Cloud Panel Domain and the SuperAdmin;
at the Cloud Panel Domain the SuperAdmin keeps the Domains table (with Weddy's
TLS status) and a write-only CloudFlare API key, mode 0600, never sent to a
browser. Every request asks again; anybody else, and every customer's WeKan, is
refused. `domains.json` and `cloudflare.json` no longer need writing by hand.

</details>

**WeKan in Go** - more of WeKan's REST API, attachments, users, activities, and
the language.

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/9a3edc52811bce63aa574ff81b9249aca698bf27">WeKan in Weddy: translate card color and completion in History</a>. Thanks to xet7.</summary>

The History table shows the card color and due completion labels and values
in the viewer's language. Color changes remain under the Title filter and
completion changes under Dates. Custom color values display as stored.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/fe18d6eb3748f1e70c27928262276e6b20120ce2">WeKan in Weddy: identify list and swimlane color changes in History</a>. Thanks to xet7.</summary>

List and swimlane color history rows show the translated entity labels and
color names. Both kinds of changes remain in the Title filter.

[List and swimlane History](https://github.com/wekan/caddy-wekan-plugin/commit/d781d3c4930431e0586a6ba763fa568c06dd1289)
also include older rows that identify the container as the changed entity.
The restore form uses the same scope.

[REST list and swimlane renames](https://github.com/wekan/caddy-wekan-plugin/commit/4b902e7666affcbfbac26af9f1a8958146db8f98)
record title changes. [The integration test](https://github.com/wekan/caddy-wekan-plugin/commit/df53eca21d2c7ed31bcf681f2548087e50341a33)
checks restoration from both the list’s and the swimlane’s own History.

[REST list color changes](https://github.com/wekan/caddy-wekan-plugin/commit/f9cd07162dff688f1fd437602bcbb4c409032560)
accept named palette colors and six-digit hex codes. The earlier color can
be restored from list History.

[Optional REST list colors](https://github.com/wekan/caddy-wekan-plugin/commit/30f82ad2d30ac8c07d888cd381dfa3624fb8bc83)
follow WeKan: an empty or null color leaves the stored color alone, and a
request without an edit returns 404.

[REST list updates](https://github.com/wekan/caddy-wekan-plugin/commit/9dd0808ae3b9431bf026501fea2e903251e7f73d)
also accept the starred flag, including false to remove a star.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b47e2b4d64acc2f52d63438d8dfd5ee9b0b9843c">WeKan in Weddy: distinguish card date fields in History</a>. Thanks to xet7.</summary>

History identifies card date changes with the translated Received, Start,
Due or End label. The Dates filter includes all four fields.

[The REST integration test](https://github.com/wekan/caddy-wekan-plugin/commit/de87b17f6b868e6db6ce8086ae06038627bd6c28)
covers separate entries for simultaneous date changes, clearing a due date
and restoring it from board History.

[Cleared dates](https://github.com/wekan/caddy-wekan-plugin/commit/ee45db8a9c7fe48ba76d5dc360ca54466b5be60c)
retain their field label and show a dash in the value column.

[Integer-backed snapshots](https://github.com/wekan/caddy-wekan-plugin/commit/eb574fb8eefaa4e0a0b088eec28ff0b3ae5492db)
display dates and time values the same way as snapshots stored as doubles.

[Date snapshot validation](https://github.com/wekan/caddy-wekan-plugin/commit/30c90c25c9c9b042a50d3f7e0c2243899afc30bf)
uses the same timestamp decoder for display and restoration, preserving
whole milliseconds and rejecting malformed values.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/005b80689ccbb86bf82a71feb57212adba23660b">WeKan in Weddy: identify time tracking changes in History</a>. Thanks to xet7.</summary>

History labels spent time in hours and shows the overtime setting as Yes or
No in the viewer's language. Both fields remain under the Dates filter.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/efb4fa503911a09ae0de2da777190bb7cf219ee7">WeKan in Weddy: record REST time corrections in History</a>. Thanks to xet7.</summary>

The card update API validates spent time and the overtime flag and records
their changes in the Dates group with the caller as the author.
[The integration test](https://github.com/wekan/caddy-wekan-plugin/commit/746f22a177b9904dbbb137a884229ef41f7a9ac3)
verifies that both values can be restored together from board History.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6e6747099b7bfe19ae58f15012e8414c94d57836">WeKan in Weddy: label checklist settings in History</a>. Thanks to xet7.</summary>

History labels both checklist visibility options and checklist item
completion, with Yes or No values in the viewer's language. These rows
remain in the Checklists filter.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/e3bfba6e30d94bd1c55bec86a792fc96b1644a80">WeKan in Weddy: summarize list WIP limits in History</a>. Thanks to xet7.</summary>

List WIP history shows the limit, whether it is enabled and whether it is soft.

[REST list WIP edits](https://github.com/wekan/caddy-wekan-plugin/commit/8d0b86209099e2ab13d9447983ad097538ac366f)
allow board admins to set the value and enabled and soft flags, recording
the update in History.

[WIP History restoration](https://github.com/wekan/caddy-wekan-plugin/commit/5219e9aa81bb2216e2dab8b577884fea9317b754)
restores the value and both flags together with the board administrator’s
permissions.

[The board controls integration test](https://github.com/wekan/caddy-wekan-plugin/commit/bd4e71dc9e9015448b68b0465b4fa833e0fecc42)
covers the saved limit value and both hard and soft configurations.

[WIP History replay](https://github.com/wekan/caddy-wekan-plugin/commit/3c5cd6deffa7705ba51ac2faf8113a5dbb0d60a0)
preserves other fields stored alongside the limit and its two flags.

[WIP undo and redo](https://github.com/wekan/caddy-wekan-plugin/commit/4204665d6a7cd00aabb4a7f054e341b5d8310bfb)
compare the three WIP settings in the update filter, preserving newer
changes to those settings and leaving unrelated metadata alone.

[First-time WIP changes](https://github.com/wekan/caddy-wekan-plugin/commit/5d4d25733dcaa04e57d0f21220c5786f32d2cbad)
can be undone and redone even when the previous WIP snapshot is absent.

[WIP History rows](https://github.com/wekan/caddy-wekan-plugin/commit/b2fe08a2163f2ddeafa26e5a9d50964f21ee865f)
remain visible to board members, with restoration controls for board admins.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/b0424264ddae46d96f4a9075dfe5d0a5a1dd53c4">WeKan in Weddy: show saved card move reasons in History</a>. Thanks to xet7.</summary>

Card position rows show the saved reason. A move without a saved reason
shows the destination list ID.

[Move summaries](https://github.com/wekan/caddy-wekan-plugin/commit/ba063b5ac70e7e26c4ec819382488e76d9a23a1e)
also show the destination list title when it belongs to the history row’s board.

[The Move Card dialog](https://github.com/wekan/caddy-wekan-plugin/commit/5bb8762c2baa455a40a4b356a6a24957c8fff7d3)
saves the optional move reason on the card and in the position history.
The shared Chromium move-history test runs in both regular test lists.

[REST moves](https://github.com/wekan/caddy-wekan-plugin/commit/0917b1cfc4db40e62405ea22656092d136470d94)
also save the optional move reason for moves within or between boards.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/5f7a880152406f3f5b50fd805fc683e962affe2f">WeKan in Weddy: translate archive state in History</a>. Thanks to xet7.</summary>

Archive changes show the Archived label with a Yes or No value in the
viewer's language.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/d4709819f91661a713a8cde4cc92cd2acdaa1d92">WeKan in Weddy: honor the lifecycle History filter</a>. Thanks to xet7.</summary>

History links with a group query filter the rows by that group even when
the group has no separate table label. The lifecycle filter is covered by
an HTTP test with both lifecycle and description history.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/085ea5e87c0214335d0e34f3d9694c05a23bc5c4">WeKan in Weddy: keep the current board History page after restore</a>. Thanks to xet7.</summary>

The restore form retains the current page number along with the active
History filters.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/a6cdfa67ca50f0de9ffa6b76a01704d9e9985a52">WeKan in Weddy: keep the member History view after restore</a>. Thanks to xet7.</summary>

After restoring a row from Member Settings, History keeps the active
search and page number.

[Member History restoration](https://github.com/wekan/caddy-wekan-plugin/commit/a12913390b23a36f12b8f08d748e0cc27c50fc11)
uses the same author scope as the member’s History view.

[Member History links and forms](https://github.com/wekan/caddy-wekan-plugin/commit/b5b2e79b78f42547e9de3d7d3c1e8dfa34166447)
carry search and pagination parameters without board filters.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/6b86479c7533617a23b4f701eaef451b6926f341">WeKan in Weddy: summarize historical documents with saved text</a>. Thanks to xet7.</summary>

History uses the first nonempty title, description, text or name from
both direct and nested document snapshots.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/8787392d623870dfbf5ef358bbefb0e6b0eed240">Swimlanes and lists one by one, custom fields, checklists, comments and logout in the REST API</a>. Thanks to xet7.</summary>

In WeKan's collections and shapes; a comment's author is always the caller,
and logging out revokes the presented token. Six of WeKan's own REST tests now
run against Weddy ([tests/wekan/wekan-specs.txt](tests/wekan/wekan-specs.txt),
<a href="https://github.com/wekan/weddy/commit/97cb0638e351f02dc87ea1a0cb830afe1b0f5eec">entry per test</a>).

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/0ef462652e9bca904d36d5ff6bfd4a4fdeb83ba8">Labels, board members with roles, card members, dates and bulk cards in the REST API</a>. Thanks to xet7.</summary>

Only a board admin adds labels and members, with WeKan's roles and never a
disabled user; card members are members of the board; dates are set and
cleared; members and assignees are always arrays. Twelve more of WeKan's own
REST tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/b6153e6cdd88f1fabfd7915021adeb9fed66cdbd">wekan-specs.txt</a>), 36 tests in all.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/00a41ca8cdba5d9ebe424778e9bc61a6aeb3884a">Attachments as Node.js WeKan keeps them: upload, list, serve, download, delete</a>. Thanks to xet7.</summary>

`files/attachments/<id>` and Meteor-Files' document, so either WeKan reads the
other's; served only to a reader of the board, HTML and SVG always downloaded,
a stored path never followed out of the directory, a delete kept as WeKan's
soft delete.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ff7bd89de45632b604d546a5c21e1c722679b939">Sign up, the profile, changing the password, and Admin Panel / People</a>. Thanks to xet7.</summary>

The first account is the administrator; registration off is refused by the
server; a new password is 8 to 512 characters; People toggles admin and active
and registration, never on oneself.

</details>

- [Unique card numbers, delete with children, bulk delete, copy, card settings, My Cards and deleting users in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/97b60d80dc4352e8be34f8fdf4f72934a87af3af); eight more of WeKan's own tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/a3f0269f6528a1b5a296124a197d071138976182">wekan-specs.txt</a>), 44 tests in all. Thanks to xet7.
- [Sign in with OAuth2 / OpenID Connect, with Node.js WeKan's OAUTH2_* settings, PKCE, state and nonce](https://github.com/wekan/caddy-wekan-plugin/commit/fee57982c84301ada4ef74cea2d0f0ad19034099). Thanks to xet7.
- [Activities as Node.js WeKan records them, for its feed, notifications and rules](https://github.com/wekan/caddy-wekan-plugin/commit/2d9f1bf5bb2e560f3c450aed42d61efc31458bdf). Thanks to xet7.

- [Change Language: every language WeKan has, named in itself, kept in profile.language](https://github.com/wekan/caddy-wekan-plugin/commit/d434a275bb08c350213ab7bca4cfd6e77a9b87a6). Thanks to xet7.

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/949636c326b7566b6d96d15bfdfe1fce3ab1090a">REST access by WeKan's role table, and ParentBleed, HashBleed, ErrorBleed and AssignedBleed fixed as in WeKan</a>. Thanks to xet7.</summary>

A REST read of a whole board needs a role that sees every card, so an
assigned-only member gets 403 (AssignedBleed); a write needs the role's write
capability, comments the comment capability, and an assigned-only member
comments only on cards assigned to them. The UI's writes and moves, a copy to
another board and attachment writes use the same rule, and a Worker still
moves cards. A `parentId` on a board the caller cannot see is refused - bulk
create answers `{index, error: Forbidden}` for that entry alone (ParentBleed);
members add/remove need the body action to be the route's own verb
(HashBleed); `cards_count` of a board and a list answers a non-member 403
(ErrorBleed). Refusals go to WeKan's `eventlog` as one summary row per problem,
the shape Admin Panel -> Problems reads, and a high-severity attempt disables
the account, as in WeKan. Go tests pin each, with negative tests over the whole
package; eight more of WeKan's own tests run against Weddy
(<a href="https://github.com/wekan/weddy/commit/bcf07ec3d1f1a0a763008b4d8256cc492c602fd2">wekan-specs.txt</a>), 52 tests in all.

</details>

- [Card dependencies, and a card's dueComplete, stickers and locations in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/2c21caa22cc51561e06b58c3e9f83c87fa3e1951) - in WeKan's shape and with its role rules; three more of WeKan's own tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/79ebb667f1f4efb952053cd6af22fdd3ff868050">wekan-specs.txt</a>), 55 tests in all. Thanks to xet7.

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/4272934315fe0119ca2cf62a976a1650c9fb5f4e">Rules, board export and import, and deleting a board in the REST API</a>. Thanks to xet7.</summary>

Rules with their triggers and actions as WeKan's rules engine reads them - a
board admin writes them, an edit never changes a part another rule shares, and
their documents are flat named fields, never an operator or a path. The export
is WeKan's `wekan-board-1.0.0`, with or without attachment files, and the import
makes a new board of the caller from one, from WeKan or from Weddy, with new
ids and every reference following them. Both pass WeKan's import/export
boundary: markup in text removed as its `sanitizeInput` does, secret-looking
fields never leaving. Four more of WeKan's own tests run against Weddy
(<a href="https://github.com/wekan/weddy/commit/0c467452f00d7ee58bbcdf08e595f6a7f2986fbe">wekan-specs.txt</a>), 59 tests in all.

</details>

- [Card copies take subtasks and comments along, linked cards, and board copies with their webhooks and rules in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/09e2b04247d77ace1d1bd287dfd6dd08196e5d73); four more of WeKan's own tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/10535c76c729988c6a9d00911b6176ef04d860ca">wekan-specs.txt</a>), 63 tests in all. Thanks to xet7.
- [Checklist items and comments one by one, card archive, assignees, custom field values, and cards by swimlane, by field and by id in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/8fb404aa88bd4caa117db76c5769f1b6042e5ffe) - a comment changed only by its author or a board admin, as WeKan's GHSA-pqr4-rxgp-hv2m fix. Thanks to xet7.
- [Lists and swimlanes archived, copied and moved, and cards moved to another board in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/c30b10f04a29e8b46627f230a4af7954027f0558) - on another board labels by name, a card number there, only that board's members and custom fields, and the comments, checklists and attachments along. Thanks to xet7.
- [A member's role by WeKan's role names or flags, the board's title, and the boards and their count for a site admin in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/ab30f2bd657d86eea741cda7b6bb5536d5b297f9). Thanks to xet7.
- [A board's attachments listed, soft-deleted, restored and exported in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/62a96c28b0a2bb0bf0d37ea59d12862b99a64fa9), as WeKan's attachments.softDelete and restore. Thanks to xet7.
- [Editing a custom field and its dropdown items in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/2a999227e5a52d7d5fe7ceafc0013c09145b46ba) - written without the positional $ operator, which the embedded FerretDB has not. Thanks to xet7.
- [A board's webhooks in the REST API, with WeKan's SSRF guard ported](https://github.com/wekan/caddy-wekan-plugin/commit/34acc8a8e34c0f7d0a96218869907ac0fcaf08c3) - the URL only for a board admin (HookUrlBleed), never an internal address (GHSA-hc3x-hq3m-663q). Thanks to xet7.
- [Users for a site admin, login tokens made and deleted, and /api/user in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/e7fc6247869413d62e72c43667450e7477331cc1) - never a password hash or token in an answer (GHSA-6qpx-x7vr-p9w6), a token for another user only with a reason that is kept. Thanks to xet7.
- [A board's domains, and Admin Panel's settings in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/6675edd1be999d9d83648a922ef0985e2a4777ca) - only WeKan's REST settings, never the SMTP credentials. Thanks to xet7.
- [Admin Panel -> Problems in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/76f2f39222ee86af333ba18c0482c0c9b67affb3) - the overview, each stream's rows and acknowledging, with the security stream Weddy's guards write. Thanks to xet7.
- [The board as CSV and TSV](https://github.com/wekan/caddy-wekan-plugin/commit/83292157b28c250c25cae8c1c67d888c3c629470), [as an iCalendar feed](https://github.com/wekan/caddy-wekan-plugin/commit/fdad086582773c45146bde1bb80a2d3fe360bdbe), and [an iCalendar file imported as cards](https://github.com/wekan/caddy-wekan-plugin/commit/a6f6346734aae6257cbfb2386e609441d4c53ae6) in the REST API, as Node.js WeKan writes and reads them - a spreadsheet formula never left to run. Thanks to xet7.
- [The board as a .zip](https://github.com/wekan/caddy-wekan-plugin/commit/0f8d2b6da4b8557537319fbaebd86da26f0fab6b) - wekan.json and the attachments as files, no entry pointing out of the zip - and [all of a user's boards in one .zip](https://github.com/wekan/caddy-wekan-plugin/commit/c25af3e7284cf4d29e4829f642302d6951d6a70d) as WeKan JSON, CSV or TSV, in the REST API. Thanks to xet7.
- [The order of the card details' sections](https://github.com/wekan/caddy-wekan-plugin/commit/bea113f62354bb88d2fdeaf818f2972cb9e984d1) and [a board's view settings](https://github.com/wekan/caddy-wekan-plugin/commit/bf035829302b00b0981725425d7d0c2bf9315b0a) in the REST API, with WeKan's cardFieldOrder.js and boardViewSettings.js ported and tested against what WeKan's modules answer. Thanks to xet7.
- [A .zip of WeKan's export imported as a new board or into a board in the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/f106ab44740bd9073a8ec6fe01abd8e9a416f2bb) - ZipBleed and ZipBombBleed kept out as in WeKan, and WeKan's own .zip export's files found by name. Thanks to xet7.
- [The board's sidebar, its board menu and Export, with WeKan's class names](https://github.com/wekan/caddy-wekan-plugin/commit/ba036e003b0dbcbb8e07a30a6fe7a3452402e527) - the export pop-over's JSON, .zip, CSV, TSV and iCalendar downloads; WeKan's own board menu export test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/3a93e5a02c15e907eacabbe764ff897774e542f5">wekan-specs.txt</a>), 64 tests in all - every test of WeKan's REST specs 17 and 23. Thanks to xet7.
- [Comments and activities in the pages, in WeKan's words](https://github.com/wekan/caddy-wekan-plugin/commit/1de4d8e8a5a64cf48c0faf216594607f1eb9c152) - the card's comment form and comments, its Activities section and the board admin's activities; six of WeKan's own tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/85d3e169800871482e4f47ca925cde79f7126a09">wekan-specs.txt</a>), 70 tests in all. Thanks to xet7.
- [The card's members from the card details, and one pop-over at a time made from its template, as in WeKan](https://github.com/wekan/caddy-wekan-plugin/commit/7acbcbcb7d7d6fb149a0f41d8d3098b53479467d); WeKan's #6658 card member test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/3b0773af2fe5a43091dd8905f05f51da3ecff0fe">wekan-specs.txt</a>), 71 tests in all. Thanks to xet7.
- [Notifications as Node.js WeKan makes them, and the header's indicator](https://github.com/wekan/caddy-wekan-plugin/commit/39cec612db9ebbae03b21cb912ced75276599389) - who an activity notifies, each once, with #6658's muting; WeKan's notification tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/af805296ae880be5a311bf1aacd834a4094aac30">wekan-specs.txt</a>), 73 tests in all. Thanks to xet7.
- [Votes and watching from the pages, and WeKan's Meteor methods from the browser](https://github.com/wekan/caddy-wekan-plugin/commit/adc2fa72e9ab82387411180a2c4843a1a085376a) - Meteor.call and Meteor.callAsync reach the methods Weddy has, setLanguage first; seven of WeKan's voting and watching tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/c8a132ccc7e8f39318023d90f913645f680b6526">wekan-specs.txt</a>), 80 tests in all. Thanks to xet7.
- [Planning Poker in the card details, and WeKan's cards.pokerVote method](https://github.com/wekan/caddy-wekan-plugin/commit/82bd6b34a53e7e7df3bebf1a9eca9c4cd818ebff); WeKan's Planning Poker test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/b80be71a537854a3f6a88ec62f72c2d1a89a2f67">wekan-specs.txt</a>), 81 tests in all - every test of spec 14. Thanks to xet7.
- [A list folds per user and swimlane, and stays folded after a reload](https://github.com/wekan/caddy-wekan-plugin/commit/7c544cad79910418779fbeef25ece04f43b8dc32), as WeKan's setListCollapsedState; WeKan's #6712 test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/657aecd05fc21030476edddee4219a7035cf886b">wekan-specs.txt</a>), 82 tests in all. Thanks to xet7.
- [A board's star, kept in the user's favorites, and All Boards' Starred section](https://github.com/wekan/caddy-wekan-plugin/commit/190425af44c0875d35837a231fb480a6ce927736) - a stale star never brings back a board that turned private; WeKan's #6713 test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/14ee454dcf8fb9bdeb92d4993d65b16ae5939a48">wekan-specs.txt</a>), 83 tests in all. Thanks to xet7.
- [Requested By and Assigned By in the card details](https://github.com/wekan/caddy-wekan-plugin/commit/9a2c0f6d5896533f3ad716aa46da224c75bf9102), with WeKan's Edit or Add; every test of WeKan's spec 16 runs against Weddy (<a href="https://github.com/wekan/weddy/commit/3b1dec4732ffcc7ca449bd0ca5e589db2d66b073">wekan-specs.txt</a>), 89 tests in all. Thanks to xet7.
- [WeKan's /checklists/remove: a checklist goes with its items, only its own](https://github.com/wekan/caddy-wekan-plugin/commit/a4f0d400684f46e788ce766ca88c9186fd4754c0) (#6816); 7 of the 8 checklist tests of WeKan's spec 12 run against Weddy (<a href="https://github.com/wekan/weddy/commit/6048ccf00e2e638986c7813963722a8cb7f77b96">wekan-specs.txt</a>), 96 tests in all. Thanks to xet7.
- [31 more WeKan tests that already passed against Weddy are listed](https://github.com/wekan/weddy/commit/7ecb6e28ba1629c820038fbb6dee42ebc03db470), found from a run of every WeKan spec and each checked again to have passed, not been skipped - 127 tests in all. Thanks to xet7.
- [The site's settings document exists from the start, with WeKan's defaults](https://github.com/wekan/caddy-wekan-plugin/commit/06c431d5a46dfb669a54e1e732a4fbc3d06d7f60), as Node.js WeKan makes it, so WeKan's tests and tools that read it find it. Thanks to xet7.
- [A swimlane's + adds a swimlane below or above it](https://github.com/wekan/caddy-wekan-plugin/commit/a22ad0203b364d5d264d8ac35d4ed327f888184f), WeKan's swimlaneAddPopup; [59 more WeKan tests that pass against Weddy are listed](https://github.com/wekan/weddy/commit/ff0faa48b587a44116e87d0c6523aaa92df786a2) - those inside a describe block were never matched before - 186 tests in all. Thanks to xet7.
- [CreateBleed and the private-only policy on every path that makes a board; createBoardWithInitialSwimlanes](https://github.com/wekan/caddy-wekan-plugin/commit/ebafdf1ef69be524552a3135f6751befb8b8d1b6) - Weddy lacked WeKan's admin-only board creation switch; refusals recorded, never blocking. Thanks to xet7.
- [Boards visible to signed-in users, and the board's visibility changed from its header](https://github.com/wekan/caddy-wekan-plugin/commit/21ee5ae6a42b0f1cc2c6aa4b70cacc5d38eebdf5) (#3249); WeKan's instance board visibility test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/7d13af0bf0c3a68fdfd5a8476888d5159e0dfac6">wekan-specs.txt</a>), 248 tests in all. Thanks to xet7.
- [A card's labels, and a new label, from the card details](https://github.com/wekan/caddy-wekan-plugin/commit/dd217f7f5a5bb32c8af0d804d612dc79858f6e21) - a new label for a board admin only (#5819); WeKan's card label tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/aea78422052a79a1190fde67d1dd758d8ec74fa2">wekan-specs.txt</a>), 251 tests in all. Thanks to xet7.
- [The card's Move and Copy, as WeKan's moveCardPopup and copyCardPopup](https://github.com/wekan/caddy-wekan-plugin/commit/619c710895955e3b5fced294f2de218f0480e9b5) - a board the user may change, a copy only of a card they may copy; 5 of the tests of WeKan's spec 03 run against Weddy (<a href="https://github.com/wekan/weddy/commit/2046342731d90c4de406066b2cfe72bec1e6f2cf">wekan-specs.txt</a>), 256 tests in all. Thanks to xet7.
- [Add Card to Top or Bottom of List, and a card composer that is there only while open](https://github.com/wekan/caddy-wekan-plugin/commit/2ea5fd7e1c5c0a2f20daae77ca137f85ed88eb64); WeKan's add-to-top and add-to-bottom tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/ea7476e5e1f773895203f6cb641e0aafab79870d">wekan-specs.txt</a>), 258 tests in all. Thanks to xet7.
- [The card's list picker, as WeKan's card-details-list-picker](https://github.com/wekan/caddy-wekan-plugin/commit/447b2af64583ffa248d5af9a045ff560d0e884c1); WeKan's list-selector test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/5e2ec974f34548b0939878834afaf2a37b86b33a">wekan-specs.txt</a>), 259 tests in all. Thanks to xet7.
- [The board's Archive in its sidebar, as WeKan's archivesSidebar; every pop-over has its template](https://github.com/wekan/caddy-wekan-plugin/commit/a291c5fb232c088ae0323f53840696dba3372d8c); WeKan's restore-from-the-archives test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/bffe4302925ea2459a65a500106e8f8a390d7b2e">wekan-specs.txt</a>), 260 tests in all. Thanks to xet7.
- [Multi-Selection to the Archive, with WeKan's archiveSelectedCards and its card check; pop-overs outlast other changes](https://github.com/wekan/caddy-wekan-plugin/commit/efbc975610d1d74f477b06f5660cf53f82c2b5bc) - an assigned-only member archives only their own cards (GHSA-6xqf-jh8x-4wxc); WeKan's multi-selection archive test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/37530144849d6030d29829b79977a423acd41835">wekan-specs.txt</a>), 261 tests in all. Thanks to xet7.
- [The notifications drawer, as WeKan's notificationsDrawer](https://github.com/wekan/caddy-wekan-plugin/commit/ab3e5135cf2a9a83bc3fc012415fa6b7d55a7992) - only boards the user may still read; WeKan's drawer tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/a6e3c86d451e38dffeec0d606d93a5612ac05618">wekan-specs.txt</a>), 263 tests in all. Thanks to xet7.
- [Watching a list from its menu, with WeKan's watch method](https://github.com/wekan/caddy-wekan-plugin/commit/5c86b0cc5082ee71199053fbc36c2e09dcb07494). Thanks to xet7.
- [Notifications by e-mail, as WeKan decides them](https://github.com/wekan/caddy-wekan-plugin/commit/9342c0e532bf5362acde3eda11e197fd6bf1a727) - the member's, the board's, then Admin Panel's choice. Thanks to xet7.
- [WeKan's updateListSort and /lists/update, and Meteor.apply](https://github.com/wekan/caddy-wekan-plugin/commit/79f41e101aeac86d9a968b1073c1318e87d078e1) - a read-only member gets #5462's 403 "Access denied"; WeKan's #5462 test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/d93a630c22f92c07e899199360ec9063003daf2b">wekan-specs.txt</a>), 187 tests in all. Thanks to xet7.
- [WeKan's moveList method, by whoever may change both boards](https://github.com/wekan/caddy-wekan-plugin/commit/fd3c95248af8b5380a0f913e732bd24bdad3b438); WeKan's spec 68 runs against Weddy (<a href="https://github.com/wekan/weddy/commit/1e01484eb659a75e023d94ae10fb087a37105624">wekan-specs.txt</a>), 188 tests in all. Thanks to xet7.
- [LinkedWriteBleed, REST sibling: a card link needs the right to change its source](https://github.com/wekan/caddy-wekan-plugin/commit/8d1cd0ec4a15aed333a3958962ea5783db78cb20), recorded in Admin Panel -> Problems without disabling the account; WeKan's REST LinkedWriteBleed test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/9a1e679ceec20b02912aee7b5ce7f26c81a7d3f0">wekan-specs.txt</a>), 189 tests in all. Thanks to xet7.
- [WeKan's /card_comments/insert, with its comment boundary](https://github.com/wekan/caddy-wekan-plugin/commit/d55e054a78ada5fd3bea1699cf3f8717fe631d9f) - a card of another board is refused and recorded as CommentBoundaryBleed; WeKan's spec 69 runs against Weddy (<a href="https://github.com/wekan/weddy/commit/fcc2b39d4923a29b71a584940c36493f4a2fe1a0">wekan-specs.txt</a>), 190 tests in all. Thanks to xet7.
- [Outgoing e-mail, and WeKan's sendInvitation with its board check](https://github.com/wekan/caddy-wekan-plugin/commit/dbcd54ea22bf104d3ccef22558c1b0cf7e88c2e7) - MAIL_URL or Admin Panel's mail server, no header injection, InvitationBoardBleed recorded; [run.sh gives Weddy a local mail server](https://github.com/wekan/weddy/commit/68a7f3cffdb91f58a6005538403be25cf05597b4), so WeKan's mail specs run, and spec 73 passes - 191 tests in all. Thanks to xet7.
- [Signing up with an invitation code, and joining its boards](https://github.com/wekan/caddy-wekan-plugin/commit/710046b8ebb194a57d291a7b0125e8884377b883) - only the code of that very address, once; a wrong code is recorded as InviteBleed. Thanks to xet7.
- [E-mail verification links, and a forgotten password reset by mail](https://github.com/wekan/caddy-wekan-plugin/commit/51be7def25f0b7b0c3c35ca54975e2c2b61df663) - the same answer for an unknown address, one mail a minute, other sessions signed out; WeKan's spec 39 runs against Weddy (<a href="https://github.com/wekan/weddy/commit/83a8ff8df242a4ae05c5e623949aaf2f23240258">wekan-specs.txt</a>), 193 tests in all. Thanks to xet7.
- [Invitations in the sidebar, accepted or declined; a client cannot write one](https://github.com/wekan/caddy-wekan-plugin/commit/49b58a80182907ff546096ff9be37a7fdd31782c) - InviteProfileBleed recorded; every test of WeKan's spec 72 runs against Weddy (<a href="https://github.com/wekan/weddy/commit/3676d3b67d08d13c406632c7f016ef14cad6722c">wekan-specs.txt</a>), 196 tests in all. Thanks to xet7.
- [The header's member menu and Edit Profile, and WeKan's setEmail](https://github.com/wekan/caddy-wekan-plugin/commit/70ec140a7436f9ee7a70aeaabcf5f9eb0c416b66) - a user's own address only while Admin Panel allows it; WeKan's #2445 test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/a5edf8e069c93c3bcb68bc8f12b860a0c9d51dd8">wekan-specs.txt</a>), 197 tests in all. Thanks to xet7.
- [WeKan's rules run: an activity starts the rules its triggers match, and rules.runButton](https://github.com/wekan/caddy-wekan-plugin/commit/d80a5b581e5b793653d6aa949441d7815a01ce68) - moves, archive, labels, people, checklists, cards, comments and dates; RuleBleed, RuleButtonBleed and rule loops recorded; WeKan's spec 71 runs against Weddy (<a href="https://github.com/wekan/weddy/commit/e8269c5cb8c62941fbac96fd63cccca41e388320">wekan-specs.txt</a>), 198 tests in all. Thanks to xet7.
- [The board's and the card's rule buttons](https://github.com/wekan/caddy-wekan-plugin/commit/51b8fffb9109fffbc02bb2fb32898d68ed4bec74), as WeKan's boardButtons and cardButtons, run with rules.runButton. Thanks to xet7.
- [WeKan's rules.createRule, with RuleBleed's destination check, and a rule action's own board kept](https://github.com/wekan/caddy-wekan-plugin/commit/bb5d61d69f5dce5c54d30aaf67c2468b3806821d); WeKan's RuleBleed test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/676e046f8c22bb5ee88daa6d607c4a16a279019d">wekan-specs.txt</a>), 199 tests in all. Thanks to xet7.
- [WeKan's Rules page: the board's rules, and the wizard that makes one](https://github.com/wekan/caddy-wekan-plugin/commit/04c8a99c564c986d2f2cb5cc23ccd3ac81eacab0) - board and button triggers, board and card actions; 5 of the tests of WeKan's spec 20 run against Weddy (<a href="https://github.com/wekan/weddy/commit/ebc5a46923d611db3c9075af26250a8ed48f5d6d">wekan-specs.txt</a>), 203 tests in all. Thanks to xet7.
- [The Rules page's card and checklist triggers, checklist actions, rule details and selection](https://github.com/wekan/caddy-wekan-plugin/commit/671ecbbd43508682e317f40a2edf205e19d05e5f); 10 of the tests of WeKan's rules specs 20 and 44 run against Weddy (<a href="https://github.com/wekan/weddy/commit/f2d4617207cdc57fcd5bc57aaa5bb443d0f54fa3">wekan-specs.txt</a>), 208 tests in all. Thanks to xet7.
- [The Rules page's Board Settings entries, Import / Export and the workflow view](https://github.com/wekan/caddy-wekan-plugin/commit/f54c248717a21aef8b503b1f5d02debad1c4005d) - rules exported as JSON or CSV in WeKan's format and imported through rules.createRule; 12 of the tests of WeKan's rules specs run against Weddy (<a href="https://github.com/wekan/weddy/commit/379d69d78d81c5ccf8e1952c92779ebdf2f926f4">wekan-specs.txt</a>), 210 tests in all. Thanks to xet7.
- [A rule trigger's grammar, as WeKan's ruleTriggerCopula and ruleNameBeforeSubject](https://github.com/wekan/caddy-wekan-plugin/commit/64d0900dd26e21c79211552d685e59a15913196b); WeKan's named-member tests pass in Basque, Thai and English (<a href="https://github.com/wekan/weddy/commit/a7b08b26ed17a26a044ccfb496c1fc95b830e93a">wekan-specs.txt</a>), 211 tests in all. WeKan's spec 88, the Basque rule subject order, passes too (<a href="https://github.com/wekan/weddy/commit/b4c5cc595980721539a025190a35657601e256f0">wekan-specs.txt</a>) - 212 tests in all. Thanks to xet7.
- [The board's members in the sidebar, added and removed; All Boards' sections](https://github.com/wekan/caddy-wekan-plugin/commit/3a5360f63e70c065b3dce2abaff2b08d96fff7a3) - removal by a board admin only, off the board's cards; every test of WeKan's spec 01 runs against Weddy (<a href="https://github.com/wekan/weddy/commit/dc02f6f378967963ac4a0d62a526122023d68b3f">wekan-specs.txt</a>), 219 tests in all. Thanks to xet7.
- [The card's actions menu and its Archive; a board reload never overtakes the page's own change](https://github.com/wekan/caddy-wekan-plugin/commit/dbad79ff41bad73318e4f099ea98d05347476b3f); WeKan's card archive test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/53aecc179e8e7f053e95b214da7a00b2d8353547">wekan-specs.txt</a>), 220 tests in all. Thanks to xet7.
- [Renaming a board from the header, and the board's Archive with restore](https://github.com/wekan/caddy-wekan-plugin/commit/d8dd4daeee56494308d52e18d2521fe320302492); 6 of the 8 tests of WeKan's spec 15 run against Weddy (<a href="https://github.com/wekan/weddy/commit/1525357f7a767646368dce008254e7ef09abc9d4">wekan-specs.txt</a>), 222 tests in all. Thanks to xet7.
- [WeKan's Boards in Archive: the user's archived boards, restored by an admin](https://github.com/wekan/caddy-wekan-plugin/commit/017eede4ffc655feeeeea0beac661010b326c38e); WeKan's Boards in Archive test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/6e4e6ddec9171be239037a50122ddc0a293a802b">wekan-specs.txt</a>), 223 tests in all. Thanks to xet7.
- [A card's title edited in place, maximized or not, and its link copied](https://github.com/wekan/caddy-wekan-plugin/commit/c74bee1cb62bbf52d61d90526fb54df0554f030b); 7 of the tests of WeKan's spec 02 run against Weddy (<a href="https://github.com/wekan/weddy/commit/759cdbe810a0ae1f53217c2bb7477b0618a0645a">wekan-specs.txt</a>), 227 tests in all. Thanks to xet7.
- [Card titles in Markdown on the minicards, as WeKan's viewer; a minicard is a block, not a link](https://github.com/wekan/caddy-wekan-plugin/commit/3b784dd37ea73a84c7f76cc364ff27481040b6fc) - raw HTML and dangerous links never run; 9 of the 11 tests of WeKan's spec 02 run against Weddy (<a href="https://github.com/wekan/weddy/commit/4265007cd9404b45c3c9b6de402616b0cac01d6a">wekan-specs.txt</a>), 229 tests in all. Thanks to xet7.
- [Emoji, and Admin Panel's text policies, in card titles, as WeKan's viewer](https://github.com/wekan/caddy-wekan-plugin/commit/7b376af1dcd2970147ac57e7f450a4dd8415ccf9); WeKan's minicard and opened card title tests run against Weddy under each policy (<a href="https://github.com/wekan/weddy/commit/1e8093b22daefce6cd6106504d6d284c9ec6adad">wekan-specs.txt</a>), 235 tests in all. Thanks to xet7.
- [Activities in Markdown and safe HTML, as WeKan's viewer; the sidebar keeps its place](https://github.com/wekan/caddy-wekan-plugin/commit/545c5e9a8e8bfc187094b418f0eaa4f44c0f5476) - HTML through bluemonday, scripts and event handlers never; WeKan's activity viewer tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/bb02163ae37605963984fe1ea89b6c0eb9284e4d">wekan-specs.txt</a>), 238 tests in all. Thanks to xet7.
- [9 more WeKan tests that pass against Weddy are listed](https://github.com/wekan/weddy/commit/41f61723ee68ea93d9b5a2e25ae33f34b52f913e), from a second run of every WeKan spec, each checked again - 247 tests in all. Thanks to xet7.
- [The notifications drawer's filters: the unread ones, or all](https://github.com/wekan/caddy-wekan-plugin/commit/2db57393be1c8640eaff351db48d5930dcb7e290), as WeKan's drawer. Thanks to xet7.
- [Unicode text in board and card PDF exports](https://github.com/wekan/caddy-wekan-plugin/commit/3429027b356e9d291303f9d544450f49852cb4bf) -
  embed GNU Unifont for text outside WinAnsi on the Unicode Basic
  Multilingual Plane. A Unicode map preserves searchable and copyable text.
  WinAnsi-only PDFs retain their existing encoding and layout. Thanks to xet7.

- [Preserve bold and italic Unicode text in PDF exports](https://github.com/wekan/caddy-wekan-plugin/commit/02d9303db970c338409ecd1bdf536077860fe40c) -
  apply stroke and shear to Unifont runs while keeping the Unicode
  mapping, advances and line positions. Thanks to xet7.

- [Subset both Unifont fonts in PDF exports](https://github.com/wekan/caddy-wekan-plugin/commit/0ebf36690a86187e52bba7cdbb90429a1d21fa53) -
  keep the outline data for the used characters and their composite
  components. Japanese text and an emoji together produce a PDF under
  500 KB in the regression test. Thanks to xet7.

- [Keep supplementary Unicode characters whole at PDF wrap boundaries](https://github.com/wekan/caddy-wekan-plugin/commit/ddcea9c0fb26564fec6f0c8e26a9ef8c5508d969) -
  wrap plain and formatted text and column values without splitting a
  UTF-16 pair. Thanks to xet7.

- [Supplementary Unicode in PDF exports](https://github.com/wekan/caddy-wekan-plugin/commit/056ea2630e8f877b2425626172a93a4235096b33) -
  embed GNU Unifont Upper 15.0.05 for the characters it covers. PDF text
  can use both bundled fonts on the same line, with a Unicode map for each.
  A Chromium regression reads an exported card PDF with PDF.js and
  verifies that Japanese text and an emoji can be extracted together.
  Thanks to xet7.

- [Unicode text in chart PDF exports](https://github.com/wekan/caddy-wekan-plugin/commit/2d2ac547ba83660efbfb2e12190049fdd6d0a13c) -
  use the bundled GNU Unifont and a Unicode map when chart titles or rows
  contain text outside WinAnsi. Thanks to xet7.

- [Board and card exports as Excel and PDF](https://github.com/wekan/caddy-wekan-plugin/commit/846d7a185d208cbe7f4c20852640dca5a7d9f926), and [the board report charts as Excel and PDF](https://github.com/wekan/caddy-wekan-plugin/commit/a2ca99e5de303b8f67b1704d9d26d047a0a2d801) - Burndown, Burnup, Control Chart, Lead and Cycle Time, Throughput, Gantt, Pulse and the Dashboard, by WeKan's rule for an assigned-only member; every test of WeKan's export-access spec and its board PDF export run against Weddy (<a href="https://github.com/wekan/weddy/commit/e413852f3ab11ab40e12a228ef56798044b5df71">wekan-specs.txt</a>), 272 tests in all. Thanks to xet7.
- [The import page for CSV/TSV and Excel, with WeKan's column mapping step](https://github.com/wekan/caddy-wekan-plugin/commit/7b904518defa567f04cfb333118420a16965f40f) - columns guessed from the names in every language, checked again by the server, never a stranger's name looked up; [every import follows Admin Panel's import switch](https://github.com/wekan/caddy-wekan-plugin/commit/4171b1e652fe65593df2526d4e00acf75c6760a2), the calendar import too; WeKan's #395 test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/afd89b82675a968623a6af54609f253ac954e887">wekan-specs.txt</a>), 273 tests in all. Thanks to xet7.
- [The notifications drawer groups one card's or one board's entries](https://github.com/wekan/caddy-wekan-plugin/commit/a5f697023962c5d95887b86564e4ef1ef3103903), by the member's, the board's or Admin Panel's tray grouping, as WeKan's \#5171. Thanks to xet7.
- Every board report chart of WeKan's exports from Weddy: [Cumulative Flow and WIP Run](https://github.com/wekan/caddy-wekan-plugin/commit/b1e463262d8b959db5ed8fe05aff1263a9fe2022), [Flow Efficiency and Time](https://github.com/wekan/caddy-wekan-plugin/commit/10b10fdaa6ca45641874253bbb8fe531adb01837), and [the flow analytics](https://github.com/wekan/caddy-wekan-plugin/commit/9224cd25091430a9dad932e52f5b4e0dd69088e9) - Aging WIP, Blocker Analysis, Monte Carlo with WeKan's own seeded forecast, Process Behavior and Size vs. Cycle Time; their column names are translated in every language. Thanks to xet7.
- [Notification e-mail through a durable outbox, scheduled, grouped and retried](https://github.com/wekan/caddy-wekan-plugin/commit/7d28ee475639b28b5d64463afa06796f30155ef5) - WeKan's notificationEmailJobs, its job ids, its #5171 schedules and quiet hours, and its backoff; [every sentence of WeKan's, with all its params](https://github.com/wekan/caddy-wekan-plugin/commit/05248009402bf61475ab971a5ba0815deb244a21), and its custom-field card methods; [a client write of a collection Weddy has no method for is Meteor's 403](https://github.com/wekan/caddy-wekan-plugin/commit/b87df1a489afb5a05a4547dccb828b17eb1165d9); 7 of WeKan's notification e-mail tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/e6dd68b22aa7eb6a679d2acb4156addb9719ad1e">wekan-specs.txt</a>), 280 tests in all. Thanks to xet7.
- [Activity notifications through WeKan's durable intents and plans](https://github.com/wekan/caddy-wekan-plugin/commit/d2ebd26bc5cec4e57a9bea442298adb08f9ed4eb), with its background recovery and [the scheduled cleanup of completed plans](https://github.com/wekan/caddy-wekan-plugin/commit/0d405c214ec052f7f18a76d61679a2e09e0a7705) - the same collections and identities, so WeKan and Weddy finish what the other began; every test of WeKan's notification e-mail delivery runs against Weddy (<a href="https://github.com/wekan/weddy/commit/336c78baa4ce34155513cb9419b036a6c2d1aa22">wekan-specs.txt</a>), 286 tests in all. Thanks to xet7.
- [Sign-up sends the e-mail verification link](https://github.com/wekan/caddy-wekan-plugin/commit/eed55dc2d4ab60ac940201686fdc488599fe0829), best effort as WeKan's \#5672; [avatars uploaded, stored and served as WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/1185b4f65e2cbdfc44f1a5d84bb01e5dd8e5a99d) - at most 72 KB, Admin Panel's block, served signed in or from a public board, never out of their directory, RelicAvatarBleed recorded; and [the minicard's Mark as complete, isAvatarUploadBlocked and Meteor's runtime config](https://github.com/wekan/caddy-wekan-plugin/commit/8ae51d9ef6b9a480bb17bdd4fef6250393e2fd9a); WeKan's avatar, card-settings and verification specs run against Weddy (<a href="https://github.com/wekan/weddy/commit/e351e84f81bf2e3a425163e11f563759e05a91ab">wekan-specs.txt</a>), 291 tests in all. Thanks to xet7.
- [Organizations' and teams' feature flags, and their members on the boards](https://github.com/wekan/caddy-wekan-plugin/commit/8678eaec5a124eadf9c09ce77f48b0945d5454e1), and [WeKan's setUserOrgsTeamsFromLdap](https://github.com/wekan/caddy-wekan-plugin/commit/3a17f7122a5a9e2edfdba5150018adce7ac50bf8) - admin only, add-only, each membership recording the group it came through; WeKan's org and team specs run against Weddy (<a href="https://github.com/wekan/weddy/commit/7bea62e138e887d0ea1d7f6adef4b3bb384e5c6d">wekan-specs.txt</a>), 297 tests in all. Thanks to xet7.
- [Admin Panel / People as WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/c8d5067d14673096155a9cdc1529fbe6f7846aa0) - its tabs and menu, editUserPopup and setCreateUser, an admin's own access never taken away, a new password signing the user out everywhere; and [the password's show/hide button on sign-in and sign-up](https://github.com/wekan/caddy-wekan-plugin/commit/46ce20dc55dcb6a493bdd79d87fb8df630ca73fa); WeKan's admin user management spec runs against Weddy (<a href="https://github.com/wekan/weddy/commit/2a713b0321ae4b1714915c23044926691608f418">wekan-specs.txt</a>), 305 tests in all. Thanks to xet7.
- [Admin Panel's Organizations and Teams panes, and their methods](https://github.com/wekan/caddy-wekan-plugin/commit/f44abf9eb50028fba03fa372358ffc2bff2f7486) - newOrgPopup and newTeamPopup, setCreateOrg, setCreateTeam, setOrgAllFields and setTeamAllFields for a site admin only, a short name nobody else's, a new display name written into the members' own lists; a client calling WeKan's *FromOidc methods is refused and recorded as OIDCBleed. Thanks to xet7.
- [A card's PDF has its checklists and comments](https://github.com/wekan/caddy-wekan-plugin/commit/558340ec756dc5ac7e875793a152977e56022ac4), as WeKan's ExporterCardPDF, anonymized when Admin Panel says so; and [a board as Markdown, OPML and todo.txt, alone or in the export of all boards](https://github.com/wekan/caddy-wekan-plugin/commit/6d18730147ecd69910bda909b51d89d878008943), byte for byte what WeKan's own formatters write. Thanks to xet7.
- [Admin Panel / Problems / Recovery: activity notifications paused, resumed, cancelled and retried](https://github.com/wekan/caddy-wekan-plugin/commit/86317c3004a9d16f65ae13606a2c0fd353c4c76c) - WeKan's controls with their revisions, a cancelled notification compacted and never delivered, one that can never be delivered given up, every recipient asked again before delivery, the report without any content; every test of WeKan's activity notification recovery spec runs against Weddy (<a href="https://github.com/wekan/weddy/commit/716f5f55e504e89caa8306129fb161804d877c29">wekan-specs.txt</a>), 310 tests in all. Thanks to xet7.
- [Admin Panel / Problems / Recovery: the e-mail delivery queue, paused, resumed, cancelled and retried](https://github.com/wekan/caddy-wekan-plugin/commit/7a61ccd4f3c69208b711b2b65f44378e27cbed47) - WeKan's controls and commands, so a replayed cancel never takes later mail; the outbox under each recipient's lease and WeKan's four send slots, four recipients at a time; WeKan's e-mail recovery controls spec runs against Weddy (<a href="https://github.com/wekan/weddy/commit/7228a5c33667fa2b9474302e46c7b11b55fb0c47">wekan-specs.txt</a>), 315 tests in all. Thanks to xet7.
- [SMTP under WeKan's time limits](https://github.com/wekan/caddy-wekan-plugin/commit/1687ba48cbfb0f5f7c4eef70df959b3c2b5e01bc) - MAIL_CONNECTION, MAIL_GREETING, MAIL_SOCKET and MAIL_TOTAL_TIMEOUT_MS with WeKan's defaults and bounds, the connection closed past one and the message retried; and [e-mail receipts compacted after EMAIL_RECEIPT_METADATA_DAYS](https://github.com/wekan/caddy-wekan-plugin/commit/0281dab50f9890adbd1116eeccb1f0e2fcb9c600), so an old cancel sent again still cancels nothing queued since; [EVERYTHING starts a Weddy with each of those settings](https://github.com/wekan/weddy/commit/d69b821032ded05b9c205f95aa9026ebf109dd86) and every test of WeKan's e-mail recovery controls spec passes against it. Thanks to xet7.
- [Rules: a card is moved forward or back, by the board's list order](https://github.com/wekan/caddy-wekan-plugin/commit/4ca0e8d8382b37e637f824f4a20e0186655c9e0e), as WeKan's #2076 - the lists' sort, not the screen, so it holds in right-to-left languages - and offered on the Rules page; WeKan's rule move-direction spec runs against Weddy (<a href="https://github.com/wekan/weddy/commit/319828ff9044e9657f77e2df6087a71187c5a00d">wekan-specs.txt</a>), 316 tests in all. Thanks to xet7.
- [Rules: a card's title or description contains a text](https://github.com/wekan/caddy-wekan-plugin/commit/ec4c54a35afe44b2390bb8a3fae13f58cc375dcf), as WeKan's #2194, offered on the Rules page; a card's title or description changed on the page or over REST is WeKan's a-changedTitle or a-changedDescription activity, with what it was and what it is. Thanks to xet7.
- [Rules: {tokens} in triggers and actions, and the rule editor's variable picker](https://github.com/wekan/caddy-wekan-plugin/commit/8e52e4a752be345f0e30104f7d370916e8993148) - {creator}, {assignees}, {members} and {customField:Name}, never an admin-only field, as WeKan's #4294 / #3195; a trigger value read for the activity's card; WeKan's rule variable specs run against Weddy (<a href="https://github.com/wekan/weddy/commit/50bf7f3cffcc6c5e5aaa5af5fb9c57828e4e9ad2">wekan-specs.txt</a>), 387 tests in all. Thanks to xet7.
- [The board's Advanced Filter, and the rule trigger "a card matches the advanced filter"](https://github.com/wekan/caddy-wekan-plugin/commit/28eda2d3e3c616f89b0029dcbf7fdf1d2454ba1a) - one implementation of WeKan's filter language for the Filter sidebar and the rules: a custom field by name in the same entry as its id, the whole decimal token, date fields and the card's own @dates; WeKan's advanced filter field identity spec runs against Weddy (<a href="https://github.com/wekan/weddy/commit/5a85e674c6f9ab14d5cc2ddc128e63130f264a04">wekan-specs.txt</a>), 391 tests in all. Thanks to xet7.
- [Meteor's /cards/update for a card's title, description, color and archived](https://github.com/wekan/caddy-wekan-plugin/commit/42b1f252a38cc8217c937af9c71973a2ca56bb41), as WeKan's Cards.allow lets a member with write access make it, with WeKan's activities and rules after - and still Meteor's 403 for every other field; WeKan's advanced filter card dates and card write activities specs run against Weddy (<a href="https://github.com/wekan/weddy/commit/5480a0b9587dacf28fd56179aa5ee65bc11da3fb">wekan-specs.txt</a>), 393 tests in all. Thanks to xet7.
- [Rules: Copy Card, rules.updateRule and createCardWithDueDate](https://github.com/wekan/caddy-wekan-plugin/commit/2f3cf6946cca40b633d6a7b1d0af3f7acdb52e6c) - the card with its dates, checklists and comments, to a list of a board its user may change, once a causal chain as WeKan's ruleCopyCard; a rule edited in place; WeKan's rule copy card spec runs against Weddy (<a href="https://github.com/wekan/weddy/commit/31b227ca651a977008b7bfa325b4ab8f9b8d6923">wekan-specs.txt</a>), 395 tests in all. Thanks to xet7.
- [Rules: set a date relative to now, and sort a list](https://github.com/wekan/caddy-wekan-plugin/commit/afbc953cf888e2084127b9340b705e7f0c54f77d) - minutes to calendar months as WeKan's #5621, and a list's cards by name, creation, modification or due date, both on the Rules page. Thanks to xet7.
- [Rules: link the card into a list of a board](https://github.com/wekan/caddy-wekan-plugin/commit/9f6b887819bf6f46b71050a51fe7800fa155bca3) - a linked card of the original, with only that board's fields, never on a board its user may not change. Thanks to xet7.
- [Rules: send an e-mail, with the rule's variables and the card at its end](https://github.com/wekan/caddy-wekan-plugin/commit/79ba56fba55b3a9411bca25d9fbd54dcab63cc4b) - people tokens and @members as their addresses, a non-member's dropped, the subject one line, as WeKan's prepareEmailAction. Thanks to xet7.
- [Rules: scheduled triggers - a calendar, a card's date, its days in a list, or cron](https://github.com/wekan/caddy-wekan-plugin/commit/0baf129c906ea908362b7a9644daafdb1725a908) - once a minute and once each, as WeKan's scheduledRules, cron in UTC as GitHub Actions runs it, on the Rules page too. Thanks to xet7.
- [Rules: edit a rule's trigger and action from the Rules page](https://github.com/wekan/caddy-wekan-plugin/commit/df03849ff98e1130d2f5d4c01fda2255879c9587), as WeKan's #2713, saved in place; [a Weddy spec of it](https://github.com/wekan/weddy/commit/489cfd9ab030d5b91e652c2cf2cd7765dd3a7d50). Thanks to xet7.
- [Rules: import and export a Wrike workflow](https://github.com/wekan/caddy-wekan-plugin/commit/b37a0816fd2294bd8aff94d67cef217071d1eff3) - Wrike's statuses as lists and the rules their groups mean, once, as WeKan's wrikeWorkflow; WeKan's Wrike workflow tests run against Weddy (<a href="https://github.com/wekan/weddy/commit/cae656ab89a07710b637ffd4ee54df0ad915cf3d">wekan-specs.txt</a>), 400 tests in all. Thanks to xet7.
- [Rules: the workflow view's palette and builder](https://github.com/wekan/caddy-wekan-plugin/commit/aac8c3c96c350d60972f5311de92308acad90166) - WeKan's chips dragged into When and Then, or an action onto a rule; [a Weddy spec of it](https://github.com/wekan/weddy/commit/7f4737a01238da98152f7549310d0ba750880b89), and WeKan's #6489 test runs against Weddy (<a href="https://github.com/wekan/weddy/commit/62703ce5dbd5b92f1811c2d8e9b4d5fd187a897d">wekan-specs.txt</a>), 402 tests in all. Thanks to xet7.
- [Rules: import from CSV, Trello Butler and visual workflows](https://github.com/wekan/caddy-wekan-plugin/commit/f001efd604c8214500343ef2d4ed0e96e22f82f0) - exported CSV rules, pasted Butler commands mapped as best it can, and n8n or Node-RED triggers and actions, with what does not map reported; [a Weddy spec of it](https://github.com/wekan/weddy/commit/b19cc0aab0fbc7163d894c258e63569ce54b4994). Thanks to xet7.
- [Rules: the mail action carries the card's checklists and comments on request](https://github.com/wekan/caddy-wekan-plugin/commit/9285f3bd1bbaeeb746c6ea38446e1824609f58b2) - as WeKan's ruleCardDiscussion, with authors' names and reactions but never an address, and nothing for a card the rule's user may not read; [a Weddy spec of it](https://github.com/wekan/weddy/commit/f7f8db21b3747a40790a0bd79da5432f1dc56c3d). Thanks to xet7.
- [Rules: the mail action carries the card's details on request](https://github.com/wekan/caddy-wekan-plugin/commit/caed2b4dfbb7893981599e324d15d3bde624744e) - as WeKan's ruleCardDetails for an ordinary card: its fields, people by name, labels, custom fields (admin-only ones for board admins), notes and the cards it names that its user may read; [a Weddy spec of it](https://github.com/wekan/weddy/commit/0124e6fbfda347f1e4f9e4ab392598ad344d599b). Thanks to xet7.
- [Rules: the mail action carries the card's attachments on request](https://github.com/wekan/caddy-wekan-plugin/commit/e3a13392de5a694ff21c6fc07218dd2827edf138) - as WeKan's ruleCardAttachments: the card's own live files, at most 100 and 8 MiB, with their manifest, a name or type never a header; [a Weddy spec of it](https://github.com/wekan/weddy/commit/2c59d45ebdb0db63ca1200342445498bc309d8dd). Thanks to xet7.
- [Rules: the mail's card details carry votes, planning poker and Scrum fields](https://github.com/wekan/caddy-wekan-plugin/commit/9e40a93c89d94ecf623ab6cd97ee2431a4ec6c90) - as WeKan's ruleCardVoting and ruleCardScrum: voters named only for a public vote, poker results only once it has ended, only what the board shows. Thanks to xet7.
- [Rules: a string-template custom field is shown formatted in the mail's details](https://github.com/wekan/caddy-wekan-plugin/commit/bd0b4bbabd9293f7bf1b1bb3fd50f4834a3ccbd3) - as WeKan's customFieldStringTemplate, its tests case for case, the regex on RE2 so no pattern can stall it. Thanks to xet7.
- [Rules: a mail about a linked card or a linked board is about what it shows](https://github.com/wekan/caddy-wekan-plugin/commit/321f6a789417099cf795e5907a5b03357bc14442) - as WeKan's ruleEmailSource: a link's source through links of links, a linked board's fields, members and discussion, every card on the way readable by the rule's user or no mail. Thanks to xet7.
- [Outgoing webhooks: a board's activity is sent to its webhooks, through the SSRF guard](https://github.com/wekan/caddy-wekan-plugin/commit/f809bb20907b7df8fd995b3c46c2cfe190c0d4db) - WeKan's payload and token, in the background; every address checked at the socket, no redirect followed, a refusal shown as IntegrationBleed; [a Weddy spec of it](https://github.com/wekan/weddy/commit/9b4d036ad6c6c7f0b4d7ddd0e93ab6391dbd7ea5). Thanks to xet7.
- [Outgoing webhooks: "Leave my name out of outgoing webhooks" is honoured](https://github.com/wekan/caddy-wekan-plugin/commit/7edca91f587bc1751745abf0fc01f75fd8a455dd) - as WeKan's #3695: a member who asked is "A member" in the sentence and nowhere in the payload. Thanks to xet7.
- [Outgoing webhooks: a two-way webhook's answer edits the comment it was sent](https://github.com/wekan/caddy-wekan-plugin/commit/ff7d93c350c4092a81abd1bb33a0fa2171804b5a) - as WeKan's responseFunc: its own board's existing comment only, and no echo back. Thanks to xet7.
- [Outgoing webhooks: Mattermost direct messages to the card's people](https://github.com/wekan/caddy-wekan-plugin/commit/71dc36cc1eb3aca0065f1ec4cbbbcffc70718135) - as WeKan's #1297: the card's members and assignees, never the actor. Thanks to xet7.
- [Outgoing webhooks: through the administrator's proxy, and a certificate to trust](https://github.com/wekan/caddy-wekan-plugin/commit/66ecef2934aa75cd4ad1ceb3e5028064f49695fd) - as WeKan's #1455 and #6553: HTTP(S)_PROXY and NO_PROXY, the proxy asked for the checked address only, and WEBHOOK_TLS_CA_CERT. Thanks to xet7.
- [Outgoing webhooks: what a webhook carries and when, as WeKan's #3695](https://github.com/wekan/caddy-wekan-plugin/commit/5b0b3dba522e187535da8223bb5fce1813e716a0) - the sentence and property groups chosen, grouped or scheduled delivery queued in WeKan's own collections and sent as one act-batch. Thanks to xet7.
- [Attachments: a copied card gets copies of its attachments, and its own cover](https://github.com/wekan/caddy-wekan-plugin/commit/92e75034c0d756ebf0a7bc868eb3250d0ee5b2f5) - as WeKan's #5364, over REST and from the pop-over alike; never another card's cover. Thanks to xet7.
- [Attachments: the ones Node.js WeKan keeps in GridFS are read too](https://github.com/wekan/caddy-wekan-plugin/commit/ab0a31ccb26f1d5b8f7f344f03fc4f124e433e65) - downloads, exports, copies and rule mails find a GridFS attachment on the shared database. Thanks to xet7.
- [Avatars: the ones Node.js WeKan keeps in GridFS are served too](https://github.com/wekan/caddy-wekan-plugin/commit/e3301e688419ba5332c1ae7b12a4a9729dd33350) - from WeKan's avatars bucket, with every rule an avatar had. Thanks to xet7.
- [Attachments: thumbnails, as WeKan's #3275, and the attachment route's CacheBleed parity](https://github.com/wekan/caddy-wekan-plugin/commit/e2d71133aefc9714ab67d885964cc42354e63937) - a 512-pixel preview under the original's checks, shown in the card's list; answers vary by who asks, revalidate, and refuse a signed-out caller off a public board with 403; [WeKan's CacheBleed spec on Weddy](https://github.com/wekan/weddy/commit/ea13074ff3f18d35607ff25267ff37b066c1fcdb). Thanks to xet7.
- [Bots: a board admin hands a card to a bot, and its runner reports back](https://github.com/wekan/caddy-wekan-plugin/commit/137cb982e71e09fdbc83dfbbe93d712da881d77a) - as WeKan's server/bots.js: dispatch, stop, answer and reply, the run report route, and the Rules action; a bot is sent the cards handed to it and nothing else; [a Weddy spec of it](https://github.com/wekan/weddy/commit/fe106603846b344a392668acc6ee06f43ef21b98). Thanks to xet7.
- [Rules: the Bots view, as WeKan's rulesBots](https://github.com/wekan/caddy-wekan-plugin/commit/565d9981211209b35bf016911b2ea57e09e7457b) - the bots, live runs and activity, the lists as columns with each card's run, and a card's drawer to hand it over, stop, answer and reply; [a Weddy spec of it](https://github.com/wekan/weddy/commit/5cf0f51020ac3593db945010b97fc39494758510). Thanks to xet7.
- [Rules: the Blocks view, as WeKan's rulesBlocks, in Blockly](https://github.com/wekan/caddy-wekan-plugin/commit/fdc21c4806f1edb0063a3b922dbc6d8d8165095e) - a rule as a When block joined to a Then block, saved as an ordinary rule without losing what WeKan keeps beside its fields; Blockly 13.4.0 vendored, its messages in every language; [WeKan's spec of it on Weddy](https://github.com/wekan/weddy/commit/d8d28d61d9eaf19b79b32f171589adaa5ab26602). Thanks to xet7.
- [Admin Panel: attachment settings and all domains over the REST API](https://github.com/wekan/caddy-wekan-plugin/commit/dab0c295c38b95adf17eb57942cc1dd6e7976b85) - as WeKan's attachmentStorageSettings: for site admins only, cloud secrets never returned and kept when left blank, only the schema's keys taken; and users counted by e-mail domain; [WeKan's range streaming and card creation activity specs on Weddy](https://github.com/wekan/weddy/commit/c9595681e02596303945ba1fe7c6729384ed090c), 414 tests in all. Thanks to xet7.
- [Outgoing webhooks and e-mail: Member Settings' notification delivery, and setNotificationDelivery](https://github.com/wekan/caddy-wekan-plugin/commit/18c638a90815b0cfd4dc001a1ba2a2763dbf7186) - as WeKan's #3695 / #5171: a member's own e-mail and tray and leaving their name out of webhooks on the profile page, the method for every scope by who may set it, and a webhook's REST route keeps its delivery; [a Weddy spec of it](https://github.com/wekan/weddy/commit/5db53216dfe7974db6ed7ebb4869b4c28cd371c6), 417 tests in all. Thanks to xet7.
- [Outgoing webhooks and e-mail: a board's Notifications page](https://github.com/wekan/caddy-wekan-plugin/commit/478203c21a13f3cfdd44396296c324bc568f915a) - as WeKan's Board Settings / Notifications: the board's admins set how its e-mail, tray and webhooks deliver, from the board menu; one form shared with the profile page; [a Weddy spec of it](https://github.com/wekan/weddy/commit/8c1d06817381ac85e0c788a493d94f43a27708dd), 418 tests in all. Thanks to xet7.
- [Outgoing webhooks and e-mail: Admin Panel / Notifications, and each webhook's own delivery](https://github.com/wekan/caddy-wekan-plugin/commit/f88baae7ab8731a1b2517723970cf4856afd2119) - as WeKan's: the instance's defaults for site admins, and a board's admins set each of its webhooks on the board's Notifications page; [a Weddy spec of it](https://github.com/wekan/weddy/commit/3590bc63638a7db4805394d2a92942653b8ceefd), 420 tests in all. Thanks to xet7.
- [Lists: per-list exceptions that grant, and the List permissions page](https://github.com/wekan/caddy-wekan-plugin/commit/67ff89af3a1f010c8763591ae14ee049c4b25a86) - as WeKan's #4527: a list lets a role add cards and comment there beyond the board's rule, from the pages and methods but never REST; its admins set it from the list menu, and a direct write is refused and seen; [a Weddy spec of it](https://github.com/wekan/weddy/commit/13c442fbf41409ac95675ff81128c8b98135415f), 421 tests in all. Thanks to xet7.
- [Exports: Taskwarrior and Zenkit, and the other tools' exports carry WeKan's fields](https://github.com/wekan/caddy-wekan-plugin/commit/b94dac96f370796251ea0accc224920855f4c635) - as WeKan's collect(): people, comments and parents, anonymized when Admin Panel says so; every format checked byte for byte against WeKan's own formatters, which found todo.txt folding only ASCII spaces. Thanks to xet7.
- [Exports: Nullboard, Obsidian Kanban, Org mode and Kanri](https://github.com/wekan/caddy-wekan-plugin/commit/a26445a4271af00ce659d20e77073dfee9aa500b) - as WeKan's formatters, byte for byte; nine of the other tools' formats are in. Thanks to xet7.
- [Exports: NextCloud Deck, Kanboard, OpenProject, GitHub, Gitea, Forgejo, GitLab, Trello and Asana](https://github.com/wekan/caddy-wekan-plugin/commit/3d20d632c0a1e28c234bc2cdd84812a6183a3c14) - as WeKan's formatters, byte for byte, Kanboard's task links from both ends included; eighteen formats are in. Thanks to xet7.
- [Exports: Leo, MeisterTask, Todoist, Linear and TickTick](https://github.com/wekan/caddy-wekan-plugin/commit/4052ee6f6da004226b3712f541b719b7597263fa) - as WeKan's formatters, byte for byte, each tool's CSV quoting included; twenty-three formats are in. Thanks to xet7.
- [Exports: ClickUp, Pivotal Tracker and Quire](https://github.com/wekan/caddy-wekan-plugin/commit/3d63726540c951c4116ec71a74667e09a9c2de4b) - as WeKan's formatters, byte for byte; twenty-six formats are in. Thanks to xet7.
- [Exports: Redmine, Notion and Focalboard](https://github.com/wekan/caddy-wekan-plugin/commit/5af18bb23a8854214e91c403b9f3e811544a6def) - as WeKan's formatters, byte for byte, JavaScript's rounding and key order included; twenty-nine formats are in. Thanks to xet7.
- [Exports: Tasks.org and Super Productivity](https://github.com/wekan/caddy-wekan-plugin/commit/a0f4a8506b7e94d4e1b0f303de8bac7109a48d31) - as WeKan's formatters, byte for byte; checking it found WeKan's own Super Productivity export failing for a card whose list is archived, [fixed in WeKan](https://github.com/wekan/wekan/commit/8b4fe0e7376194c498219a0b496340a94020098a) too; thirty-one formats are in. Thanks to xet7.
- [Exports: the board as a Wrike workflow, in WeKan's key order](https://github.com/wekan/caddy-wekan-plugin/commit/754f56821fe0be887a64537da88c90cf1197cabc) - the Rules page's Wrike download too was written with Go's alphabetical keys; thirty-two formats are in. Thanks to xet7.
- [Exports: Wrike's and Teamwork.com's Excel import workbooks](https://github.com/wekan/caddy-wekan-plugin/commit/fbf287fd14884417e267e2627c794152125ce7f1) - their rows as WeKan's formatters write them, in workbooks with number, date and bold header cells as WeKan's ExcelJS ones; thirty-four formats are in. Thanks to xet7.
- [Exports: monday.com's, Businessmap's and Microsoft Planner's Excel import workbooks](https://github.com/wekan/caddy-wekan-plugin/commit/bbc8c95117a267157afe612db7633afa70546dba) - their rows as WeKan's formatters write them; thirty-seven formats are in. Thanks to xet7.
- [Exports: Vikunja's user data export](https://github.com/wekan/caddy-wekan-plugin/commit/35ec25a3d06c7cc1894e7a07e822d39ae775868f) - its data.json as WeKan's byte for byte, in Vikunja's zip; thirty-eight of WeKan's forty other-tool formats are in. Thanks to xet7.
- [Exports: the board's Export pop-over offers the other tools' exports](https://github.com/wekan/caddy-wekan-plugin/commit/7e712332f7475ed435f726d32a5e12ec5e6f1e75) - with WeKan's labels and icons, in its order; they were reachable only over REST; [a Weddy spec of it](https://github.com/wekan/weddy/commit/11258343ba03299689e5d4351b6cfcca66c051fb), 422 tests in all. Thanks to xet7.
- [Imports: a Kanboard project, with WeKan's import planner and creator](https://github.com/wekan/caddy-wekan-plugin/commit/79079f58faee019bd4841cf4c07ae356a125064d) - as WeKan's KanboardCreator: lists, swimlanes, labels, cards, checklists, comments and links, the planner and parser matched against WeKan's own; [WeKan's Kanboard UI import test on Weddy](https://github.com/wekan/weddy/commit/db4c459a09526c4e2605d83fee409a69df157324), 423 tests in all. Thanks to xet7.
- [Imports: NextCloud Deck, GitHub, Gitea and Forgejo](https://github.com/wekan/caddy-wekan-plugin/commit/4a2e3386d7b1303db84c03309069c7af7a59ab98) - as WeKan's parsers, matched against WeKan's own on its fixtures and on Weddy's exports; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/31becb74bdf853e71e8d7d0f4eabe0aa1e07758f), 427 tests in all. Thanks to xet7.
- [Imports: GitLab, Asana and Zenkit](https://github.com/wekan/caddy-wekan-plugin/commit/98f61c8cd00f4f3cab3b7e0654ed3377e897c239) - as WeKan's parsers, matched against WeKan's own but for the sprints Weddy has not got yet; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/6cdb1d45b144f0f6e0ec20809fb363cb1cfecdc8), 430 tests in all. Thanks to xet7.
- [Imports: OpenProject and Markdown](https://github.com/wekan/caddy-wekan-plugin/commit/a723c6791dc37fa242027676de451da63be8f4b4) - as WeKan's parsers, Markdown as the first text source; [WeKan's OpenProject UI import test on Weddy](https://github.com/wekan/weddy/commit/7fa1701be8089bf2f083728544208538c8c19c36), 431 tests in all. Thanks to xet7.
- [Imports: todo.txt and Taskwarrior](https://github.com/wekan/caddy-wekan-plugin/commit/c72846d0cd9164c3d192b4463b60df9ea2303a25) - as WeKan's parsers, matched against WeKan's own; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/2c0e45782b3711ed5fff0bd6d792cbc304e99cd9), 433 tests in all. Thanks to xet7.
- [Imports: Nullboard and Kanri](https://github.com/wekan/caddy-wekan-plugin/commit/c27c9ef094e7920574b712932360a6819a3c8eb3) - as WeKan's parsers, Kanri's all-data export with every board as a swimlane; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/ced7f79295403a4c358f5eb6f2895b370367dd47), 435 tests in all. Thanks to xet7.
- [Imports: OPML and Leo outlines](https://github.com/wekan/caddy-wekan-plugin/commit/1a37e0de89efbbf62267f07e788a1dbd82852228) - as WeKan's parsers, the XML read leniently and never resolving a DTD or an external entity; [WeKan's OPML UI import test on Weddy](https://github.com/wekan/weddy/commit/5a0c5cd64820c2ef81508753aaf1d7c733810ddd), 436 tests in all. Thanks to xet7.
- [Imports: WeKan's import boundary, and its importBoard method](https://github.com/wekan/caddy-wekan-plugin/commit/1057275a0f8cf737a733e9efa02a506fc5045dfd) - what a file carries is cleaned before anything is written, as WeKan's sanitizer, matched against it; what was removed, or a file over a limit, is seen in Admin Panel -> Problems; [WeKan's Leo UI import tests on Weddy](https://github.com/wekan/weddy/commit/862f1bfa67d31ab7b05dc87eb9eb9cfd387d7c1f), 438 tests in all. Thanks to xet7.
- [Imports: Obsidian Kanban and Org mode](https://github.com/wekan/caddy-wekan-plugin/commit/372bca35df910895c45900b032f623aa3368b213) - as WeKan's parsers, line for line, JavaScript's regular expressions and date rollover included; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/5f14a55b32701fcc648bcf266db6355326444e1b), 440 tests in all. Thanks to xet7.
- [Imports: thirteen more tools, and WeKan's placeholder users](https://github.com/wekan/caddy-wekan-plugin/commit/44be798072436dcb447f5b10caa243ffe1632db4) - Todoist, MeisterTask, Linear, TickTick, ClickUp, Pivotal Tracker, Redmine, Quire, Focalboard, Tasks.org, Super Productivity, Taiga and Vikunja as WeKan's parsers, matched against WeKan's own; the file's people are placeholder users who cannot log in, or the person importing, as the page's chooser says; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/b4a7f89ff8cd7dba45f07eab168de49b063a198c), 459 tests in all. Thanks to xet7.
- [Imports: Wrike, Teamwork.com, monday.com, Businessmap and Microsoft Planner workbooks](https://github.com/wekan/caddy-wekan-plugin/commit/d334817569a179b137fff81a528868fdf505c66f) - as WeKan's parsers, on an .xlsx's cells as WeKan's ExcelJS reads them, checked against ExcelJS and WeKan's own parsers; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/eb403c4eba7798e1601b8dfe7c4922c201a72720), 465 tests in all. Thanks to xet7.
- [Imports: Notion's Markdown & CSV export and Plane's issue export](https://github.com/wekan/caddy-wekan-plugin/commit/1ee65025240c69ca65e2c01de901c27a2f94eebc) - as WeKan's archive readers and parsers, matched against WeKan's own on exports WeKan's own libraries wrote; [WeKan's UI import tests for them on Weddy](https://github.com/wekan/weddy/commit/35bada437c656bf55cb8c45b5092eaefec645f3f), 469 tests in all. Thanks to xet7.
- [Exports: Jira and Taiga, and the Export pop-over's links carry WeKan's query](https://github.com/wekan/caddy-wekan-plugin/commit/0376e23e97ab47bd844b8b598a31bcb41019db57) - as WeKan's formatters, byte for byte; all forty of WeKan's other-tool formats are in, and Weddy's Taiga export imports back as WeKan reads it; [WeKan's Planner export-link and Hawaiian import-instruction UI tests on Weddy](https://github.com/wekan/weddy/commit/bd58b85118e6fcc7ef44c3065108c5ca83d8fe55), 492 tests in all. Thanks to xet7.
- [Imports: what an import left out is recorded for Admin Panel -> Recovery](https://github.com/wekan/caddy-wekan-plugin/commit/b360f69eeb8d37b459c59cf301210a7f2a994f55) - one import-completed-with-warnings row in recoveryEvents, as WeKan's, matched against WeKan's report on every parsed fixture; a clean import writes none. Thanks to xet7.
- [Admin Panel / Problems / Recovery lists the recovery events, and an import says what it left out](https://github.com/wekan/caddy-wekan-plugin/commit/9107b8dbd7a70edb44c694db04434b41d85539ca) - WeKan's report: newest first, ten a page, searched and shown by status, for administrators; an import with losses shows them on its page before its board opens, and importReportForBoard is in; [WeKan's import loss report UI test on Weddy](https://github.com/wekan/weddy/commit/a28c91f207342a475346d00b27cfc481b91afb2e), 493 tests in all. Thanks to xet7.
- [Imports: WeKan's members-mapping step](https://github.com/wekan/caddy-wekan-plugin/commit/85bbed4f9dddfb026755db3de2273720a220db06) - the file's people are listed to map to existing users, Done imports with the mapping, and "Import without mapping members" skips it; anybody unmapped becomes a placeholder, and importBoard's membersMapping takes the same check; [WeKan's members-mapping UI test on Weddy](https://github.com/wekan/weddy/commit/fc1757036f18707df85710d4b43c9835db92aab9), 494 tests in all. Thanks to xet7.
- [Export: WeKan's "what to include" in the Export pop-over](https://github.com/wekan/caddy-wekan-plugin/commit/86612e3462455be93cae05359680eac4239e177d) - Card details and a checkbox per section, all on to start, rewrite the other tools' links' ?fields=, and the exports read it as WeKan's collect() does, for one board and for Export all boards; [WeKan's every external export menu link UI test on Weddy](https://github.com/wekan/weddy/commit/4274b7a948dc758d88e113f01dbdfc14b8b21922), 495 tests in all. Thanks to xet7.
- [Imports: WeKan's Excel import of many sheets](https://github.com/wekan/caddy-wekan-plugin/commit/5b8fe2c4cfb57f0d8b4eaed1eee649368342383e) - every sheet with a header is its own board, titled from A1, WeKan's Activity, empty and notes sheets skipped and named on the mapping step; the column guess is WeKan's guessCsvMapping, its own export layouts read by position, matched against WeKan on a workbook and 21 headers; [WeKan's Finnish workbook of many sheets UI test on Weddy](https://github.com/wekan/weddy/commit/8bd4306e381c6120905be916c083e0046eb675ff), 496 tests in all. Thanks to xet7.
- [Imports: importBoard's csv and excel sources](https://github.com/wekan/caddy-wekan-plugin/commit/edf38bf0d40ef0ba4db2307b91510b977068c2a7) - rows or { excelBase64 }, data.csvMapping checked against the header as WeKan's, a workbook a board a sheet; an untitled board is CsvCreator's "Imported Board" and the date. Thanks to xet7.
- [Export: the CSV and TSV exports take the Export pop-over's selection](https://github.com/wekan/caddy-wekan-plugin/commit/390bd2b12f1cb0b344f74ed2330ae2f92f7e79a1) - WeKan's csvColumnMask: a section left out drops its columns, title and archived stay, for one board and for Export all boards. Thanks to xet7.
- [Imports: WeKan's "One board per project"](https://github.com/wekan/caddy-wekan-plugin/commit/65d3f881f01d4e8c63a60a5cc310d3358807fbfb) - the page's checkbox and importBoard's splitBy, split as WeKan's splitBySwimlane on every parsed fixture, losses across boards reported; [WeKan's CSV mapping, Kanri one board per project and CSV column UI tests on Weddy](https://github.com/wekan/weddy/commit/b069bb257d37d49553f410e2fe6475eb64f1f85a), 499 tests in all. Thanks to xet7.
- [Imports: the import page reads a Vikunja, Plane or Notion .zip up to 64 MB](https://github.com/wekan/caddy-wekan-plugin/commit/8547892353ed9c5c45015aa01c5d84539cf9b72d) - each source up to its parser's limit, as WeKan's, on the first step and in the members-mapping step's payload; [WeKan's Vikunja export menu link UI test on Weddy](https://github.com/wekan/weddy/commit/fc0eb67aa58cc1d639f34afaa05c86d02fd51e2f), 500 tests in all. Thanks to xet7.
- [Export: PDF and Excel in the Export pop-over, and WeKan's missing board](https://github.com/wekan/caddy-wekan-plugin/commit/41bf602beb9a2d780d97a06457b70763ecfbe58a) - with the selection's ?fields=, and a missing board's PDF or Excel is WeKan's plain-text 404; [WeKan's board Excel export and export security UI tests on Weddy](https://github.com/wekan/weddy/commit/75de83d42c51be6591a9d2f5b11bc91c64263142), 506 tests in all. Thanks to xet7.
- [Export: a board's Excel export in WeKan's table layout](https://github.com/wekan/caddy-wekan-plugin/commit/5c8b6ed12f72037ce9b9cb167984b6db3c98aa2e) - ExporterExcel's sheet, title in A1, details in rows 3 and 5, a card a row under row 7's header in the user's language, and the Activity sheet of comments; it reads back through WeKan's Excel import as one board. Thanks to xet7.
- [Tests: the outgoing webhook negative is checked by board, not counted](https://github.com/wekan/caddy-wekan-plugin/commit/d4e7ddb2f0b98ca30d9c1d62d6feed642e5c474a) - the other board's own creation activity no longer fails it now and then; this board's reaching it still does. Thanks to xet7.
- [Export: markdown as Node.js WeKan's exports read it](https://github.com/wekan/caddy-wekan-plugin/commit/746860ee909e5ef3041d0cc48c335f074f8f9730) - exportMarkdown.js's blocks and runs: goldmark's tree as markdown-it's tokens, with markdown-it's typographer rules and linkify-it 6's own patterns, matched against WeKan on 106 cases; the first part of the Excel export's card-details layout. Thanks to xet7.
- [Export: a card as Node.js WeKan's exports draw it](https://github.com/wekan/caddy-wekan-plugin/commit/a2ba5c65890896445e92008c15c0350743a37c03) - cardDocument.js and cardExportDocument.js: the title, the meta pairs and a section per part of the card that has data, matched against WeKan on four cards; the second part of the card-details layout. Thanks to xet7.
- [Tests: an export .zip's card is looked for in its data.json](https://github.com/wekan/caddy-wekan-plugin/commit/5946fefe0e7b2f44998d6a7d1954593afef31e4d) - the Vikunja export's deflated bytes held the card's letter only now and then, so the format test failed now and then. Thanks to xet7.
- [Export: a card drawn on a worksheet as Node.js WeKan's Excel export draws it](https://github.com/wekan/caddy-wekan-plugin/commit/cf5f8557a6fb963da4926bf050cc8c8cf83840a2) - renderCardDocumentExcel.js on a model of the sheet, matched against ExcelJS's worksheet cell, style, merge, height and break, and written as a styled workbook ExcelJS reads back; the third part of the card-details layout. Thanks to xet7.
- [Export: a board's Excel export with Card details, as Node.js WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/d6a1dcd3620b0f637de2bca5c7d74d2c17e6472e) - ExporterExcelBoard's workbook, the default: the board's header, a heading a swimlane and a list, and every card in the card layout with its pictures, dates in the reader's format and zone; a board with admin-only custom fields is exported by its admins only; [WeKan's Kanboard and Asana export selection UI test on Weddy](https://github.com/wekan/weddy/commit/d5c6b76a87a1aec2367312c6e1d5818ebe9e208c), 507 tests in all. Thanks to xet7.
- [Export: a card's own Excel export, as Node.js WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/ea1afd9d3299006598e4c0a8728b3e525e4e8c08) - ExporterExcelCard's workbook: the card in its layout on a sheet named for it, archived cards too, admin-only boards to their admins. Thanks to xet7.
- [Export: the exports' scope and selection, as Node.js WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/24358a08e4eb015d2549a568c4de256e5bc90644) - the JSON export, the .zip and the Excel export take a swimlane, list, card or checklist scope and the selection; another board's checklist exports nothing and is recorded as CrossBoardExportBleed. Thanks to xet7.
- [Imports: WeKan's scoped import, and ImportPlacementBleed's guard](https://github.com/wekan/caddy-wekan-plugin/commit/c83810d8003f7ec7446532e9c22c32dde07ce638) - ScopedImporter: a swimlane, list or card imported beside its own, through importScoped and the .zip route, with the selection; another board's list, swimlane or card is refused and recorded; [WeKan's import placement UI test on Weddy](https://github.com/wekan/weddy/commit/076aa5eea036f5a09f9c5c55fce874810a92accc), 508 tests in all. Thanks to xet7.
- [Export: the swimlane, list and card menus' Export and Import pop-overs](https://github.com/wekan/caddy-wekan-plugin/commit/4079238e15d51ab7abf5942431b3d597ecb4459d) - WeKan's exportScopeBody: the selection and the scope's PDF, Excel, JSON and .zip, or a WeKan export imported beside it; [the scoped pop-overs' and WeKan's Latin card export title UI tests on Weddy](https://github.com/wekan/weddy/commit/49f33743bcecf7be2cafc5ba7edf8a5ebb0fcb16), 511 tests in all. Thanks to xet7.
- [Export: the PDF of a card document, as Node.js WeKan's pdfDocument.js writes it](https://github.com/wekan/caddy-wekan-plugin/commit/621e72052b8eb55e473409f0bb25ee73cd3e5ffa) - documentToLines and buildPdfBuffer: the title, sections, label/value columns, wrapped markdown, attachments as a table and pictures, in the four Courier faces with WinAnsiEncoding, matched line for line and byte for byte against WeKan's. Thanks to xet7.
- [Export: a board's and a card's PDF as Node.js WeKan's, and assertFieldExport](https://github.com/wekan/caddy-wekan-plugin/commit/4990919d85db2009d3d75974a78ebc17ca385a59) - ExporterBoardPDF and ExporterCardPDF in the card layout with the export's language, dates, fields and scope; and every export refuses an admin-only field to a non-admin and a value of a field the reader may not see to everyone; 511 tests pass on Weddy. Thanks to xet7.
- [Imports: the attachment files a parser finds, downloaded as Node.js WeKan does](https://github.com/wekan/caddy-wekan-plugin/commit/5c97c0b2622f4970f32e209230f2bf5662771e8a) - importAttachmentDownload.js and importAttachmentAuth.js: each file fetched through the outbound guard, every redirect validated, the import page's sign-in for Jira, Deck, OpenProject, Asana and GitLab sent only to the address typed, a file not fetched reported with its reason, and a refused download in Admin Panel -> Problems as LiveBleed; [the attachment-files UI test on Weddy](https://github.com/wekan/weddy/commit/c859bbbf51984b8bdace8a601fd42f71c907350c), 513 tests in all. Thanks to xet7.
- [Card details: the checklists, and a checklist's own Export pop-up](https://github.com/wekan/caddy-wekan-plugin/commit/fa4cf45f4b12ad48cc39efce80c6afee3697a849) - WeKan's checklists drawn with their progress and items, and checklistActionsPopup's Export / Import opening the export scoped to the checklist; [the checklist Export UI test on Weddy](https://github.com/wekan/weddy/commit/345db3ac40290e6f0529159b06d828388199beac), 514 tests in all. Thanks to xet7.
- [Tests: WeKan's Kanboard, Asana and Zenkit UI-import fidelity tests on Weddy](https://github.com/wekan/weddy/commit/800d18fdb050f60562c4b9a4224c976f7178d99c) - their comments, checklists and card fields, now that the card details draw the checklists; 517 tests in all. Thanks to xet7.
- [Card details: a checklist added, an item added and checked, a checklist deleted](https://github.com/wekan/caddy-wekan-plugin/commit/2b91bdc3c3d9074e863df2975bba8188a5f147cd) - WeKan's checklist writes with their activities and the checklist's completion, a Worker ticking boxes only; WeKan's 12-checklists specs now run through on Weddy, 517 tests pass. Thanks to xet7.
- [Tests: WeKan's #6700 single-submit checklist tests on Weddy](https://github.com/wekan/weddy/commit/723fe65798ed3138881b3e9db4fa0e8d840e7591) - a checklist added by a click, Enter or Ctrl+Enter is stored and drawn once; 520 tests in all. Thanks to xet7.
- [Card details: a checklist renamed, its items edited and deleted](https://github.com/wekan/caddy-wekan-plugin/commit/e5e601961ef3e44d783229199d2564d3105ba933) - WeKan's edit forms and item delete pop-up, and the live refresh no longer throws away a form being written in the card details; [the UI test on Weddy](https://github.com/wekan/weddy/commit/8e21652032668d9b442147858fde1866cec6cedf), 521 tests in all. Thanks to xet7.
- [Editors: WeKan's submit-on-Enter preference, in every editor](https://github.com/wekan/caddy-wekan-plugin/commit/fd7254c937fad231e2e35f0eccdb68e2b57643df) - Enter or Ctrl/Cmd+Enter saves as the member chose, Member Settings' toggle at once, and the checklist forms on the page only while open; [WeKan's tests on Weddy](https://github.com/wekan/weddy/commit/73998a13ebae6e6b6f99f4308026da597d765bb9), 535 tests in all. Thanks to xet7.
- [Card details: a checklist moved or copied to another card](https://github.com/wekan/caddy-wekan-plugin/commit/f3dd1f9b21fb00153e91e042e58e860c3a591c6d) - WeKan's Move and Copy Checklist pop-ups, the items and a move's activities going along, both cards the user's to change; [the UI tests on Weddy](https://github.com/wekan/weddy/commit/8e0eb3d4ad6fb056b8836bdfb9fab7a301c14c4c), 537 tests in all. Thanks to xet7.
- [Card details: a checklist item's assignee (#1618)](https://github.com/wekan/caddy-wekan-plugin/commit/11c511aac808db6dda140ee454d4edf791d080ab) - the board's active members or nobody, shown by name, and only an active member accepted; [the UI test on Weddy](https://github.com/wekan/weddy/commit/82eb31a10f0547bb31db8e262bea46e268529f89), 538 tests in all. Thanks to xet7.
- [Card details: checklist items dragged into a new order (#6723)](https://github.com/wekan/caddy-wekan-plugin/commit/03d27d03490e2f18dd9c6a17f1ce5d58f06143a4) - by the item or its handle, a placeholder where it lands, the card's items side by side as in WeKan, and no refresh replacing an item mid-drag; [WeKan's reorder tests on Weddy](https://github.com/wekan/weddy/commit/17744cc8889f4961a63a8c2db9214a0e39fd7267), 540 tests in all. Thanks to xet7.
- [Card details: a checklist's and its items' due dates, and WeKan's date picker (#4755)](https://github.com/wekan/caddy-wekan-plugin/commit/295db08d0f205175e1f655d49b6efe3f72e06f95) - the month calendar and time of editDateForm, WeKan's checks of the date, time and year, and the due date badge; [WeKan's checklist deadline test and the item's on Weddy](https://github.com/wekan/weddy/commit/ee8ac719b33dfda757813a70a130521ca1b75766), 542 tests in all. Thanks to xet7.
- [Card details: the card's dates - Received, Start, Due and End - on WeKan's date picker](https://github.com/wekan/caddy-wekan-plugin/commit/8aaa6dc69e8cb79933b1b8053beb1c65935234e7) - as the board allows them, a badge or a "+" for whoever may set them, the picker's hour and minute selects, year arrows and today picked; a set and a cleared date recorded as WeKan records them; [WeKan's due date tests on Weddy](https://github.com/wekan/weddy/commit/222369aa9dae8d244b6673c3dd15bc3e51b9e80d). Thanks to xet7.
- [Live updates: a page skips the echo of its own change](https://github.com/wekan/caddy-wekan-plugin/commit/66c7c6bdb6c4b99ad49625562991c9ec00344c99) - a board form and a checklist reorder name their page, and that page does not re-render for the change it already shows; 545 tests pass. Thanks to xet7.
- [Card details: the description edited, as WeKan's descriptionForm](https://github.com/wekan/caddy-wekan-plugin/commit/5b29d3c9ccc59b7454934d01f23ae29b536d6e91) - drawn as markdown, the pencil and the text opening the editor for whoever may change the card, and a-changedDescription once per change; [WeKan's description tests on Weddy](https://github.com/wekan/weddy/commit/607e6e52ed04e2d24aae86725b57f9664e3ec5ea), 547 tests in all. Thanks to xet7.
- [Lists: WeKan's "+ Add card" under each list, and its composer drawn as a minicard](https://github.com/wekan/caddy-wekan-plugin/commit/f155b7f688f552672912f553eb739230f106c630) - WeKan's add-card test runs through instead of skipping; 547 tests pass. Thanks to xet7.
- [Card details: the card's custom fields, as WeKan's cardCustomFields](https://github.com/wekan/caddy-wekan-plugin/commit/cd3ca36f4a1fa7f426134b322c6e48422b7427c9) - the section and its picker, a field created from it, six types edited as WeKan's editors, and the methods' rules - an admin-only field's refusal recorded as AdminFieldBleed; [WeKan's custom field tests on Weddy](https://github.com/wekan/weddy/commit/a4c4e5b39ea3683e99421d6fef3cb3aaae0f8524), 552 tests in all. Thanks to xet7.
- [Card details: multi-select and string-template custom fields edited, and the fields' layout toggle](https://github.com/wekan/caddy-wekan-plugin/commit/86e04fc39d992718d94c277916226aadfe64f100) - every custom field type edited as WeKan edits it, the section folding, and one per row or a grid as the member chooses; [WeKan's layout toggle test on Weddy](https://github.com/wekan/weddy/commit/ae50d85b281887fe8a18520134caa1e425a13f5f), 554 tests in all. Thanks to xet7.
- [Attachments: UnassignedAttachBleed's refusals recorded, and api.attachment.delete](https://github.com/wekan/caddy-wekan-plugin/commit/d088545c1c7587860cab1bca6b33510ea48d5e8d) - GHSA-w26g-rc43-q6cm's refusals in Admin Panel -> Problems from every attachment write, and the DDP delete with the same rule; [WeKan's test on Weddy](https://github.com/wekan/weddy/commit/4d0451623286145db7d25eae46cc4bd4db307668), 559 tests in all. Thanks to xet7.
- [Card details: WeKan's attachment gallery, its upload pop-up and the viewer](https://github.com/wekan/caddy-wekan-plugin/commit/d0945ef5b49cbce1dda5aa51f66bdb6bb05d3d8f) - tiles with size and download, the "+" and its Computer upload, and images, PDFs, video, audio and text in the overlay; [WeKan's attachment tests on Weddy](https://github.com/wekan/weddy/commit/97a9fa750e16ad4de0ee6ec911e442a41c11021d), 564 tests in all. Thanks to xet7.
- [Attachments: an SVG shown sanitized, a card's cover and the board's background](https://github.com/wekan/caddy-wekan-plugin/commit/d3338db8a15f9b2819683d8ea56d0620183c159c) - WeKan's SVG sanitizer and headers, removals recorded as FileBleed, covers on minicards and a board admin's background; [WeKan's SVG test on Weddy](https://github.com/wekan/weddy/commit/d51f88ac6bb5deb401a225951403e5031182bab6), 565 tests in all. Thanks to xet7.
- [Minicards: their assignees, and their newest comments on lines of their own](https://github.com/wekan/caddy-wekan-plugin/commit/e52b0aba0907d3f4747c7e845b39dff9e34715ff) - avatars as the board shows them, three comments cut at 140 characters and never covered by the avatars; [WeKan's minicard comment test on Weddy](https://github.com/wekan/weddy/commit/a0b7efcb9a137bab10016b16b073de9c01f83fb8), 566 tests in all. Thanks to xet7.
- [Scrum: sprints, releases, events and the Sprints, Product Backlog, Velocity and Sprint Report views](https://github.com/wekan/caddy-wekan-plugin/commit/1406d005e5226821770a80a0f279ce5893d9e58b) -
  WeKan's Scrum methods with its validation, permissions and revisions, a
  sprint started and closed with its unfinished cards rolled over, stored as
  WeKan stores it, one History row per change with undo and redo, the Board
  View menu, and every chart's Excel in WeKan's layout; [the views in every
  language](https://github.com/wekan/caddy-wekan-plugin/commit/30fbaf15cb89b08e660105fde5aa04f431f62fc2);
  [WeKan's Scrum tests on Weddy](https://github.com/wekan/weddy/commit/0d02d6cf84b2a311c78553dc5f1994ffe2ccab85),
  17 of them. Thanks to xet7.
- [Scrum: daily observations, their chart and export](https://github.com/wekan/caddy-wekan-plugin/commit/5af999377bf44c7e305f27e0877439177867adea) -
  the first observation of each UTC day of an active sprint, kept as
  measured and the reader's cards only, drawn in the Sprint Report and
  exported with WeKan's notices; the chart Export pop-over's links carry a
  download token of their own, for the export routes only;
  [WeKan's daily-history tests on Weddy](https://github.com/wekan/weddy/commit/9dc8b1944850d8c354f03e5927cc6721f376b05b),
  519 tests in all. Thanks to xet7.
- [Scrum: the Sprint Report's scope and burndown, change by change](https://github.com/wekan/caddy-wekan-plugin/commit/85ed43a180ac09ce08cc434f8aaecff4d60e413a) -
  replayed from History as WeKan's scrumScopeReplay, and marked incomplete
  when History does not reproduce the sprint's own snapshots;
  [WeKan's scope-history test on Weddy](https://github.com/wekan/weddy/commit/69a4108d802e86760ed4aa613f864cb5f8b788f3),
  520 tests in all. Thanks to xet7.
- [Scrum: the native Scrum transfer in the board export](https://github.com/wekan/caddy-wekan-plugin/commit/61d9577c94de0da5813f484d3d43ba2f87cd400c),
  [imported with a board](https://github.com/wekan/caddy-wekan-plugin/commit/8b9256fe0cf8c0498dfa8a7eaf4f1c0d2bd6d28e),
  [and into an existing board](https://github.com/wekan/caddy-wekan-plugin/commit/083cdc16662bd680e5c8e7f8d50744ccfe0b6456) -
  WeKan's wekan-scrum-2 file: sprints with their snapshots, releases, events,
  observations and the cards' planning, what a scoped export left out named;
  an import gets new ids and the same outcomes, refuses a file that does not
  hold together, and into an existing board matches what it has, never
  duplicating it - one History row; [the import page takes a pasted WeKan
  export](https://github.com/wekan/caddy-wekan-plugin/commit/5c2cedafca9e2ec34dd0077b2d195bd758710a0d);
  [WeKan's tests on Weddy](https://github.com/wekan/weddy/commit/0ab1e907ae7ca62c209610fb9775d39ddfae31d8), 529
  tests in all. Thanks to xet7.
- [Scrum: board and card copies carry it as WeKan's do](https://github.com/wekan/caddy-wekan-plugin/commit/60d7002730038e8841d764bb80961c79c1a058b2),
  [WeKan's copyList and copySwimlane](https://github.com/wekan/caddy-wekan-plugin/commit/40bb04a64f2814425296d4111591042af042b015)
  and [moves, with WeKan's moveSwimlane](https://github.com/wekan/caddy-wekan-plugin/commit/a584bdf52b17ae2f21c0ba3a39de9b46a233f970) -
  on its own board a copy keeps its Scrum; on another, its sprint and
  releases are linked by name and the rest of the board left's is dropped,
  and a list keeps its category; a copied card never carries the source's
  List Sync binding; [WeKan's tests on Weddy](https://github.com/wekan/weddy/commit/ec60f2eef5fcbec7e01854ba3fcb247089da1850),
  535 tests in all. Thanks to xet7.
- [Scrum: the card's and minicard's Scrum fields](https://github.com/wekan/caddy-wekan-plugin/commit/269b8d28264b8e6a6fd7462668f7e036a833f3f4),
  [History's durable undo, redo and Restore with request ids](https://github.com/wekan/caddy-wekan-plugin/commit/39181cdcb2fd823070615ad4fdc734a8d305c3e9),
  [keyed Ctrl+Z and the Scrum views' History](https://github.com/wekan/caddy-wekan-plugin/commit/82039ee6672d7980990e6ff8f68207c64e85fba7),
  [a stopped History operation's rollback or discard](https://github.com/wekan/caddy-wekan-plugin/commit/37672b224418a46284e1ad72c315ea782809561a),
  [an interrupted import finished online](https://github.com/wekan/caddy-wekan-plugin/commit/453e72662ed5da125e4abccb69628c597d7d5ae4)
  and [Scrum and rule rows' details in History](https://github.com/wekan/caddy-wekan-plugin/commit/e49d601a8a1d7589e7b069fe7c2a39702d5fe8ae) -
  a Scrum undo is a checkpoint saved before its first write, resumed without
  repeating one and never over a newer edit, its receipts WeKan's so either
  server finishes the other's; a retried Ctrl+Z repeats its request rather
  than undoing more. [FerretDB: a field named rowId was read as SQLite's
  ROWID](https://github.com/wekan/FerretDB/commit/e45515c155860a3d12844bee4cff32c19e702cc4), so the receipts were
  never found by it. [WeKan's tests on Weddy](https://github.com/wekan/weddy/commit/92a57e021a495f38d37e84c67f88ad088ad711ac),
  593 tests in all: every Scrum spec but one test. Thanks to xet7.
- [History: a keyed Ctrl+Z settles its request as soon as the reply arrives](https://github.com/wekan/caddy-wekan-plugin/commit/01981d3919f0d9d84b388912cc374cec1263e24e) -
  it waited for a refresh of the user, and WeKan's test found the request
  still stored now and then. Thanks to xet7.
- [Scrum: a large sprint's close rolls over in the background, and a large change's History is a batch](https://github.com/wekan/caddy-wekan-plugin/commit/50f7b573a2f03180eb087866dad7c469e2a24ab1) -
  a close over 2000 cards returns at once, its progress in the Scrum view;
  History rows of at most 1000 records or 3 MB a side, one undo taking back
  the whole batch, in the background when it is long. [FerretDB: an `$eq`
  filter uses the SQL filter and the indexes](https://github.com/wekan/FerretDB/commit/3d06e00bea47e1118a7fcae54672217cd3263b28),
  so a lookup by id no longer scans its collection. [WeKan's
  snapshot-limits tests on Weddy](https://github.com/wekan/weddy/commit/adf2d19fe4e40a437773b17da77fd499b43e1430),
  596 tests in all. Thanks to xet7.

- [A board's organizations, teams and e-mail domains, as WeKan's board methods set them](https://github.com/wekan/caddy-wekan-plugin/commit/bce014a669247b0e55bd1c63cd443515eef47275) -
  setBoardOrgs, setBoardTeams, setBoardDomains, addBoardDomain and
  removeBoardDomain: a board admin adds only the groups they belong to, and
  each domain is checked and kept once. Thanks to xet7.

- [Admin Panel -> Problems -> Security Report](https://github.com/wekan/caddy-wekan-plugin/commit/dc0af3788b5d95aeee716da494604aaa63f9d26b) -
  the security log's summary rows, as WeKan's, searched and paged: which Bleed,
  from where, by whom and how many times, never a value an attempt carried.
  Thanks to xet7.

- [WeKan's inline Add List composer, after any list](https://github.com/wekan/caddy-wekan-plugin/commit/0dd8e09e3674b31e4a4e7083a99c249841295991) -
  a list header's + adds lists right after that list, one or one a line, with
  the member's submit-on-Enter preference, through WeKan's createListAfter.
  Thanks to xet7.

- [WeKan's Create Board pop-over in the header, one board or one a line](https://github.com/wekan/caddy-wekan-plugin/commit/7482aeaece7629371c9c6fb265300a9f2a698586) -
  for whoever may make a board, each one through the board creation policy.
  Thanks to xet7.

- [Subtasks in the card details, as WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/c9999f820462126877dfa3e13afa9c4a1218d72f) -
  the card's subtasks and "Add Subtask", made on the board's subtasks board in
  the list and swimlane WeKan's landing rules choose, never on a board the
  maker may not write. Thanks to xet7.
- [A subtask ticked done from its parent, and the done/total count](https://github.com/wekan/caddy-wekan-plugin/commit/e80829d054dbfb14e1085e1502a82ea81bcc1262) -
  wekan/wekan#4693, by whoever may edit that subtask. All 20 localized
  completion and permission checks now run against both Weddy and WeLite.
  Thanks to xet7.

- [An upload goes to GridFS when Admin Panel's default storage is GridFS](https://github.com/wekan/caddy-wekan-plugin/commit/49dc8474c8a3e629f8adf192d4a8afbc6688020b) -
  as WeKan's, with WeKan's metadata, read back from there. Thanks to xet7.

- [WeKan's ZIP preview: an archive's entry names in the attachment viewer](https://github.com/wekan/caddy-wekan-plugin/commit/702fdefb005170cda12c020f37c74603dee7bbda) -
  read from its central directory, nothing inflated, within WeKan's limits.
  Thanks to xet7.

- [Meteor's /settings/update, a site admin's, as WeKan's allow rule and schema have it](https://github.com/wekan/caddy-wekan-plugin/commit/ff1797b6c4dce8aa761c064a911b44972bdd6a06) -
  the settings' scalar fields, each checked as the schema checks it. Thanks to
  xet7.

- [The multi-selection's own UI: selection checkboxes, Move and mixed drag](https://github.com/wekan/caddy-wekan-plugin/commit/0c18f3c2b68590ed845fff79c8f3091bd4a5a2c8) -
  swimlanes, lists, cards, checklists and items selected and moved together, to
  a destination picked step by step or by dropping them, as WeKan's; the
  minicard shows the checklists marked for it. Thanks to xet7.

- [Folding swimlanes, minicards and their checklists, each the user's own](https://github.com/wekan/caddy-wekan-plugin/commit/be30f2e69f4a8cc3262d8b925553230965188269) -
  as WeKan's, so a mixed selection drags into and out of folded parts too.
  All 18 [structural-selection tests](https://github.com/wekan/weddy/commit/b7c45cb9c360d1776091017b4214744dfc94978c)
  pass in Chromium, including mixed moves across boards and dragging with
  collapsed source or destination elements. The test manifest runs the full spec.
  Thanks to xet7.

- [Board Settings / Card: WeKan's Card Settings, both sides, its Scrum rows included](https://github.com/wekan/caddy-wekan-plugin/commit/351893b7393c07b41b28f5f58107ca5b49e4d58e) -
  the Minicard and Card panes with every section's rows, from WeKan's own
  table; a board admin's checkboxes write only those board fields, the Scrum
  rows their visibility flags; the minicard shows the work item type's badge;
  [WeKan's Card Settings tests on Weddy](https://github.com/wekan/weddy/commit/6e3a2f0c4c958bf4e1e184c4736107f3b0c5217e).
  Thanks to xet7.

- [Card Settings' sides on the minicard and the card, and outside changes redraw the board](https://github.com/wekan/caddy-wekan-plugin/commit/a232834a9bf977888d4e52ff65baac5d9677e035) -
  colour, requested by, location, last change, the card's caret, swimlane
  name and description badge, each by its board flag; a board changed by
  another program on the database redraws on the pages that show it, as
  WeKan's reactive pages do;
  [all of WeKan's card-settings-both-sides spec on Weddy](https://github.com/wekan/weddy/commit/08468576fddf651785ffdb1bfec1d809e8f990b4).
  Thanks to xet7.

- [Card Settings: sections and rows dragged into order, and the opened card follows the Card pane](https://github.com/wekan/caddy-wekan-plugin/commit/f2f24545b8ea3647fcd702a9d996590e8c80332d),
  [each section full width and a part opened during a redraw kept open](https://github.com/wekan/caddy-wekan-plugin/commit/88ed1b376475c6267472381eeab7d032d80a3f6d),
  and [the minicard following the Minicard pane, with the user's profile followed live](https://github.com/wekan/caddy-wekan-plugin/commit/8c4fab223ace142da95b1e08fba3db72e6dba261) -
  WeKan's one section model on both sides, its orders written as WeKan
  writes them; [WeKan's ordering tests on Weddy](https://github.com/wekan/weddy/commit/719a26f6b2e332de2a6972da13d6a5f0b98a2cc6).
  Thanks to xet7.

- [Card Settings: the panes side by side or stacked, the splitter, folding panes and the corner grip](https://github.com/wekan/caddy-wekan-plugin/commit/73412f93c05ad02593135d66aa1e33be78fb71e9) -
  as WeKan's pop-over, the split kept in the user's profile;
  [WeKan's layout tests on Weddy](https://github.com/wekan/weddy/commit/4e04be2645e84aec9d4b01009bcf6184023e5b23).
  Thanks to xet7.

- [Card Settings: the sections' hamburgers, Card's move reason and the board's Subtasks Settings](https://github.com/wekan/caddy-wekan-plugin/commit/a7bff0f63b16a96d20da5accbb2599d632b29f20) -
  opened under the section's line; a subtasks board the admin may not write
  is refused as SubtaskDepositBleed;
  [WeKan's hamburger test on Weddy](https://github.com/wekan/weddy/commit/52e5918039af2d530da68997ca2f677b59f821c3).
  Thanks to xet7.

- [Card Settings: the board's custom fields listed, edited and made inline](https://github.com/wekan/caddy-wekan-plugin/commit/f27e229901d0b74d2b6f405213c1bfb8c93af6fc) -
  each side's checkbox its own flag, and Card Settings staying open through
  its own forms;
  [WeKan's custom fields test on Weddy](https://github.com/wekan/weddy/commit/859b2189a59640fb4322524ac428720df5c6417f).
  Thanks to xet7.

- [Board Settings / Board View: WeKan's view settings, ordered by drag and by the keys](https://github.com/wekan/caddy-wekan-plugin/commit/b7d1aa0dfe545f29b77386c39e03c283f0ec932c) -
  each view's default and shown flags of a public and a private board, from
  WeKan's own table, checked as the REST API checks them;
  [all of WeKan's settings-drag-reorder spec on Weddy](https://github.com/wekan/weddy/commit/29437cc4b878621636428c69bc94a08184282724).
  Thanks to xet7.

- [Card Settings: Card's Draggable table, WeKan's setBoardDragging, and checklist items that stay put](https://github.com/wekan/caddy-wekan-plugin/commit/4fe20c853c8fbf8906bf9c722f0de1ae6fdf3b79) -
  a board admin's, another board's refused;
  [WeKan's drag settings test on Weddy](https://github.com/wekan/weddy/commit/f37cde302142f22b44f47d9e8b4f9f2556fb5800).
  Thanks to xet7.

- [Board Settings / Swimlane and List, and every settings column set at once](https://github.com/wekan/caddy-wekan-plugin/commit/1aa8f9b27cb9297fd84cc172134f81c43b95ddeb) -
  WeKan's setBoardSettingsColumn with its explicit columns, a board admin's;
  [all of WeKan's board-settings-columns spec on Weddy](https://github.com/wekan/weddy/commit/6ef21e27855d92a8c066c71b8e9316d1c5f65484).
  Thanks to xet7.

- [Card Settings as WeKan's: one-line sections, folds kept per user, custom fields for every member, a pop-over that moves and maximizes](https://github.com/wekan/caddy-wekan-plugin/commit/298c59d9e715287187b7c3f56562311bbc81d022) -
  an admin-only field never listed to a member who is no admin; a field
  always on cards added to every card;
  [all of WeKan's card-add-fields spec on Weddy](https://github.com/wekan/weddy/commit/bacfa6ea9eaa6952c1c4c7a4dcc0df4276010901).
  Thanks to xet7.

- [Card Settings: the labels-text row says whether the user follows the board, with a way back](https://github.com/wekan/caddy-wekan-plugin/commit/b4c8a032349c3d50a149aaa8dc416f9d2dd993c2) -
  the last of Card Settings, which now has every part of WeKan's but the
  resizing its swimlane and list locks will govern. Thanks to xet7.

- [Board views: WeKan's Calendar view, on FullCalendar](https://github.com/wekan/caddy-wekan-plugin/commit/9379797acd4fd4727792a5a7d571b3843540e0ef) -
  the cards the board shows on the calendar WeKan ships, a card made by
  selecting a day; with it the last editor of Submit on Enter, the calendar's,
  and all 26 editor-enter-preference checks now pass in Chromium against
  both Weddy and WeLite. Thanks to xet7.

- [Passwords as WeKan's: setPassword, the required change's dialog, a page signed out when its session ends elsewhere](https://github.com/wekan/caddy-wekan-plugin/commit/79f8a7dcf49fb1aeeab0640b4431b54deacac644) -
  WeKan's four password specs run on Weddy: sign-up with and without an
  enforced minimum, the change an enforced minimum requires, every session
  signed out by a password change, and the short-password report.
  Thanks to xet7.

- [Swimlane and list resizing, as WeKan's; a Scrum edit kept over a redraw](https://github.com/wekan/caddy-wekan-plugin/commit/e295e5b1de4f14695c2f1767d42274e65f2552fd) -
  a list's handle on its inline end and a swimlane's at its bottom: a list's
  width the board's, set by whoever may change it, or the board's one width
  while same width for all lists is on; a swimlane's height each user's own;
  Board Settings' locks take the handles away. WeKan's rtl-list-resize spec
  runs on Weddy, and the card's Scrum form keeps its choice when the board is
  drawn again before Save. Thanks to xet7.

- [List widths: the viewer's own modes, as WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/7966f217681f3731cfabf4b31e432732b637ab13) -
  a personal width per list while the board allows it, and the Set width
  pop-over's own same width for all lists, refused under 200; a list is drawn
  at the board's same width, else the viewer's, else the viewer's own width
  for it, else the list's. WeKan's 38-fixed-list-width logged-in tests run on
  Weddy. Thanks to xet7.

- [List widths: automatic width, as WeKan's (#6409)](https://github.com/wekan/caddy-wekan-plugin/commit/57c05008104ed4e261a51e114fccaeecf0726ddc) -
  the board's, switched by who may write it, or in personal mode each
  viewer's own; while it is on the lists share the row with no width or
  resize handle of their own, and the Set width pop-over has the switch.
  Weddy's 26-auto-list-width spec runs it from the pop-over. Thanks to xet7.

- [Filter sidebar: the card text and label filters, as WeKan's](https://github.com/wekan/caddy-wekan-plugin/commit/2e3c56d1d65c7cc25be08802abf803d9cf017236) -
  a card's title, description, comments and checklists, and the board's labels
  - any or all of them, no label, or a label excluded - on the board and its
  Calendar view, kept when the sidebar opens again; the sidebar hamburger is
  in the header bar and the sidebar opens below it. WeKan's
  issue-calendar-filter spec runs on Weddy. Thanks to xet7.

- [Calendar Mode, as WeKan's (#3194)](https://github.com/wekan/caddy-wekan-plugin/commit/4c2d31a7f87de36a37efe34060a7a090ec7ad9f1) -
  below Calendar in the Board View menu: each due card on its local day with
  its labels and whole title, a day's cards in the board's order, a month or a
  week. WeKan's calendar-mode spec runs on Weddy in its five languages.
  Thanks to xet7.

- [Multi Board Calendar, as WeKan's (#2469)](https://github.com/wekan/caddy-wekan-plugin/commit/fe68483a29bb0a4e232ed7cb47912602f09d31d6) -
  the cards of every board the user is a member of, each with its board's
  title, read-only, with the Filter; not archived, template or helper boards.
  Weddy's 27-multiboard-calendar spec opens it from the Board View menu.
  Thanks to xet7.

- [Date picker: today marked as WeKan's (#6751), and Today goes to today](https://github.com/wekan/caddy-wekan-plugin/commit/a4ed6936a777d738fbe2f750d7e7e66fbe277890) -
  a green fill, a ring and an underline on every board theme, and
  aria-current; WeKan's calendar-today-marker spec runs on Weddy. Thanks to
  xet7.

- [Date popup as WeKan's: its title bar moves it, its grip resizes it](https://github.com/wekan/caddy-wekan-plugin/commit/0c91de4566cc396f6fc064ccf6f323a6bd41681f) -
  by pointer or arrow keys, in either text direction, the month filling the
  popup; WeKan's date popup tests of 44-calendar-date-display run on Weddy.
  Thanks to xet7.

- [Calendar systems, as WeKan's (#4335)](https://github.com/wekan/caddy-wekan-plugin/commit/75470014c1bc3ce78b96e912ded89782b8b02519) -
  Member Settings / Date chooses the format, the first day of the week and
  the calendar - Jalali, Buddhist, Hebrew, the Hijri variants and the rest -
  and every date, the date picker and the board calendars are drawn in it;
  stored dates stay Gregorian. WeKan's 44-calendar-date-display spec runs on
  Weddy, all 19 tests. Thanks to xet7.

- [Board announcement, as WeKan's (#1566)](https://github.com/wekan/caddy-wekan-plugin/commit/83d85fa11c5504e6d08463b506bf1fea63e07bf5) -
  a board admin's plain-text banner above the board, shown to each member
  until they dismiss it and again after an edit. WeKan's board-announcement
  spec runs on Weddy in its five languages. Thanks to xet7.

- [The board exports keep each list's WIP limit](https://github.com/wekan/caddy-wekan-plugin/commit/14eb03d375fb302814d945b79904f85d565399c0) -
  a stored nested document is decoded as bson.D, so reading it as bson.M
  found nothing; every reader of stored documents now takes either, and a
  test fails on a new one that does not. Thanks to xet7.

- [A minicard's date opens the date picker](https://github.com/wekan/caddy-wekan-plugin/commit/3f837c79b39948c66163b1e426b9c3ef63b5c474) -
  as WeKan's minicard dates do: the picker is the board's, and a minicard's
  start, due or end date opens it for whoever may set the board's dates, a
  Worker seeing the plain badge. WeKan's 11-labels-duedates test of it runs
  on Weddy, as it does on WeLite's HTML5 view. Thanks to xet7.

- [Sort Cards, as WeKan's cardsSortPopup](https://github.com/wekan/caddy-wekan-plugin/commit/183d7b79e4489e9ae31a434c28f7f4928204d774) -
  due date, title, newest or oldest first, votes and the board's label order,
  kept in the board's URL beside the filter, with Sort is on and its reset; a
  display order only, no card's sort changed. WeKan's Sort Cards test now runs
  the popup instead of passing without it, on Weddy and WeLite's HTML5 view.
  Thanks to xet7.

- [The header's icon collapse and mobile/desktop toggle](https://github.com/wekan/caddy-wekan-plugin/commit/4142bd819ca144215410528c1717a75d9dd92c38) -
  as WeKan's header: Home, the toggle that hides the header's icons for the
  session, and the board's title, then the mobile/desktop toggle, kept in
  the browser and the user's profile.mobileMode. WeKan's header collapse test
  runs on Weddy and WeLite's HTML5 view. Thanks to xet7.

- [Glyphs for the header's, Filter's and Sort Cards' icons](https://github.com/wekan/caddy-wekan-plugin/commit/1f70f7ba2dc8270cf2d63ba8b801e439ac1df2ff) -
  they had none in wekan.css and were drawn with no size, which WeKan's
  viewport-matrix board header test found. Thanks to xet7.

- [One shared list header row (#6902)](https://github.com/wekan/caddy-wekan-plugin/commit/9f34c548f146fdbff6e0371b58994d9d18a0a362) -
  every swimlane shows every list of the board, each with its own swimlane's
  cards, under the first swimlane's headers, and the swimlanes scroll
  sideways together. Thanks to mimZD and xet7.

- [Turn off all webhooks, as WeKan's Admin Panel switch](https://github.com/wekan/caddy-wekan-plugin/commit/7e9f13b462ecde5511bf13a4dca1aeddf9aee7d9) -
  while it is on nothing is queued or sent, a waiting job is kept for later,
  and no webhook is added or changed through REST or Meteor, each such
  attempt recorded in Problems; a delete still works. Thanks to xet7.

- [Edit Profile saves a user's own new username when Username change is allowed](https://github.com/wekan/caddy-wekan-plugin/commit/5959420b6021ced6099eb79cde4169b94a652eca) -
  as WeKan's setUsername: a site admin renames anybody, a user their own
  only while Admin Panel allows it; a taken or empty name is refused. Thanks
  to xet7.

- [WeKan's 14 new board views and Card Settings rows, and their translations](https://github.com/wekan/caddy-wekan-plugin/commit/5a5f8522c1125bf31e75bba95231850b66d2ac47) -
  in Board Settings, from WeKan's own tables; the view menu still offers only
  the views Weddy draws. Thanks to xet7.

**FerretDB** - the database Weddy runs, as WeKan's queries and specs need it.

- [The positional `$` update operator](https://github.com/wekan/FerretDB/commit/feb557e54bb0b95b5647875ac940225f77cbfc87) -
  `members.$.isAdmin` with a filter on `members.userId` updates the member the
  query matched, as in MongoDB, where FerretDB answered "Cannot create field
  '$'". Thanks to xet7.

**Release** - what a release says it is made of.

- [NetBSD/amd64 builds: go-systemd v22.6.0 for NetBSD, without the function x/sys cannot build there](https://github.com/wekan/weddy/commit/486ba1828013577ff0609b5ef7d31cfea8fff5d3); 19 of 20 platforms build. Thanks to xet7.
- [Local builds build xcaddy for this computer, so Windows, macOS and the BSDs build too](https://github.com/wekan/weddy/commit/6a08aa37ae585b7aff817b4ff4f12b596c2211f7). Thanks to xet7.
- [The release notes list caddy-ferretdb-plugin and wekan/FerretDB with their commits](https://github.com/wekan/weddy/commit/97cb0638e351f02dc87ea1a0cb830afe1b0f5eec). Thanks to xet7.

**Many domains** - the Cloud Panel, in Weddy.

- [Change history: WeKan's row integrity hash](https://github.com/wekan/caddy-wekan-plugin/commit/cc61229faee776eab7e5bc02f4ccd9bee9a7ad2e),
  [its writer gate and both chains](https://github.com/wekan/caddy-wekan-plugin/commit/cd6543cd0daba0c5e0c69ab1ebd52a2fa83c96f0),
  [a card's field edits recorded and undone](https://github.com/wekan/caddy-wekan-plugin/commit/040110d7f66027f1a8716ec75daffe11bdba1777),
  [a card's move as one position row](https://github.com/wekan/caddy-wekan-plugin/commit/3f09d41f3eb520a2c24c2b88ad2b1214c7aa8fdf),
  [lists', swimlanes', checklists', items' and comments' edits](https://github.com/wekan/caddy-wekan-plugin/commit/0c327d2eaad8ab49d23c548082f37e8b48fc5d1c),
  [changeHistory.page](https://github.com/wekan/caddy-wekan-plugin/commit/c40231931dfabc804f13e7bae0368d68d14d7c66),
  [changeHistory.restore and the row access check](https://github.com/wekan/caddy-wekan-plugin/commit/fd1f936122bfab0d195dd5a828800721442df37b),
  [the History page and Ctrl+Z / Ctrl+Shift+Z](https://github.com/wekan/caddy-wekan-plugin/commit/867ca54b6a44b8f29493160ac110ab382c445f2c),
  [Member Settings' History](https://github.com/wekan/caddy-wekan-plugin/commit/9f0d9fba4654a3bc3f76bfb4de8ed9a787db7c86),
  [attachments' upload, delete and restore](https://github.com/wekan/caddy-wekan-plugin/commit/73fbe71c65590d4199d992f8ef27b76692a311a4),
  [rules' history, and open boards redrawn after a REST rule write](https://github.com/wekan/caddy-wekan-plugin/commit/6d3af47067e28b5e47882b01dfdccb2b030bb18f),
  and [a list's soft delete with undo and redo](https://github.com/wekan/caddy-wekan-plugin/commit/3ca9b1d0bc23de8b9d1bffd5503150090c8c2f82) -
  rows Weddy writes pass WeKan's own audit, WeKan and Weddy writing one board
  never fork its chain, and undo restores a deleted list with only the cards
  deleted with it (#1023). The board no longer shows what is soft-deleted.
  Thanks to xet7.
- [moveBoardObjects: WeKan's Move of a mixed selection, within and across boards](https://github.com/wekan/caddy-wekan-plugin/commit/bbbb9476ef1b49b4049d42256e60f9a013edc7c7) -
  swimlanes, lists, cards, checklists and items at once, everything checked
  before anything is written, before or after an anchor. Thanks to xet7.
- [Board members: WeKan's inviteUserToBoard and searchUsers, the invitee's bell, and the same-Organization/Team restriction](https://github.com/wekan/caddy-wekan-plugin/commit/cfcba67585ff5ad4ea1f5f1828ea668f9a5a6399) -
  by username or e-mail in any letter case, a new address as a new account,
  an existing invitee told in the bell (#3136); and Admin Panel's "board members
  only from the same Organization / Team", which Weddy ignored, now holds for
  the method, the Members widget and the search (#6116). Thanks to xet7.
- [WeKan's password policy settings, with WeKan's report-only default](https://github.com/wekan/caddy-wekan-plugin/commit/9b98046e3a4cfc534077648daf9e844c181c9969) -
  PASSWORD_MIN_LENGTH, PASSWORD_MIN_LENGTH_ENFORCE and PASSWORD_CHECK_PWNED,
  overridden in Admin Panel's login settings. Weddy's default changes: a
  password under 8 characters is accepted unless the minimum is enforced, as in
  WeKan. Thanks to xet7.
- [Admin Panel / Problems / Password length](https://github.com/wekan/caddy-wekan-plugin/commit/512955000845c8b51a713aff943d4276d0d80241) -
  the minimum and enforcing it, over the environment, and the accounts that
  sign in with a shorter password, by WeKan's filters. Thanks to xet7.
- [PASSWORD_CHECK_PWNED refuses a breached password, and a refusal says its minimum](https://github.com/wekan/caddy-wekan-plugin/commit/f44e312a52ab32d0c9afecfa0a7ebf68d372c256) -
  only five hex digits of the password's SHA-1 leave Weddy; and a refused
  password's text was its untranslated key. Thanks to xet7.
- [Password policy, the rest: short sign-ins listed for Admin Panel, and the change required while enforced](https://github.com/wekan/caddy-wekan-plugin/commit/af549acf643a90ce6944b172ee2055059bdcb315) -
  as WeKan, changing one's own password now signs every session out, this one
  too, and a reset no longer signs in. Thanks to xet7.
- [WIP limits, and the Archive's Restore into a list full at a hard limit](https://github.com/wekan/caddy-wekan-plugin/commit/ffbed2c3623264d47730664822fbb9138c69a848) -
  WeKan's applyWipLimit, enableWipLimit and enableSoftLimit; a card whose list
  is full goes to a list with room the Archive offers, and Restore all says how
  many it left out (#6772). Thanks to xet7.
- [Many WeKan domains from one Weddy, with the Cloud Panel](https://github.com/wekan/weddy/commit/ab862c2e81d0caa20f453ebe7f54d462b3a2c076). Thanks to xet7.

and fixes the following bugs:

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/ab66a1024ccf97b3b7aa5984e1828399609bc249">WeKan in Weddy: Back from mobile Search returns directly to the board</a>. Thanks to xet7.</summary>

Open Search from the board header to find and open cards by their rendered
titles. Back closes Search and returns focus to the board header. WeKan's
mobile Search regression test is now listed for both Weddy and WeLite.

</details>

<details>
<summary><a href="https://github.com/wekan/caddy-wekan-plugin/commit/74fcd9c1e734dcfad49f882a71f2b4ccaa070217">WeKan in Weddy: hide Bots when all webhooks are turned off</a>. Thanks to xet7.</summary>

The Rules menu hides Bots while the site-wide switch is on. A direct link to
Bots opens the Rules list. The Go HTTP test checks both switch states.
[Board and Admin notification settings also hide webhook delivery controls](https://github.com/wekan/caddy-wekan-plugin/commit/d5c23a0508922ee723df980f4df30a4e6bf15226),
including individual board webhook forms. Email and tray settings stay available.

</details>

- [A custom field's editor opened before the last save is drawn keeps what was done in it](https://github.com/wekan/caddy-wekan-plugin/commit/0329bb4640f72c8e6b3506c3618736860ad69038) -
  03-cards-operations' checkbox custom field test failed every time; it passes
  four runs in four, and every listed test now passes. Thanks to xet7.

- [Card details: a form opened while a redraw is on its way is opened again, with what was typed](https://github.com/wekan/caddy-wekan-plugin/commit/95c6fe052f8769cfb3be02a2e1139a2ebfcf59fc) -
  a new checklist's form was gone before it was sent. Thanks to xet7.
- [Card Settings: a redraw never makes a field's form again under the user's typing](https://github.com/wekan/caddy-wekan-plugin/commit/21ba9446a2029e47fab1082116cf9bef85b22fbb) -
  a new field was sent without the name being typed. Thanks to xet7.
- [Card details: a field's editor opened while an earlier save is on its way stays open](https://github.com/wekan/caddy-wekan-plugin/commit/14ca658fa3e08b17bb8e34a4268b935fb8400d62) -
  the board drawn from the earlier save took it away. Thanks to xet7.
- [Live updates: one connection per page and board, kept across redraws](https://github.com/wekan/caddy-wekan-plugin/commit/39730f0a2c3354fe8a9819d04e5f2e5df0604978) -
  a change announced while the board was being drawn again was lost; and
  Card Settings' one-line checkbox goes by what it shows. Thanks to xet7.
- [Live updates: an open card composer waits for the redraw, and the board's custom fields are followed](https://github.com/wekan/caddy-wekan-plugin/commit/d25d8fd711d0c7b6f46102b13c8a6d174d68e7bb) -
  an outside change took the open composer away, and a field added to the
  board never reached a page that had drawn Card Settings. Thanks to xet7.
- [Live updates: a change a page makes to its own user is not announced back to it](https://github.com/wekan/caddy-wekan-plugin/commit/72f1a3faafcdbb4e464bd21a16d3eb911efcb2c8) -
  Member Settings' own toggle redrew the board a moment later and wiped the
  card composer just opened. Thanks to xet7.
- [Live updates: one baseline per page, so a page drawn after a change is not told of it again](https://github.com/wekan/caddy-wekan-plugin/commit/8603964f696f4fb4a6839632466384165d542723) -
  a page reloaded right after a change was told of it once more, and the
  redraw wiped an open card composer or landed mid-drag. Thanks to xet7.
- [Exported dates as WeKan writes them, a card's odd field never hides the card, and no title twice](https://github.com/wekan/caddy-wekan-plugin/commit/9abbe3bf1592f1d012d4509af832b4560061bf97) -
  exports and the Scrum transfer wrote "...53.67Z" where WeKan writes
  "...53.670Z"; a date stored as text made a card unreadable; a section's
  heading repeated its fields' own title and pushed the card down. Thanks to
  xet7.
- [A live update keeps an opened part of the card details open](https://github.com/wekan/caddy-wekan-plugin/commit/f4c5317afec26b741407eda7f4e652055233a77d) -
  the Scrum fields' editor closed whenever somebody else's change re-rendered
  the board. Thanks to xet7.
- [A large Scrum close's test times out on standing still, not on the whole](https://github.com/wekan/caddy-wekan-plugin/commit/f48f8451dc24f269a3ed7e793a3c0425ef02b2b3) -
  under the plugin's parallel tests the undo's batch job was cut off while
  still advancing. Thanks to xet7.
- [A member who leaves a board leaves its cards as in WeKan, and it is in the change history](https://github.com/wekan/caddy-wekan-plugin/commit/b98cf24c18b23ea3f297e09c939f1a5495439445) -
  an admin's removal and quitBoard both take the person off the cards'
  members, requesters, assigners and watchers (assignees stay, as WeKan's), the
  lists' and the board's watchers and a private board's star, the entry
  inactive, no admin and without grantedBy; each card's change is a History row
  by whoever did it. Removal pulled members and assignees unrecorded, and
  quitBoard left every card as it was. Thanks to xet7.
- [A deleted custom field's values leave every board's cards, and it is in the change history](https://github.com/wekan/caddy-wekan-plugin/commit/66e93c2cfda7796b57d7b8cb01b3aa83d114597e) -
  as WeKan's CustomFields.before.remove, from every board in the field's
  boardIds, each card a History row by the deleter; the REST delete pulled them
  from the path's board alone, unrecorded. The guard of unrecorded writes now
  sees bulk deletes too, which leaves only the writes WeKan does not record
  either. Thanks to xet7.
- [WeKan's indexes on a database Weddy alone runs](https://github.com/wekan/caddy-wekan-plugin/commit/1b3127e93a42456d9fc0dd0e006b5d68d2d8c547) -
  `cmd/sync-indexes` copies WeKan's 186 `ensureIndex` calls, with their sparse,
  unique and TTL options, and Weddy creates them before its first request, so
  the LDAP id, cards' assignees and members, and History by entity and hash
  (wekan/wekan#6892) are indexed without a WeKan ever starting there. Thanks to
  Raymond-Voogt and xet7.
- [A language set from the page changes the page at once, as in WeKan](https://github.com/wekan/caddy-wekan-plugin/commit/53471ff4ac819a607a268d0811ca7128667a86b4) - it stayed in the old language until the next load. Thanks to xet7.
- [The seven WeKan languages whose file is not named by their tag are offered](https://github.com/wekan/caddy-wekan-plugin/commit/49e46755bca8661bba3954f12144144851fd3514) - be-BE, ca-ES, ca-valencia, de-DE, ja-Hira, or-IN and zh-SG were left out by the translation copy; 244 languages now. Thanks to xet7.
- [A board member keeps every field WeKan wrote, grantedBy included](https://github.com/wekan/caddy-wekan-plugin/commit/263c070092d6ad83fda6cca4f69631cf90fd46f7) - Weddy's rewrites of a board's members dropped the orgs and teams a membership came through (\#4178), so leaving the group no longer took the board away. Thanks to xet7.
- [FerretDB: a negation over an array of documents holds only for every element](https://github.com/wekan/FerretDB/commit/9e211ce9468cf229ecaf2b7489d3178504fcb409) - `$ne`, `$nin` and `$not` on a path such as `teams.teamId` matched when any element differed, so an add-once update pushed duplicates. Thanks to xet7.
- [A local rebuild of the same Weddy commit replaces its .xz instead of failing](https://github.com/wekan/weddy/commit/b6fff13a19ecbd9c659dce3422edf94432c373de). Thanks to xet7.
- [Meteor's /integrations/update and /customFields/update, under WeKan's allow rules](https://github.com/wekan/caddy-wekan-plugin/commit/d9003aafa53cfb5a4dce4ead51746f4d67e942de) -
  a board admin edits their board's webhook and a writer a custom field's
  definition, as WeKan's pages do; a move to another board stays RepointBleed.
  Thanks to xet7.
- [Problems -> Recovery: a row being delivered turns back by itself when its lease is released](https://github.com/wekan/caddy-wekan-plugin/commit/c1849fdf3511857b1217e1f5b11a1983f8f375df) -
  the report was asked once, so a row loaded while automatic recovery held its
  lease kept its buttons disabled until a reload; it now asks again while a row
  is processing, as WeKan's reactive report updates. Thanks to xet7.
- [Problems -> Recovery: an administrator's retry, pause and cancel wait a moment for automatic recovery's lease](https://github.com/wekan/caddy-wekan-plugin/commit/b3be01d165428d77775d188d8d6a0186d459e18c) -
  a click in that moment, and a stale request, were answered "busy" at once.
  Thanks to xet7.
- [A logged-out method call gets the error WeKan's method throws](https://github.com/wekan/caddy-wekan-plugin/commit/a4adb0bfabdf1b4b4fcd6eafa9158fa776056299) -
  error-notAuthorized for importBoard and importScoped, not-logged-in for the
  collapse and the star, so WeKan's ImportBleed spec passes against Weddy.
  Thanks to xet7.
- [The WeKan and FerretDB plugins follow the dependencies wekan/FerretDB updated](https://github.com/wekan/caddy-wekan-plugin/commit/7bb0566ca653a24961f5a4987fb1ed8e952e4b1d) - SAP/go-hdb v1.21.0,
  golang.org/x/sys v0.50.0 and modernc.org/libc v1.80.1, for which go vet and go
  test asked for go mod tidy; [the same in caddy-ferretdb-plugin](https://github.com/wekan/caddy-ferretdb-plugin/commit/5fb52acc85e2ecb4929c17476241f95ddd41419a). Thanks to xet7.

and fixes the following SECURITY ISSUES found by GitHub CodeQL code scanning:

- [Gitea in Weddy: the container tag list's allocation from ?n=, 32-bit wraps, and credentials in the access log](https://github.com/wekan/caddy-gitea-plugin/commit/1cf3aca662f297881b2c47486c1ed80bb5c432f2) - as caddy-gitea-plugin's dist/gitea/security-hardening.patch; the other alerts in Gitea's code are reviewed in its [Hall of Fame](https://github.com/wekan/caddy-gitea-plugin/wiki/Hall-of-Fame). Thanks to GitHub CodeQL and xet7.
- [WeKan in Weddy: request values only through $eq, bounded argon2, Secure cookies](https://github.com/wekan/caddy-wekan-plugin/commit/1a1c8fb30f7e22e8fb4274c772b6556bbaf7478a) - see caddy-wekan-plugin's [Hall of Fame](https://github.com/wekan/caddy-wekan-plugin/wiki/Hall-of-Fame). Thanks to GitHub CodeQL and xet7.
- [Weddy's own scripts: a linear pattern in sync-from-wekan.py](https://github.com/wekan/weddy/commit/90f1439a41c532f0df37b92a46a25ca39958076e), and [Meteor's pre-hash in the test helper with Web Crypto, as WeKan's #599](https://github.com/wekan/weddy/commit/9b0bd53fbfd486ad8380dfb0f6b88e915187158c) - see Weddy's [Hall of Fame](https://github.com/wekan/weddy/wiki/Hall-of-Fame). Thanks to GitHub CodeQL and xet7.

and fixes the following SECURITY ISSUES found by Dependabot:

- [No go-jose v3 in any plugin: go.step.sm/crypto v0.92.0 and smallstep/certificates at Caddy master's commit](https://github.com/wekan/caddy-wekan-plugin/commit/1a1c8fb30f7e22e8fb4274c772b6556bbaf7478a) - go-jose v3 <= 3.0.5 ([GHSA-mgcc-cww5-fp2q](https://github.com/advisories/GHSA-mgcc-cww5-fp2q), [GHSA-4w3g-jfj2-cw2q](https://github.com/advisories/GHSA-4w3g-jfj2-cw2q), [GHSA-vvm8-gf78-28g4](https://github.com/advisories/GHSA-vvm8-gf78-28g4)) has no patched release; also in [caddy-ferretdb-plugin](https://github.com/wekan/caddy-ferretdb-plugin/commit/926d05287ddb43c3dec197f1d979215f456a006c), [caddy-gitea-plugin](https://github.com/wekan/caddy-gitea-plugin/commit/7701fabcfaf1d1962d70d57652958ca1b76667cb) and [caddy-rclone-plugin](https://github.com/wekan/caddy-rclone-plugin/commit/7e06669906020a1ef0a96d7f41c9578790e1fd95). Thanks to Dependabot.
- [The test harness's minimatch is 11.0.7](https://github.com/wekan/weddy/commit/cb5e6cad67d3d2b0db5fb3ceed352b7ddc1a43ab) - Dependabot alert #1: minimatch >= 7.0.0, < 11.0.1 lets a pattern's "**/../" multiply its glob parts and then compares them pairwise; archiver's readdir-glob asks for ^10, so tests/wekan/package.json overrides it to ^11.0.1, as WeKan does, and tests/dependencySecurity.test.py pins the lockfiles and runs an amplifying pattern - about 9 s on 10.2.6, milliseconds on 11.0.7. Thanks to Dependabot.
- [The minimatch check passes when 11.0.7 refuses the amplifying pattern at once](https://github.com/wekan/weddy/commit/ddc27a6df37c26798720fa95371eae157c638fec) -
  it read only a number from node, so the RangeError counted as a failure;
  compiling and refusing quickly are both the fix, and 10.2.4 still takes about
  9 s. Thanks to xet7.

Thanks to above GitHub users for their contributions and translators for their translations.
