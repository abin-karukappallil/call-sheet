# Call Sheet

Call Sheet is a small film production tool built for a Product Engineering Internship assessment. Enter the details for one shoot, schedule scenes, and set individual cast call times. The live preview puts shooting times and cast arrivals in chronological order.

- Add, edit, and remove scenes and cast members. Scene numbers can be alphanumeric, such as `2A` and `3B`.
- Create separate sheets for each shoot day, switch between previous sheets, and delete them with confirmation.
- Resume your sheets in the same browser using LocalStorage. Existing single drafts are migrated automatically.
- Paste scene notes into the optional AI helper. Review, correct, or remove the extracted entries before importing them.
- Share a read-only snapshot via a link, or use **Print** to print the sheet or save it as a PDF.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS, LocalStorage, tRPC, TanStack React Query, the Groq provider through the AI SDK, and Vitest. The editor, shared view, and print layout run in the browser. Scene extraction runs on the server through the public `scenes.extract` tRPC mutation at `/api/trpc`. No authentication is required.

## Run locally

Use Node.js 22.13 or later and Bun for the committed lockfile.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Enable AI import

Copy `.env.example` to `.env.local` and set `GROQ_API_KEY`. AI import uses `openai/gpt-oss-120b` through Groq, configured in `lib/ai.ts`. Restart the development server after editing the environment file. Keep the key server-side and out of Git.

```sh
cp .env.example .env.local
```

Try this in **Import scenes with AI**.

```text
Scene 1 - Hero enters the office at 8 AM
Scene 2A - Restaurant conversation at 10:30 AM
Scene 5 - Outdoor action sequence at 2 PM
```

The helper sends only the pasted notes to Groq. It reads the returned scene JSON, checks field formats, and leaves missing fields blank for manual review. The editor, share links, and print layout work with or without an AI key. For a publicly accessible deployment with AI enabled, use a dedicated API key and manage its usage limits with your provider.

## Share and print

Complete the shoot date, location, and general call time, then choose **Share link**. A link carries the sheet in its URL fragment, which browsers read locally. Anyone with the link can view the snapshot. Edits made later require a new link. Share links work across devices when created from a public deployment. Use a PDF for sheets that exceed the link size limit.

Choose **Print** in the editor or on a shared sheet. In the browser dialog, select a printer or **Save as PDF**.

## Manage shoot days

Use **New call sheet** to start a blank sheet without replacing your current one. The button becomes available once the open sheet has both a shoot date and a general call time, or at least one scene or cast entry. If another unfinished sheet has neither a complete date and call time nor any entries, it opens instead of creating another, preserving any shoot details already entered. Choose a sheet from **Open a saved sheet** to view or edit an earlier day. Each sheet is identified by its shoot date and location, and changes save automatically.

**Delete sheet** asks for confirmation and removes only that sheet; existing snapshot links continue to work.

Sheets are stored under `call-sheet:library:v1` in the current browser. On first use, the previous `call-sheet:draft:v1` draft moves into the collection after a successful save. Sheets are local to the device and browser profile; clearing site data removes them.

## Checks

```sh
bun run lint
bun run test
bun run build
```

The Vitest suite exercises chronological ordering, input and draft validation, snapshot encoding and decoding, parsing of AI scene JSON, and tRPC request validation and error handling. It runs without network access or credentials.

## Deploy to Vercel

1. Push the project to a public GitHub repository. Include `.env.example` and `bun.lock`. Keep `.env.local` on your machine.
2. Import the repository into [Vercel](https://vercel.com/new) and use the Next.js framework preset.
3. To enable AI on Vercel, add `GROQ_API_KEY` under **Settings → Environment Variables** for the environments that need it.
4. Deploy and create share links from the public production URL.

See [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) and [Groq API keys](https://console.groq.com/keys).

## Project structure

- `app/` contains the editor and share routes, global styles, and the tRPC route handler.
- `components/` contains the editor, scene review, and reusable call sheet preview.
- `lib/` contains the data types, validators, sorting, snapshot serialization, and AI response validation.
- `trpc/` contains the public procedure setup, app router, and React Query provider, adapted from [ProStack](https://github.com/abin-karukappallil/ProStack) with only the pieces used here.
- `tests/` contains the Vitest suites.
