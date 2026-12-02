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

function handleError(error, res) {
  if (error instanceof Yup.ValidationError) {
    return res.status(400).json({ errors: error.errors });
  }
  if (error.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({ errors: ["Código de barras já cadastrado"] });
  }
  if (error.name === "SequelizeValidationError") {
    return res.status(400).json({ errors: error.errors.map((e) => e.message) });
  }
  if (error.name === "SequelizeForeignKeyConstraintError") {
    return res
      .status(409)
      .json({ errors: ["O registro está vinculado a outros dados"] });
  }
  console.error(error);
  return res.status(500).json({ errors: ["Erro interno"] });
}

function notFound(res) {
  return res.status(404).json({ errors: ["Produto não encontrado"] });
}

class ProductController {
  /* Responsavel por criar os Produtos */
  async store(req, res) {
    const schema = Yup.object({
      name: Yup.string().trim().required(),
      price: Yup.number().required(),
      category: Yup.string().required(),
      barcode: Yup.string()
        .trim()
        .nullable()
        .matches(/^(\d{8}|\d{12,14})$/, {
          message: "The barcode must have 8, 12, 13, or 14 digits.",
          excludeEmptyString: true,
        }),
      stockQuantity: Yup.number().typeError().integer().min(0).default(0),
    });

    try {
      const data = await schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
        strict: true,
      });

      const product = await Product.sequelize.transaction(
        async (transaction) => {
          const newProduct = await Product.create(data, { transaction });

          if (data.stockQuantity > 0) {
            await StockMovement.create(
              {
                productId: newProduct.id,
                type: "IN",
                quantity: data.stockQuantity,
                reason: "Estoque inicial",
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
  async index(req, res) {
    try {
      const products = await Product.findAdll({ order: [["name", "ASC"]] });
      return res.json(products);
    } catch (error) {
      return handleError(error, res);
    }
  }

  /* Responsavel por listar um produto especifico */
  async show(req, res) {
    const idSchema = Yup.number()
      .typeError("ID inválido")
      .integer("ID inválido")
      .positive("ID inválido")
      .required("ID inválido");

    try {
      const id = await idSchema.validate(req.params.id);
      const product = await Product.findByPk(id);

      if (!product) return notFound(res);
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
  async lowStock(req, res) {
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
}

export default new ProductController();
