import { Request, Response, NextFunction } from 'express';
import { orderService } from '../../services/order.service';

export const orderController = {
  async placeOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, productId, quantity, userEmail } = req.body;

      if (!userId || !productId || !quantity || !userEmail) {
        res.status(400).json({ error: 'Missing required fields (userId, productId, quantity, userEmail)' });
        return;
      }

      const order = await orderService.placeOrder(userId, productId, Number(quantity), userEmail);
      
      // Return 202 Accepted as the order is processing asynchronously
      res.status(202).json({
        message: 'Order received and is processing',
        orderId: order.orderId,
        status: order.status
      });
    } catch (error: any) {
      if (error.message === 'Product not found' || error.message === 'Insufficient inventory') {
        res.status(400).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
};
