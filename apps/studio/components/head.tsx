import { useSettings } from "@/lib/settings";

/** For the pages that search engines may show. Everything else says `Private`. */
export function Head({ title, path, description }: { title: string; path: string; description: string }) {
  const { origin, siteOrigin } = useSettings();
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={origin + path} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={`${siteOrigin}/assets/share.jpg`} />
    </>
  );
}
export const Private = ({ title }: { title: string }) => <><title>{`${title} | hiiigames Studio`}</title><meta name="robots" content="noindex" /></>;
