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

// const {RecaptchaEnterpriseServiceClient} = require('@google-cloud/recaptcha-enterprise');

// /**
//   * Create an assessment to analyse the risk of a UI action.
//   *
//   * projectID: Your Google Cloud project ID.
//   * recaptchaSiteKey: The reCAPTCHA key associated with the site/app
//   * token: The generated token obtained from the client.
//   * recaptchaAction: Action name corresponding to the token.
//   */
// const verifyCaptcha = async(token)=>
// //     ({
// //     // TO-DO: Replace the token and reCAPTCHA action variables before running the sample.
// //     projectID = "6Lc9jdUrAAAAAGP-SmuIdYC6V89abU3MAdlgdRKQ",
// //     recaptchaKey = "6Lc4ltUrAAAAAG5MVJZxdZkGPuleMZvWOZnRT59P",
// //     token = token,
// //     recaptchaAction = "action-name",
// // }) 
// {
//     // Create the reCAPTCHA client.
//     // TODO: Cache the client generation code (recommended) or call client.close() before exiting the method.
//     const projectID = "6Lc9jdUrAAAAAGP-SmuIdYC6V89abU3MAdlgdRKQ";
//     const recaptchaKey = "6Lc4ltUrAAAAAG5MVJZxdZkGPuleMZvWOZnRT59P";
//     // const token = token;
//     const recaptchaAction = "post";
//     const client = new RecaptchaEnterpriseServiceClient();
//     const projectPath = client.projectPath(projectID);

//     // Build the assessment request.
//     const request = ({
//         assessment: {
//         event: {
//             token: token,
//             siteKey: recaptchaKey,
//         },
//         },
//         parent: projectPath,
//     });

//     const [ response ] = await client.createAssessment(request);

//     // Check if the token is valid.
//     if (!response.tokenProperties.valid) {
//         console.log(`The CreateAssessment call failed because the token was: ${response.tokenProperties.invalidReason}`);
//         return null;
//     }

//     // Check if the expected action was executed.
//     // The `action` property is set by user client in the grecaptcha.enterprise.execute() method.
//     if (response.tokenProperties.action === recaptchaAction) {
//         // Get the risk score and the reason(s).
//         // For more information on interpreting the assessment, see:
//         // https://cloud.google.com/recaptcha-enterprise/docs/interpret-assessment
//         console.log(`The reCAPTCHA score is: ${response.riskAnalysis.score}`);
//         response.riskAnalysis.reasons.forEach((reason) => {
//         console.log(reason);
//         });

//         return response.riskAnalysis.score;
//     } else {
//         console.log("The action attribute in your reCAPTCHA tag does not match the action you are expecting to score");
//         return null;
//     }
// }

// module.exports = verifyCaptcha;