const express = require('express');
const router = express.Router();
const AdminUserInfo = require('../models/AdminUserInfo');
const ForgetPasswordAttempts = require('../models/ForgetPasswordAttempts');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const verifyCaptcha = require('../utils/verifyCaptcha');
const brevo = require('@getbrevo/brevo');

// Set SendGrid API key
// const sgMail = require('@sendgrid/mail');
// sgMail.setApiKey(process.env.SENDGRID_API_KEY);
// const sgClient = require('@sendgrid/client');
// sgClient.setApiKey(process.env.SENDGRID_API_KEY);

// POST route to handle user form submission
router.post('/register', async (req, res) => {
  try {
    const { fname, lname, email, password, spam_detect, captcha_token } = req.body;

    if (spam_detect) {
      return res.status(400).json({ error: 'Spam detected' });
    }

    const isHuman = await verifyCaptcha(captcha_token);

    if (!isHuman) {
      return res.status(400).json({ error: 'Captcha verification failed' });
    }

    const existingEmail = await AdminUserInfo.findOne({ email }).lean();
    if (existingEmail) {
      return res.status(400).json({ message: 'Email Already Registered' })
    }
    const encryptedPassword = await bcrypt.hash(password, 10);
    const newData = {
      fname,
      lname,
      email,
      password: encryptedPassword,
    }

    const user = new AdminUserInfo(newData);
    await user.save();
    res.status(201).json({ message: 'User Registered' });
    // res.status(201).json({ message: 'User Registered', token: await user.generateToken(), userId: user._id.toString() });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

// POST route to handle login form submission
router.post('/login', async (req, res) => {
  try {
    // Using token authentication
    // const { email, password } = req.body;
    // const admin = await AdminUserInfo.findOne({ email });
    // if (!admin) {
    //   return res.status(400).json({ message: 'Invalid Credentials' })
    // }
    // const comparePass = await bcrypt.compare(password, admin.password);
    // if (!comparePass) {
    //   return res.status(400).json({ message: 'Invalid Credentials' })
    // }
    // const token = jwt.sign({adminId: admin._id, email: admin.email}, process.env.JWT_SECRET_KEY, {
    //   expiresIn: '1d',
    // })
    // res.cookie('token', token, {
    //   httpOnly: true,
    //   secure: true,
    //   sameSite: 'Lax',
    //   signed: true,
    //   maxAge: 1*24*60*60*1000
    // })
    // res.status(200).json({ message: 'Login Successfull', token, adminId: admin._id.toString(), adminDetails: admin });
    // Using session authentication
    // Regenerate session ID for security
    const { email, password, spam_detect, captcha_token } = req.body;

    if (spam_detect) {
      return res.status(400).json({ error: 'Spam detected' });
    }

    const isHuman = await verifyCaptcha(captcha_token);
    console.log('isHuman: ', isHuman);

    if (!isHuman) {
      return res.status(400).json({ error: 'Captcha verification failed' });
    }

    const admin = await AdminUserInfo.findOne({ email }).lean();

    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(400).json({ message: 'Invalid Credentials' });
    }

    // Regenerate session ID for security
    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({ error: 'Session error' })
      }

      req.session.adminId = admin._id;
      // req.session.adminEmail = admin.email;
      // req.session.adminfname = admin.fname;
      // req.session.adminlname = admin.lname;

      req.session.save((err) => {
        if (err) {
          return res.status(500).json({ error: 'Session save failed' });
        }

        return res.status(200).json({ message: 'Login Successful' });
      });

      // res.status(200).json({ message: 'Login Successful' });
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to submit form' });
  }
})

// GET route to fetch login user details
router.get('/adminUser', async (req, res) => {
  try {
    // Using token authentication
    // const token = req.signedCookies.token;
    // if (!token) {
    //   return res.status(400).json({ message: 'Token missing' })
    // }
    // const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    // const user = await AdminUserInfo.findOne({ _id: decoded.adminId}).select('-password');
    // if (!user) {
    //   return res.status(404).json({ message: 'User Not Found' })
    // }
    // res.status(200).json({ user, token });
    // Using session authentication
    console.log('Session: ', req.session);
    if (!req.session.adminId) {
      return res.status(401).json({ message: 'Not Authenticated' })
    }

    const verifyUser = await AdminUserInfo.findById(req.session.adminId).lean();
    if (!verifyUser) {
      return res.status(404).json({ message: 'User not found', verified: false });
    }

    console.log('Verified user: ', verifyUser);

    res.status(200).json({ adminId: verifyUser._id, email: verifyUser.email, fname: verifyUser.fname, lname: verifyUser.lname, verified: true });
    // res.status(200).json({ adminId: req.session.adminId, email: req.session.adminEmail, fname: req.session.adminfname, lname: req.session.adminlname });
  } catch (error) {
    return res.status(500).json({ error: 'Server error', error });
  }
});

// POST route to logout user
router.post('/logout', async (req, res) => {
  try {
    // Using token authentication
    // res.cookie('token', '', {
    //   httpOnly: true,
    //   secure: true,
    //   sameSite: 'Lax',
    //   signed: true,
    //   expires: new Date(0)
    // });
    // res.status(200).json({ message: 'Logged out Successfully' });
    // Using session authentication
    req.session.destroy((err)=>{
      if (err) {
        return res.status(500).json({ error: 'Logout failed' })
      }
      res.clearCookie('admin_session');
      res.status(200).json({ message: 'Logged out Successfully' });
    })
  } catch (error) {
    return res.status(500).json({ error: 'Server error', error });
  }
});

// Sending subscriber mail
// POST route to forgot password
router.post('/forgot-password', async (req, res) => {
  try{
    const { email } = req.body;
    const user = await AdminUserInfo.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email' })
    }

    // Check and update email send attempts
    const now = new Date();
    let attempt = await ForgetPasswordAttempts.findOne({ email });

    if (attempt) {
      const hoursPassed = (now - attempt.firstAttempt) / (1000 * 60 * 60);

      if (attempt.count >= 3 && hoursPassed < 24) {
        const hoursLeft = (24 - hoursPassed).toFixed(1);
        res.set('Retry-After', Math.ceil((24 - hoursPassed) * 3600)); // seconds
        return res.status(429).json({
          success: false,
          message: `You've reached the 3 email limit. Try again in ${hoursLeft} hour(s).`
        });
      }

      if (hoursPassed >= 24) {
        // Reset after 24 hours
        attempt.count = 1;
        attempt.firstAttempt = now;
      } else {
        attempt.count += 1;
      }

      attempt.lastAttempt = now;
      await attempt.save();
    } else {
      // First attempt
      attempt = new ForgetPasswordAttempts({
        email,
        count: 1,
        firstAttempt: now,
        lastAttempt: now
      });
      await attempt.save();
    }

    // Using token authentication
    // const token = jwt.sign({userId: user._id, email: user.email}, process.env.JWT_SECRET_KEY, { expiresIn: '15m'});
    // const resetLink = `${process.env.CLIENT_API_KEY}:5173/admin/reset-password/${user._id}/${token}`;
    // Using session authentication
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 15*60*1000;
    await user.save();

    const resetLink = `${process.env.CLIENT_API_KEY}:5173/admin/reset-password/${resetToken}`;

    const apiInstance = new brevo.TransactionalEmailsApi();
    apiInstance.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

    const sendSmtpEmail = new brevo.SendSmtpEmail();

    sendSmtpEmail.sender = {
      name: process.env.SENDER_NAME,
      email: process.env.SENDER_EMAIL,
    };
    sendSmtpEmail.to = [{ email: email }];
    sendSmtpEmail.subject = "Reset Password Link";
    sendSmtpEmail.htmlContent = `<p>Click <a href='${resetLink}'>here</a> to reset your password</p>`;

    await apiInstance.sendTransacEmail(sendSmtpEmail);

    // Email data
    // const msg = {
    //   to: user.email,
    //   from: process.env.SENDER_EMAIL,
    //   subject: 'Reset Password Link',
    //   html: `<p>Click <a href='${resetLink}'>here</a> to reset your password</p>`,
    // };

    // // Send the email
    // await sgMail.send(msg);

    // res.status(200).send({ message: 'Email Send', sendEmail: user.email, token });
    res.status(200).send({ message: 'Email Send', sendEmail: user.email, resetToken });
  } catch (error) {
    console.error("error: ", error);
    return res.status(500).json({ error: 'Server error', error });
  }
})

// PATCH route to update the password
router.patch('/reset-password/:token', async (req, res) => {
  try {
    // Using token authentication
    // const { id, token } = req.params;
    // const { password } = req.body;

    // const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    // if (decoded.userId !== id) {
    //   return res.status(401).json({ message: 'Invalid token' })
    // }

    // const encryptedPassword = await bcrypt.hash(password, 10);

    // const updatedUser = await AdminUserInfo.findByIdAndUpdate(id, { password: encryptedPassword }, { new: true }).select('-password');

    // if (!updatedUser) {
    //   return res.status(404).json({ message: 'User not found' })
    // }

    // res.status(200).json({ message: `User's password updated successfully` });
    // Using session authentication
    const { token } = req.params;
    const { password } = req.body;
    const user = await AdminUserInfo.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: Date.now() } });
    if (!user) {
      return res.status(400).json({ message: 'Invalid link or reset token expired' })
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error', error });
  }
})

module.exports = router;