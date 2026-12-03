import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '../../src/routes/AppRoutes';
import {
  clearPendingAttempts,
  getPendingAttempts,
} from '../../src/features/offline-resources/services/localStorageService';

describe('studentFlow integration', () => {
  beforeEach(() => {
    clearPendingAttempts();
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
    vi.restoreAllMocks();
  });

  it('renders the Student Assessment route inside DashboardLayout', async () => {
    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/assessment/student'] },
        React.createElement(AppRoutes)
      )
    );

    expect(
      await screen.findByRole('heading', { name: /student assessment/i })
    ).toBeInTheDocument();
  });

  it('renders the Offline Resource Library route inside DashboardLayout', async () => {
    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/offline-resources'] },
        React.createElement(AppRoutes)
      )
    );

    expect(
      await screen.findByRole('heading', { name: /offline resource library/i })
    ).toBeInTheDocument();
  });

  it('queues practice attempts when offline without storing authoritative scores', async () => {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/assessment/student'] },
        React.createElement(AppRoutes)
      )
    );

    const startButtons = await screen.findAllByRole('button', { name: /start quiz/i });
    fireEvent.click(startButtons[0]);

    fireEvent.click(await screen.findByRole('button', { name: /submit attempt/i }));

    expect(await screen.findByText(/practice attempt saved locally/i)).toBeInTheDocument();
    const pending = getPendingAttempts();
    expect(pending).toHaveLength(1);
    expect(pending[0].clientAttemptId).toBeTruthy();
    expect(pending[0].score).toBeUndefined();
  });

  it('blocks formal assessment submission when offline', async () => {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
    render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/assessment/student'] },
        React.createElement(AppRoutes)
      )
    );

    const startButtons = await screen.findAllByRole('button', { name: /start quiz/i });
    fireEvent.click(startButtons[1]);

    fireEvent.click(await screen.findByRole('button', { name: /next question/i }));
    fireEvent.click(await screen.findByRole('button', { name: /submit attempt/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /formal assessments require an internet connection/i
    );
    expect(getPendingAttempts()).toHaveLength(0);
  });
});
