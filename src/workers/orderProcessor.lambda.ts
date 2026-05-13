import { SQSEvent } from 'aws-lambda';
import { docClient } from '../db/dynamodb.client';
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { productService } from '../services/product.service';
import { sesService } from '../notifications/ses.service';
import logger from '../utils/logger';
import dotenv from 'dotenv';
dotenv.config();

const ORDERS_TABLE = process.env.DYNAMODB_ORDERS_TABLE || 'Orders';

interface OrderMessage {
  orderId: string;
  productId: string;
  quantity: number;
  userEmail: string;
}

export const handler = async (event: SQSEvent): Promise<void> => {
  for (const record of event.Records) {
    try {
      const message: OrderMessage = JSON.parse(record.body);
      logger.info(`Processing order ${message.orderId}`);

      try {
        // 1. Deduct Inventory (Negative quantity change)
        await productService.updateInventory(message.productId, -message.quantity);

        // 2. Update Order Status to 'confirmed'
        await updateOrderStatus(message.orderId, 'confirmed');

        // 3. Send Success Email
        await sesService.sendEmail(
          message.userEmail,
          `Order Confirmed - ${message.orderId}`,
          `Your order for ${message.quantity} item(s) has been confirmed successfully.`
        );

        logger.info(`Successfully processed order ${message.orderId}`);
      } catch (error: any) {
        logger.error(`Failed to process order ${message.orderId}`, error);

        // 4. Update Order Status to 'failed' on error
        await updateOrderStatus(message.orderId, 'failed');

        // 5. Send Failure Email
        await sesService.sendEmail(
          message.userEmail,
          `Order Failed - ${message.orderId}`,
          `Unfortunately, we could not process your order due to insufficient inventory or an internal error.`
        );
      }
    } catch (parseError) {
      logger.error('Error parsing SQS message body', parseError);
    }
  }
};

async function updateOrderStatus(orderId: string, status: 'confirmed' | 'failed') {
  const command = new UpdateCommand({
    TableName: ORDERS_TABLE,
    Key: { orderId },
    UpdateExpression: 'SET #status = :status',
    ExpressionAttributeNames: {
      '#status': 'status'
    },
    ExpressionAttributeValues: {
      ':status': status
    }
  });

  await docClient.send(command);
}
