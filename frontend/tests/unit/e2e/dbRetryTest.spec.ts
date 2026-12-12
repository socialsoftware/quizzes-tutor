import { describe, expect, test, vi } from 'vitest';
import { retryWhileReferenced } from '../../e2e/dbRetry';

const referenced = () => new Error('Command failed\nERROR:  update or delete on table "topics" violates foreign key constraint "fk" on table "tournaments_topics"');

describe('retryWhileReferenced', () => {
  test('runs again after a row was still referenced, and returns what the second run gives', async () => {
    const run = vi.fn().mockRejectedValueOnce(referenced()).mockResolvedValueOnce('done');
    const wait = vi.fn().mockResolvedValue(undefined);

    await expect(retryWhileReferenced(run, { wait })).resolves.toBe('done');

    expect(run).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledTimes(1);
  });

  test('waits a little longer each time and gives up after the last attempt, with the last error', async () => {
    const run = vi.fn().mockRejectedValue(referenced());
    const wait = vi.fn().mockResolvedValue(undefined);

    await expect(retryWhileReferenced(run, { attempts: 3, delayMs: 100, wait })).rejects.toThrow('violates foreign key constraint');

    expect(run).toHaveBeenCalledTimes(3);
    expect(wait.mock.calls.map(([ms]) => ms)).toEqual([100, 200]);
  });

  test('any other error is raised at once', async () => {
    const run = vi.fn().mockRejectedValue(new Error('psql: could not connect to server'));
    const wait = vi.fn();

    await expect(retryWhileReferenced(run, { wait })).rejects.toThrow('could not connect');

    expect(run).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });

  test('a command that works is run once', async () => {
    const run = vi.fn().mockResolvedValue('ok');

    await expect(retryWhileReferenced(run)).resolves.toBe('ok');

    expect(run).toHaveBeenCalledTimes(1);
  });
});
