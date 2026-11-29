type SaveOperation = () => Promise<void>;

interface PendingSave {
  operation: SaveOperation;
  error?: unknown;
}

export class RecoverableSaveQueue {
  private tail: Promise<void> = Promise.resolve();
  private pending = new Map<string, PendingSave>();
  private generation = 0;

  get revision() {
    return this.generation;
  }

  enqueue(key: string, operation: SaveOperation): Promise<void> {
    const job: PendingSave = { operation };
    this.pending.set(key, job);
    this.generation += 1;
    const write = this.tail.then(operation).then(() => {
      if (this.pending.get(key) === job) this.pending.delete(key);
    }, (error: unknown) => {
      job.error = error;
      throw error;
    });
    this.tail = write.then(() => {}, () => {});
    return write;
  }

  async waitForIdle(): Promise<void> {
    let observed: Promise<void>;
    do {
      observed = this.tail;
      await observed;
    } while (observed !== this.tail);
  }

  async flush(): Promise<void> {
    await this.waitForIdle();
    const retries = [...this.pending.entries()];
    for (const [key, job] of retries) {
      if (this.pending.get(key) === job) void this.enqueue(key, job.operation).catch(() => {});
    }
    await this.waitForIdle();
    const failed = this.pending.values().next().value;
    if (failed) throw failed.error ?? new Error("The latest changes could not be saved.");
  }

  discard(key: string): void {
    this.pending.delete(key);
  }
}
