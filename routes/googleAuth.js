const express = require('express');
const router = express.Router();
const oAuth2Client = require('../utils/googleOAuth');

router.get('/auth', (req, res) => {
    const url = oAuth2Client.generateAuthUrl({
        access_type: 'offline',     // REQUIRED
        prompt: 'consent',          // REQUIRED (forces refresh token)
        scope: ['https://www.googleapis.com/auth/drive.file']
    });

    res.redirect(url);
});

router.get('/oauth2callback', async (req, res) => {
    const { code } = req.query;

    const { tokens } = await oAuth2Client.getToken(code);

    console.log('SAVE THIS REFRESH TOKEN:');
    console.log(tokens.refresh_token);

    res.send('Authorization successful. Check server console.');
});

module.exports = router;