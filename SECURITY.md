# Security Policy

The Datamine Network dashboard asks users to sign blockchain transactions. A security problem
in the dashboard can cause a loss of funds. We examine each report.

## Report a vulnerability

Do not open a public issue for a security problem.

Use GitHub private vulnerability reporting: open the **Security** tab of this repository, then
select **Report a vulnerability**. Include:

- A description of the problem and its effect.
- The steps to reproduce it.
- The browser, the wallet and the network that you used.

## Scope

- The source code in this repository.
- The deployed dashboard: https://datamine-crypto.github.io/dashboard/
- The build and deploy procedure (`.github/workflows/`).

The smart contracts cannot be changed. Their audit reports are in the Datamine white paper
repository: https://github.com/Datamine-Crypto/white-paper/tree/master/audits

## How the dashboard is protected

| Area               | Protection                                                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page content       | Content Security Policy written into `index.html` by the build (`src/security/`)                                                                                           |
| Clickjacking       | The dashboard does not load its interface inside a frame of another page (`frameGuard.ts`)                                                                                 |
| Outgoing data      | `connect-src 'self'`: page scripts cannot send `fetch`, XHR, WebSocket or beacon requests to a different host. This does not stop a navigation of the page to another site |
| Transactions       | Each transaction is simulated first, and the wallet network is compared with the ecosystem network                                                                         |
| Addresses          | Typed, URL and stored addresses must be valid. A mixed case address must have a correct checksum                                                                           |
| Contract addresses | Fixed in `src/app/configs/`. No address comes from a server                                                                                                                |
| npm packages       | No install scripts, 7 days minimum release age, no git sources, locked versions (`.yarnrc.yml`)                                                                            |
| Deploy             | Actions pinned to commit SHAs, also the inner action of the upload step. The job that runs package code has no permission to publish                                       |

## For users

- Use only the address above. Make a bookmark of it.
- Read each transaction in your wallet before you approve it. The dashboard sends transactions
  only to the Datamine smart contracts in `src/app/configs/`.
- The dashboard never asks for your seed phrase or private key.
