# ELAYEN Virtual Try-On

## Architecture

- The storefront UI is rendered by Next.js.
- Browser uploads the customer's photo to `POST /api/try-on`.
- The Next.js route validates consent, file size, image signature and product eligibility.
- The route forwards the image and the selected product image to a private inference service.
- The inference service is configured through server-only environment variables:
  - `TRYON_SERVICE_URL`
  - `TRYON_SERVICE_TOKEN`

The service token must never use a `NEXT_PUBLIC_` prefix or be sent to the browser.

## Inference service contract

Request: `POST /v1/try-on`, multipart form-data, authenticated with `Authorization: Bearer <token>`.

Fields:
- `person`: customer image file (JPEG, PNG or WebP; maximum 8 MB)
- `garment_image`: product image string from the product record
- `product_id`: numeric product id
- `category`: product category

Successful response:
```json
{ "resultImage": "data:image/png;base64,..." }
```

The service must:
- Keep uploaded customer photos and generated results in memory or temporary storage only.
- Delete temporary files immediately after inference, including on failure.
- Never log image data, authorization tokens, or personal image metadata.
- Enforce its own request size and image-dimension limits.
- Authenticate every request with the shared token.
- Return only a data URL for the generated image.
- Apply request concurrency limits (initially one GPU job at a time).

## Local development

Set these server-side environment variables in the Next.js environment:

```env
TRYON_SERVICE_URL=https://your-private-tunnel.example
TRYON_SERVICE_TOKEN=<long-random-secret>
```

Do not expose the token to client-side code or commit it to Git.

The inference service is not included in this first web integration commit. The current API route intentionally returns HTTP 503 until both environment variables and a compatible private inference service are configured.

## Rollout

1. Keep the feature behind a Preview deployment.
2. Validate model and parser licensing for commercial use.
3. Validate image quality and GPU memory on the target laptop.
4. Add abuse protection, per-session rate limits and operational monitoring before public launch.
5. Enable Production only after an always-on inference host and privacy/retention policy are in place.
