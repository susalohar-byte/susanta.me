-- Square favicon and homepage-hero share image
UPDATE settings SET value = '/assets/favicon.svg' WHERE key = 'favicon' AND value = '/assets/logo.svg';
UPDATE settings SET value = '/assets/images/og-hero.jpg' WHERE key = 'og_image' AND value = '/assets/images/og-cover.jpg';
