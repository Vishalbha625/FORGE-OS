import { describe, expect, it } from 'vitest';
import { createDialogStack, wrapTab } from '../lib/dialogFocus';

describe('dialog focus', () => {
  const items = ['close', 'name', 'save'];

  it('wraps Tab at both ends and leaves the middle to the browser', () => {
    expect(wrapTab(items, 'save', false)).toBe('close');
    expect(wrapTab(items, 'close', true)).toBe('save');
    expect(wrapTab(items, 'name', false)).toBeNull();
    expect(wrapTab(items, 'name', true)).toBeNull();
  });

  it('pulls focus back in when it is on the dialog itself or outside', () => {
    expect(wrapTab(items, null, false)).toBe('close');
    expect(wrapTab(items, null, true)).toBe('save');
    expect(wrapTab(items, 'page button', false)).toBe('close');
  });

  it('keeps focus on a single control and copes with none', () => {
    expect(wrapTab(['only'], 'only', false)).toBe('only');
    expect(wrapTab(['only'], 'only', true)).toBe('only');
    expect(wrapTab([], null, false)).toBeNull();
  });

  it('only the top dialog reacts, whatever order they close in', () => {
    const stack = createDialogStack<string>();
    expect(stack.isTop('sheet')).toBe(false);
    stack.push('sheet');
    stack.push('confirm');
    expect([stack.isTop('sheet'), stack.isTop('confirm')]).toEqual([false, true]);
    stack.remove('sheet');
    expect(stack.isTop('confirm')).toBe(true);
    stack.remove('confirm');
    stack.remove('confirm');
    expect(stack.size()).toBe(0);
  });
});
