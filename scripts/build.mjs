import { writeFileSync } from 'node:fs';
const url = process.env.URL || 'http://localhost:8888';
writeFileSync('public/robots.txt', `User-agent: *\nDisallow: /dashboard\nSitemap: ${url}/sitemap.xml\n`);
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc></url></urlset>\n`);
