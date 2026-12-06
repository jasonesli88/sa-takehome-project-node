const express = require('express');
const path = require('path');
const exphbs = require('express-handlebars');
require('dotenv').config();

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const BOOKS = {
  '1': {
    title: 'The Art of Doing Science and Engineering',
    amount: 2300
  },
  '2': {
    title: 'The Making of Prince of Persia: Journals 1985-1993',
    amount: 2500
  },
  '3': {
    title: 'Working in Public: The Making and Maintenance of Open Source',
    amount: 2800
  }
};

const CHECKOUT_COOKIE = 'checkout';
const SESSION_ID_PATTERN = /^cs_(test|live)_[A-Za-z0-9]+$/;
const PAYMENT_INTENT_ID_PATTERN = /^pi_[A-Za-z0-9]+$/;

var app = express();

app.engine('hbs', exphbs({
  defaultLayout: 'main',
  extname: '.hbs'
}));
app.set('view engine', 'hbs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({}));

function originOf(req) {
  const forwarded = req.get('x-forwarded-proto');
  const proto = req.secure || forwarded === 'https' ? 'https' : 'http';
  return proto + '://' + req.get('host');
}

function readCheckoutCookie(req) {
  const header = req.headers.cookie;
  if (!header) return null;

  const parts = header.split(';');
  for (let i = 0; i < parts.length; i++) {
    const separator = parts[i].indexOf('=');
    if (separator === -1) continue;
    const name = parts[i].slice(0, separator).trim();
    if (name !== CHECKOUT_COOKIE) continue;
    let value;
    try {
      value = decodeURIComponent(parts[i].slice(separator + 1).trim());
    } catch (err) {
      return null;
    }
    return SESSION_ID_PATTERN.test(value) ? value : null;
  }
  return null;
}

function setCheckoutCookie(res, req, sessionId) {
  const secure = req.secure || req.get('x-forwarded-proto') === 'https';
  const pieces = [
    CHECKOUT_COOKIE + '=' + encodeURIComponent(sessionId),
    'HttpOnly',
    'SameSite=Lax',
    'Path=/success',
    'Max-Age=1800'
  ];
  if (secure) pieces.push('Secure');
  res.append('Set-Cookie', pieces.join('; '));
}

function setReceiptHeaders(res) {
  res.set('Cache-Control', 'no-store');
  res.set('Referrer-Policy', 'no-referrer');
}

async function paidPaymentIntentId(sessionId) {
  if (!sessionId) return null;

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (err) {
    console.error('Unable to retrieve Checkout Session');
    return null;
  }

  if (session.status !== 'complete' || session.payment_status !== 'paid') {
    return null;
  }

  const paymentIntent = session.payment_intent;
  const id = typeof paymentIntent === 'string' ? paymentIntent : paymentIntent && paymentIntent.id;
  if (typeof id === 'string' && PAYMENT_INTENT_ID_PATTERN.test(id)) return id;
  return null;
}

app.get('/', function(req, res) {
  res.render('index');
});

app.get('/checkout', async function(req, res) {
  const book = BOOKS[req.query.item];
  if (!book) {
    res.render('checkout', { error: 'No item selected' });
    return;
  }

  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PUBLISHABLE_KEY) {
    res.render('checkout', { error: 'Stripe is not configured' });
    return;
  }

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      mode: 'payment',
      ui_mode: 'elements',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: book.amount,
          product_data: { name: book.title }
        }
      }],
      return_url: originOf(req) + '/success/return'
    });
  } catch (err) {
    console.error('Unable to create Checkout Session');
    res.render('checkout', { error: 'Unable to start checkout' });
    return;
  }

  res.set('Cache-Control', 'no-store');
  setCheckoutCookie(res, req, session.id);
  res.render('checkout', {
    title: book.title,
    amount: book.amount,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    clientSecret: session.client_secret
  });
});

app.get('/success/return', function(req, res) {
  setReceiptHeaders(res);
  res.redirect(302, '/success');
});

app.get('/success', async function(req, res) {
  setReceiptHeaders(res);
  const paymentIntentId = await paidPaymentIntentId(readCheckoutCookie(req));
  res.render('success', { paymentIntentId: paymentIntentId });
});

app.listen(3000, () => {
  console.log('Getting served on port 3000');
});
