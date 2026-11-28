/**
 * Creates the first admin user (sign-up is admin-only, so you need one to log in).
 * Reads ADMIN_USERNAME / ADMIN_PASSWORD from .env, or from the command line:
 *   npm run admin:create
 *   npm run admin:create -- <username> <password>
 * If the user already exists, it is promoted to admin and its password is reset.
 */
import * as bcrypt from 'bcrypt';
import dataSource from '../ormconfig';
import { User } from '../src/users/domain/entities/user.entity';
import { Role } from '../src/users/domain/enums/role.enum';

async function main() {
  const username = process.argv[2] || process.env.ADMIN_USERNAME;
  const password = process.argv[3] || process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    console.error('Set ADMIN_USERNAME and ADMIN_PASSWORD in .env, or pass: <username> <password>');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('Password must be at least 8 characters.');
    process.exit(1);
  }

  await dataSource.initialize();
  const repo = dataSource.getRepository(User);
  const hashed = await bcrypt.hash(password, 10);

  const existing = await repo.findOne({ where: { username } });
  if (existing) {
    await repo.update(existing.id, { password: hashed, role: Role.ADMIN });
    console.log(`Updated existing user '${username}': role=admin, password reset.`);
  } else {
    await repo.save(repo.create({ name: username, username, password: hashed, role: Role.ADMIN }));
    console.log(`Created admin user '${username}'.`);
  }
  await dataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
