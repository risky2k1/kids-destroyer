import { describe, expect, it } from 'vitest';

import { buildPrompt } from './prompt';

describe('buildPrompt', () => {
  it('lists all topicNames and instructs to set topic and difficulty when non-empty', () => {
    const { text, responseSchema } = buildPrompt({
      subjectName: 'Toán',
      gradeName: 'Lớp 3',
      topicNames: ['Phép nhân', 'Thời gian'],
      count: 6,
      types: ['mcq'],
      lang: 'vi',
      note: '',
    });
    expect(text).toContain('Phép nhân');
    expect(text).toContain('Thời gian');
    expect(text).toContain('topic');
    expect(text).toContain('difficulty');
    expect(text).toContain('easy');
    expect(text).toContain('medium');
    expect(text).toContain('hard');

    const schema = responseSchema as {
      properties: {
        items: {
          items: {
            properties: Record<string, { type: string }>;
            required: string[];
          };
        };
      };
    };
    const itemProps = schema.properties.items.items.properties;
    expect(itemProps.topic).toEqual({ type: 'STRING' });
    expect(itemProps.difficulty).toEqual({ type: 'STRING' });
    expect(schema.properties.items.items.required).not.toContain('topic');
    expect(schema.properties.items.items.required).not.toContain('difficulty');
  });

  it('omits Chủ đề line when topicNames is empty, still asks for difficulty', () => {
    const { text } = buildPrompt({
      subjectName: 'Toán',
      gradeName: 'Lớp 3',
      topicNames: [],
      count: 5,
      types: ['mcq'],
      lang: 'vi',
      note: '',
    });
    expect(text).not.toContain('Chủ đề');
    expect(text).toContain('difficulty');
  });
});
