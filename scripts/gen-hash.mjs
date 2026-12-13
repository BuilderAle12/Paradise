// Uso: npm run gen:hash -- "contraseña de al menos 10 caracteres"
import { hashPassword } from "../server/auth.js";
const pw = process.argv[2];
if (!pw || pw.length < 10) {
  console.error('Uso: npm run gen:hash -- "contraseña de al menos 10 caracteres"');
  process.exit(1);
}
console.log(hashPassword(pw));
