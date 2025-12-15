const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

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

adminUserInfoSchema.methods.generateToken = async function() {
  try {
    return jwt.sign(
      {
        adminId: this._id.toString(),
        email: this.email
      },
      process.env.JWT_SECRET_KEY,
      {
        expiresIn: "1d",
      }
    )
  } catch (error) {
    console.error(error);
  }
}

module.exports = mongoose.model('AdminUserInfo', adminUserInfoSchema);