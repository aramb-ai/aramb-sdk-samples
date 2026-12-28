# Support desk

A small, complete web app on the aramb Node SDK ([`@aramb-ai/sdk`](https://www.npmjs.com/package/@aramb-ai/sdk)):
a support desk for small companies.

- People sign in with **the app's own login** (Google, plus an email-only dev login for local work).
- They pick the **Support** or **Billing** agent and chat, with replies **streamed** into the page.
- A **company admin** sees credits used per person and for the whole company in a chosen month, sees each person's
  conversations, and can remove a person.

It has no database of its own: people, companies, conversations and usage all come from aramb through the SDK.

## Quick start

You need Node 22 or later and an aramb account.

**1. Get the code.**

```sh
git clone https://github.com/aramb-ai/aramb-sdk-samples.git
cd aramb-sdk-samples/support-desk
npm ci
cp .env.example .env.local     # .env.local is ignored by git
```

**2. Create a builder key** in the aramb console.

1. Sign in at [console.aramb.ai](https://console.aramb.ai/login) and switch to the workspace the two agents should live
   in. A key belongs to the workspace it was made in and works only there.
2. Open **API keys** ([console.aramb.ai/app/keys](https://console.aramb.ai/app/keys)). Only admins of the workspace can
   manage keys; if you aren't one, ask an admin or the owner for a key.
3. Click **New key**, give it a name, click **Create**, and copy the key. It is shown only once; if you lose it, revoke it
   and create another.

**3. Fill in `.env.local`.** If you already have one from an earlier version, delete the empty `AUTH_TRUST_HOST=` line:
it breaks sign-in.

- `ARAMB_KEY`: the builder key. (The console suggests the name `ARAMB_API_KEY`; this app reads `ARAMB_KEY`.)
- `AUTH_SECRET`: a random string. This prints one:

  ```sh
  node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
  ```

- A way to sign in. For local work set `ALLOW_DEV_LOGIN=1`; for Google set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
- `ADMIN_EMAILS=ada@acme.test`, to try the company dashboard with the dev login.

**4. Create the agents and start the app.**

```sh
npm run setup                  # creates and publishes the two agents, writes their ids to .env.local
npm run dev                    # http://localhost:3000
```

**5. Try it.** Open http://localhost:3000, sign in as `ada@acme.test` and chat with an agent. **Company dashboard** on the
home page opens `/admin`. To see a second person there, sign in as `bob@acme.test` in another browser. Someone who isn't
in `ADMIN_EMAILS` sees the link too, but the page tells them it is for company admins.

## Configuration

| Variable | Meaning |
|---|---|
| `ARAMB_KEY` | Your builder key ([where to create one](#quick-start)). Read only on the server; never sent to the browser. |
| `ARAMB_BASE_URL` | The aramb gateway. Default `https://api.aramb.ai/gw`. |
| `AUTH_SECRET` | Secret that signs the login cookie (Auth.js). |
| `AUTH_TRUST_HOST` / `AUTH_URL` | Needed by Auth.js for `next start` outside Vercel: `AUTH_TRUST_HOST=true` behind a proxy you trust, or `AUTH_URL` set to the app's public URL. Not needed for `npm run dev`; don't leave `AUTH_TRUST_HOST` set to an empty value, which breaks sign-in. |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google sign-in. Leave empty to turn Google off. |
| `ALLOW_DEV_LOGIN` | `1` adds an email-only login with no password. |
| `ADMIN_EMAILS` | Comma-separated emails of company admins. |
| `SUPPORT_AGENT_ID`, `BILLING_AGENT_ID` | Written by `npm run setup`. |

**The dev login is for local work only.** `ALLOW_DEV_LOGIN=1` is accepted only when `NODE_ENV` is `development` or
`test`. With any other `NODE_ENV` (unset, `production`, `staging`, …) `next dev`, `next build` and `next start` refuse
to start and say why.

## How it maps onto aramb

| In the app | In aramb (SDK) |
|---|---|
| A signed-in person | One end-user. `subTenant` is `u_g_<Google account id>` or, for the dev login, `u_d_<first 32 hex chars of sha256(lowercased email)>`. Only `[a-z0-9_]`. |
| On every sign-in | `endUsers.upsert(subTenant, { displayName, groupId })` |
| A company (the email domain, e.g. `acme.test`) | A group whose `externalRef` (and name) is the domain (`groups.list` / `groups.create`). People on public mail domains (gmail.com, outlook.com, …) get no group and can't be admins. |
| A chat message | One short-lived `session({ agentId, subTenant, conversationId })` per request; `stream()` is relayed to the browser as Server-Sent Events. |
| Chat history on reload | `getConversationMessages(conversationId, { agentId, subTenant })` |
| Greeting and starter questions | `getAgent(agentId)` |
| Dashboard | `getUsage({ groupBy: 'endUser' \| 'group', groupId, since, until })` for the chosen month (credits). |
| A person's conversations | `listConversations({ subTenant })` (across both agents) |
| Remove a person | `endUsers.delete(subTenant)`; the page shows `deleting` until `deleted`. |
| Agents | `npm run setup` calls `createAgent({ ..., publish: true })`. |

The app's server holds the builder key and is the only thing that talks to aramb. The browser talks only to the
app's own routes under `app/api/`.

An admin is a person listed in `ADMIN_EMAILS` whose email is on a company domain. Their company is the group of
their domain. They see and remove only people in that group; any other person is a 404.

**Cost of the group lookup.** The SDK has no lookup of a group by name or `externalRef`, so every sign-in (and every
admin page) pages through `groups.list` to find the company. That is fine for a sample with a few companies; with
many, keep a domain → group id map in your own store or cache it.

Agent replies are markdown, rendered by `react-markdown` in `components/Message.tsx`. Raw HTML in a reply is shown as
text, a link with an unsafe target such as `javascript:` is shown as its text, and images are shown as their alt text.
Footnotes are not supported. A reply that is very long or very deeply nested (`lib/reply-limits.ts`), or that fails to
format, is shown as plain text.

Every SDK error is shown as a plain message with its request id (quote it when you ask for help). The full list is in
`lib/errors.ts`.

## Streaming and hosting

Each message is one Session that lives for one request, so the app runs the same on one server, several, or
serverless, with no in-memory state. Long replies need a host that allows streaming responses of a few minutes.
If the browser goes away mid-reply, the app closes the Session; the agent may still finish its turn, and the reply
then appears from history on reload.

## Scripts

| Script | Does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run setup` | Create and publish the agents (keeps existing ones), write their ids to `.env.local` |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint; also rejects deep SDK imports and hand-written calls to aramb URLs |
| `npm run typecheck` | TypeScript |
| `npm run scan:bundle` | After a build, fail if the client bundle mentions an API key or its variable |

## Layout

```
app/          pages and API routes (Next.js App Router)
components/   UI components (chat, message, remove button, error notice)
lib/          server logic: SDK client, sign-in, admin scope, usage, chat relay, error messages
scripts/      setup.ts
tests/        unit tests and the bundle scan
```
