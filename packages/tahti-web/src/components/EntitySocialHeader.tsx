import {
  MapPinIcon,
  UploadCloudIcon,
  XIcon,
  type LucideIcon,
} from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  BackdropImage,
  Button,
  MediaArtwork,
  StatChip,
} from '@tahti-player/ui';

import {
  isHeaderImageUrl,
  isValidHeaderBackdropUrl,
  youtubeEmbedUrl,
} from '../api/channel-design';
import { cn } from '../lib/cn';
import { coverWash, type Rgb } from '../lib/collectionTint';
import {
  colorSchemeCssVars,
  normalizeColorScheme,
  readableMuted,
  schemeControlCssVars,
  type LooseColorScheme,
} from '../lib/colorScheme';
import { useDominantColor } from '../lib/useDominantColor';
import { videoEffectFromJson } from '../lib/videoEffects';
import { BackdropVideo } from './BackdropVideo';
import { ChannelVisualizer } from './ChannelVisualizer';
import { Nameplate } from './Nameplate';
import { TahtiMemberBadge } from './TahtiMemberBadge';

const VIDEO_BACKDROP_PATTERN = /\.(mp4|webm)(\?|$)/i;

function isImageBackdropUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  if (VIDEO_BACKDROP_PATTERN.test(url)) {
    return false;
  }
  return isHeaderImageUrl(url) || url.startsWith('http') || url.startsWith('/');
}

const compactFormatter = new Intl.NumberFormat('en', { notation: 'compact' });

export function formatCompactStat(value: number): string {
  return compactFormatter.format(value);
}

export type EntitySocialStat = {
  key: string;
  label: string;
  value: number;
  icon: LucideIcon;
  onClick?: () => void;
};

export type EntitySocialHeaderProps = {
  title: string;
  /** Coloured pill beside the title (artist profile nameplate). */
  nameplate?: {
    nameplateText?: string | null;
    nameplateColor?: string | null;
  } | null;
  /** Shows the Tahti ry member badge beside the title. */
  isMember?: boolean;
  /** Square cover / avatar shown beside the title. */
  imageUrl?: string | null;
  imageAlt?: string;
  /** Still first frame of an animated `imageUrl`, shown until the image is
   * hovered or focused (and always under reduced motion). */
  imagePosterUrl?: string | null;
  /** CSS `background` drawn when there is no `imageUrl` (artist avatar
   * theme), with the title's initial on top. */
  imageFallback?: string | null;
  /** When true, image is a circle (artist); otherwise rounded square (collection). */
  roundImage?: boolean;
  /** Optional location / place badge under the title. */
  location?: string | null;
  /** Subtitle row under title (e.g. @username or “by Artist”). */
  subtitle?: ReactNode;
  /** Description under subtitle. */
  description?: ReactNode;
  /** Top-right actions (favorite, edit, …). */
  actions?: ReactNode;
  stats?: EntitySocialStat[];
  /** Fades the counts (shown while editing even though they are off). */
  statsDimmed?: boolean;
  /** Backdrop image / video poster under the primary scrim. */
  backdropUrl?: string | null;
  /** Transparent artist logo over the avatar, the cover, or both. */
  logo?: { url: string; placement: 'AVATAR' | 'COVER' | 'BOTH' } | null;
  /**
   * Channel Designer header treatment — GRADIENT / SOLID / VIDEO_LOOP.
   * When unset, falls back to image blur or visualizer.
   */
  headerStyle?: string | null;
  /** VIDEO_LOOP clip or static image URL from Channel Designer. */
  videoBackgroundUrl?: string | null;
  /** Optional brand accent gradient CSS when headerStyle is GRADIENT. */
  gradientOverride?: string | null;
  /** Mount a visualizer when there is no image/video/gradient/solid backdrop. */
  visualizerPreset?: string;
  visualSettingsJson?: string | null;
  artworkUrlForVisualizer?: string | null;
  /**
   * Channel / artist color scheme from Channel Designer. When set, paints the
   * card with `bg` / `text` / accent instead of theme `bg-primary` (which is
   * purple on Aurora and made designer colors look stuck).
   */
  colorScheme?: LooseColorScheme;
  /** Keeps the card on the theme surface with theme text (ignores
   * `colorScheme`); `rgb`, e.g. the cover's dominant colour, only adds a
   * soft low-alpha wash, never a solid fill. Without it, a header with no
   * colour scheme or designed backdrop derives the wash from `imageUrl`. */
  ambient?: { rgb: Rgb | null };
  onImageClick?: () => void;
  /** When set alongside `imageUrl`, a hover-reveal X badge clears the image. */
  onImageDelete?: () => void;
  /** A control in the header's top-left corner (the page's back
   * button); the header content moves right to make room for it. */
  leading?: ReactNode;
  /** Phones get a short header: a smaller image beside the title, the
   * actions on their own row under it and the counts in one swipeable row,
   * so the page's first content block starts above the fold. */
  compactOnPhone?: boolean;
  className?: string;
  children?: ReactNode;
  'data-testid'?: string;
};

/** Captures the fill and its text colour on the header so the actions row
 * can swap them without its own `--primary` referring back to itself. */
const primaryFillSurface =
  '[--header-fill:var(--primary)] [--header-ink:var(--primary-foreground)]';

/** On a primary-filled header a primary button would vanish into the fill,
 * so primary buttons invert to ink-on-fill and secondary ones become an ink
 * tint over it. */
const primaryFillControls =
  '[--primary:var(--header-ink)] [--primary-foreground:var(--header-fill)] [--secondary:color-mix(in_oklch,var(--header-ink)_14%,transparent)] [--secondary-foreground:var(--header-ink)] [--foreground:var(--header-ink)] [--border:color-mix(in_oklch,var(--header-ink)_55%,transparent)]';

/**
 * Entity header for artist / channel / collection pages. Uses the channel
 * color scheme when provided; otherwise sits on the theme surface with a soft
 * wash of the artwork's colour and a larger cover (theme `bg-primary` only
 * when there is no artwork at all).
 * Channel Designer header styles (gradient / solid / video) paint the card
 * backdrop the same way the channel hero does.
 */
export function EntitySocialHeader({
  title,
  nameplate,
  isMember,
  imageUrl,
  imageAlt = '',
  imagePosterUrl,
  imageFallback,
  roundImage = false,
  location,
  subtitle,
  description,
  actions,
  stats = [],
  statsDimmed = false,
  backdropUrl,
  logo,
  headerStyle,
  videoBackgroundUrl,
  gradientOverride,
  visualizerPreset,
  visualSettingsJson,
  artworkUrlForVisualizer,
  colorScheme,
  ambient,
  onImageClick,
  onImageDelete,
  leading,
  compactOnPhone = false,
  className,
  children,
  'data-testid': dataTestId = 'entity-social-header',
}: EntitySocialHeaderProps) {
  const { t } = useTranslation('web');
  const [imageFocused, setImageFocused] = useState(false);
  const mediaUrl = videoBackgroundUrl ?? backdropUrl;
  const showVideo =
    headerStyle === 'VIDEO_LOOP' && isValidHeaderBackdropUrl(mediaUrl);
  const designedScheme =
    !ambient && colorScheme ? normalizeColorScheme(colorScheme) : null;
  const designedBackdrop =
    showVideo ||
    (headerStyle === 'SOLID' && Boolean(designedScheme)) ||
    headerStyle === 'GRADIENT';
  const artworkAmbient = !ambient && !designedScheme && !designedBackdrop;
  const artworkRgb = useDominantColor(
    artworkAmbient ? (imageUrl ?? backdropUrl ?? null) : null,
  );
  const effectiveAmbient =
    ambient ??
    (artworkAmbient && (imageUrl || backdropUrl)
      ? { rgb: artworkRgb }
      : undefined);
  const themed = Boolean(effectiveAmbient);
  const scheme = themed ? null : designedScheme;
  const mediaIsImage =
    isHeaderImageUrl(mediaUrl) || isImageBackdropUrl(mediaUrl);
  const youtubeSrc = showVideo ? youtubeEmbedUrl(mediaUrl, true) : null;
  const showSolid = headerStyle === 'SOLID' && Boolean(scheme);
  const showGradient = headerStyle === 'GRADIENT';
  const imageBackdrop =
    !showVideo &&
    !showSolid &&
    !showGradient &&
    mediaUrl &&
    isImageBackdropUrl(mediaUrl)
      ? mediaUrl
      : null;
  const hasDesignedBackdrop = showVideo || showSolid || showGradient;
  const showVisualizer =
    !hasDesignedBackdrop && !imageBackdrop && Boolean(visualizerPreset);
  const activeStats = stats.filter((stat) => stat.value > 0);
  const imageSize = themed
    ? compactOnPhone
      ? 'size-32 min-w-32 sm:size-40 sm:min-w-40 max-sm:size-24 max-sm:min-w-24'
      : 'size-32 min-w-32 sm:size-40 sm:min-w-40'
    : compactOnPhone
      ? 'size-24 min-w-24 max-sm:size-16 max-sm:min-w-16'
      : 'size-24 min-w-24';
  const schemeStyle: CSSProperties | undefined = scheme
    ? ({
        ...colorSchemeCssVars(scheme),
        backgroundColor: showGradient || showVideo ? undefined : scheme.bg,
        color: scheme.text,
        borderColor: `${scheme.muted}66`,
      } as CSSProperties)
    : undefined;
  const scrimStyle: CSSProperties | undefined = scheme
    ? { backgroundColor: `${scheme.bg}bf` }
    : undefined;
  const visualizerScheme = scheme
    ? {
        accent: scheme.accent,
        highlight: scheme.highlight,
        bg: scheme.bg,
        text: scheme.text,
        muted: scheme.muted,
      }
    : undefined;
  const onPrimaryFill = !scheme && !hasDesignedBackdrop && !themed;
  const gradientBackground =
    gradientOverride ??
    (scheme
      ? `linear-gradient(135deg, ${scheme.bg}, ${scheme.accent} 55%, ${scheme.highlight})`
      : undefined);

  return (
    <div
      className={cn(
        'border-border shadow-shadow relative isolate flex flex-col gap-5 overflow-hidden rounded-md border-(length:--border-width) p-6',
        compactOnPhone && 'max-sm:gap-3 max-sm:p-4',
        leading ? 'sm:pl-[4.5rem]' : undefined,
        !scheme &&
          !hasDesignedBackdrop &&
          (themed
            ? 'bg-background-secondary text-foreground'
            : 'bg-primary text-primary-foreground'),
        onPrimaryFill && primaryFillSurface,
        className,
      )}
      style={schemeStyle}
      data-testid={dataTestId}
      data-header-style={headerStyle ?? undefined}
    >
      {showVideo && youtubeSrc ? (
        <iframe
          title=""
          src={youtubeSrc}
          className="pointer-events-none absolute inset-0 -z-20 size-full scale-110 object-cover opacity-50"
          allow="autoplay; encrypted-media"
          aria-hidden
        />
      ) : null}
      {showVideo && !youtubeSrc && mediaIsImage ? (
        <BackdropImage
          src={mediaUrl ?? ''}
          className="pointer-events-none absolute inset-0 -z-20 size-full scale-110 object-cover opacity-50"
        />
      ) : null}
      {showVideo && !youtubeSrc && !mediaIsImage ? (
        <BackdropVideo
          src={mediaUrl ?? ''}
          className="pointer-events-none absolute inset-0 -z-20 size-full scale-110 opacity-50"
          effect={videoEffectFromJson(visualSettingsJson)}
          accent={scheme?.accent}
        />
      ) : null}
      {showSolid && scheme ? (
        <div
          className="pointer-events-none absolute inset-0 -z-20"
          style={{ backgroundColor: scheme.bg }}
          aria-hidden
        />
      ) : null}
      {showGradient && gradientBackground ? (
        <div
          className="pointer-events-none absolute inset-0 -z-20"
          style={{ backgroundImage: gradientBackground }}
          aria-hidden
        />
      ) : null}
      {imageBackdrop ? (
        <BackdropImage
          src={imageBackdrop}
          sizes="640px"
          className="pointer-events-none absolute inset-0 -z-10 size-full scale-110 object-cover opacity-35 blur-3xl"
        />
      ) : null}
      {showVisualizer && visualizerPreset ? (
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-55">
          <ChannelVisualizer
            preset={visualizerPreset}
            artworkUrl={artworkUrlForVisualizer ?? imageUrl ?? undefined}
            colorScheme={visualizerScheme}
            visualSettingsJson={visualSettingsJson}
            className="size-full"
          />
        </div>
      ) : null}
      <div
        className={cn(
          'pointer-events-none absolute inset-0 -z-10 backdrop-blur-sm',
          !scheme && (themed ? 'bg-background-secondary/80' : 'bg-primary/75'),
        )}
        style={scrimStyle}
      />
      {effectiveAmbient?.rgb ? (
        <div
          data-testid="entity-social-header-wash"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ backgroundImage: coverWash(effectiveAmbient.rgb) }}
          aria-hidden
        />
      ) : null}

      {leading ? (
        <div className="absolute top-3 left-3 z-10">{leading}</div>
      ) : null}
      {logo && logo.placement !== 'AVATAR' ? (
        <img
          src={logo.url}
          alt=""
          data-testid="header-logo-cover"
          className="pointer-events-none absolute top-4 right-4 max-h-16 max-w-40 object-contain drop-shadow"
        />
      ) : null}
      {/* On phones only this row clears the back button, so the stat pills
          below get the full width and fit side by side. */}
      <div
        className={cn(
          'flex flex-wrap items-center gap-5',
          compactOnPhone && 'max-sm:items-start max-sm:gap-x-3 max-sm:gap-y-3',
          leading && !compactOnPhone ? 'max-sm:pl-12' : undefined,
        )}
      >
        <div
          className={cn(
            'relative shrink-0',
            leading && compactOnPhone ? 'max-sm:ml-12' : undefined,
          )}
          data-testid="entity-social-header-image"
        >
          {imageUrl ? (
            onImageClick ? (
              <div className={cn('group relative shrink-0', imageSize)}>
                <Button
                  variant="plain"
                  size="flexible"
                  type="button"
                  onClick={onImageClick}
                  className={cn(
                    'border-border shadow-shadow relative inline-block overflow-hidden border-(length:--border-width) p-0 whitespace-normal active:scale-100',
                    imageSize,
                    roundImage ? 'rounded-full' : 'rounded-md',
                  )}
                  aria-label={t('entitySocialHeaderLabels.changeTitleArtwork', {
                    title,
                  })}
                  onFocus={() => setImageFocused(true)}
                  onBlur={() => setImageFocused(false)}
                >
                  <MediaArtwork
                    src={imageUrl}
                    posterSrc={imagePosterUrl}
                    animate={imageFocused}
                    alt={imageAlt}
                    imageReveal={false}
                  />
                </Button>
                {onImageDelete ? (
                  <Button
                    variant="plain"
                    size="flexible"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onImageDelete();
                    }}
                    aria-label={t(
                      'entitySocialHeaderLabels.removeTitleArtwork',
                      { title },
                    )}
                    title={t('entitySocialHeaderText.removeArtwork')}
                    className="border-border bg-background text-accent-red-strong shadow-shadow hover:bg-background-secondary absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full border-(length:--border-width) whitespace-normal opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 active:scale-100"
                  >
                    <XIcon size={12} aria-hidden />
                  </Button>
                ) : null}
              </div>
            ) : (
              <MediaArtwork
                src={imageUrl}
                posterSrc={imagePosterUrl}
                alt={imageAlt}
                size="lg"
                imageReveal={false}
                className={cn(
                  'border-border shadow-shadow shrink-0 border-(length:--border-width)',
                  imageSize,
                  roundImage ? 'rounded-full' : 'rounded-md',
                )}
              />
            )
          ) : onImageClick ? (
            <Button
              variant="plain"
              size="flexible"
              type="button"
              onClick={onImageClick}
              className={cn(
                'border-border bg-background-secondary/40 text-foreground-secondary shadow-shadow flex shrink-0 items-center justify-center border-(length:--border-width) whitespace-normal active:scale-100',
                imageSize,
                roundImage ? 'rounded-full' : 'rounded-md',
              )}
              aria-label={t('entitySocialHeaderLabels.uploadTitleArtwork', {
                title,
              })}
            >
              <UploadCloudIcon size={22} aria-hidden />
            </Button>
          ) : imageFallback ? (
            <MediaArtwork
              src={null}
              fallbackBackground={imageFallback}
              size="lg"
              placeholder={
                <span className="font-heading text-4xl font-extrabold text-white drop-shadow">
                  {title.trim().charAt(0).toUpperCase()}
                </span>
              }
              className={cn(
                'border-border shadow-shadow border-(length:--border-width)',
                imageSize,
                roundImage ? 'rounded-full' : 'rounded-md',
              )}
            />
          ) : roundImage ? (
            <MediaArtwork
              src={null}
              size="lg"
              placeholder={
                <span className="font-heading text-foreground-secondary text-4xl font-extrabold">
                  {title.trim().charAt(0).toUpperCase()}
                </span>
              }
              className={cn(
                'border-border shadow-shadow rounded-full border-(length:--border-width)',
                imageSize,
              )}
            />
          ) : (
            <MediaArtwork
              src={null}
              alt=""
              seed={title}
              size="lg"
              className={cn(
                'border-border shadow-shadow rounded-md border-(length:--border-width)',
                imageSize,
              )}
            />
          )}
          {logo && logo.placement !== 'COVER' ? (
            <img
              src={logo.url}
              alt=""
              data-testid="header-logo-avatar"
              className="pointer-events-none absolute -right-2 -bottom-2 size-10 object-contain drop-shadow"
            />
          ) : null}
        </div>
        <div
          className={cn(
            'flex min-w-0 flex-1 basis-56 flex-col gap-1 break-words',
            compactOnPhone && 'max-sm:basis-0',
          )}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1
              className={cn(
                'font-heading font-extrabold tracking-tight',
                themed ? 'text-xl sm:text-2xl' : 'text-3xl',
                compactOnPhone && !themed && 'max-sm:text-2xl',
              )}
            >
              {title}
            </h1>
            <Nameplate
              text={nameplate?.nameplateText}
              color={nameplate?.nameplateColor}
              fallbackColor={scheme?.accent}
            />
            <TahtiMemberBadge isMember={isMember} />
          </div>
          {location ? (
            <span
              className={cn(
                'inline-flex w-fit items-center gap-1 rounded-md border px-2 py-0.5 text-sm font-bold',
                !scheme &&
                  'bg-accent-orange border-border text-accent-foreground',
              )}
              style={
                scheme
                  ? {
                      backgroundColor: `${scheme.accent}33`,
                      borderColor: `${scheme.accent}66`,
                      color: scheme.text,
                    }
                  : undefined
              }
            >
              <MapPinIcon size={14} aria-hidden />
              {location}
            </span>
          ) : null}
          {subtitle ? (
            <div
              className={cn(
                'text-sm',
                !scheme &&
                  (hasDesignedBackdrop || themed
                    ? 'text-foreground-secondary'
                    : 'text-primary-foreground'),
              )}
              style={scheme ? { color: readableMuted(scheme) } : undefined}
              data-testid="entity-social-header-subtitle"
            >
              {subtitle}
            </div>
          ) : null}
          {description ? (
            <div
              className="mt-1 text-sm"
              style={scheme ? { color: scheme.text } : undefined}
            >
              {description}
            </div>
          ) : null}
        </div>
        {actions ? (
          <div
            className={cn(
              'z-10 flex max-w-full shrink-0 flex-wrap items-center gap-2 self-start sm:justify-end',
              compactOnPhone && 'max-sm:basis-full',
              onPrimaryFill && primaryFillControls,
            )}
            style={scheme ? schemeControlCssVars(scheme) : undefined}
            data-testid="entity-social-header-actions"
          >
            {actions}
          </div>
        ) : null}
      </div>

      {activeStats.length > 0 ? (
        <div
          data-testid="entity-social-stats"
          className={cn(
            'flex flex-wrap gap-1.5 sm:gap-3',
            statsDimmed && 'opacity-40',
          )}
        >
          {activeStats.map((stat) => {
            const chip = (
              <StatChip
                key={stat.key}
                icon={<stat.icon size={14} aria-hidden />}
                label={stat.label}
                value={formatCompactStat(stat.value)}
                className="max-sm:gap-1 max-sm:[&>span:first-child]:hidden"
              />
            );
            return stat.onClick ? (
              <Button
                key={stat.key}
                variant="text"
                size="flexible"
                className="p-0"
                aria-haspopup="dialog"
                onClick={stat.onClick}
                data-testid={`stat-${stat.key}`}
              >
                {chip}
              </Button>
            ) : (
              chip
            );
          })}
        </div>
      ) : null}

      {children}
    </div>
  );
}
