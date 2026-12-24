# Contributing

Thank you for helping. Persian and English are both welcome.

**Never put a recovery phrase, private key, seed or your own address in an issue, a pull request, a test or a screenshot.** Use the public sample phrase of the tool (Practice with a sample).

## Reporting a problem

- A bug or an idea: open an [issue](https://github.com/dahraf/V4Seed/issues/new/choose).
- A security weakness: do not open an issue. Follow [SECURITY.md](SECURITY.md).

## Changing the code

1. Install [Bun](https://bun.sh) 1.4.5. There is nothing else to install; the libraries are in `vendor/`.
2. Read [CLAUDE.md](CLAUDE.md). It holds the rules of the project, for people too. The most important ones:
   - `v4seed.html` has no network code, storage or remote files, and its Content Security Policy is not loosened.
   - No cryptography written by hand, and no changes to files in `vendor/`.
   - Every new network needs a published test vector, with its source.
   - Every text exists in Persian and English.
3. Run the tests and rebuild:

   ```sh
   bun test
   bun build.js
   ```

4. Commit `v4seed.html` and `SHA256SUMS` together with your change. The checks fail if they do not match the source.
5. Open the page on a phone-sized screen, in Persian and in English, before you send the pull request.
