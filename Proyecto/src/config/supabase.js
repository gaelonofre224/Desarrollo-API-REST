const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const rawUrl = process.env.SUPABASE_URL || '';
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
const supabaseKey = process.env.SUPABASE_KEY || '';

let supabase = null;

if (
  supabaseUrl &&
  supabaseKey &&
  !supabaseUrl.includes('PEGA_AQUI') &&
  !supabaseKey.includes('PEGA_AQUI')
) {
  supabase = createClient(supabaseUrl, supabaseKey);
}

module.exports = supabase;
