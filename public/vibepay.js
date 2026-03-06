/**
 * VibePay SDK
 * Embed via: <script src="/vibepay.js"></script>
 * Usage:    VibePay.checkout({ amount, projectId, email })
 */
(function () {
  "use strict";

  const STRIPE_PK =
    "pk_test_51T7wjNQaqCnAE4ulni7jhy15NUViCsra7LqerU6FoonrFi4scx1yM5ZP4SBYa96WrsQWdtQuko08ZuB0KRpd0Up900yuIpPCps";
  const API_URL = "/api/pay";

  /* ── Dynamically load Stripe.js ────────────────────────────── */
  let stripePromise = null;

  function loadStripe() {
    if (stripePromise) return stripePromise;

    stripePromise = new Promise(function (resolve, reject) {
      if (window.Stripe) {
        resolve(window.Stripe(STRIPE_PK));
        return;
      }

      var script = document.createElement("script");
      script.src = "https://js.stripe.com/v3/";
      script.async = true;
      script.onload = function () {
        if (window.Stripe) {
          resolve(window.Stripe(STRIPE_PK));
        } else {
          reject(new Error("Stripe.js failed to initialise"));
        }
      };
      script.onerror = function () {
        reject(new Error("Failed to load Stripe.js"));
      };
      document.head.appendChild(script);
    });

    return stripePromise;
  }

  /* ── Inline styles for the modal ───────────────────────────── */
  var CSS = `
    .vp-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,.55);
      display: flex; align-items: center; justify-content: center;
      z-index: 99999;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .vp-modal {
      background: #fff; border-radius: 12px;
      width: 420px; max-width: 92vw;
      padding: 32px; box-shadow: 0 8px 40px rgba(0,0,0,.25);
      position: relative;
    }
    .vp-close {
      position: absolute; top: 12px; right: 16px;
      background: none; border: none; font-size: 22px;
      cursor: pointer; color: #888; line-height: 1;
    }
    .vp-close:hover { color: #333; }
    .vp-title {
      margin: 0 0 4px; font-size: 20px; font-weight: 600; color: #1a1a2e;
    }
    .vp-subtitle {
      margin: 0 0 24px; font-size: 14px; color: #666;
    }
    #vp-card-element {
      padding: 12px; border: 1px solid #e0e0e0; border-radius: 8px;
      margin-bottom: 20px; background: #fafafa;
    }
    #vp-card-errors {
      color: #e25950; font-size: 13px; min-height: 20px; margin-bottom: 12px;
    }
    .vp-btn {
      width: 100%; padding: 14px; border: none; border-radius: 8px;
      font-size: 16px; font-weight: 600; cursor: pointer;
      background: #635bff; color: #fff; transition: background .15s;
    }
    .vp-btn:hover { background: #5147e5; }
    .vp-btn:disabled { background: #b0b0b0; cursor: not-allowed; }
    .vp-result {
      text-align: center; padding: 24px 0;
    }
    .vp-result-icon {
      font-size: 48px; margin-bottom: 12px;
    }
    .vp-result-msg {
      font-size: 16px; color: #333; margin: 0;
    }
  `;

  function injectStyles() {
    if (document.getElementById("vp-styles")) return;
    var style = document.createElement("style");
    style.id = "vp-styles";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  /* ── Modal creation ────────────────────────────────────────── */
  function createModal(amount) {
    var overlay = document.createElement("div");
    overlay.className = "vp-overlay";
    overlay.innerHTML = `
      <div class="vp-modal">
        <button class="vp-close" id="vp-close">&times;</button>
        <h2 class="vp-title">VibePay Checkout</h2>
        <p class="vp-subtitle">Pay $${Number(amount).toFixed(2)}</p>
        <div id="vp-card-element"></div>
        <div id="vp-card-errors"></div>
        <button class="vp-btn" id="vp-pay-btn">Pay $${Number(amount).toFixed(2)}</button>
      </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  function showResult(overlay, success, message) {
    var modal = overlay.querySelector(".vp-modal");
    modal.innerHTML = `
      <button class="vp-close" id="vp-close">&times;</button>
      <div class="vp-result">
        <div class="vp-result-icon">${success ? "✅" : "❌"}</div>
        <p class="vp-result-msg">${message}</p>
      </div>
    `;
    modal.querySelector("#vp-close").addEventListener("click", function () {
      overlay.remove();
    });
  }

  /* ── Main checkout function ────────────────────────────────── */
  async function checkout(opts) {
    if (!opts || !opts.amount || !opts.projectId || !opts.email) {
      throw new Error(
        "VibePay.checkout requires { amount, projectId, email }"
      );
    }

    injectStyles();

    // 1. Load Stripe
    var stripe = await loadStripe();

    // 2. Call our API to get a clientSecret
    var res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: opts.amount,
        projectId: opts.projectId,
        developerEmail: opts.email,
      }),
    });

    if (!res.ok) {
      var err = await res.json().catch(function () {
        return { error: "Network error" };
      });
      throw new Error(err.error || "Failed to create payment");
    }

    var data = await res.json();
    var clientSecret = data.clientSecret;

    // 3. Render modal + Stripe card element
    var overlay = createModal(opts.amount);

    var elements = stripe.elements({ clientSecret: clientSecret });
    var cardElement = elements.create("payment");
    cardElement.mount("#vp-card-element");

    var errDiv = document.getElementById("vp-card-errors");
    cardElement.on("change", function (event) {
      errDiv.textContent = event.error ? event.error.message : "";
    });

    // Close button
    overlay.querySelector("#vp-close").addEventListener("click", function () {
      overlay.remove();
    });

    // Close on overlay click
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) overlay.remove();
    });

    // 4. Handle payment
    return new Promise(function (resolve) {
      var payBtn = document.getElementById("vp-pay-btn");

      payBtn.addEventListener("click", async function () {
        payBtn.disabled = true;
        payBtn.textContent = "Processing…";

        var result = await stripe.confirmPayment({
          elements: elements,
          confirmParams: {},
          redirect: "if_required",
        });

        if (result.error) {
          showResult(overlay, false, result.error.message);
          resolve({ success: false, error: result.error.message });
        } else {
          showResult(overlay, true, "Payment successful!");
          resolve({ success: true, paymentIntent: result.paymentIntent });
        }
      });
    });
  }

  /* ── Expose on window ──────────────────────────────────────── */
  window.VibePay = { checkout: checkout };
})();
