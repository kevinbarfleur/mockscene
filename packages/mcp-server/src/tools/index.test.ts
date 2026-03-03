import { describe, expect, it } from 'vitest';
import { tools } from './index.js';

describe('MCP tool registry', () => {
  it('uses the mockscene_ prefix for every public tool id', () => {
    for (const tool of tools) {
      expect(tool.name.startsWith('mockscene_')).toBe(true);
      expect(tool.name.startsWith('ink_')).toBe(false);
    }
  });

  it('exposes renamed scene/storyboard management tools', () => {
    const names = new Set(tools.map((tool) => tool.name));

    expect(names.has('mockscene_create_scene')).toBe(true);
    expect(names.has('mockscene_list_storyboards')).toBe(true);
    expect(names.has('mockscene_switch_storyboard')).toBe(true);
    expect(names.has('mockscene_create_storyboard')).toBe(true);
    expect(names.has('mockscene_delete_storyboard')).toBe(true);
    expect(names.has('mockscene_rename_storyboard')).toBe(true);
  });
});
