import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '../../src/routes/AppRoutes';

describe('studentFlow integration', () => {
  it('renders the Student Assessment route inside DashboardLayout', async () => {
    render(
      <MemoryRouter initialEntries={['/assessment/student']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /student assessment/i })
    ).toBeInTheDocument();
  });

  it('renders the Offline Resource Library route inside DashboardLayout', async () => {
    render(
      <MemoryRouter initialEntries={['/offline-resources']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /offline resource library/i })
    ).toBeInTheDocument();
  });
});
