import { describe, expect, it } from 'vitest';
import { wordFragmentShader, wordVertexShader } from './word';

describe('word shaders safety guards', () => {
  it('guards pow(inv, 1.6) when inv is 0 to avoid Metal/mobile NaN', () => {
    const vert = wordVertexShader();
    expect(vert).toContain('inv > 0.0 ? FORM_SWIRL_RAD * pow(inv, 1.6) : 0.0');
  });

  it('clamps petal vColor non-negative so negative aTint cannot blank inner base', () => {
    const vert = wordVertexShader();
    expect(vert).toContain('vColor = max(col * funnelShade * budAtten');
  });

  it('outputs un-premultiplied RGB in fragment shader to avoid additive alpha^2', () => {
    expect(wordFragmentShader).toContain('gl_FragColor = vec4(col, alpha * distFade * vNearFade);');
    expect(wordFragmentShader).not.toContain('col * alpha');
  });
});
