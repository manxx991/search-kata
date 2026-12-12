import { cekKata } from './client.mjs';

const word = process.argv[2];
if (!word) {
  console.error('Penggunaan: node integrations/contek-sambungkata/cek-kata.mjs mantan');
  process.exitCode = 1;
} else {
  try {
    console.log(JSON.stringify(await cekKata(word), null, 2));
  } catch (error) {
    console.error(JSON.stringify({ error: error.message, status: error.status ?? null }, null, 2));
    process.exitCode = 1;
  }
}
