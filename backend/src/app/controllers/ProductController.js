/*  Metodos padrao do Controller na arquitetura MVC :
        store -> criar dados - Equivale ao POST
        index -> listar todos os dados - Equivale ao GET
        show -> listar um dado especifico - Equivale ao GET
        update -> atualiza dados - Equivale ao PUT
        delete -> deletar dados - Equivale ao DELETE
*/

import * as Yup from "yup";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import minimunStockLevel from "../../config/stockLimit.js";
import { Op } from "sequelize";
import Category from "../models/Category.js";

const barcodeRule = Yup.string()
  .trim()
  .nullable()
  .matches(/^(\d{8}|\d{12,14})$/, {
    message: "The barcode must have 8, 12, 13, or 14 digits.",
    excludeEmptyString: true,
  });

const priceRule = Yup.number()
  .typeError("The price should be a number.")
  .min(0, "The price cannot be negative");

const schema = Yup.object({
  name: Yup.string().trim().required(),
  price: priceRule.required(),
  category_id: Yup.number().required(),
  barcode: barcodeRule,
  stockQuantity: Yup.number().typeError().integer().min(0).default(0),
});

const yupOptions = { abortEarly: false, stripUnknown: true, strict: true };

const idSchema = Yup.number()
  .typeError("Invalid ID")
  .integer("Invalid ID")
  .positive("Invalid ID")
  .required("Invalid ID");

const updateSchema = Yup.object({
  name: Yup.string().trim().min(1, "The name cannot be left empty"),
  price: priceRule,
  category_id: Yup.number().min(1, "The category cannot be left empty"),
  barcode: barcodeRule,
});

function handleError(error, res) {
  if (error instanceof Yup.ValidationError) {
    return res.status(400).json({ errors: error.errors });
  }
  if (error.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({ errors: ["Barcode already registered"] });
  }
  if (error.name === "SequelizeValidationError") {
    return res.status(400).json({ errors: error.errors.map((e) => e.message) });
  }
  if (error.name === "SequelizeForeignKeyConstraintError") {
    return res
      .status(409)
      .json({ errors: ["The record is linked to other data"] });
  }
  console.error(error);
  return res.status(500).json({ errors: ["internal error"] });
}

function notFound(res) {
  return res
    .status(404)
    .json({ errors: ["Product not found or non-existent"] });
}

class ProductController {
  /* Responsavel por criar os Produtos */
  async store(req, res) {
    try {
      const data = await schema.validate(req.body, yupOptions);

      const product = await Product.sequelize.transaction(
        async (transaction) => {
          const newProduct = await Product.create(data, { transaction });

          if (data.stockQuantity > 0) {
            await StockMovement.create(
              {
                productId: newProduct.id,
                type: "IN",
                quantity: data.stockQuantity,
                reason: "Opening inventory",
              },
              { transaction },
            );
          }

          return newProduct;
        },
      );

      return res.status(201).json(product);
    } catch (error) {
      return handleError(error, res);
    }
  }

  /* Responsavel por listar todos os Produtos */
  async index(_req, res) {
    try {
      const products = await Product.findAll({
        order: [["name", "ASC"]],
        include: {
          model: Category,
          as: "category",
          attributes: ["id", "name"],
        },
      });
      return res.json(products);
    } catch (error) {
      return handleError(error, res);
    }
  }

  /* Responsavel por listar um produto especifico */
  async show(req, res) {
    try {
      const id = await idSchema.validate(req.params.id);
      const product = await Product.findByPk(id, {
        include: {
          model: Category,
          as: "category",
          attributes: ["id", "name"],
        },
      });

      if (!product) return notFound(res);
      return res.json(product);
    } catch (error) {
      return handleError(error, res);
    }
  }

  /* Responsavel por listar produto atraves do codigo de barra */
  async findByBarcode(req, res) {
    try {
      const product = await Product.findOne({
        where: { barcode: req.params.barcode },
      });

      if (!product) return notFound(res);

      return res.json(product);
    } catch (error) {
      return handleError(error, res);
    }
  }

  /* Responsavel por listar produtos com baixo estoque */
  async lowStock(_req, res) {
    try {
      const products = await Product.findAll({
        where: { stockQuantity: { [Op.lte]: minimunStockLevel } },
        order: [["stockQuantity", "ASC"]],
      });

      return res.json(products);
    } catch (error) {
      return handleError(error, res);
    }
  }

  /* Responsavel por atualizar o produto */
  async update(req, res) {
    try {
      const id = await idSchema.validate(req.params.id);
      const updatedData = await updateSchema.validate(req.body, yupOptions);

      const product = await Product.findByPk(id);

      if (!product) return notFound(res);

      await product.update(updatedData);

      return res.json(product);
    } catch (error) {
      return handleError(error, res);
    }
  }

  /* Responsavel por deletar o produto */
  async delete(req, res) {
    try {
      const id = await idSchema.validate(req.params.id);
      const product = await Product.findByPk(id);

      if (!product) return notFound(res);

      const movements = await StockMovement.count({ where: { productId: id } });

      if (movements > 0) {
        return res.status(409).json({
          errors: ["A product with recorded transactions cannot be deleted "],
        });
      }

      await product.destroy();

      return res.status(204).send();
    } catch (error) {
      return handleError(error, res);
    }
  }
}

export default new ProductController();
