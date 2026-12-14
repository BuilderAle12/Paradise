import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
const rl = createInterface({ input: process.stdin, output: process.stdout });
const p = await rl.question('Contraseña nueva (mínimo 12, se verá en pantalla): ');
rl.close();
if (p.length < 12) { console.error('Demasiado corta'); process.exit(1); }
const salt = randomBytes(16).toString('hex');
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt}:${scryptSync(p, salt, 64).toString('hex')}`);
console.log(`SESSION_SECRET=${randomBytes(32).toString('hex')}`);
