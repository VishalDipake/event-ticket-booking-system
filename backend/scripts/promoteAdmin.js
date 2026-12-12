const mongoose = require('mongoose');

const User = require('../src/models/User');
const { mongoUri } = require('../src/config/env');

function safeError(message) {
  const error = new Error(message);
  error.isSafeToDisplay = true;
  return error;
}

async function promoteExistingUser() {
  const targetEmail = process.env.ADMIN_EMAIL;
  if (typeof targetEmail !== 'string' || !targetEmail.trim()) {
    throw safeError('Set ADMIN_EMAIL to the email address of an existing registered user.');
  }

  const email = targetEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw safeError('ADMIN_EMAIL must contain a valid email address.');
  }

  if (!mongoUri) {
    throw safeError('MONGODB_URI is not configured. Set it in backend/.env before running this script.');
  }

  await mongoose.connect(mongoUri);
  try {
    const user = await User.findOne({ email }).select('role');
    if (!user) {
      throw safeError('No registered user was found for ADMIN_EMAIL. Register that account first, then rerun the script.');
    }

    if (user.role === 'admin') {
      console.log('The account already has the admin role; no changes were made.');
      return;
    }

    const result = await User.updateOne(
      { _id: user._id },
      { $set: { role: 'admin' } },
    );

    if (result.matchedCount !== 1) {
      throw safeError('The account no longer exists; no promotion was completed.');
    }

    console.log(result.modifiedCount === 1
      ? 'The existing account was promoted to admin.'
      : 'The account already has the admin role; no changes were made.');
  } finally {
    await mongoose.disconnect();
  }
}

promoteExistingUser().catch((error) => {
  if (error.isSafeToDisplay) {
    console.error(`Admin promotion failed: ${error.message}`);
  } else {
    console.error('Admin promotion failed because of a database error. Check backend/.env and MongoDB availability.');
  }
  process.exitCode = 1;
});
