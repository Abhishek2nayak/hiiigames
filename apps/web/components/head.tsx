import { useSite } from "@/lib/site";

const TEXT = "Free games that open in your browser. No download, no sign-up, and no ad before you play.";

/** Title and search information of a page. React moves these into the page's head. */
export function Head({ title, description = TEXT, path, hidden = false }: { title?: string; description?: string; /** The page's one true address. */ path?: string; /** Kept out of search engines. */ hidden?: boolean }) {
  const { site, pictures } = useSite();
  const full = title ? `${title} | hiiigames` : "hiiigames: free games in your browser";
  return (
    <>
      <title>{full}</title>
      <meta name="description" content={description} />
      {hidden && <meta name="robots" content="noindex" />}
      {path !== undefined && <link rel="canonical" href={site + path} />}
      <meta property="og:title" content={title ?? full} />
      <meta property="og:description" content={description} />
      <meta property="og:site_name" content="hiiigames" />
      <meta property="og:type" content="website" />
      {pictures.share && <meta property="og:image" content={site + pictures.share} />}
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
}
