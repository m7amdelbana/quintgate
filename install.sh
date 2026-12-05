#!/bin/sh
# Install the Quintgate skill for your coding agents.
#
#   ./install.sh               for your user: ~/.claude/skills and ~/.agents/skills (most agents read one of them)
#   ./install.sh --project     for the current project: ./.agents/skills, plus a link in ./.claude/skills
#   ./install.sh --link        link to this checkout instead of copying (for working on the skill)
#   ./install.sh --uninstall   remove what this script installed
#
# Tools that keep skills elsewhere: run `npx skills add m7amdelbana/quintgate`, or see docs/compatibility.md.
set -eu

HERE=$(cd "$(dirname "$0")" && pwd)
SRC="$HERE/skills/quintgate"
MODE=copy
SCOPE=user
ACTION=install

for arg in "$@"; do
  case "$arg" in
    --project) SCOPE=project ;;
    --link) MODE=link ;;
    --uninstall) ACTION=uninstall ;;
    -h|--help) sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (try --help)" >&2; exit 2 ;;
  esac
done

[ -f "$SRC/SKILL.md" ] || { echo "Can't find $SRC/SKILL.md. Run this script from the repository." >&2; exit 1; }
command -v git >/dev/null 2>&1 || echo "Note: Quintgate needs git." >&2
command -v node >/dev/null 2>&1 || echo "Note: Quintgate's board CLI needs Node.js 18 or newer." >&2

place() { # place <destination>
  mkdir -p "$(dirname "$1")"
  rm -rf "$1"
  if [ "$MODE" = link ]; then ln -s "$SRC" "$1"; else cp -R "$SRC" "$1"; fi
  echo "Installed $1"
}

if [ "$SCOPE" = project ]; then
  AGENTS_DEST="$PWD/.agents/skills/quintgate"
  CLAUDE_DEST="$PWD/.claude/skills/quintgate"
  if [ "$ACTION" = uninstall ]; then
    rm -rf "$AGENTS_DEST" "$CLAUDE_DEST"; echo "Removed Quintgate from this project."; exit 0
  fi
  place "$AGENTS_DEST"
  mkdir -p "$PWD/.claude/skills"; rm -rf "$CLAUDE_DEST"
  ln -s "../../.agents/skills/quintgate" "$CLAUDE_DEST"; echo "Linked $CLAUDE_DEST"
else
  for dest in "$HOME/.agents/skills/quintgate" "$HOME/.claude/skills/quintgate"; do
    if [ "$ACTION" = uninstall ]; then
      if [ -e "$dest" ] || [ -L "$dest" ]; then rm -rf "$dest"; echo "Removed $dest"; fi
    else
      place "$dest"
    fi
  done
  [ "$ACTION" = uninstall ] && exit 0
fi

echo
echo "Done. In your agent, try:  Use quintgate to build <your feature>"
