function initCheckout() {
  var form = document.querySelector('form[name="payment-form"]');
  if (!form || !form.dataset.clientSecret) return;

  var errors = document.getElementById('payment-errors');
  if (!window.Stripe) {
    errors.textContent = 'Payment form failed to load.';
    return;
  }

  var button = form.querySelector('button[type="submit"]');
  var stripe = Stripe(form.dataset.publishableKey);
  var checkout;
  try {
    checkout = stripe.initCheckoutElementsSdk({
      clientSecret: form.dataset.clientSecret
    });
    checkout.createPaymentElement().mount('#payment-element');
  } catch (err) {
    errors.textContent = err.message;
    return;
  }

  function showSessionTotal(session) {
    // Reading the formatted total is required before confirm().
    var formatted = session.total.total.amount;
    var minor = session.total.total.minorUnitsAmount;
    var divisor = session.minorUnitsAmountDivisor || 100;
    if (!formatted || typeof minor !== 'number') return;
    var plain = '$' + (minor / divisor).toFixed(2);
    var amounts = document.getElementsByClassName('amount');
    for (var i = 0; i < amounts.length; i++) {
      amounts[i].textContent = plain;
    }
  }

  checkout.on('change', function (session) {
    showSessionTotal(session);
  });

  checkout.loadActions().then(function (result) {
    if (result.type === 'success') showSessionTotal(result.actions.getSession());
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    errors.textContent = '';

    var email = document.getElementById('email').value.trim();
    if (!email) {
      errors.textContent = 'Enter an email address.';
      return;
    }

    button.disabled = true;
    checkout.loadActions().then(function (loadActionsResult) {
      if (loadActionsResult.type !== 'success') {
        errors.textContent = loadActionsResult.error.message;
        button.disabled = false;
        return null;
      }

      var actions = loadActionsResult.actions;
      var session = actions.getSession();
      showSessionTotal(session);
      return actions.confirm({ email: email });
    }).then(function (result) {
      if (!result || result.type !== 'error') return;
      errors.textContent = result.error.message;
      button.disabled = false;
    }).catch(function () {
      errors.textContent = 'Unable to confirm payment.';
      button.disabled = false;
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCheckout);
} else {
  initCheckout();
}
