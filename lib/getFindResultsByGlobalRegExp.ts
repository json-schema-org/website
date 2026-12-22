import { RegExpResult, RegExpGroupResult } from '~/components/JsonEditor';

type RegExpIndices = Array<[number, number] | undefined> & {
  groups?: Record<string, [number, number] | undefined>;
};

type RegExpExecWithIndices = RegExpExecArray & {
  indices?: RegExpIndices;
};

function createIndexedRegex(regex: RegExp): RegExp {
  if (regex.flags.includes('d')) return regex;
  try {
    const Ctor = regex.constructor as RegExpConstructor;
    const indexed = new Ctor(regex, `${regex.flags}d`);
    indexed.lastIndex = regex.lastIndex;
    return indexed;
  } catch {
    return regex;
  }
}

export default function getFindResultsByGlobalRegExp(
  text: string,
  regex: RegExp,
  offset = 0,
): RegExpResult[] {
  let results: RegExpResult[] = [];
  let regexResult: RegExpExecWithIndices | null;
  if (Array.isArray(text))
    throw new Error('array used for regular expression!');
  if (!regex.global)
    throw new Error(
      `regex for getFindResultsByGlobalRegExp() has no global flag ${regex.toString()}`,
    );

  const execRegex = createIndexedRegex(regex);

  while (
    (regexResult = execRegex.exec(text) as RegExpExecWithIndices | null) !==
    null
  ) {
    const fullMatchText = regexResult[0];
    let groupOffset: number = regexResult.index;
    let groups: RegExpGroupResult[] = [];

    const groupNamesBySpan = new Map<string, string[]>();
    if (regexResult.indices?.groups) {
      for (const [groupName, span] of Object.entries(
        regexResult.indices.groups,
      )) {
        if (!span) continue;
        const key = `${span[0]}:${span[1]}`;
        const existing = groupNamesBySpan.get(key);
        if (existing) {
          existing.push(groupName);
        } else {
          groupNamesBySpan.set(key, [groupName]);
        }
      }
    }

    const groupNamesByMatch = new Map<string, string[]>();
    if (!regexResult.indices && regexResult.groups) {
      for (const [groupName, matchValue] of Object.entries(
        regexResult.groups,
      )) {
        if (typeof matchValue !== 'string') continue;
        const existing = groupNamesByMatch.get(matchValue);
        if (existing) {
          existing.push(groupName);
        } else {
          groupNamesByMatch.set(matchValue, [groupName]);
        }
      }
    }

    for (let groupIndex = 1; groupIndex < regexResult.length; groupIndex++) {
      const match = regexResult[groupIndex];
      if (typeof match !== 'string') continue;
      const span = regexResult.indices?.[groupIndex];
      if (span) {
        const spanKey = `${span[0]}:${span[1]}`;
        const name = groupNamesBySpan.get(spanKey)?.shift() ?? null;
        const group: RegExpGroupResult = {
          name,
          match,
          index: span[0],
        };
        groups = [...groups, group];
      } else {
        const name = groupNamesByMatch.get(match)?.shift() ?? null;
        const inMatchGroupOffset = text.substr(groupOffset).indexOf(match);
        if (inMatchGroupOffset >= 0) {
          groupOffset += inMatchGroupOffset;
          const group: RegExpGroupResult = {
            name,
            match,
            index: groupOffset,
          };
          groupOffset += match.length;
          groups = [...groups, group];
        }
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
    results = [...results, newResult];
    if (fullMatchText.length === 0) {
      execRegex.lastIndex++;
    }
  }
  regex.lastIndex = execRegex.lastIndex;
  return results;
}
