const mongoose = require('mongoose');

async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    return false;
  }

  await mongoose.connect(mongoUri);
  return true;
}

module.exports = { connectDatabase };
