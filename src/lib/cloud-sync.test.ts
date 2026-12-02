import { describe, expect, it } from 'vitest';
import { isOwnedCloudObjectPath } from './cloud-sync';

describe('cloud project object ownership', () => {
  const validPath = 'user-123/project-abc/snapshot-1/assets/asset-1';

  it('accepts a path scoped to the signed-in user and project', () => {
    expect(isOwnedCloudObjectPath(validPath, 'user-123', 'project-abc')).toBe(true);
  });

  it('rejects another user even when the project id matches', () => {
    expect(isOwnedCloudObjectPath(validPath, 'user-456', 'project-abc')).toBe(false);
  });

  it('rejects paths belonging to a different project', () => {
    expect(isOwnedCloudObjectPath(validPath, 'user-123', 'project-other')).toBe(false);
  });

  it('rejects paths with extra or missing segments', () => {
    expect(isOwnedCloudObjectPath('user-123/project-abc/snapshot-1/assets', 'user-123', 'project-abc')).toBe(false);
    expect(isOwnedCloudObjectPath(validPath + '/extra', 'user-123', 'project-abc')).toBe(false);
  });

  it('rejects empty and traversal segments', () => {
    expect(isOwnedCloudObjectPath('user-123/project-abc/../assets/asset-1', 'user-123', 'project-abc')).toBe(false);
    expect(isOwnedCloudObjectPath('user-123//snapshot-1/assets/asset-1', 'user-123', 'project-abc')).toBe(false);
  });
});
