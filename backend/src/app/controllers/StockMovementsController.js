/*  Metodos padrao do Controller na arquitetura MVC :
        store -> criar dados - Equivale ao POST
        index -> listar todos os dados - Equivale ao GET
        show -> listar um dado especifico - Equivale ao GET
        update -> atualiza dados - Equivale ao PUT
        delete -> deletar dados - Equivale ao DELETE
*/

import * as Yup from "yup";
import StockMovement from "../models/StockMovement.js";
import Product from "../models/Product.js";
import minimunStockLevel from "../../config/stockLimit.js";

const schema = Yup.object({
  productId: Yup.number().typeError().integer().positive().required(),
  type: Yup.string()
    .oneOf(["IN", "OUT"], "the type must be IN or OUT")
    .required(),
  quantity: Yup.number().typeError().integer().min(1).required(),
  reason: Yup.string().trim().max(100).nullable(),
});

const yupOptions = { abortEarly: false, stripUnknown: true, strict: true };

class StockMovementController {
  /* Responsavel por cadastrar a movimentação do produto */
  async store(req, res) {
    try {
      const dataSchema = await schema.validate(req.body, yupOptions);

      const result = await Product.sequelize.transaction(
        async (transaction) => {
          const product = await Product.findByPk(dataSchema.productId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
          });

          if (!product) return { error: 404 };

          let newQuantity;

          if (dataSchema.type === "IN") {
            newQuantity = product.stockQuantity + dataSchema.quantity;
          } else {
            newQuantity = product.stockQuantity - dataSchema.quantity;
          }

          if (newQuantity < 0) {
            return { error: 409, available: product.stockQuantity };
          }

          const movement = await StockMovement.create(dataSchema, {
            transaction,
          });
          await product.update({ stockQuantity: newQuantity }, { transaction });

          return { movement, product };
        },
      );

      if (result.error === 404) {
        return res
          .status(404)
          .json({ error: ["Product not found or non-existent"] });
      }
      if (result.error === 409) {
        return res.status(409).json({
          errors: [`Insufficient stock. Available: ${result.available}`],
        });
      }

      const stockQuantity = result.product.stockQuantity;

      let resultStock;
      if (result.product.stockQuantity <= minimunStockLevel) {
        resultStock = `Product with low stock levels, available: ${stockQuantity}`;
      } else {
        resultStock = `Product with high stock levels, available: ${stockQuantity}`;
      }

      return res.status(201).json({
        movement: result.movement,
        stockStatus: resultStock,
      });
    } catch (error) {
      if (error instanceof Yup.ValidationError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error(error);
      return res.status(500).json({ errors: ["Internal error"] });
    }
  }
  /* Responsavel por buscar as movimentações com os dados */
  async index(req, res) {
    try {
      const where = {};

      if (req.query.productId) where.productId = Number(req.query.productId);
      if (["IN", "OUT"].includes(req.query.type)) where.type = req.query.type;

      const movements = await StockMovement.findAll({
        where,
        include: {
          model: Product,
          as: "product",
          attributes: ["id", "name", "barcode"],
        },
        order: [["createdAt", "DESC"]],
        limit: 100,
      });

      return res.json(movements);
    } catch (error) {
      console.log(error);
      return res.status(500).json({ errors: "Internal error" });
    }
  }
}

export default new StockMovementController();
