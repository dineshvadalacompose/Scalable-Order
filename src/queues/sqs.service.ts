import { SQSClient, SendMessageCommand, ReceiveMessageCommand, DeleteMessageCommand } from '@aws-sdk/client-sqs';
import dotenv from 'dotenv';
import logger from '../utils/logger';
dotenv.config();

const sqsClient = new SQSClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
});

export const sqsService = {
  async sendMessage(queueUrl: string, messageBody: any): Promise<string | undefined> {
    try {
      const command = new SendMessageCommand({
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify(messageBody),
      });
      const result = await sqsClient.send(command);
      logger.info(`Message sent to SQS: ${result.MessageId}`);
      return result.MessageId;
    } catch (error) {
      logger.error('Error sending message to SQS', error);
      throw error;
    }
  },

  async receiveMessage(queueUrl: string) {
    try {
      const command = new ReceiveMessageCommand({
        QueueUrl: queueUrl,
        MaxNumberOfMessages: 10,
        WaitTimeSeconds: 20 // Long polling
      });
      const result = await sqsClient.send(command);
      return result.Messages || [];
    } catch (error) {
      logger.error('Error receiving messages from SQS', error);
      throw error;
    }
  },
  
  async deleteMessage(queueUrl: string, receiptHandle: string) {
    try {
        const command = new DeleteMessageCommand({
            QueueUrl: queueUrl,
            ReceiptHandle: receiptHandle
        });
        await sqsClient.send(command);
    } catch (error) {
        logger.error('Error deleting message from SQS', error);
        throw error;
    }
  }
};
