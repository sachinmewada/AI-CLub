const serverless = require('serverless-http');
const app = require('../../server/index');

// Pre-parse the request body so Express's json() middleware sees it correctly.
// serverless-http sometimes doesn't stream the body properly on Netlify.
module.exports.handler = serverless(app, {
    request(req, event) {
        let raw = event.body || '';
        if (event.isBase64Encoded && raw) {
            raw = Buffer.from(raw, 'base64').toString('utf8');
        }
        if (raw) {
            const ct = (req.headers['content-type'] || '');
            if (ct.includes('application/json')) {
                try {
                    req.body = JSON.parse(raw);
                    req._body = true; // tells body-parser it's already parsed
                } catch (e) { /* leave body-parser to handle it */ }
            } else if (ct.includes('application/x-www-form-urlencoded')) {
                const qs = require('querystring');
                req.body = qs.parse(raw);
                req._body = true;
            }
        }
    }
});
