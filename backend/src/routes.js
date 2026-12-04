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

const routes = new Router();

routes.post("/users", UserController.store);
routes.post("/session", SessionController.store);

routes.post("/products", ProductController.store);
routes.get("/products", ProductController.index);
routes.get("/products/low-stock", ProductController.lowStock);
routes.get("/products/barcode/:barcode", ProductController.findByBarcode);
routes.get("/products/:id", ProductController.show);
routes.put("/products/:id", ProductController.update);
routes.delete("/products/:id", ProductController.delete);

export default routes;
