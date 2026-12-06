import { test } from '@playwright/test';

import { signIn } from './helpers/auth';
import {
  collectPageErrors,
  expectRouteHealthy,
  type RouteVisit,
} from './helpers/routeHealth';

// Library catalog paths are bookmarks for Studio → Music pages and redirect there.
const libraryRoutes: RouteVisit[] = [
  { path: '/library', heading: /^Library$/, url: /\/library\/favorites$/ },
  {
    path: '/library/sounds',
    heading: /^Tracks$/,
    url: /\/studio\/sounds$/,
  },
  {
    path: '/library/collections',
    heading: /^Collections$/,
    url: /\/studio\/collections$/,
  },
  {
    path: '/library/recordings',
    heading: /^Recordings$/,
    url: /\/studio\/recordings$/,
  },
  {
    path: '/library/stash',
    heading: /^Library$/,
    url: /\/library\/files\?kind=stash$/,
  },
  {
    path: '/library/embeds',
    heading: /^Tracks$/,
    url: /\/studio\/sounds\?tab=embeds/,
  },
  {
    path: '/library/smartlinks',
    heading: /^Smart links$/,
    url: /\/studio\/smartlinks$/,
  },
  { path: '/library/upload', heading: /^Upload$/, url: /\/studio\/upload$/ },
  { path: '/library/media', heading: /^Library$/, url: /\/library\/files$/ },
  { path: '/library/files', heading: /^Library$/ },
  {
    path: '/library/favorites',
    heading: /^Library$/,
  },
  {
    path: '/library/playlists',
    heading: /^Library$/,
  },
  { path: '/library/history', heading: /^Library$/ },
  { path: '/library/following', heading: /^Library$/ },
  // The local-files tab exists only in the desktop app; on the web it
  // falls back to Favorites instead of an empty tab.
  {
    path: '/library/local',
    heading: /^Library$/,
    url: /\/library\/favorites$/,
  },
  {
    path: '/listen/feed',
    heading: 'Your feed',
    url: /\/discover\?tab=feed$/,
  },
  {
    path: '/listen/favorites',
    heading: /^Library$/,
    url: /\/library\/favorites$/,
  },
  {
    path: '/listen/history',
    heading: /^Library$/,
    url: /\/library\/history$/,
  },
  { path: '/history', heading: /^Library$/, url: /\/library\/history$/ },
];

test('library tabs and their aliases (including old /listen links) render for a signed-in artist', async ({
  page,
}) => {
  // Walks many routes in one test; each is a cold dev-server compile in CI.
  test.slow();
  const errors = collectPageErrors(page);
  await signIn(page);

  for (const route of libraryRoutes) {
    await expectRouteHealthy(page, errors, route);
  }
});
