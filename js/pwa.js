(function (global) {
  'use strict';

  var deferredPrompt = null;
  var swRegistration = null;
  var isInstalled = false;

  function detectPlatform() {
    var ua = (navigator.userAgent || '').toLowerCase();
    var isIos = /iphone|ipad|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isSamsung = /samsungbrowser/.test(ua) || /sm-[a-z0-9]+/.test(ua);
    var isAndroid = /android/.test(ua);
    if (isIos) return { id: 'ios', label: 'Apple iPhone / iPad (iOS)' };
    if (isSamsung) return { id: 'android', label: 'Samsung Galaxy / Android' };
    if (isAndroid) return { id: 'android', label: 'Android' };
    return { id: 'desktop', label: 'Computadora / Navegador' };
  }

  function checkStandalone() {
    var matchMediaStand = global.matchMedia && global.matchMedia('(display-mode: standalone)').matches;
    var iosStand = !!navigator.standalone;
    isInstalled = !!(matchMediaStand || iosStand);
    return isInstalled;
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    if (global.location.protocol !== 'http:' && global.location.protocol !== 'https:') {
      return Promise.resolve(null);
    }
    return navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then(function (reg) {
        swRegistration = reg;
        return reg;
      })
      .catch(function () {
        return null;
      });
  }

  function triggerNativeInstall() {
    if (!deferredPrompt) {
      return Promise.resolve({ outcome: 'unavailable' });
    }
    deferredPrompt.prompt();
    return deferredPrompt.userChoice.then(function (choice) {
      if (choice && choice.outcome === 'accepted') {
        deferredPrompt = null;
        isInstalled = true;
      }
      return choice;
    });
  }

  function getDiagnostics() {
    var hasManifest = !!document.querySelector('link[rel="manifest"]');
    var hasAppleIcon = !!document.querySelector('link[rel="apple-touch-icon"]');
    var isSecure = global.isSecureContext || global.location.hostname === 'localhost' || global.location.hostname === '127.0.0.1';
    return {
      platform: detectPlatform(),
      isStandalone: checkStandalone(),
      hasManifest: hasManifest,
      hasAppleIcon: hasAppleIcon,
      swRegistered: !!(swRegistration || (navigator.serviceWorker && navigator.serviceWorker.controller)),
      canPromptInstall: !!deferredPrompt,
      isSecureContext: isSecure,
      origin: global.location.origin || 'file://'
    };
  }

  function init(onChange) {
    checkStandalone();
    global.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (typeof onChange === 'function') onChange(getDiagnostics());
    });
    global.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      isInstalled = true;
      if (typeof onChange === 'function') onChange(getDiagnostics());
    });
    return registerServiceWorker().then(function () {
      if (typeof onChange === 'function') onChange(getDiagnostics());
      return getDiagnostics();
    });
  }

  global.GymPWA = {
    init: init,
    getDiagnostics: getDiagnostics,
    triggerNativeInstall: triggerNativeInstall,
    detectPlatform: detectPlatform
  };
})(window);
