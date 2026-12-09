type FeedWriteStore = Record<string, string>;

function store(): FeedWriteStore {
  const target = globalThis as typeof globalThis & {
    __jsonSchemaFeedWrites?: FeedWriteStore;
  };
  if (!target.__jsonSchemaFeedWrites) {
    target.__jsonSchemaFeedWrites = {};
  }
  return target.__jsonSchemaFeedWrites;
}

function mkdirSync(): void {}

function writeFileSync(filePath: string, data: string): void {
  store()[filePath] = String(data);
}

export function resetFeedWrites(): void {
  const writes = store();
  for (const key of Object.keys(writes)) {
    delete writes[key];
  }
}

export function readFeedWrites(): FeedWriteStore {
  return { ...store() };
}

const fsMock = {
  mkdirSync,
  writeFileSync,
};

export default fsMock;
