import { RegExpResult, RegExpGroupResult } from '~/components/JsonEditor';

/**
 * Extracts 1-based capture group names (or null for unnamed groups) in source order
 * so group naming does not depend on matched-text reverse maps.
 */
function getCaptureGroupNames(regex: RegExp): (string | null)[] {
  const names: (string | null)[] = [];
  const source = regex.source;
  const isUnicodeSets = regex.flags.includes('v');
  let charClassDepth = 0;

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '\\') {
      i++;
      continue;
    }
    if (char === '[') {
      if (isUnicodeSets || charClassDepth === 0) {
        charClassDepth++;
      }
      continue;
    }
    if (char === ']' && charClassDepth > 0) {
      charClassDepth--;
      continue;
    }
    if (charClassDepth > 0 || char !== '(') {
      continue;
    }
    if (source[i + 1] !== '?') {
      names.push(null);
      continue;
    }
    if (
      source[i + 2] === '<' &&
      source[i + 3] !== '=' &&
      source[i + 3] !== '!'
    ) {
      const nameEnd = source.indexOf('>', i + 3);
      if (nameEnd !== -1) {
        names.push(source.slice(i + 3, nameEnd));
        i = nameEnd;
        continue;
      }
    }
    i++;
  }

  return names;
}

export default function getFindResultsByGlobalRegExp(
  text: string,
  regex: RegExp,
  offset = 0,
): RegExpResult[] {
  const results: RegExpResult[] = [];
  let regexResult: RegExpExecArray | null;
  if (Array.isArray(text))
    throw new Error('array used for regular expression!');
  if (!regex.global)
    throw new Error(
      `regex for getFindResultsByGlobalRegExp() has no global flag ${regex.toString()}`,
    );
  const captureGroupNames = getCaptureGroupNames(regex);
  const hasNamedGroupsInSource = captureGroupNames.some(
    (groupName) => groupName !== null,
  );
  while ((regexResult = regex.exec(text)) !== null) {
    const fullMatchText = regexResult[0];
    if (fullMatchText.length === 0) {
      regex.lastIndex++;
    }
    let groupOffset: number = regexResult.index;
    const groups: RegExpGroupResult[] = [];
    let groupsByMatch: Map<string, string[]> | null = null;

    if (!hasNamedGroupsInSource && regexResult.groups) {
      groupsByMatch = new Map<string, string[]>();
      for (const [groupName, groupMatch] of Object.entries(
        regexResult.groups,
      )) {
        if (typeof groupMatch !== 'string') continue;
        const existing = groupsByMatch.get(groupMatch);
        if (existing) {
          existing.push(groupName);
        } else {
          groupsByMatch.set(groupMatch, [groupName]);
        }
      }
    }

    for (let groupIndex = 1; groupIndex < regexResult.length; groupIndex++) {
      const match = regexResult[groupIndex];
      if (typeof match !== 'string') continue;
      const name = hasNamedGroupsInSource
        ? (captureGroupNames[groupIndex - 1] ?? null)
        : (groupsByMatch?.get(match)?.shift() ?? null);
      const inMatchGroupOffset = text.substr(groupOffset).indexOf(match);
      if (inMatchGroupOffset >= 0) {
        groupOffset += inMatchGroupOffset;
        groups.push({
          name,
          match,
          index: groupOffset,
        });
        groupOffset += match.length;
      }
    }
    const newResult: RegExpResult = {
      match: regexResult.groups?.target || fullMatchText,
      index:
        regexResult.index +
        (regexResult.groups?.pretarget?.length || 0) +
        offset,
      groups,
    };
    results.push(newResult);
  }
  return results;
}
