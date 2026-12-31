import { ImageZoom, type ImageZoomProps } from 'fumadocs-ui/components/image-zoom';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Callout } from 'fumadocs-ui/components/callout';
import { Card, Cards } from 'fumadocs-ui/components/card';
import { Tabs, Tab } from 'fumadocs-ui/components/tabs';
import { ZoomIn } from 'lucide-react';
import { OpenAPIPage } from './components/APIPage';
import type { MDXComponents } from 'mdx/types';
import { ProBadge, EnterpriseBadge, OfferingPills } from './components/OfferingBadges';
import { YouTubeEmbed } from './components/YouTubeEmbed';
import CurlTerminal from './components/CurlTerminal';
import EditableCode from './components/EditableCode';
import { LocalVideo } from './components/LocalVideo';
import { UiIcon } from './components/UiIcon';
import { IntegrationLogo } from './components/IntegrationLogo';
import { PageTab, PageTabs } from './components/PageTabs';
import { CloudInstallCards, CloudMethodCards, ContainerStorageCards, InstallCard, InstallCards } from './components/InstallCards';
import { InstallIngress, InstallObjectStores, InstallProxy, InstallSizing } from './components/InstallationDetails';
import { ProviderCompute, ProviderDisk } from './components/ProviderInfrastructure';
import {
  InstallProviderContainers,
  InstallProviderHelm,
  InstallProviderOperator,
  PodmanComposeExample,
  ProviderChecklist,
  ProviderObjectStore,
  ProviderVerify,
} from './components/ProviderInstallRunbook';
import { ProviderNetworking } from './components/ProviderNetworking';

// This function provides MDX components for rendering MDX content
export function getMDXComponents(
  components: MDXComponents = {},
  { preserveScreenshotQuality = false } = {},
): MDXComponents {
  return {
    // Include all default Fumadocs MDX components
    ...defaultMdxComponents,
    
    // Explicitly include the components we need
    Callout,
    Card,
    Cards,
    Tabs,
    Tab,
    PageTabs,
    PageTab,
    CloudInstallCards,
    CloudMethodCards,
    ContainerStorageCards,
    InstallCard,
    InstallCards,
    InstallIngress,
    InstallObjectStores,
    InstallProxy,
    InstallSizing,
    InstallProviderContainers,
    InstallProviderHelm,
    InstallProviderOperator,
    PodmanComposeExample,
    ProviderChecklist,
    ProviderCompute,
    ProviderDisk,
    ProviderNetworking,
    ProviderObjectStore,
    ProviderVerify,
    ProBadge,
    EnterpriseBadge,
    OfferingPills,
    YouTubeEmbed,
    CurlTerminal,
    EditableCode,
    LocalVideo,
    UiIcon,
    IntegrationLogo,
    OpenAPIPage,
    
    // Override any components if needed
    // For example, you could customize the appearance of certain HTML elements
    h1: ({ children }) => <h1 className="text-3xl font-bold mt-8 mb-4">{children}</h1>,
    img: (props) => {
      const image = props as ImageZoomProps;
      const { src, alt } = image;
      const imported = src && typeof src !== 'string' ? ('default' in src ? src.default : src) : undefined;
      const source = typeof src === 'string' ? src : imported?.src;

      if (!source?.startsWith('/') || !/\.(?:png|jpe?g|webp)$/i.test(source)) {
        return <ImageZoom {...image} />;
      }

      const original = { alt, unoptimized: true };
      const width = Number(image.width ?? imported?.width) || undefined;
      const height = Number(image.height ?? imported?.height) || undefined;
      return (
        <span
          className="docs-screenshot"
          style={{ inlineSize: width, aspectRatio: width && height ? `${width} / ${height}` : undefined }}
        >
          <ImageZoom
            {...image}
            {...(preserveScreenshotQuality ? original : {})}
            zoomInProps={{ ...image.zoomInProps, ...original }}
            caption={image.caption ?? alt}
          />
          <ZoomIn aria-hidden="true" className="docs-screenshot-zoom" />
        </span>
      );
    },

    // Include any custom components passed in
    ...components,
  };
}
