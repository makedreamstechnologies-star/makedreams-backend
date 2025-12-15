const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');
const verifyCaptcha = require('../utils/verifyCaptcha');
const brevo = require('@getbrevo/brevo');

//POST route to post data
router.post('/', async (req, res) => {
  try {
    const { full_name, email_address, message, spam_detect, captcha_token } = req.body;

    if (spam_detect) {
      return res.status(400).json({ error: 'Spam detected' });
    }

    const isHuman = await verifyCaptcha(captcha_token);

    if (!isHuman) {
      return res.status(400).json({ error: 'Captcha verification failed' });
    }

    const contact = new Contact({ full_name, email_address, message });
    await contact.save();
    res.status(201).json({ message: 'Message submitted Successfully!' });
  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

// Sending mail using brevo
router.post('/sentEmail', async (req, res) => {
  const { full_name, email_address, message } = req.body;
  
  const apiInstance = new brevo.TransactionalEmailsApi();
  apiInstance.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

  // Create email instance
  const sendSmtpEmail = new brevo.SendSmtpEmail();

  sendSmtpEmail.sender = {
    name: process.env.SENDER_NAME,
    email: process.env.SENDER_EMAIL,
  };
  sendSmtpEmail.to = [{ email: process.env.COMPANY_EMAIL }];
  sendSmtpEmail.bcc = [{ email: process.env.CEO_EMAIL }];
  sendSmtpEmail.subject = "Someone send a message from Makedreams Technologies Website";
  sendSmtpEmail.htmlContent = `
    <html>
      <body>
        <h3>Someone send a message from Makedreams Technologies Website</h3>
        <p>Sender's details:- </p>
        <p>Name: ${full_name}</p>
        <p>Email: ${email_address}</p>
        <p>Message: ${message}</p>
      </body>
    </html>
  `;

  try {
    await apiInstance.sendTransacEmail(sendSmtpEmail);
    res.status(200).json({ message: "Email sent successful!" });
  } catch (error) {
    console.error("Error sending email:", error.response?.body || error);
    res.status(500).json({ error: "Failed to send email" });
  }
});

// GET route to fetch contact details
router.get('/', async (req, res) => {
    try {
      const contact = await Contact.find().lean();
      res.status(200).json(contact);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch Contact details' });
    }
});

// DELETE route to remove a contact by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedContact = await Contact.findByIdAndDelete(id);
    if (!deletedContact) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    res.status(200).json({ message: 'Contact Details deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Contact Details' });
  }
});

// DELETE route to remove all contacts
router.delete('/', async (req, res) => {
  try {
    await Contact.deleteMany();
    res.status(200).json({ message: 'All Contact Details deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Contact Details' });
  }
});

module.exports = router;