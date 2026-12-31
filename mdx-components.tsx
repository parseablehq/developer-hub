import { ImageZoom } from 'fumadocs-ui/components/image-zoom';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Callout } from 'fumadocs-ui/components/callout';
import { Card, Cards } from 'fumadocs-ui/components/card';
import { Tabs, Tab } from 'fumadocs-ui/components/tabs';
import { createAPIPage } from 'fumadocs-openapi/ui';
import { openapi } from './lib/source'; 
import type { MDXComponents } from 'mdx/types';
import { ProBadge, EnterpriseBadge, OfferingPills } from './components/OfferingBadges';
import { YouTubeEmbed } from './components/YouTubeEmbed';
import CurlTerminal from './components/CurlTerminal';
import EditableCode from './components/EditableCode';
import { LocalVideo } from './components/LocalVideo';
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

// Create the APIPage component using the new Fumadocs 16.x API
const APIPage = createAPIPage(openapi);

// This function provides MDX components for rendering MDX content
export function getMDXComponents(components: MDXComponents = {}): MDXComponents {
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
    IntegrationLogo,
    APIPage,
    
    // Override any components if needed
    // For example, you could customize the appearance of certain HTML elements
    h1: ({ children }) => <h1 className="text-3xl font-bold mt-8 mb-4">{children}</h1>,
    img: (props) => <ImageZoom {...(props as any)} />,

    // Include any custom components passed in
    ...components,
  };
}
