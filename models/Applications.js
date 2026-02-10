const mongoose = require('mongoose');

const applicationsSchema = new mongoose.Schema({
  full_name: String,
  email_address: String,
  phone_number: String,
  it_related: Boolean,
  position: String,
  resume: {
    data: Buffer,
    driveFileId: String,
    path: String,
    contentType: String,
    filename: String,
  },
}, {
  collection: 'Applications'
});

module.exports = mongoose.model('Applications', applicationsSchema);