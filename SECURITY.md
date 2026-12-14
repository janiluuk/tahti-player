# Security policy

## Reporting a vulnerability

Please do not open a public issue, pull request or discussion for a security problem.

Report it privately through GitHub (Security → Report a vulnerability on this repository), or email **tech@tahti.live** with "Security" in the subject. Include:

- what is affected (beta.tahti.live, the desktop app, a package in this repository, or the API in `janiluuk/tahti-org`),
- steps to reproduce, or a proof of concept,
- what an attacker could do with it.

We answer within 5 working days, keep you told while we fix it, and credit you in the release notes unless you ask us not to.

## Scope

This repository holds the Tahti web app (`packages/tahti-web`), the desktop player and the shared UI packages. Server-side issues (accounts, uploads, payments, streaming) live in the API repository and are reported the same way.

Please test only against your own account, and do not access other people's data, degrade the service, or run automated scanners against tahti.live.
