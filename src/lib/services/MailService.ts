import { env } from '#lib/server/env.js';
import Mailjet from 'node-mailjet';
import { Mail, MailUser } from '../types/models';

//initialize mailjet client
function getMailjet() {
	if (!env.MJ_APIKEY_PUBLIC || !env.MJ_APIKEY_PRIVATE)
		throw new Error('Email service is not configured');
	return Mailjet.apiConnect(env.MJ_APIKEY_PUBLIC, env.MJ_APIKEY_PRIVATE);
}

//the main function to be called
export function sendEmail(user: MailUser, mail: Mail) {
	return request(new MailUser('noreply@titanisys.co.za', 'Titanisys'), user, mail)
		.then((result) => {
			return result.body;
		})
		.catch((err) => {
			return err;
		});
}

function request(from: MailUser, to: MailUser, mail: Mail) {
	return getMailjet()
		.post('send', { version: 'v3.1' })
		.request({
			Messages: [
				{
					From: {
						Email: from.email,
						Name: from.name
					},
					To: [
						{
							Email: to.email,
							Name: to.email
						}
					],
					Subject: mail.subject,
					TextPart: mail.textPart,
					HTMLPart: mail.htmlPart
				}
			]
		});
}
