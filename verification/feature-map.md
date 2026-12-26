# VibePay Feature Map (User Vocabulary)

| Feature | Entry Point | Expected State | Side Effect | Failure Path | Safe Automated Verification |
| --- | --- | --- | --- | --- | --- |
| Home / Markdown-to-PDF demo | `GET /` | HTTP 200 HTML | None until checkout | Render error | Optional `BASE_URL` smoke check |
| Developer dashboard | `GET /dashboard` | HTTP 200 HTML (sign-in prompt when unauthenticated) | None | Auth crash | Optional `BASE_URL` smoke check |
| Drop-in SDK script | `GET /vibepay.js` | HTTP 200 JS | None | 404 or syntax error | Static boundary check + optional `BASE_URL` check |
| Test checkout page | `GET /test-checkout.html` | HTTP 200 HTML | None | 404 | Optional `BASE_URL` smoke check |
| List/create projects (auth) | `GET/POST /api/projects` | HTTP 401 when unauthenticated | Writes `data/projects.json` when authed | Unauth access -> must be 401 | Safe `BASE_URL` unauth check |
| Create PaymentIntent | `POST /api/pay` | HTTP 400 on missing/non-positive amount | Creates Stripe test-mode `PaymentIntent` only with valid test key | Live key -> forbidden by secret scan | Static checks + 400 validation check (`BASE_URL`); **live Stripe checkout requires test-mode keys & manual/future mocked test** |
