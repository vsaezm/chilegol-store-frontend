// Prueba optativa contra la instancia PostgreSQL LOCAL de auditoría. Nunca Neon.
const configurar = require('../../karma.conf.cjs');
module.exports = (config) => {
  if (process.env.EFT_PRUEBA_LOCAL !== 'SI') throw new Error('Requiere EFT_PRUEBA_LOCAL=SI y la base local ficticia documentada.');
  configurar(config);
  config.set({
    basePath: require('node:path').resolve(__dirname, '../..'),
    files: ['src/test/setupTests.js', 'scripts/eft/IntegracionReal.spec.js'],
    preprocessors: { 'scripts/eft/*.js': ['webpack'], 'src/test/setupTests.js': ['webpack'] },
    proxies: { '/eft-real/': 'http://localhost:8081/', '/img/': 'http://localhost:8081/img/' },
    port: 9877,
    singleRun: true,
    browsers: ['ChromeHeadless'],
    reporters: ['spec'],
    client: { jasmine: { random: false, timeoutInterval: 15000 } },
  });
};
