import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const ODOO_URL = process.env.ODOO_URL;
const ODOO_DB = process.env.ODOO_DB;
const ODOO_USER = process.env.ODOO_USER;
const ODOO_API_KEY = process.env.ODOO_API_KEY;

async function odooRPC(url, params) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'call', params }),
  });
  return res.json();
}

app.post('/api/submit-form', async (req, res) => {
  try {
    // Step 1: Authenticate
    const auth = await odooRPC(`${ODOO_URL}/jsonrpc`, {
      service: 'common',
      method: 'authenticate',
      args: [ODOO_DB, ODOO_USER, ODOO_API_KEY, {}],
    });
    const uid = auth.result;
    if (!uid) return res.status(401).json({ error: 'Odoo auth failed' });

    // Step 2: Create record
    const record = await odooRPC(`${ODOO_URL}/jsonrpc`, {
      service: 'object',
      method: 'execute_kw',
      args: [
        ODOO_DB, uid, ODOO_API_KEY,
        'crm.lead', 'create',
        [{ 
          name: req.body.name,
          email_from: req.body.email,
          phone: req.body.phone,
          description: req.body.message,
        }],
      ],
    });

    res.json({ success: true, id: record.result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 3000);
