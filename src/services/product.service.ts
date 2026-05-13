import { docClient } from '../db/dynamodb.client';
import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { redisService } from '../cache/redis.service';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
dotenv.config();

const PRODUCTS_TABLE = process.env.DYNAMODB_PRODUCTS_TABLE || 'Products';
const CACHE_TTL = 3600; // 1 hour

export interface Product {
  productId: string;
  name: string;
  price: number;
  inventoryCount: number;
}

export const productService = {
  async createProduct(data: Omit<Product, 'productId'>): Promise<Product> {
    const product: Product = {
      productId: uuidv4(),
      ...data
    };

    const command = new PutCommand({
      TableName: PRODUCTS_TABLE,
      Item: product
    });

    await docClient.send(command);
    
    // Warm up cache
    await redisService.set(`product:${product.productId}`, product, CACHE_TTL);
    
    return product;
  },

  async getProductById(productId: string): Promise<Product | null> {
    // 1. Cache aside: check Redis first
    const cacheKey = `product:${productId}`;
    const cachedProduct = await redisService.get<Product>(cacheKey);
    
    if (cachedProduct) {
      return cachedProduct;
    }

    // 2. Fallback to DynamoDB
    const command = new GetCommand({
      TableName: PRODUCTS_TABLE,
      Key: { productId }
    });

    const response = await docClient.send(command);
    const product = response.Item as Product;

    // 3. Write back to cache
    if (product) {
      await redisService.set(cacheKey, product, CACHE_TTL);
    }

    return product || null;
  },

  async updateInventory(productId: string, quantityChange: number): Promise<Product | null> {
    // quantityChange can be positive (restock) or negative (deduction)
    try {
      const command = new UpdateCommand({
        TableName: PRODUCTS_TABLE,
        Key: { productId },
        UpdateExpression: 'SET inventoryCount = inventoryCount + :change',
        ConditionExpression: 'inventoryCount >= :minRequired',
        ExpressionAttributeValues: {
          ':change': quantityChange,
          ':minRequired': quantityChange < 0 ? Math.abs(quantityChange) : 0
        },
        ReturnValues: 'ALL_NEW'
      });

      const response = await docClient.send(command);
      const updatedProduct = response.Attributes as Product;

      // Invalidate or update cache
      if (updatedProduct) {
        await redisService.set(`product:${productId}`, updatedProduct, CACHE_TTL);
      }

      return updatedProduct;
    } catch (error: any) {
      if (error.name === 'ConditionalCheckFailedException') {
        throw new Error('Insufficient inventory');
      }
      throw error;
    }
  }
};
