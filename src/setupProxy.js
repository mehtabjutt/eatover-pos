const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  app.use(
    '/RestuarantBilling',
    createProxyMiddleware({
      target: 'http://localhost:8080',
      changeOrigin: true,
      // Keep the cookie path as-is so JSESSIONID with Path=/RestuarantBilling
      // is correctly returned to the browser and sent back on subsequent requests.
      cookieDomainRewrite: { 'localhost': '' },
      onProxyRes: function (proxyRes) {
        // When accessed via ngrok (HTTPS), cookies need SameSite=None; Secure
        // to be sent cross-origin. Strip any existing SameSite and add the
        // correct attributes.
        const rawCookies = proxyRes.headers['set-cookie'];
        if (rawCookies) {
          proxyRes.headers['set-cookie'] = rawCookies.map(cookie =>
            cookie
              .replace(/;\s*SameSite=[^;]*/gi, '')
              .replace(/;\s*Secure/gi, '')
              + '; SameSite=None; Secure'
          );
        }
      },
    })
  );
};
