# CONTINENTAL multiple clubs — separate 99 USDT fee per new club

Supersedes multi-club-release version 1 (do not install v1). The existing first-club application and historical billing are not changed. Additional clubs have separate applications, separate independently verified setup orders (99 USDT nominal), and independent moderation. The existing shared payment-order table gives a unique amount per invoice and a unique transaction hash across original and new orders. A sub-cent (<0.01 USDT) invoice suffix is needed to identify exact transfers; network fees are separate. The existing payment verification uses a confirmed TRON USDT receipt and checks contract, recipient, amount, time and hash. No real payments in tests.

- Pay only through the standalone web version using the same Telegram identity, not a crypto checkout within Telegram Mini App.
- No new author subscription period is granted by a setup payment; existing renewal logic is unchanged. This release implements the per-club creation charge, not a separate recurring subscription billing system.
- Admin approval cannot activate unpaid extra clubs. Applicant may edit a returned application without another payment. The first club and all content/memberships remain untouched.
- Installer requires current STAFF 5 source anchors, verified TRC20 checkout and the existing payments module. It backs up files and SQLite, performs tests against the installed payment module, checks startup and unauthenticated denial, and rolls back code on failure. An incompatible source aborts without overwriting.
- Tests: run test.mjs with the existing payments.mjs in the same directory; api-test.mjs requires a test copy of the patched backend and its modules. No real on-chain or live authenticated end-to-end test performed.
