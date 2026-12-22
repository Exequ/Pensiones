import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PeopleRatio } from './PeopleRatio';

describe('PeopleRatio', () => {
  it('dibuja una figura por afiliado, con la última recortada, y escribe la cifra', () => {
    const { container } = render(
      <PeopleRatio
        grupos={[
          { rotulo: '2006', valor: 2.53 },
          { rotulo: '2025', valor: 2 },
        ]}
        numerador="afiliados"
        denominador="pensionista"
      />,
    );
    const [primero, segundo] = container.querySelectorAll('.relacion-personas > li');
    expect(primero).toHaveTextContent('2,53 afiliados por pensionista');
    expect(segundo).toHaveTextContent('2,00 afiliados por pensionista');
    expect(primero?.querySelectorAll('g[clip-path]')).toHaveLength(1);
    expect(segundo?.querySelectorAll('g[clip-path]')).toHaveLength(0);
    for (const svg of container.querySelectorAll('svg'))
      expect(svg).toHaveAttribute('aria-hidden', 'true');
  });
});
