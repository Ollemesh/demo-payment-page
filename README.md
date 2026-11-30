# Payment widgets playground

Static page for poking at embedded payment forms in **test** mode:

- **ЮKassa**: Checkout Widget (`checkout-widget.js`). The page creates the payment through a tiny Cloudflare Worker (`worker/yookassa-cors-proxy.js`), renders the widget and reads the payment status. The YooKassa API does not allow browser (CORS) requests, so the worker adds CORS headers and keeps the test shop credentials as Cloudflare secrets (`YK_SHOP_ID`, `YK_SECRET_KEY`).
- **ECOMMPAY**: Payment Page via `merchant.js` in modal, iframe, new-tab and embedded (microframe) modes. The signature is computed in the browser with WebCrypto, using the same algorithm as the official SDK.

Test credentials only. Never put production keys into this page.

## Run locally

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.
