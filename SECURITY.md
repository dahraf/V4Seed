# Security

Never post a recovery phrase, private key or screenshot of a real result in an issue.

Report a vulnerability through GitHub's private vulnerability reporting (Security tab), if the repository owner has turned it on. Describe the steps using only the public sample phrase.

Nobody from this project will contact you to offer recovery help.

## Checks of version 0.7 (24 December 2026)

The maker ran these checks with an AI assistant that also wrote the code. They are **not** an independent audit and do not prove that the tool is free of mistakes.

| Check | Result |
| --- | --- |
| Semgrep 1.190, public JavaScript, HTML, secrets and workflow rules on `src/`, `build.js` and `.github/` | 21 notes, all read by hand, no real problem |
| ESLint with the security and no-unsanitized plugins | No `eval`, `innerHTML` or similar. 62 generic notes: 55 on table lookups, 7 on regular expressions |
| CodeQL, security-extended rules, on the source and the built page | 2 notes in helper code: the choice of words asked in the paper-copy quiz, and the path check. Neither touched phrases or keys. Both were rewritten |
| OpenSSF Scorecard 5, the 8 checks that run on a local copy | 8.3 out of 10. It takes points off for no continuous fuzzing and a short security policy |
| gitleaks on the whole history | 1 note: the word list of a public BIP39 test vector |
| zizmor on the GitHub workflows | No finding |
| npm audit for the bundled library versions | No known vulnerability |
| Google CSP Evaluator on all pages | No finding |
| Penetration test in Chromium: 16 ways to send data out, an injected script, an injected event handler and `eval`, on each of the three pages | Everything blocked, no request got out, nothing stored |
| About 38,000 random and hostile inputs to 15 functions that read or make text | No crash, no hang (slowest answer 33 ms), and no wrong letter accepted in the tested Bitcoin addresses |
| 540 addresses and keys compared with ethers and bitcoinjs | No difference |
| 20,000 new phrases, word frequency | No suspicious pattern |

CodeQL also runs on every pull request, and weekly.

Not covered: real phones, Safari, Firefox, side channels, a review by a cryptographer, and a full real BEP2 recovery. The limits in the README still apply. In particular, a content policy cannot stop a hacked website from serving another page, which is why the checked file is the safer way.
