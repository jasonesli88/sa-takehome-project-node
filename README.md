Created By: Jason Esli  
Created For: Commercial / Mid-Market Customer  
Updated: Sat, 5 Dec 2026

# Quickstart Guide

Quickstart Guide, for more details see Project Setup section below.

```
git clone <project url> && cd sa-takehome-project-node
npm install
```

Rename `sample.env` to `.env` and add your Stripe account's test API keys.

```
npm start
```

Open [http://localhost:3000](http://localhost:3000).

# Payment Element Example in Node.js

This example project showcases how to use the Payment Element in a web application for a simple item purchase and checkout.

# Tech Stack

- Node.js with Express
- Handlebars templating engine
- Bootstrap for CSS

# Prerequisites

- Stripe Sandbox account
- Node.js LTS versions 22, 24, or 26, with npm ([nodejs.org](https://nodejs.org/en))
- macOS, Windows WSL, or a Linux distribution that can run Node.js
- Internet connection to download packages via npm

# 1. Project Setup (Build, Configure & Run)

Important: Use Stripe Sandbox API keys for testing. Do not use live API keys.

## 1.1 Stripe API Keys Setup

Rename `sample.env` to `.env`, then add your Stripe Sandbox API keys.

```
STRIPE_SECRET_KEY
STRIPE_PUBLISHABLE_KEY
```

Find the keys as follows:

1. Log in to your Stripe account at [Stripe.com](https://stripe.com).
2. Click your account name in the top left and select Switch to Sandbox, then choose the sandbox to use.
3. On the home screen, open Developers in the bottom left and select API Keys.
4. Copy the publishable key at the top right into `STRIPE_PUBLISHABLE_KEY`. Copy the secret key under Secret Keys into `STRIPE_SECRET_KEY`.

The Dashboard layout can change. See [What are Stripe API keys and how do I find them?](https://support.stripe.com/questions/what-are-stripe-api-keys-and-how-to-find-them)

## 1.2 Install Required Packages via npm

```
npm install
```

This installs the required packages, including Express and Express-Handlebars.

## 1.3 Running the Application

```
npm start
```

The app listens on port 3000. Open [http://localhost:3000](http://localhost:3000).

## 1.4 How to Test

The bookshop lists books that can be purchased with the Payment Element.

### Credit Card Payment

Select a book and enter a test email address.

Use these test cards:

- Visa: 4242 4242 4242 4242
- Mastercard: 5555 5555 5555 4444
- CVC: any 3 digits
- Expiry date: any future date

# 2. How It Works (Architecture & Structure)

The Payment Element mounts a secure card form in an iframe on each product's checkout page.

## 2.1 Project Structure

```
sa-takehome-project-node/
│
├── public/                      Static files served to the browser
│   ├── css/
│   │   └── custom.css           Page styles
│   │
│   └── js/
│       ├── checkout.js          Mounts the Payment Element and confirms payment
│       └── custom.js            Turns cent amounts into dollars
│
├── views/                       Handlebars templates
│   ├── layouts/
│   │   └── main.hbs             Shared page layout
│   │
│   ├── checkout.hbs             Email field and Payment Element mount point
│   ├── index.hbs                Shop. Each book links to /checkout?item=
│   └── success.hbs              Payment Intent ID when the session is paid
│
├── app.js                       Server. Book prices, Checkout Session, receipt cookie
├── package.json                 Dependencies. npm start runs the app
├── sample.env                   Stripe key names. Copy to .env
└── README.md                    Setup and how the app works
```

## 2.2 Relevant Stripe APIs & SDKs

- [Checkout Sessions API](https://docs.stripe.com/api/checkout/sessions). The server creates a session (`mode: payment`, `ui_mode: elements`) and later retrieves it to read the Payment Intent ID.
- [Payment Element](https://docs.stripe.com/payments/payment-element). The card form runs in a Stripe iframe on the checkout page.
- [Stripe Node SDK](https://github.com/stripe/stripe-node) (`stripe` 23). Server-side calls with the secret key.
- [Stripe.js](https://docs.stripe.com/js). The browser calls `initCheckoutElementsSdk` and `confirm()` with the publishable key.

## 2.3 How It Is Architected

### Key Points

- The Payment Element is mounted in the browser as a form.
- Card details are sent to Stripe directly.

### Payment Flow

```
Browser                         Express (app.js)                 Stripe
-------------------------       -------------------------        -------------------------
index.hbs                       Book prices (cents)              Checkout Session
checkout.hbs                    Creates the session              Payment Element iframe
Stripe.js (publishable key)     Secret key stays here            PaymentIntent
success.hbs                     Reads the receipt cookie
        |                               |                                |
        |  GET /checkout?item=          |                                |
        |------------------------------>|  sessions.create               |
        |                               |------------------------------->|
        |  page + client_secret         |                                |
        |  Set-Cookie: checkout         |<-------------------------------|
        |<------------------------------|                                |
        |  confirm()                    |                                |
        |--------------------------------------------------------------->|
        |  redirect /success/return     |                                |
        |<---------------------------------------------------------------|
        |  302 /success                 |  sessions.retrieve             |
        |------------------------------>|------------------------------->|
        |  Payment Intent ID if paid    |                                |
        |<------------------------------|                                |
```

### Payment Flow Notes

- Each purchase button links to `/checkout?item=`. The server sets the price and creates the Checkout Session.
- The browser mounts the Payment Element and calls `confirm()`. The card data stays in Stripe's iframe.
- Stripe sends the browser to `/success/return`, which redirects to `/success` with no session ID in the URL.
- `/success` reads the cookie and shows the Payment Intent ID only when the session is complete and paid.

## 3. How to Extend for Production Use

- This demo showcases the Payment Element. It is not a production-grade application.
- Prices and product details are defined manually in the frontend. Move them to a backend API and a database so the application is more robust and easier to extend.

## 3.1 Security Notes

- `STRIPE_PUBLISHABLE_KEY` (`pk_`) is meant for the browser. It identifies the Stripe account. It cannot create charges or refunds.
- `STRIPE_SECRET_KEY` (`sk_`) stays on the server, in `.env`. It creates the Checkout Session and retrieves the payment. Do not commit it or send it to the page.
- The Checkout `client_secret` is sent to the browser so that page can mount the Payment Element and confirm that one session. It does not expose the card number or let the browser set a new price. Keep it out of the URL and out of logs. The checkout response is `Cache-Control: no-store`.
- Card details are typed into Stripe's iframe, not into this app.
- The receipt is tied to an `HttpOnly` cookie. A copied `/success` link does not show the Payment Intent ID. `?session_id=` is ignored.
- `/success` shows the Payment Intent ID only after the server retrieves the session and sees `complete` and `paid`.
- The cookie is marked `Secure` on HTTPS. On local HTTP it is not, or the browser would drop it.

## 4. Common Errors & Troubleshooting Steps

### Incorrect Node.js Version

`npm start` fails, or `npm install` reports an engine error. Run `node --version`. Use Node.js 22, 24, or 26. Node.js 26 is the recommended Active LTS as of this project's date. Install it from [nodejs.org](https://nodejs.org/en), then run `npm install` again.

### Node.js or npm Is Not Installed

`node` or `npm` is not found in the terminal. Install Node.js LTS, which includes npm. Open a new terminal and confirm with `node --version` and `npm --version`.

### The Browser Blocks All Cookies

Checkout can still load, but `/success` says the payment could not be confirmed. The Payment Intent ID is stored in an `HttpOnly` cookie, not in the URL. Allow cookies for this site, test again, and open the success page in the same browser.

### The Browser Blocks External Scripts or Iframes

The page loads, but the Payment Element form never appears. Stripe.js, the Payment Element iframe, Bootstrap, and jQuery all come from other hosts. Allow [js.stripe.com](https://js.stripe.com) and the CDN scripts, then reload `/checkout`. A strict content blocker or a disabled iframe setting is the usual cause.
