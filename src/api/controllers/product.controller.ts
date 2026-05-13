import { Request, Response, NextFunction } from 'express';
import { productService } from '../../services/product.service';

export const productController = {
  async createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, price, inventoryCount } = req.body;
      
      if (!name || price === undefined || inventoryCount === undefined) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
      }

      const product = await productService.createProduct({ name, price, inventoryCount });
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  },

  async getProductById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const product = await productService.getProductById(id);
      
      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      
      res.status(200).json(product);
    } catch (error) {
      next(error);
    }
  },

  async updateInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { quantityChange } = req.body;

      if (quantityChange === undefined) {
        res.status(400).json({ error: 'Missing quantityChange field' });
        return;
      }

      const product = await productService.updateInventory(id, Number(quantityChange));
      res.status(200).json(product);
    } catch (error: any) {
      if (error.message === 'Insufficient inventory') {
        res.status(400).json({ error: error.message });
        return;
      }
      next(error);
    }
  }
};
