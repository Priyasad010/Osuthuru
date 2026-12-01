// After returning from PayHere: look again a few times while the payment result is on its way.
(() => {
    const key = 'paymentChecks:' + location.pathname;
    const done = Number(sessionStorage.getItem(key) || 0);
    if (done >= 6) {
        return;
    }
    setTimeout(() => {
        sessionStorage.setItem(key, String(done + 1));
        location.reload();
    }, 5000);
})();
