import { MongoClient, ObjectId } from 'mongodb';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const identifier = process.argv[2]?.trim();
if (!identifier) {
  console.error('Usage: npm run make-admin -- <email|user-id>');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Missing MONGODB_URI (set it in .env or the environment)');
  process.exit(1);
}

const dbName = process.env.MONGODB_DB || 'pizzahub01';
const isObjectId = /^[a-f\d]{24}$/i.test(identifier);
const filter = isObjectId
  ? { _id: new ObjectId(identifier) }
  : {
      email: {
        $regex: `^${escapeRegex(identifier)}$`,
        $options: 'i',
      },
    };

const client = new MongoClient(uri);

try {
  await client.connect();
  const users = client.db(dbName).collection('user');
  const user = await users.findOne(filter, {
    projection: { email: 1, name: 1, role: 1 },
  });

  if (!user) {
    console.error(`User not found in ${dbName}.user: ${identifier}`);
    process.exitCode = 1;
  } else if (user.role === 'admin') {
    console.log(`${user.email} (${user._id}) is already an admin.`);
  } else {
    await users.updateOne(
      { _id: user._id },
      { $set: { role: 'admin', updatedAt: new Date() } },
    );
    console.log(
      `Promoted ${user.email} (${user._id}) from "${user.role ?? 'unset'}" to "admin".`,
    );
  }
} catch (error) {
  console.error(`Failed to update admin role: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.close();
}
