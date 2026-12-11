module.exports = config => {
  require('./karma.real.cjs')(config);
  config.set({
    files: ['src/test/setupTests.js', 'scripts/eft/CatalogoReal.spec.js', { pattern: 'public/images/*', included: false, watched: false }],
    customLaunchers: {
      CatalogoDesktop: { base: 'ChromeHeadless', flags: ['--window-size=1440,1000'] },
      CatalogoMovil: { base: 'ChromeHeadless', flags: ['--window-size=390,844'] },
    },
    browsers: ['CatalogoDesktop', 'CatalogoMovil'],
    proxies: { '/eft-real/': 'http://localhost:8081/', '/img/': 'http://localhost:8081/img/', '/images/': 'http://localhost:5173/chilegol-store-frontend/images/' },
  });
};
