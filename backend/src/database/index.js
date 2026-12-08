import {Sequelize} from 'sequelize';
import databaseConfig from '../config/database.cjs';
import User from '../app/models/User.js';
import Product from '../app/models/Product.js';
import StockMovement from '../app/models/StockMovement.js';

const models = [User, Product, StockMovement]

class Database {
    constructor() { /* inicia automaticamente logo que o servidor e rodado */
         this.init();
    }

    init() {
        this.connection = new Sequelize(databaseConfig); /* conexão com o banco */
        models
        .map((model) => model.init(this.connection)) /* conectando as models com o banco */
        .map((model) => model.associate && model.associate(this.connection.models)) /* conectando a relação das models */
    }
}

export default new Database();