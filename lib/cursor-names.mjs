// Detects skills that use Cursor-specific names (Task, AskQuestion, generalPurpose,
// .cursor/ paths, ...). Those skills get a one-line pointer to the harness adapter.
// Ported from cursor/plugins scripts/generate-pstack-harness-trees.mjs.

export const TERMS = [
  /`Task`|\bTask (tool|subagent|call)/,
  /AskQuestion/,
  /\btodo ?list\b/i,
  /generalPurpose/,
  /poteto-agent/,
  /comment-sicko/,
  /readonly: (true|false)|readonly\/Ask/,
  /environment: "(cloud|local)"/,
  /cloud_base_branch/,
  /run_in_background/,
  /`resume`/,
  /file_attachments/,
  /\bclaude-[a-z]+-\d/,
  /\bgrok-\d/,
  /\bgpt-\d/,
  /inherit-parent/,
  /pstack-models\.mdc/,
  /\.cursor\/skills/,
  /\.cursor\/plugins|\.cursor-plugin/,
  /\.cursor\/rules|always-applied rule/,
  /agent-transcripts|\.cursor\/projects/,
  /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/,
];

/**
 * @param {string[]} texts every Markdown file in one skill
 * @param {string} skill the skill's folder name
 * @param {string[]} allSkills every skill folder name
 */
export function usesCursorNames(texts, skill, allSkills) {
  const others = allSkills.filter((name) => name !== skill).join("|");
  const route = new RegExp(`the \\*\\*(?<bold>${others})\\*\\* skill|\`/(?<command>${others})\``, "g");
  const linksToSkill = (line, name) => line.includes(`(../${name}/`);
  const namesBareSkill = (line) =>
    [...line.matchAll(route)].some(({ groups }) => !linksToSkill(line, groups.bold ?? groups.command));
  return texts.some((text) => TERMS.some((re) => re.test(text)) || text.split("\n").some(namesBareSkill));
}
