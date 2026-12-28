// Keep the existing DevVerse deployment working during the proxy migration.
const api = process.env.API_ORIGIN || 'https://devverse-357e.onrender.com';
if (!api || new URL(api).origin !== api || !api.startsWith('https://')) {
  throw new Error('Set API_ORIGIN to the HTTPS API origin without a trailing slash.');
}
export const config = {
  rewrites: [
    { source: '/api/:path*', destination: api + '/api/:path*' },
    {
      source: '/blog/:slug',
      has: [
        {
          type: 'header',
          key: 'user-agent',
          value:
            '.*(facebookexternalhit|Facebot|Twitterbot|LinkedInBot|Slackbot|WhatsApp|Discordbot|TelegramBot|Googlebot|bingbot|Applebot|Pinterestbot|redditbot|Embedly|Mastodon).*',
        },
      ],
      destination: api + '/seo/blog/:slug',
    },
    {
      source: '/sitemap.xml',
      destination: api + '/sitemap.xml',
    },
    {
      source: '/robots.txt',
      destination: api + '/robots.txt',
    },
    {
      source: '/(.*)',
      destination: '/index.html',
    },
  ],
  headers: [
    {
      source: '/(.*)',
      headers: [
        {
          key: 'Content-Security-Policy',
          value:
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff',
        },
        {
          key: 'X-Frame-Options',
          value: 'DENY',
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin',
        },
        {
          key: 'Permissions-Policy',
          value: 'camera=(), microphone=(), geolocation=()',
        },
      ],
    },
    {
      source: '/assets/(.*)',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=31536000, immutable',
        },
      ],
    },
  ],
};
