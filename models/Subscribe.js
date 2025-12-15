const mongoose = require('mongoose');

const subscribeSchema = new mongoose.Schema({
  sub_email: { type: String, required: true },
}, {
  collection: 'Subscribers'
});

module.exports = mongoose.model('Subscribe', subscribeSchema);