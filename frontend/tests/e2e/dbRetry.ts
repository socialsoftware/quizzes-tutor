// The cleanup after a test deletes rows that a request of the application may still be inserting: the test
// has ended, but the server finishes saving what the page last asked for (a tournament and its topics, a quiz).
// The delete then runs between two of those inserts and the database refuses it ("violates foreign key
// constraint"). The commands are one transaction, so the refused one changed nothing, and running it again
// once the request has finished works.
const LATE_REFERENCE = /violates foreign key constraint/i;

export async function retryWhileReferenced<T>(
  run: () => Promise<T>,
  { attempts = 6, delayMs = 700, wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt >= attempts || !LATE_REFERENCE.test(message)) throw error;
      await wait(delayMs * attempt);
    }
  }
}
