const mongoose = require('mongoose');

const adminUserInfoSchema = new mongoose.Schema({
  fname: String,
  lname: String,
  email: String,
  password: String,
  secret_key: String,
  token: String,
  resetPasswordToken: String,
  resetPasswordExpires: Date
}, {
  collection: 'Admin User Info'
});

module.exports = mongoose.model('AdminUserInfo', adminUserInfoSchema);