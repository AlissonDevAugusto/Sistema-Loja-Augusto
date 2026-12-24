/*  Metodos HTTP:
        get -> listar
        post -> criar
        put/patch -> atualizar
        delete -> deletar
*/

import { Router } from "express";
import UserController from "./app/controllers/UserController.js";
import SessionController from "./app/controllers/SessionController.js";
import ProductController from "./app/controllers/ProductController.js";
import StockMovementController from "./app/controllers/StockMovementsController.js";
import authMiddleware from "././middlewares/auth.js";
import CategoryController from "./app/controllers/CategoryController.js";
import adminMiddleware from "./middlewares/admin.js";
import multer from "multer";
import configOfMulter from "../src/config/multer.cjs";

const routes = new Router();
const uploads = multer(configOfMulter)

routes.post("/users", UserController.store);
routes.post("/session", SessionController.store);

routes.use(authMiddleware);
routes.post("/products", uploads.single("file"), adminMiddleware, ProductController.store);
routes.get("/products", ProductController.index);
routes.get("/products/low-stock",adminMiddleware, ProductController.lowStock);
routes.get("/products/barcode/:barcode",adminMiddleware, ProductController.findByBarcode);
routes.get("/products/:id",adminMiddleware, ProductController.show);
routes.put("/products/:id",adminMiddleware, ProductController.update);
routes.delete("/products/:id",adminMiddleware, ProductController.delete);

routes.post("/stockMovements",adminMiddleware, StockMovementController.store);
routes.get("/stockMovements",adminMiddleware, StockMovementController.index);

routes.post("/categories",adminMiddleware, CategoryController.store);
routes.get("/categories", CategoryController.index);

export default routes;
