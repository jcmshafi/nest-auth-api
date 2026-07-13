const crypto = require('crypto');
const http = require('http');

// Define webhook configuration
const secret = 'my_local_super_secret_webhook_key';
const url = 'http://localhost:5000/webhooks/dojo';

// Retrieve payment intent ID from command line arguments, or use a default placeholder
const paymentIntentId = process.argv[2];

if (!paymentIntentId) {
  console.log('Usage: node test-webhook.js <payment_intent_id>');
  console.log('Example: node test-webhook.js pi_sandbox_your_id_here');
  process.exit(1);
}

// Payload object
const payload = {
  event: 'payment_intent.status_updated',
  accountId: 'acc_test',
  createdAt: new Date().toISOString(),
  data: {
    paymentIntentId: paymentIntentId,
    paymentStatus: 'Captured', // Change this status if you want to test other states like 'Failed' or 'Refunded'
  },
};

const bodyString = JSON.stringify(payload);

// Calculate Dojo signature format
const computedHash = crypto
  .createHmac('sha256', secret)
  .update(bodyString)
  .digest();

const signatureString = Array.from(computedHash)
  .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
  .join('-');

const signatureHeader = `sha256=${signatureString}`;

console.log('==================================================');
console.log('               DOJO TEST WEBHOOK                  ');
console.log('==================================================');
console.log('Target URL:      ', url);
console.log('Webhook Secret:  ', secret);
console.log('PaymentIntent ID:', paymentIntentId);
console.log('\n--- HEADERS ---');
console.log('Content-Type:   application/json');
console.log('Dojo-Signature: ', signatureHeader);
console.log('\n--- RAW BODY ---');
console.log(bodyString);
console.log('\n--------------------------------------------------');
console.log('Sending request to local server...');

const parsedUrl = new URL(url);
const req = http.request(
  {
    hostname: parsedUrl.hostname,
    port: parsedUrl.port,
    path: parsedUrl.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Dojo-Signature': signatureHeader,
    },
  },
  (res) => {
    let data = '';
    res.on('data', (chunk) => (data += chunk));
    res.on('end', () => {
      console.log('==================================================');
      console.log(`Server Status:   ${res.statusCode}`);
      console.log(`Server Response: ${data}`);
      console.log('==================================================');
    });
  },
);

req.on('error', (err) => {
  console.error('Request failed:', err.message);
});

req.write(bodyString);
req.end();
