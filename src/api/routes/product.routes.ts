import { Router } from 'express';
import { productController } from '../controllers/product.controller';

const router = Router();

router.post('/', productController.createProduct);
router.get('/:id', productController.getProductById);
router.patch('/:id/inventory', productController.updateInventory);

export default router;
