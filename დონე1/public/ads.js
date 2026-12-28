/**
 * TRY — ads.js
 * Demo ad layer based on გეგმა/რეკლამის_გეგმა.txt.
 *
 * No real ad network is connected yet (AdSense H5 needs approval, Monetag/AdMob
 * need account setup). This module shows a local DEMO ad overlay with the same
 * timing rules a real provider will need, so the game flow can be tested now.
 * When a provider is approved, replace the body of `playAd()` only.
 *
 * Rules implemented:
 *  - Rewarded ads: opt-in only (player presses the button). Reward is granted
 *    only if the ad plays to the end.
 *  - Interstitial ads: skippable after 5 s, never in the first 2 minutes of a
 *    session, at most one every 3 minutes (frequency cap).
 *  - No ad is ever shown while the timer is running (`Ads.setTimerRunning`).
 *
 * Load order: include this file before app.js (in each level's index.html).
 */
(function () {
  'use strict';

  const CONFIG = {
    // Demo mode: local overlay only. Set to false once a real provider is wired in.
    demo: true,
    rewardedSeconds: 15,
    interstitialSeconds: 8,
    interstitialSkipAfterSec: 5,
    interstitialMinGapMs: 3 * 60 * 1000,
    interstitialFirstPlayMs: 2 * 60 * 1000,
  };

  const sessionStartedAt = Date.now();
  let lastInterstitialAt = 0;
  let timerRunning = false;
  let adActive = false;

  // ---------- styles (injected once, so no changes to styles.css are needed) ----------
  function injectStyles() {
    if (document.getElementById('ads-demo-style')) return;
    const style = document.createElement('style');
    style.id = 'ads-demo-style';
    style.textContent = `
      .ads-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;
        background:rgba(4,6,12,.86);backdrop-filter:blur(4px);font-family:Inter,'Noto Sans Georgian',sans-serif;color:#f3f4f8}
      .ads-box{width:min(420px,92vw);background:#111521;border:1px solid #2a3142;border-radius:16px;padding:22px;
        box-shadow:0 20px 60px rgba(0,0,0,.55);text-align:center}
      .ads-tag{display:inline-block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9aa3b8;
        border:1px solid #39415a;border-radius:999px;padding:3px 10px;margin-bottom:12px}
      .ads-title{font-size:18px;font-weight:700;margin:0 0 8px}
      .ads-text{font-size:14px;color:#aab2c5;margin:0 0 16px;line-height:1.45}
      .ads-creative{height:150px;border-radius:12px;margin-bottom:16px;display:flex;align-items:center;justify-content:center;
        background:linear-gradient(135deg,#f5a524,#e4572e);color:#fff;font-weight:800;font-size:22px;letter-spacing:.02em}
      .ads-bar{height:6px;background:#222a3d;border-radius:999px;overflow:hidden;margin-bottom:12px}
      .ads-bar > div{height:100%;width:0%;background:#f5a524;transition:width .25s linear}
      .ads-countdown{font-size:13px;color:#9aa3b8;margin-bottom:12px}
      .ads-btn{border:0;border-radius:10px;padding:11px 18px;font-weight:700;font-size:14px;cursor:pointer;margin:4px}
      .ads-btn-primary{background:#f5a524;color:#111}
      .ads-btn-ghost{background:transparent;color:#aab2c5;border:1px solid #39415a}
      .ads-btn:disabled{opacity:.45;cursor:not-allowed}
    `;
    document.head.appendChild(style);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function closeOverlay(overlay) {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    adActive = false;
  }

  // ---------- rewarded ad ----------
  /**
   * Opt-in rewarded ad. Shows an offer first; only after the player presses
   * "ნახვა" does the ad start. `onStart` runs when playback starts (server
   * verification hook). `onReward` runs only if the ad finishes.
   * Returns true if the offer was shown.
   */
  function showRewardedAd(options = {}) {
    const { title = 'ჯილდოს რეკლამა', text = '', onStart, onReward, onDecline } = options;
    if (adActive || timerRunning) return false;
    injectStyles();
    adActive = true;

    const overlay = el('div', 'ads-overlay');
    const box = el('div', 'ads-box');
    box.appendChild(el('span', 'ads-tag', 'დემო რეკლამა'));
    box.appendChild(el('h3', 'ads-title', title));
    box.appendChild(el('p', 'ads-text', text || 'უყურე რეკლამას სრულად და მიიღე ჯილდო.'));

    const actions = el('div');
    const watchBtn = el('button', 'ads-btn ads-btn-primary', '▶ ნახვა');
    const declineBtn = el('button', 'ads-btn ads-btn-ghost', 'არა, გმადლობთ');
    actions.appendChild(watchBtn);
    actions.appendChild(declineBtn);
    box.appendChild(actions);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    declineBtn.addEventListener('click', () => {
      closeOverlay(overlay);
      if (onDecline) onDecline();
    });

    watchBtn.addEventListener('click', () => {
      actions.remove();
      box.appendChild(el('div', 'ads-creative', 'TRY — დემო'));
      const bar = el('div', 'ads-bar');
      const fill = el('div');
      bar.appendChild(fill);
      box.appendChild(bar);
      const counter = el('div', 'ads-countdown', '');
      box.appendChild(counter);
      const doneBtn = el('button', 'ads-btn ads-btn-primary', 'ჯილდოს მიღება');
      doneBtn.disabled = true;
      box.appendChild(doneBtn);

      if (onStart) onStart();

      const total = CONFIG.rewardedSeconds * 1000;
      const startedAt = Date.now();
      let lastBeep = 0;
      const tick = setInterval(() => {
        const elapsed = Math.min(total, Date.now() - startedAt);
        const left = Math.ceil((total - elapsed) / 1000);
        if (left >= 1 && left <= 3 && left !== lastBeep) {
          lastBeep = left;
          window.GameAudio?.synth('countdown');
        }
        fill.style.width = `${(elapsed / total) * 100}%`;
        counter.textContent = left > 0 ? `რეკლამა დასრულდება ${left} წამში` : 'რეკლამა დასრულდა';
        if (elapsed >= total) {
          clearInterval(tick);
          doneBtn.disabled = false;
        }
      }, 200);

      doneBtn.addEventListener('click', () => {
        closeOverlay(overlay);
        if (onReward) onReward();
      });
    });

    return true;
  }

  // ---------- interstitial ad ----------
  function interstitialBlockReason() {
    if (adActive) return 'busy';
    if (timerRunning) return 'timer-running';
    const now = Date.now();
    if (now - sessionStartedAt < CONFIG.interstitialFirstPlayMs) return 'first-2-minutes';
    if (now - lastInterstitialAt < CONFIG.interstitialMinGapMs) return 'frequency-cap';
    return null;
  }

  /**
   * Skippable interstitial between screens. `onDone` always runs after the ad
   * closes. Returns true if an ad was started; if false, the caller should
   * continue immediately without waiting.
   */
  function showInterstitialAd(options = {}) {
    const { onDone } = options;
    if (interstitialBlockReason()) return false;
    injectStyles();
    adActive = true;
    lastInterstitialAt = Date.now();

    const overlay = el('div', 'ads-overlay');
    const box = el('div', 'ads-box');
    box.appendChild(el('span', 'ads-tag', 'დემო რეკლამა'));
    box.appendChild(el('div', 'ads-creative', 'TRY — დემო'));
    const counter = el('div', 'ads-countdown', '');
    box.appendChild(counter);
    const skipBtn = el('button', 'ads-btn ads-btn-ghost', 'გამოტოვება');
    skipBtn.disabled = true;
    box.appendChild(skipBtn);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const startedAt = Date.now();
    const finish = () => {
      clearInterval(tick);
      closeOverlay(overlay);
      if (onDone) onDone();
    };
    const tick = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const skipLeft = Math.ceil(CONFIG.interstitialSkipAfterSec - elapsed);
      counter.textContent =
        skipLeft > 0
          ? `გამოტოვება ${skipLeft} წამში`
          : 'შეგიძლია გამოტოვო';
      skipBtn.disabled = elapsed < CONFIG.interstitialSkipAfterSec;
      if (elapsed >= CONFIG.interstitialSeconds) finish();
    }, 200);
    skipBtn.addEventListener('click', finish);

    return true;
  }

  // ---------- timer guard ----------
  function setTimerRunning(value) {
    timerRunning = Boolean(value);
  }

  window.Ads = {
    config: CONFIG,
    showRewardedAd,
    showInterstitialAd,
    setTimerRunning,
  };
})();
