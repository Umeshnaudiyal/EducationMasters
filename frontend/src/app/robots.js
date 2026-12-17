export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/edu-admin/', '/edu-login/', '/api/'],
      },
    ],
    sitemap: 'https://educationmasters.in/sitemap.xml',
  };
}
