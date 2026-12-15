import { lazyRouteComponent } from '@tanstack/react-router';

import {
  loadAccountNamespace,
  loadAdminNamespace,
  loadChannelNamespace,
  loadCommunityNamespace,
  loadDiscoverNamespace,
  loadGovernanceNamespace,
  loadHelpNamespace,
  loadRadioNamespace,
  loadSettingsNamespace,
  loadStudioNamespace,
} from '@tahti-player/i18n';

/**
 * Admin views read the `admin` namespace, which the shell does not ship:
 * the view chunk and its strings load together.
 */
function withAdminStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadAdminNamespace()]).then(([module]) => module);
}

/**
 * Studio views read the `studio` namespace, which the shell does not ship:
 * the view chunk and its strings load together.
 */
function withStudioStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadStudioNamespace()]).then(([module]) => module);
}

/**
 * Discover views read the `discover` namespace, which the shell does not ship:
 * the view chunk and its strings load together.
 */
function withDiscoverStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadDiscoverNamespace()]).then(
    ([module]) => module,
  );
}

function withGovernanceStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadGovernanceNamespace()]).then(
    ([module]) => module,
  );
}

function withAdminGovernanceStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([
    view,
    loadAdminNamespace(),
    loadGovernanceNamespace(),
  ]).then(([module]) => module);
}

function withSettingsStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([
    view,
    loadSettingsNamespace(),
    loadChannelNamespace(),
  ]).then(([module]) => module);
}

function withChannelStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadChannelNamespace()]).then(([module]) => module);
}

function withHelpStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadHelpNamespace()]).then(([module]) => module);
}

function withCommunityStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadCommunityNamespace()]).then(
    ([module]) => module,
  );
}

function withRadioStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadRadioNamespace()]).then(([module]) => module);
}

function withAccountStrings<T>(view: Promise<T>): Promise<T> {
  return Promise.all([view, loadAccountNamespace()]).then(([module]) => module);
}

export const StudioSoundView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioSoundView')),
  'StudioSoundView',
);
export const StudioCollectionEditView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioCollectionEditView')),
  'StudioCollectionEditView',
);
export const StudioDistributionView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioDistributionView')),
  'StudioDistributionView',
);
export const StudioProEditorView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioProEditorView')),
  'StudioProEditorView',
);
export const StudioMasteringView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioMasteringView')),
  'StudioMasteringView',
);
export const StudioShowDetailView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioShowDetailView')),
  'StudioShowDetailView',
);
export const StudioEpisodeReviewView = lazyRouteComponent(
  () =>
    withStudioStrings(
      import('../views/studio/show-detail/StudioEpisodeReviewView'),
    ),
  'StudioEpisodeReviewView',
);
export const MoreView = lazyRouteComponent(
  () => import('../views/MoreView'),
  'MoreView',
);
export const DiscussionsView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/DiscussionsView')),
  'DiscussionsView',
);
export const DiscussionTopicView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/DiscussionTopicView')),
  'DiscussionTopicView',
);
export const FeatureRequestsView = lazyRouteComponent(
  () => withHelpStrings(import('../views/FeatureRequestsView')),
  'FeatureRequestsView',
);
export const GovernanceView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/GovernanceView')),
  'GovernanceView',
);
export const GovernanceMotionDetailView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/GovernanceMotionDetailView')),
  'GovernanceMotionDetailView',
);
export const GovernanceMembersView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/GovernanceMembersView')),
  'GovernanceMembersView',
);
export const GovernanceMeetingDetailView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/GovernanceMeetingDetailView')),
  'GovernanceMeetingDetailView',
);
export const GovernanceGuideView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/GovernanceGuideView')),
  'GovernanceGuideView',
);
export const GovernanceDocumentsView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/GovernanceGuideView')),
  'GovernanceDocumentsView',
);
export const PublicGovernanceHistoryView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/PublicGovernanceHistoryView')),
  'PublicGovernanceHistoryView',
);
export const HelpArticleView = lazyRouteComponent(
  () => withHelpStrings(import('../views/HelpView')),
  'HelpArticleView',
);
export const HelpHubView = lazyRouteComponent(
  () => withHelpStrings(import('../views/HelpView')),
  'HelpHubView',
);
export const LegalView = lazyRouteComponent(
  () => withHelpStrings(import('../views/LegalView')),
  'LegalView',
);
export const ForArtistsView = lazyRouteComponent(
  () => import('../views/ForArtistsView'),
  'ForArtistsView',
);

export const WhatIsItView = lazyRouteComponent(
  () => withHelpStrings(import('../views/WhatIsItView')),
  'WhatIsItView',
);

export const WhyTahtiExistsView = lazyRouteComponent(
  () => import('../views/WhyTahtiExistsView'),
  'WhyTahtiExistsView',
);
export const StatusView = lazyRouteComponent(
  () => withHelpStrings(import('../views/StatusView')),
  'StatusView',
);
export const TransparencyMethodologyView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/TransparencyMethodologyView')),
  'TransparencyMethodologyView',
);
export const TransparencyView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/TransparencyView')),
  'TransparencyView',
);
export const TransparencyResolutionsView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/TransparencyResolutionsView')),
  'TransparencyResolutionsView',
);
export const TransparencyGrantYearView = lazyRouteComponent(
  () => withGovernanceStrings(import('../views/TransparencyGrantYearView')),
  'TransparencyGrantYearView',
);
export const SettingsView = lazyRouteComponent(
  () => withSettingsStrings(import('../views/settings/SettingsView')),
  'SettingsView',
);
export const AdminLogsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminLogsView')),
  'AdminLogsView',
);
export const AdminAnnouncementsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminAnnouncementsView')),
  'AdminAnnouncementsView',
);
export const AdminCommunityView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminCommunityView')),
  'AdminCommunityView',
);
export const AdminDashboardView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminDashboardView')),
  'AdminDashboardView',
);
export const AdminFinancialView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminFinancialView')),
  'AdminFinancialView',
);
export const AdminGovernanceView = lazyRouteComponent(
  () =>
    withAdminGovernanceStrings(import('../views/admin/AdminGovernanceView')),
  'AdminGovernanceView',
);
export const AdminGrantCycleView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminGrantCycleView')),
  'AdminGrantCycleView',
);
export const AdminI18nView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminI18nView')),
  'AdminI18nView',
);
export const AdminNewsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminNewsView')),
  'AdminNewsView',
);
export const AdminModerationView = lazyRouteComponent(
  () =>
    withAdminStrings(import('../views/admin/moderation/AdminModerationView')),
  'AdminModerationView',
);
export const AdminOrphanPagesView = lazyRouteComponent(
  () =>
    withAdminStrings(import('../views/admin/orphanPages/AdminOrphanPagesView')),
  'AdminOrphanPagesView',
);
export const AdminRadioView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminRadioView')),
  'AdminRadioView',
);
export const AdminEncodingQueueView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminEncodingQueueView')),
  'AdminEncodingQueueView',
);
export const AdminVendorsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminVendorsView')),
  'AdminVendorsView',
);
export const AdminMapView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminMapView')),
  'AdminMapView',
);
export const AdminDiagnosticsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminDiagnosticsView')),
  'AdminDiagnosticsView',
);
export const AdminStorageView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminStorageView')),
  'AdminStorageView',
);
export const AdminStorageUserView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminStorageUserView')),
  'AdminStorageUserView',
);
export const AdminArtworkPresetsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminArtworkPresetsView')),
  'AdminArtworkPresetsView',
);
export const AdminStreamsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminStreamsView')),
  'AdminStreamsView',
);
export const AdminSelectsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminSelectsView')),
  'AdminSelectsView',
);
export const AdminTopListsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminTopListsView')),
  'AdminTopListsView',
);
export const AdminHubView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminHubView')),
  'AdminHubView',
);
export const AdminContentView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminContentView')),
  'AdminContentView',
);
export const AdminUsersView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminUsersView')),
  'AdminUsersView',
);
export const AdminVenuesView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminVenuesView')),
  'AdminVenuesView',
);
export const AdminAddonsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminAddonsView')),
  'AdminAddonsView',
);
export const AdminPluginsView = lazyRouteComponent(
  () => withAdminStrings(import('../views/admin/AdminPluginsView')),
  'AdminPluginsView',
);
export const StudioEventCreateView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioEventCreateView')),
  'StudioEventCreateView',
);
export const StudioEventView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioEventView')),
  'StudioEventView',
);
export const StudioBroadcastView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioBroadcastView')),
  'StudioBroadcastView',
);
export const StudioFansView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioFansView')),
  'StudioFansView',
);
export const StudioMailView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioMailView')),
  'StudioMailView',
);
export const StudioCommentsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioCommentsView')),
  'StudioCommentsView',
);
export const StudioAppealsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioAppealsView')),
  'StudioAppealsView',
);
export const StudioChatView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioChatView')),
  'StudioChatView',
);
export const StudioProfileSectionView = lazyRouteComponent(
  () =>
    Promise.all([
      import('../views/studio/StudioProfileSectionView'),
      loadStudioNamespace(),
      loadChannelNamespace(),
    ]).then(([module]) => module),
  'StudioProfileSectionView',
);
export const StudioRevenueView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioRevenueView')),
  'StudioRevenueView',
);
export const StudioStripeView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioStripeView')),
  'StudioStripeView',
);
export const StudioTrackInsightsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioTrackInsightsView')),
  'StudioTrackInsightsView',
);
export const StudioUpdatesView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioUpdatesView')),
  'StudioUpdatesView',
);
export const ForgotPasswordView = lazyRouteComponent(
  () => withAccountStrings(import('../views/ForgotPasswordView')),
  'ForgotPasswordView',
);
export const JoinView = lazyRouteComponent(
  () => import('../views/JoinView'),
  'JoinView',
);
export const LoginView = lazyRouteComponent(
  () => import('../views/LoginView'),
  'LoginView',
);
export const ResetPasswordView = lazyRouteComponent(
  () => import('../views/ResetPasswordView'),
  'ResetPasswordView',
);
export const SetupPasswordView = lazyRouteComponent(
  () => import('../views/SetupPasswordView'),
  'SetupPasswordView',
);
export const SignupPaymentView = lazyRouteComponent(
  () => withAccountStrings(import('../views/SignupPaymentView')),
  'SignupPaymentView',
);
export const NewsletterStatusView = lazyRouteComponent(
  () => withHelpStrings(import('../views/NewsletterStatusView')),
  'NewsletterStatusView',
);
export const VerifyView = lazyRouteComponent(
  () => withAccountStrings(import('../views/VerifyView')),
  'VerifyView',
);
export const EmailChangeView = lazyRouteComponent(
  () => withAccountStrings(import('../views/EmailChangeView')),
  'EmailChangeView',
);
export const AgplView = lazyRouteComponent(
  () => import('../views/AgplView'),
  'AgplView',
);
export const PrivacyView = lazyRouteComponent(
  () => import('../views/PrivacyView'),
  'PrivacyView',
);
export const TermsView = lazyRouteComponent(
  () => import('../views/TermsView'),
  'TermsView',
);
export const DiscoverView = lazyRouteComponent(
  () => withDiscoverStrings(import('../views/DiscoverView')),
  'DiscoverView',
);
export const RadioScheduleView = lazyRouteComponent(
  () => withRadioStrings(import('../views/RadioScheduleView')),
  'RadioScheduleView',
);
export const RadioShowView = lazyRouteComponent(
  () => withRadioStrings(import('../views/RadioShowView')),
  'RadioShowView',
);
export const RadioStationView = lazyRouteComponent(
  () => withRadioStrings(import('../views/RadioStationView')),
  'RadioStationView',
);
export const ArtistView = lazyRouteComponent(
  () => withChannelStrings(import('../views/ArtistView')),
  'ArtistView',
);
export const ChannelView = lazyRouteComponent(
  () => withChannelStrings(import('../views/ChannelView')),
  'ChannelView',
);
export const ChatView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/ChatView')),
  'ChatView',
);
export const CollectionView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/CollectionView')),
  'CollectionView',
);
export const FavoritesView = lazyRouteComponent(
  () => import('../views/FavoritesView'),
  'FavoritesView',
);
export const NotificationsView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/NotificationsView')),
  'NotificationsView',
);
export const GreenRoomView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/GreenRoomView')),
  'GreenRoomView',
);
export const GroupsDirectoryView = lazyRouteComponent(
  () => withDiscoverStrings(import('../views/GroupsDirectoryView')),
  'GroupsDirectoryView',
);
export const GroupDetailView = lazyRouteComponent(
  () => import('../views/GroupDetailView'),
  'GroupDetailView',
);
export const JamView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/JamView')),
  'JamView',
);
export const ListeningPartyView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/ListeningPartyView')),
  'ListeningPartyView',
);
export const ModerateChannelView = lazyRouteComponent(
  () => withChannelStrings(import('../views/ModerateChannelView')),
  'ModerateChannelView',
);
export const MessagesView = lazyRouteComponent(
  () => withCommunityStrings(import('../views/MessagesView')),
  'MessagesView',
);
export const NewsView = lazyRouteComponent(
  () => withHelpStrings(import('../views/NewsView')),
  'NewsView',
);
export const SmartLinkView = lazyRouteComponent(
  () => import('../views/SmartLinkView'),
  'SmartLinkView',
);
export const SubscribeView = lazyRouteComponent(
  () => withAccountStrings(import('../views/SubscribeView')),
  'SubscribeView',
);
export const TagSearchView = lazyRouteComponent(
  () => import('../views/TagSearchView'),
  'TagSearchView',
);

export const SearchResultsView = lazyRouteComponent(
  () => import('../views/SearchResultsView'),
  'SearchResultsView',
);
export const TrackDetailView = lazyRouteComponent(
  () => withChannelStrings(import('../views/TrackDetailView')),
  'TrackDetailView',
);
export const MyVenuesView = lazyRouteComponent(
  () => withDiscoverStrings(import('../views/MyVenuesView')),
  'MyVenuesView',
);
export const VenueDetailView = lazyRouteComponent(
  () => withDiscoverStrings(import('../views/VenueDetailView')),
  'VenueDetailView',
);
export const VenueRegisterView = lazyRouteComponent(
  () => withDiscoverStrings(import('../views/VenueRegisterView')),
  'VenueRegisterView',
);
export const WhatsNewView = lazyRouteComponent(
  () => import('../views/WhatsNewView'),
  'WhatsNewView',
);
export const OnboardingView = lazyRouteComponent(
  () => withHelpStrings(import('../views/OnboardingView')),
  'OnboardingView',
);
export const StudioPlaylistEditorView = lazyRouteComponent(
  () =>
    withStudioStrings(
      import('../views/studio/playlists/StudioPlaylistEditorView'),
    ),
  'StudioPlaylistEditorView',
);
export const StudioChannelView = lazyRouteComponent(
  () =>
    Promise.all([
      import('../views/studio/StudioChannelView'),
      loadStudioNamespace(),
      loadSettingsNamespace(),
      loadChannelNamespace(),
    ]).then(([module]) => module),
  'StudioChannelView',
);
export const StudioChannelClipsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioChannelClipsView')),
  'StudioChannelClipsView',
);
export const StudioCollectionsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioCollectionsView')),
  'StudioCollectionsView',
);
export const StudioEditorListView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioEditorListView')),
  'StudioEditorListView',
);
export const StudioEditorProjectView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioEditorProjectView')),
  'StudioEditorProjectView',
);
export const StudioListeningPartyFormView = lazyRouteComponent(
  () =>
    withStudioStrings(import('../views/studio/StudioListeningPartyFormView')),
  'StudioListeningPartyFormView',
);
export const StudioGroupsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioGroupsView')),
  'StudioGroupsView',
);
export const StudioGroupDetailView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioGroupDetailView')),
  'StudioGroupDetailView',
);
export const StudioGoLiveView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioGoLiveView')),
  'StudioGoLiveView',
);
export const StudioHomeView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioHomeView')),
  'StudioHomeView',
);
export const StudioReleaseDetailView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioReleaseDetailView')),
  'StudioReleaseDetailView',
);
export const StudioReleasesView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioReleasesView')),
  'StudioReleasesView',
);
export const StudioScheduleView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioScheduleView')),
  'StudioScheduleView',
);
export const StudioShowsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioShowsView')),
  'StudioShowsView',
);
export const StudioRecordingsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioRecordingsView')),
  'StudioRecordingsView',
);
export const StudioSmartLinksView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioSmartLinksView')),
  'StudioSmartLinksView',
);
export const StudioSoundsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioSoundsView')),
  'StudioSoundsView',
);
export const StudioStatsDetailView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioStatsDetailView')),
  'StudioStatsDetailView',
);
export const StudioStatsView = lazyRouteComponent(
  () => withStudioStrings(import('../views/studio/StudioStatsView')),
  'StudioStatsView',
);
export const StudioUploadView = lazyRouteComponent(
  () =>
    Promise.all([
      import('../views/studio/StudioUploadView'),
      loadStudioNamespace(),
      loadSettingsNamespace(),
    ]).then(([module]) => module),
  'StudioUploadView',
);
export const EmbedChannelView = lazyRouteComponent(
  () => withChannelStrings(import('../views/EmbedViews')),
  'EmbedChannelView',
);
export const EmbedCollectionView = lazyRouteComponent(
  () => import('../views/EmbedViews'),
  'EmbedCollectionView',
);
export const EmbedReleaseView = lazyRouteComponent(
  () => import('../views/EmbedViews'),
  'EmbedReleaseView',
);

export const EventView = lazyRouteComponent(
  () => withDiscoverStrings(import('../views/EventView')),
  'EventView',
);
export const EventPostView = lazyRouteComponent(
  () => import('../views/EventPostView'),
  'EventPostView',
);
