const express = require('express');
const router = express.Router();
require('dotenv').config();
const brevo = require('@getbrevo/brevo');

// GET route to fetch subscribers from Brevo
router.get('/', async (req, res) => {
  const contactAPI = new brevo.ContactsApi();
  contactAPI.authentications.apiKey.apiKey = process.env.BREVO_API_KEY;

  try {
    const response = await contactAPI.getContacts();
    const contacts = response.body.contacts || [];
    const activeContacts = contacts.filter(contact => !contact.emailBlacklisted);
    res.status(200).json(activeContacts);
  } catch (error) {
    res.status(500).send({ error: 'Failed to fetch contacts from Brevo.' })
  }
});

// POST route for adding emails to contacts in Brevo
router.post('/', async (req, res) => {
  const { sub_email } = req.body;

  const contactAPI = new brevo.ContactsApi();
  contactAPI.authentications.apiKey.apiKey = process.env.BREVO_API_KEY;

  const contact = new brevo.CreateContact();
  contact.email = sub_email;
  contact.listIds = [Number(process.env.BREVO_LIST_ID)];

  try {
    await contactAPI.createContact(contact);
    res.status(200).send({ message: 'Email Send!' });
  } catch (error) {
    if (error.status === 400) {
      try {
        const existingContact = await contactAPI.getContactInfo(sub_email);
        if (existingContact.body.emailBlacklisted) {
          const updateContact = new brevo.UpdateContact();
          updateContact.emailBlacklisted = false;
          await contactAPI.updateContact(sub_email, updateContact);
          return res.status(200).json({ message: 'Re-subscribed successfully!' });
        } else {
          console.error('Already exists error: ', error);
          return res.status(400).json({ error: 'You are already subscribed.', error });
        }
      } catch (innerError) {
        console.error(innerError);
        return res.status(400).json({ error: 'Failed to re-subscribe.' })
      }
    }
    console.error('Error while creating contact:', error);
    res.status(500).send({ error: 'Failed to send email.' });
  }
});

// Sending subscriber mail using brevo
router.post('/sentSubscribe', async (req, res) => {
  const { sub_email } = req.body;

  const apiInstance = new brevo.TransactionalEmailsApi();
  apiInstance.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

  // Create email instance
  const sendSmtpEmail = new brevo.SendSmtpEmail();
  sendSmtpEmail.sender = {
    name: process.env.SENDER_NAME,
    email: process.env.SENDER_EMAIL,
  };
  sendSmtpEmail.to = [{ email: sub_email, name: "Subscriber" }];
  sendSmtpEmail.subject = "Welcome to MakeDreams Technologies Newsletter!";
  sendSmtpEmail.htmlContent = `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Welcome to MakeDreams Technologies</h2>

        <p>Thank you for subscribing to our newsletter! We're excited to have you as part of our growing community.</p>

        <p>You'll now receive updates on:</p>
        <ul>
          <li>Exclusive company news and announcements</li>
          <li>New product launches and feature updates</li>
          <li>Industry trends and expert tips</li>
        </ul>

        <p>At MakeDreams Technologies, we are committed to building innovative solutions that empower businesses to grow smarter and faster.</p>

        <p>If you ever have questions or want to collaborate, feel free to reach out to us.</p>

        <p>Stay tuned for exciting updates!</p>

        <br/>

        <p>Best Regards,<br/>
        <strong>MakeDreams Technologies Team</strong></p>
      </body>
    </html>
  `;

  // Create email instance
  const sendSmtpEmailCEO = new brevo.SendSmtpEmail();

  sendSmtpEmailCEO.sender = {
    name: process.env.SENDER_NAME,
    email: process.env.SENDER_EMAIL,
  };
  sendSmtpEmailCEO.to = [{ email: process.env.COMPANY_EMAIL }];
  sendSmtpEmailCEO.bcc = [{ email: process.env.CEO_EMAIL }];
  sendSmtpEmailCEO.subject = "Someone subscribered to Makedreams Technologies Newsletter";
  sendSmtpEmailCEO.htmlContent = `
    <html>
      <body>
        <h3>Someone subscribered to Makedreams Technologies Newsletter</h3>
        <p>Subscriber's email: ${sub_email}</p>
      </body>
    </html>
  `;

  try {
    await apiInstance.sendTransacEmail(sendSmtpEmail);
    await apiInstance.sendTransacEmail(sendSmtpEmailCEO);
    res.status(200).json({ message: "Subscription successful!" });
  } catch (error) {
    console.error("Error sending email:", error.response?.body || error);
    res.status(500).json({ error: "Failed to send email" });
  }
});

// GET route to fetch unsubscribers from SendGrid
// router.get('/unsubscribes', async (req, res) => {
//   try {
//     const request = {
//       url: `/v3/suppression/unsubscribes`,
//       method: "GET",
//     };

//     const [response, body] = await sgClient.request(request);
//     res.status(200).json({ unsubscribes: body });
//   } catch (error) {
//     console.error("Error fetching unsubscribe list:", error.response?.body || error.message);
//     res.status(500).json({ error: 'Failed to fetch unsubscribe list from SendGrid.' });
//   }
// });

module.exports = router;