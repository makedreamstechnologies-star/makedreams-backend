const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  full_name: String,
  email_address: String,
  message: String,
}, {
  collection: 'Messages'
});

module.exports = mongoose.model('Contact', contactSchema);