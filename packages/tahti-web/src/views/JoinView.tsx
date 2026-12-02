import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import {
  useAuthModalStore,
  type JoinAccountKind,
} from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { ListenView } from './ListenView';

const JOIN_KIND_BY_PARAM: Record<string, JoinAccountKind> = {
  listener: 'LISTENER',
  artist: 'SINGLE',
  band: 'COLLECTIVE',
};

export function joinKindFromParam(value: unknown): JoinAccountKind | undefined {
  return typeof value === 'string' ? JOIN_KIND_BY_PARAM[value] : undefined;
}

/** `/join` (optionally `?as=artist|band|listener`): the Join dialog over
 * Listen. The URL stays until the dialog is dismissed, so a refresh keeps
 * the dialog open. */
export function JoinView() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { as?: unknown };
  const joinKind = joinKindFromParam(search.as);
  const open = useAuthModalStore((s) => s.open);
  const isOpen = useAuthModalStore((s) => s.isOpen);
  const signedIn = useAuthStore((s) => Boolean(s.user));
  const opened = useRef(false);

  useEffect(() => {
    if (signedIn) {
      if (!opened.current) {
        void navigate({ to: '/', replace: true });
      }
      return;
    }
    if (opened.current) {
      return;
    }
    opened.current = true;
    open('join', joinKind ? { joinKind } : undefined);
  }, [joinKind, navigate, open, signedIn]);

  const shown = useRef(false);
  useEffect(() => {
    if (isOpen) {
      shown.current = true;
      return;
    }
    if (shown.current && !signedIn) {
      void navigate({ to: '/', replace: true });
    }
  }, [isOpen, navigate, signedIn]);

  return <ListenView />;
}
