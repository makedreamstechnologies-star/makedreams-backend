const axios = require('axios');

const verifyCaptcha = async(token)=>{
    if (!token) {
        return false;
    }
    try {
        const verificationUrl = 'https://www.google.com/recaptcha/api/siteverify';
        const secret_key = process.env.CAPTCHA_SECRET_KEY;
        const response = await axios.post(verificationUrl, null, {
            params: {
                secret: secret_key,
                response: token
            }
        })
        return response.data.success;
    } catch (error) {
        console.log('Captcha verification error: ', error);
        return false;
    }
}

module.exports = verifyCaptcha;