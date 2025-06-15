/**
 * Returns the robots.txt file
 */
export const loader = async ({ request }) => {   
    const sitemapUrl = new URL('/sitemap.xml', request.url);

    return new Response(`User-agent: *
Disallow: /*?*query=
Sitemap: ${sitemapUrl.toString()}`,{
        status: 200,
        headers: {
          "Content-Type": "text/plain",
          "encoding": "UTF-8"
        }
    });
}
