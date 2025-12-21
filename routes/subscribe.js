const express = require('express');
const router = express.Router();
const Subscribe = require('../models/Subscribe');
require('dotenv').config();
const brevo = require('@getbrevo/brevo');
// const { MailerSend, EmailParams, Sender, Recipient } = require('mailersend');

//POST route to subscribe to the newsletter
// router.post('/', async (req, res) => {
//   try {
//     const { sub_email } = req.body;

//     const existing = await Subscribe.findOne({ sub_email });
//     if (existing) {
//       return res.status(400).json({ error: 'You are already subscribed.' });
//     }

//     const subscribe = new Subscribe({ sub_email });
//     await subscribe.save();

//     res.status(201).json({ message: 'Subscription successful' });
//   } catch (error) {
//     console.error('Subscription error:', error);
//     res.status(500).json({ error: 'Failed to subscribe' });
//   }
// });

// GET route to fetch subscribers
// router.get('/', async (req, res) => {
//   try {
//     const subscribe = await Subscribe.find();
//     res.status(200).json(subscribe);
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to fetch Subscribers details' });
//   }
// });

// // GET route to download subscribers emails
// const { Parser } = require('json2csv');

// router.get('/download', async (req, res) => {
//   try {
//     const subscribers = await Subscribe.find().select('sub_email -_id');

//     if (subscribers.length === 0) {
//       return res.status(404).json({ error: 'No subscribers found' });
//     }

//     const json2csvParser = new Parser({ fields: ['sub_email'] });
//     const csv = json2csvParser.parse(subscribers);

//     res.header('Content-Type', 'text/csv');
//     res.attachment('subscribers.csv');
//     return res.send(csv);
//   } catch (error) {
//     console.error('CSV export error:', error);
//     res.status(500).json({ error: 'Failed to export subscribers' });
//   }
// });

//To store in SendGrid
// Set SendGrid API key
// const sgMail = require('@sendgrid/mail');
// sgMail.setApiKey(process.env.SENDGRID_API_KEY);
// const sgClient = require('@sendgrid/client');
// sgClient.setApiKey(process.env.SENDGRID_API_KEY);

// GET route to fetch subscribers from SendGrid
// router.get('/', async (req, res) => {
//   try {
//     const request = {
//       method: 'GET',
//       url: '/v3/marketing/contacts'
//     };

//     const [response, body] = await sgClient.request(request);
//     const contacts = body.result.map(contact => ({
//       email: contact.email,
//       first_name: contact.first_name || '',
//       last_name: contact.last_name || '',
//       created_at: contact.created_at
//     }));

//     res.status(200).json({ contacts });
//   } catch (error) {
//     console.error('Error fetching contacts:', error.response?.body || error.message);
//     res.status(500).json({ error: 'Failed to fetch contacts from SendGrid.' });
//   }
// });

//POST route for adding email to the SendGrid Global Contacts
// router.post('/', async (req, res) => {
//   const { sub_email } = req.body;

//   const searchRequest = {
//     method: 'POST',
//     url: '/v3/marketing/contacts/search',
//     body: {
//       query: `email LIKE '${sub_email}'`
//     }
//   };

//   const [searchResponse, searchBody] = await sgClient.request(searchRequest);

//   if (searchBody.result && searchBody.result.length > 0) {
//     return res.status(400).json({ error: 'You are already subscribed.' });
//   }

//   const request = {
//     method: 'PUT',
//     url: '/v3/marketing/contacts',
//     body: {
//       contacts: [
//         {
//           email: sub_email
//         }
//       ]
//     }
//   };

//   try {
//     const [response] = await sgClient.request(request);
//     console.log('SendGrid contact response:', response.statusCode);
//     res.status(200).send({ message: 'Email added in SendGrid!' });
//   } catch (error) {
//     console.error('Error adding contact to SendGrid:', error);
//     // console.error('Error adding contact to SendGrid:', error.response?.body || error.message);
//     res.status(500).send({ error: 'Failed to add email to SendGrid.' });
//   }
// });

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
  // contact.attributes = {
  //   FIRSTNAME: "Subscriber",
  //   // LASTNAME: "Subscriber",
  // };

  // const [searchResponse, searchBody] = await sgClient.request(searchRequest);

  // if (searchBody.result && searchBody.result.length > 0) {
  //   return res.status(400).json({ error: 'You are already subscribed.' });
  // }

  try {
    const contactRes = await contactAPI.createContact(contact);
    console.log("Contact created Successfully: ", contactRes);
    res.status(200).send({ message: 'Email Send!' });
  } catch (error) {
    if (error.status === 400) {
      try {
        const existingContact = await contactAPI.getContactInfo(sub_email);
        console.log('Existing Contact: ', existingContact);

        if (existingContact.body.emailBlacklisted) {
          const updateContact = new brevo.UpdateContact();
          console.log('Email Blacklisted: ', updateContact.emailBlacklisted);
          updateContact.emailBlacklisted = false;
          await contactAPI.updateContact(sub_email, updateContact);
          return res.status(200).json({ message: 'Re-subscribed successfully!' });
        } else {
          console.error('Already exists error: ', error);
          return res.status(400).json({ error: 'You are already subscribed.', error });
        }
      } catch (innerError) {
        console.error(error);
        return res.status(400).json({ error: 'Failed to re-subscribe.' })
      }
    }
    console.error('Error while creating contact:', error);
    res.status(500).send({ error: 'Failed to send email.' });
  }
});

// Sending subscriber mail using sendgrid
// router.post('/sentSubscribe', async (req, res) => {
//   const { sub_email } = req.body;

//   const msg = {
//     to: `${sub_email}`,
//     from: process.env.SENDER_EMAIL,
//     subject: 'Welcome New subscriber',
//     text: `New subscriber: ${sub_email}`,
//     html: `<strong>Thank You ${sub_email} for subscribing to Makedreams Technologies's Newsletter</strong>`,
//   };

//   try {
//     await sgMail.send(msg);
//     res.status(200).send({ message: 'Subscription successful!' });
//   } catch (error) {
//     console.error(error);
//     res.status(500).send({ error: 'There was an error with the subscription.' });
//   }
// });

// Sending subscriber mail using brevo
router.post('/sentSubscribe', async (req, res) => {
  const { sub_email } = req.body;

  const apiInstance = new brevo.TransactionalEmailsApi();
  apiInstance.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

  // Create email instance
  const sendSmtpEmail = new brevo.SendSmtpEmail();

  // Assign properties directly (not via constructor)
  sendSmtpEmail.sender = {
    name: process.env.SENDER_NAME,
    email: process.env.SENDER_EMAIL,
    // email: "no-reply@brevo.com",
  };
  sendSmtpEmail.to = [{ email: sub_email, name: "Subscriber" }];
  sendSmtpEmail.subject = "Welcome to MakeDreams!";
  sendSmtpEmail.htmlContent = `
    <html>
      <body>
        <h1>Hello!</h1>
        <p>Thank You for subscribing to our newsletter</p>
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
    const response1 = await apiInstance.sendTransacEmail(sendSmtpEmail);
    const response2 = await apiInstance.sendTransacEmail(sendSmtpEmailCEO);
    console.log("Email sent:", response1);
    console.log("Email sent:", response2);
    res.status(200).json({ message: "Subscription successful!" });
  } catch (error) {
    console.error("Error sending email:", error.response?.body || error);
    res.status(500).json({ error: "Failed to send email" });
  }
});

// GET route to fetch unsubscribers from SendGrid
router.get('/unsubscribes', async (req, res) => {
  try {
    const request = {
      url: `/v3/suppression/unsubscribes`,
      method: "GET",
    };

    const [response, body] = await sgClient.request(request);
    res.status(200).json({ unsubscribes: body });
  } catch (error) {
    console.error("Error fetching unsubscribe list:", error.response?.body || error.message);
    res.status(500).json({ error: 'Failed to fetch unsubscribe list from SendGrid.' });
  }
});

module.exports = router;