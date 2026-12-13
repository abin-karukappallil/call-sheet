# Call Sheet

Call Sheet is a small film production tool built for a Product Engineering Internship assessment. Enter the details for one shoot, schedule scenes, and set individual cast call times. The live preview puts shooting times and cast arrivals in chronological order.

- Add, edit, and remove scenes and cast members. Scene numbers can be alphanumeric, such as `2A` and `3B`.
- Resume your draft in the same browser using LocalStorage.
- Paste scene notes into the optional AI helper. Review, correct, or remove the extracted entries before importing them.
- Share a read-only snapshot via a link, or use **Print** to print the sheet or save it as a PDF.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS, LocalStorage, the OpenAI Responses API, and Vitest. The editor, shared view, and print layout run in the browser. The scene extraction endpoint runs on the server.

## Run locally

Use Node.js 22.13 or later and Bun for the committed lockfile.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Enable AI import

Copy `.env.example` to `.env.local` and set `OPENAI_API_KEY`. The optional `OPENAI_MODEL` defaults to `gpt-4.1-mini`. Use a model that supports Structured Outputs if you change it, and restart the development server after editing the file. Keep the key server-side and out of Git.

```sh
cp .env.example .env.local
```

Try this in **Import scenes with AI**.

```text
Scene 1 - Hero enters the office at 8 AM
Scene 2A - Restaurant conversation at 10:30 AM
Scene 5 - Outdoor action sequence at 2 PM
```

The helper sends only the pasted notes to OpenAI. It checks extracted fields against the source text and leaves missing fields blank for manual review. The editor, share links, and print layout work with or without an AI key. For a publicly accessible deployment with AI enabled, use a dedicated API key and manage its usage limits with your provider.

## Share and print

Complete the shoot date, location, and general call time, then choose **Share link**. A link carries the sheet in its URL fragment, which browsers read locally. Anyone with the link can view the snapshot. Edits made later require a new link. Share links work across devices when created from a public deployment. Use a PDF for sheets that exceed the link size limit.

Choose **Print** in the editor or on a shared sheet. In the browser dialog, select a printer or **Save as PDF**.

## Checks

```sh
bun run lint
bun run test
bun run build
```

The Vitest suite exercises chronological ordering, input and draft validation, snapshot encoding and decoding, and validation of AI-generated results. It runs without network access or credentials.

## Deploy to Vercel

1. Push the project to a public GitHub repository. Include `.env.example` and `bun.lock`. Keep `.env.local` on your machine.
2. Import the repository into [Vercel](https://vercel.com/new) and use the Next.js framework preset.
3. To enable AI on Vercel, add `OPENAI_API_KEY` and, optionally, `OPENAI_MODEL` under **Settings → Environment Variables** for the environments that need it.
4. Deploy and create share links from the public production URL.

See [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) and [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

## Project structure

- `app/` contains the editor and share routes, global styles, and the AI route handler.
- `components/` contains the editor, scene review, and reusable call sheet preview.
- `lib/` contains the data types, validators, sorting, snapshot serialization, and AI response validation.
- `tests/` contains the Vitest suites.
