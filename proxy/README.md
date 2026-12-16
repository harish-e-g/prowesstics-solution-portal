# ProSight segmentation proxy

A small Cloudflare Worker that sits between the portal and the segmentation service, so the
service address and key are never in the portal page or this repository.

## One-time setup (about 10 minutes, free Cloudflare account)

1. Create a free account at dash.cloudflare.com (any email).
2. On a computer with Node.js, from this `proxy` folder run:

```bash
npx wrangler login
```

```bash
npx wrangler deploy
```

```bash
npx wrangler secret put SEG_UPSTREAM
```

(paste the segmentation workflow address when asked)

```bash
npx wrangler secret put SEG_KEY
```

(paste the segmentation service key when asked)

3. `wrangler deploy` prints the Worker address, for example
   `https://prosight-seg.<your-subdomain>.workers.dev`. Put `<that address>/segment` into
   `window.PW_SEG_PROXY` in `index.html`. Deep segmentation in ProScan AI then switches on.

Only the portal's own address (and localhost for testing) may call the proxy; edit
`ALLOWED_ORIGINS` in `worker.js` if the portal moves to a custom domain.
