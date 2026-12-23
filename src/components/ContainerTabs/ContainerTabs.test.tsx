import { render } from '@testing-library/react';
import { describe, it } from 'vitest';

import ContainerTabs from './ContainerTabs';

describe('ContainerTabs Tests', () => {
  it('Render Component', () => {
    render(<ContainerTabs />);
  });
});
