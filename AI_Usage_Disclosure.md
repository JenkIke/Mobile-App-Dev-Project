# AI Usage Disclosure — TeeMetric

The team used AI during the course of this project. Its use was in accordance with the course's and instructor's policies on AI use, as well as SAIT's policies on AI usage.

AI was primarily used for **debugging, troubleshooting, code review, development support, and documentation**, as summarized below. Typical examples are given in each section.

| Area | Tool(s) | Model(s) |
|------|---------|----------|
| Debugging | Claude Code, Copilot | Opus 5.5, Sonnet 5.5 |
| Troubleshooting | Google Gemini (AI Overview), Claude, Copilot Chat | Opus 5.5, Sonnet 5.5, GPT 6.1 SOL |
| Code Review | Claude Code | Opus 5.5 |
| Development Support | Claude Desktop | Sonnet 5.4, Sonnet 5.5 |
| Documentation | Claude Code | Opus 5.5 |

## Debugging

**Claude Code (several models, including Opus 5.5 and Sonnet 5.5)** was used when there was an error in the code or dependencies of the project that could not be solved by one or more team members; however, no large solution was ever *intentionally* implemented by the AI itself.

> [NOTE]
> I must point out the key phrasing I am using here with "*intentionally*", as I cannot truthfully claim with 100% certainty that no form of autocomplete was ever used.

For example, a team member has a red underlined error in VS Code, and clicking on it reveals a syntax error that **Copilot** can quickly fill in. AI was used in cases like this, but not to fully outsource the project.

The goal was to use AI in a manner that would offload menial or trivial tasks whose results we could quickly confirm using our own experience or expertise, rather than to outsource the core ideas or structure, or to produce anything meaningful.

## Troubleshooting

If a team member became extremely stuck on a problem, several AI tools were used at some point. Firstly, **Google's Gemini auto-response (AI Overview)** was certainly used, as it is the top result for many searches about simple issues that programmers commonly forget. For example, searching `git command for switching to and creating a new branch at the same time?` would yield a Gemini response.

For more complex issues managed within VS Code, **Claude** and **Copilot Chat** were used to explain where the issues might be coming from, as well as to check system problems that would take longer for a human to check. For example:

> "I am receiving this error, and a Google search reveals it to be a Node module dependency issue. Check what dependency I am missing for the project to run."

## Code Review

**Claude Code (Opus 5.5)** was used during code reviews and PRs to review the code and highlight areas that might become problematic, without providing solutions to the issues. This was not used on every PR, but it was used in some cases to help understand large sections of code written by a different team member, so that all members could accurately understand them.

## Development Support

**Claude Desktop (Sonnet 5.4 and 5.5)** helped early in Phase 2 of the project to manage the Kanban GitHub project board and to create tickets/issues from notes and documents created by team members. These issues were always originally written by a team member and simply formatted into easily readable tickets on the board by the AI. They were always reviewed by a member of the team before being officially added to the board.

## Documentation

**Claude Code (Opus 5.5)** was used to expand written documents and PR descriptions into a more readable format, as well as to help ensure that documentation was thoroughly edited for grammatical errors and did not repeat or contradict itself. This was used on `ARCHITECTURE.md`, `README.md`, and `AI_Usage_Disclosure.md`. It was used through prompts such as:

> "Review this AI_usage_disclosure for grammar and spelling errors. Suggest points to expand upon that are not fully clear to a first time reader how the tools were used, but do not write it yourself."

Another example of this would be:

> "Fix any spelling and grammar errors in AI_Usage_disclosure, once that is done, suggest MD syntax to make it more readable."

## What AI was explicitly not used for

AI was specifically **not** used to generate:

- Ideas or core concepts
- Design or assets
- Large sections of app code (as opposed to small programmer errors fixed by AI)

No env keys or personal data were ever touched by AI.
