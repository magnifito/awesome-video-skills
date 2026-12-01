// The capture engine advances this page one subframe at a time.
document.fonts.load('700 36px Geist').then(() => {
  window.seek(0);
  window.__motionReady = true;
}).catch(error => { window.__motionError = String(error); });
