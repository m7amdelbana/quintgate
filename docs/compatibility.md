# Compatibility

Quintgate is a standard [Agent Skill](https://agentskills.io/specification): a `skills/quintgate/`
folder with a `SKILL.md`. Any agent that can read files and run shell commands can use it, with **git**
and **Node.js 18+** on the machine. The fastest install for any tool is:

```bash
npx skills add m7amdelbana/quintgate        # this project
npx skills add m7amdelbana/quintgate -g     # every project
```

## Where each tool looks for skills

Most tools read the shared folders `.agents/skills` (project) and `~/.agents/skills` (user), and many
also read Claude Code's `.claude/skills`. `./install.sh` writes both.

| Tool | User folder | Project folder | Start it with | Reviewers as subagents |
|---|---|---|---|---|
| Claude Code | `~/.claude/skills` | `.claude/skills` | `/quintgate` | Yes, several in parallel |
| OpenAI Codex | `~/.agents/skills` | `.agents/skills` | `$quintgate` | Yes, when asked to use them |
| Gemini CLI | `~/.gemini/skills`, `~/.agents/skills` | `.gemini/skills`, `.agents/skills` | by description | Yes |
| Google Antigravity | `~/.gemini/config/skills` | `.agents/skills` | `/quintgate` | Yes |
| GitHub Copilot (VS Code, CLI, cloud agent) | `~/.copilot/skills`, `~/.agents/skills` | `.github/skills`, `.claude/skills`, `.agents/skills` | `/quintgate` | Yes (`/fleet` in the CLI) |
| Grok Build (formerly Cursor) | `~/.agents/skills`, `~/.cursor/skills` | `.agents/skills`, `.cursor/skills`, `.claude/skills` | `/quintgate` | Yes |
| Grok Build terminal | `~/.grok/skills`, `~/.agents/skills` | `.grok/skills` (also reads Claude Code skills) | `/quintgate` | Yes |
| OpenCode | `~/.config/opencode/skills`, `~/.claude/skills`, `~/.agents/skills` | `.opencode/skills`, `.claude/skills`, `.agents/skills` | by description | Yes |
| Cline | `~/.cline/skills` | `.cline/skills`, `.claude/skills` | `/quintgate` | Yes (CLI and desktop) |
| Kilo Code | `~/.kilo/skills`, `~/.agents/skills` | `.kilo/skills`, `.agents/skills` | `/` menu | Yes |
| Goose | `~/.agents/skills`, `~/.claude/skills` | `.agents/skills`, `.claude/skills` | by name | Yes |
| Factory Droid | `~/.factory/skills`, `~/.agents/skills` | `.factory/skills`, `.agents/skills` | `/quintgate` | Yes |
| Amp | `~/.agents/skills`, `~/.claude/skills` | `.agents/skills`, `.claude/skills` | by description | Built-in task agent |
| Zed | `~/.agents/skills` | `.agents/skills` | `/quintgate` | Yes |
| Devin Desktop (formerly Windsurf) | `~/.agents/skills` | `.agents/skills`, `.windsurf/skills` | `/quintgate` | Yes |

"By description" means the agent picks the skill when you ask it to build a feature; you can also
name it ("use quintgate to …").

## Plugin and extension installs

The repository is also a plugin for the tools that have plugin systems:

| Tool | Command | Manifest |
|---|---|---|
| Claude Code | `/plugin marketplace add m7amdelbana/quintgate`, then `/plugin install quintgate@quintgate` | `.claude-plugin/` |
| OpenAI Codex | `codex plugin marketplace add m7amdelbana/quintgate` | `.claude-plugin/marketplace.json` |
| Gemini CLI | `gemini extensions install https://github.com/m7amdelbana/quintgate` | `gemini-extension.json` |
| Antigravity CLI | `npx skills add m7amdelbana/quintgate` (Gemini CLI's successor for individual users) | `skills/quintgate/SKILL.md` |
| GitHub Copilot CLI | `copilot plugin install m7amdelbana/quintgate` | `plugin.json` |
| GitHub CLI | `gh skill install m7amdelbana/quintgate` | `skills/quintgate/SKILL.md` |

## Chat-only apps

Quintgate works on your repository: it creates a branch, commits, runs your checks and writes the
board. A chat app without file and shell access can't do that. Use a coding agent (any tool above).

## Subagents

Every review is meant to be independent of the builder. With subagents, the lead agent starts one
fresh subagent per review round (code; QA and screens; acceptance) and gives it only the output of
`qg prompt <task>`; rounds of different tasks run at the same time. `qg config pace thorough` gives
every reviewer their own subagent. Without subagents, the agent does the reviews itself, one at a
time, re-reading the persona file and the diff for each (see `playbook/reviews.md`).

---

Tools change fast. This page was checked in December 2026; corrections are welcome as issues or pull
requests.
