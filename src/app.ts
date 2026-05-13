import express, { Application } from 'express';
import cors from 'cors';
import productRoutes from './api/routes/product.routes';
import orderRoutes from './api/routes/order.routes';
import { errorHandler } from './middleware/errorHandler';

const app: Application = express();

app.use(cors());
app.use(express.json());

app.use('/products', productRoutes);
app.use('/orders', orderRoutes);

app.use(errorHandler);

export default app;
