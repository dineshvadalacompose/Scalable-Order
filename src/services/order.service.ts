import { docClient } from '../db/dynamodb.client';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { sqsService } from '../queues/sqs.service';
import { productService } from './product.service';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
dotenv.config();

const ORDERS_TABLE = process.env.DYNAMODB_ORDERS_TABLE || 'Orders';
const ORDER_QUEUE_URL = process.env.SQS_ORDER_QUEUE_URL || '';

export interface Order {
  orderId: string;
  userId: string;
  productId: string;
  quantity: number;
  status: 'processing' | 'confirmed' | 'failed';
  createdAt: string;
}

export const orderService = {
  async placeOrder(userId: string, productId: string, quantity: number, userEmail: string): Promise<Order> {
    // 1. Validate stock (reads from cache/db)
    const product = await productService.getProductById(productId);
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    if (product.inventoryCount < quantity) {
      throw new Error('Insufficient inventory');
    }

    // 2. Create order record with 'processing' status
    const order: Order = {
      orderId: uuidv4(),
      userId,
      productId,
      quantity,
      status: 'processing',
      createdAt: new Date().toISOString()
    };

    const putCommand = new PutCommand({
      TableName: ORDERS_TABLE,
      Item: order
    });

    await docClient.send(putCommand);

    // 3. Enqueue to SQS for asynchronous processing
    await sqsService.sendMessage(ORDER_QUEUE_URL, {
      orderId: order.orderId,
      productId: order.productId,
      quantity: order.quantity,
      userEmail: userEmail
    });

    // 4. Return immediately
    return order;
  }
};
