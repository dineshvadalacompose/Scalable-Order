import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import dotenv from 'dotenv';
import logger from '../utils/logger';
dotenv.config();

const sesClient = new SESClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
});

export const sesService = {
  async sendEmail(toAddress: string, subject: string, bodyText: string, bodyHtml?: string): Promise<boolean> {
    try {
      const sourceEmail = process.env.SES_FROM_EMAIL;
      if (!sourceEmail) {
        throw new Error('SES_FROM_EMAIL environment variable not set');
      }

      const command = new SendEmailCommand({
        Source: sourceEmail,
        Destination: {
          ToAddresses: [toAddress],
        },
        Message: {
          Subject: {
            Data: subject,
            Charset: 'UTF-8',
          },
          Body: {
            Text: {
              Data: bodyText,
              Charset: 'UTF-8',
            },
            ...(bodyHtml && {
              Html: {
                Data: bodyHtml,
                Charset: 'UTF-8',
              }
            }),
          },
        },
      });

      const response = await sesClient.send(command);
      logger.info(`Email sent successfully to ${toAddress}. Message ID: ${response.MessageId}`);
      return true;
    } catch (error) {
      logger.error(`Error sending email to ${toAddress}`, error);
      // We don't want to fail the main workflow if email fails, so we just log it and return false
      return false;
    }
  }
};
