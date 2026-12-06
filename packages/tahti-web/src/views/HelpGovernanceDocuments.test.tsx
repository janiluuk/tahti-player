import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  governanceDocuments,
  serviceDocuments,
} from '../content/documentLinks';
import { webT } from '../lib/webT';
import { useAuthStore } from '../stores/authStore';
import { GovernanceDocumentsView } from './GovernanceGuideView';
import { HelpHubView } from './HelpView';

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  createLink:
    (Component: React.ComponentType<Record<string, unknown>>) =>
    (props: Record<string, unknown>) => {
      const rest = { ...props };
      delete rest.to;
      delete rest.params;
      return <Component {...rest} />;
    },
  useNavigate: () => vi.fn(),
  useRouterState: () => '/governance/documents',
}));

vi.mock('../components/StudioNav', () => ({ StudioNav: () => null }));
vi.mock('../components/PageBackLink', () => ({ PageBackLink: () => null }));

describe('governance documents live in Co-op → Documents, not Help', () => {
  afterEach(() => {
    cleanup();
    useAuthStore.setState({ user: null, hydrated: false });
  });

  it('Help lists no governance documents, only policies at the bottom', () => {
    render(<HelpHubView />);
    for (const doc of governanceDocuments(webT())) {
      expect(screen.queryByText(doc.title)).toBeNull();
    }
    expect(screen.queryByText('Documents and public records')).toBeNull();
    const policies = screen.getByTestId('help-policies');
    for (const doc of serviceDocuments(webT())) {
      expect(within(policies).getByText(doc.title)).toBeTruthy();
    }
  });

  it('Co-op → Documents lists them', () => {
    useAuthStore.setState({
      hydrated: true,
      user: {
        id: 'u1',
        email: 'yaniho@example.com',
        username: 'yaniho',
        displayName: 'Yaniho',
        role: 'ARTIST',
        roles: ['ARTIST'],
      },
    });
    render(<GovernanceDocumentsView />);
    const documents = screen.getByTestId('governance-documents');
    for (const doc of governanceDocuments(webT())) {
      expect(within(documents).getByText(doc.title)).toBeTruthy();
    }
  });
});
